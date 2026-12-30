// 页面要用的几样系统能力：跑命令、读写文件、屏幕信息。
import AppKit

// 跑命令。输出按到达的顺序送回页面，汉字不会从中间断开
@MainActor final class Runner {
  static let shared = Runner()
  final class Job {
    let p = Process(), i = Pipe(), o = Pipe(), e = Pipe()
    var rest: [Data] = [Data(), Data()]
    var open = 2, code: Int32?
    weak var page: Page?
    init(_ g: Page) { page = g }
  }
  var jobs: [String: Job] = [:]
  func spawn(_ g: Page, _ id: String, _ cmd: String, _ args: [String], _ env: [String: String], _ cwd: String?) throws
    -> Int
  {
    let j = Job(g)
    j.p.executableURL = URL(fileURLWithPath: cmd)
    j.p.arguments = args
    j.p.environment = ProcessInfo.processInfo.environment.merging(env) { $1 }.merging(["HOME": Env.home]) { $1 }
    j.p.currentDirectoryURL = URL(fileURLWithPath: cwd.map(Files.full) ?? Env.home)
    j.p.standardInput = j.i
    j.p.standardOutput = j.o
    j.p.standardError = j.e
    for (n, f) in [j.o.fileHandleForReading, j.e.fileHandleForReading].enumerated() {
      f.readabilityHandler = { h in
        let d = h.availableData
        if d.isEmpty { h.readabilityHandler = nil }
        DispatchQueue.main.async { self.take(id, n, d) }
      }
    }
    j.p.terminationHandler = { p in
      DispatchQueue.main.async {
        j.code = p.terminationStatus
        self.done(id)
        DispatchQueue.main.asyncAfter(deadline: .now() + 1.5) { if self.jobs[id] != nil { j.open = 0; self.done(id) } } // 孙进程还捏着管道也不等了
      }
    }
    // 那头已经退了、这头还在写，系统默认是把写的一方也收走，整个应用就没了。说好不要，写不进去就算了
    _ = fcntl(j.i.fileHandleForWriting.fileDescriptor, F_SETNOSIGPIPE, 1)
    try j.p.run()
    jobs[id] = j
    return Int(j.p.processIdentifier)
  }
  private func take(_ id: String, _ n: Int, _ d: Data) {
    guard let j = jobs[id] else { return }
    if d.isEmpty {
      if !j.rest[n].isEmpty {
        j.page?.send("on", [id, n == 0 ? "out" : "err", String(decoding: j.rest[n], as: UTF8.self)])
      }
      j.open -= 1
      done(id)
      return
    }
    let b = j.rest[n] + d, cut = Self.whole(b)
    j.rest[n] = b.suffix(b.count - cut)
    if cut > 0 { j.page?.send("on", [id, n == 0 ? "out" : "err", String(decoding: b.prefix(cut), as: UTF8.self)]) }
  }
  // 末尾可能是半个汉字，留到下一次再送
  static func whole(_ b: Data) -> Int {
    let n = b.count
    for k in 1...3 where k <= n {
      let c = b[b.startIndex + n - k]
      if c & 0xC0 == 0x80 { continue }
      return c < 0x80 || (c >= 0xF0 ? 4 : c >= 0xE0 ? 3 : 2) <= k ? n : n - k
    }
    return n
  }
  private func done(_ id: String) {
    guard let j = jobs[id], let c = j.code, j.open <= 0 else { return }
    jobs[id] = nil
    j.page?.send("on", [id, "close", Int(c)])
  }
  func write(_ id: String, _ s: String) {
    if let j = jobs[id] { try? j.i.fileHandleForWriting.write(contentsOf: Data(s.utf8)) }
  }
  func end(_ id: String) { if let j = jobs[id] { try? j.i.fileHandleForWriting.close() } }
  func kill(_ id: String, _ sig: String) {
    if let j = jobs[id], j.p.isRunning {
      Darwin.kill(j.p.processIdentifier, ["SIGKILL": SIGKILL, "SIGINT": SIGINT, "SIGHUP": SIGHUP][sig] ?? SIGTERM)
    }
  }
  func drop(_ g: Page) { for (id, j) in jobs where j.page === g { kill(id, "SIGTERM"); j.page = nil } }
  func stop() { for id in jobs.keys { kill(id, "SIGTERM") } }
}

enum Files {
  static func full(_ p: String) -> String {
    p == "~" ? Env.home : p.hasPrefix("~/") ? Env.home + p.dropFirst(1) : p.hasPrefix("/") ? p : Env.home + "/" + p
  }
  static func call(_ f: String, _ a: [Any]) throws -> Any? {
    let m = FileManager.default, p = full(a.first as? String ?? "")
    switch f {
    case "readFile":
      let d = try Data(contentsOf: URL(fileURLWithPath: p))
      return (a.count > 1 && a[1] as? String == "base64") ? d.base64EncodedString() : String(decoding: d, as: UTF8.self)
    case "writeFile":
      let s = a[1] as? String ?? ""
      let d = (a.count > 2 && a[2] as? String == "base64") ? Data(base64Encoded: s) ?? Data() : Data(s.utf8)
      try d.write(to: URL(fileURLWithPath: p), options: .atomic)
      return nil
    case "mkdir":
      try m.createDirectory(atPath: p, withIntermediateDirectories: true)
      return nil
    case "exists": return m.fileExists(atPath: p)
    default: throw NSError(domain: "eseat", code: 1, userInfo: [NSLocalizedDescriptionKey: "ENOSYS: \(f)"])
    }
  }
}

@MainActor enum Screens {
  static func id(_ s: NSScreen) -> Int {
    (s.deviceDescription[NSDeviceDescriptionKey("NSScreenNumber")] as? NSNumber)?.intValue ?? 0
  }
  // 此刻看得见的菜单栏。别的应用全屏时它不在，名签就直接从屏幕顶边垂下来
  static func bars() -> [CGRect] {
    (CGWindowListCopyWindowInfo([.optionOnScreenOnly], kCGNullWindowID) as? [[String: Any]] ?? []).compactMap { w in
      guard (w[kCGWindowLayer as String] as? Int) == Int(CGWindowLevelForKey(.mainMenuWindow)),
        (w[kCGWindowOwnerName as String] as? String) == "Window Server",
        let b = w[kCGWindowBounds as String] as? NSDictionary
      else { return nil }
      return CGRect(dictionaryRepresentation: b)
    }
  }
  static func all() -> [[String: Any]] {
    let B = bars()
    return NSScreen.screens.enumerated().map { n, s in
      let f = s.frame, v = s.visibleFrame, y = Geo.top - f.maxY
      let shown = B.contains { $0.minX < f.maxX && $0.maxX > f.minX && abs($0.minY - y) < 3 }
      let bar = max(shown ? f.maxY - v.maxY : 0, s.safeAreaInsets.top) // 有刘海的，那一条总是空着
      return [
        "id": id(s), "label": s.localizedName, "primary": n == 0, "scaleFactor": s.backingScaleFactor,
        "notch": s.safeAreaInsets.top > 0, "bar": shown,
        "bounds": Geo.out(f),
        "workArea": Geo.out(NSRect(x: v.minX, y: v.minY, width: v.width, height: f.maxY - bar - v.minY)),
      ]
    }
  }
  static func by(_ n: Int?) -> NSScreen? { NSScreen.screens.first { id($0) == n } ?? NSScreen.screens.first }
}

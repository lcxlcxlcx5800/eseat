// 只在试车时编进去（-D DRIVE）：测试脚本把要做的事写成文件放进一个文件夹，这里照着做，把结果写回去。
#if DRIVE
  import AppKit
  import WebKit

  @MainActor final class Drive: NSObject {
    static let me = Drive()
    static let seen = NSHashTable<Page>.weakObjects() // 开过的窗。关掉的该自己走掉，还在的就是漏了
    let dir = ProcessInfo.processInfo.environment["ESEAT_DRIVE"] ?? "/tmp/eseat-drive"
    var n = 0
    static func start() {
      Timer.scheduledTimer(timeInterval: 0.04, target: me, selector: #selector(poll), userInfo: nil, repeats: true)
    }
    @objc func poll() {
      let f = "\(dir)/\(n).cmd"
      guard let d = FileManager.default.contents(atPath: f),
        let o = (try? JSONSerialization.jsonObject(with: d)) as? [String: Any]
      else { return }
      let k = n
      n += 1
      run(o) { r in
        let s =
          (try? JSONSerialization.data(withJSONObject: ["v": r ?? NSNull()], options: [.fragmentsAllowed]))
          ?? Data("{\"v\":\"?\"}".utf8)
        try? s.write(to: URL(fileURLWithPath: "\(self.dir)/\(k).out"), options: .atomic)
      }
    }
    // 眼前这些窗，从前到后：自己的写是哪一扇，别人的写是哪个应用
    static func order() -> [String] {
      let mine = Dictionary(
        uniqueKeysWithValues: [App.me.main, Bar.me.set, Bar.me.book].compactMap { $0 }.map { ($0.win.windowNumber, $0.role) })
      let all = CGWindowListCopyWindowInfo([.optionOnScreenOnly, .excludeDesktopElements], kCGNullWindowID)
      return (all as? [[String: Any]] ?? []).compactMap { w in
        if let r = mine[w[kCGWindowNumber as String] as? Int ?? -1] { return r }
        return w[kCGWindowLayer as String] as? Int == 0 ? w[kCGWindowOwnerName as String] as? String : nil
      }
    }
    func page(_ s: String?) -> Page? {
      if s == "press" { return Press.shared.page }
      if s == "dark" { return Press.dark.page }
      if s == "set" { return Bar.me.set }
      if s == "book" { return Bar.me.book }
      guard let s, s.hasPrefix("wall") else { return App.me.main }
      let L = Wall.shared.pages.sorted { $0.key < $1.key }.map(\.value), i = Int(s.dropFirst(5)) ?? 0
      return i < L.count ? L[i] : nil
    }
    func run(_ o: [String: Any], _ r: @escaping (Any?) -> Void) {
      let s = o["arg"] as? String ?? "", p = page(o["page"] as? String)
      switch o["op"] as? String {
      case "js":
        guard let p else { return r("没有这一页") }
        p.web.callAsyncJavaScript(s, arguments: [:], in: nil, in: .page) { q in
          switch q {
          case .success(let v): r(JSONSerialization.isValidJSONObject([v]) ? v : "\(v)")
          case .failure(let e):
            r("JS: \((e as NSError).userInfo["WKJavaScriptExceptionMessage"] ?? e.localizedDescription)")
          }
        }
      case "snap":
        guard let p else { return r("没有这一页") }
        p.web.takeSnapshot(with: nil) { m, e in
          if let t = m?.tiffRepresentation, let b = NSBitmapImageRep(data: t),
            let d = b.representation(using: .png, properties: [:])
          {
            try? d.write(to: URL(fileURLWithPath: s))
            r([b.pixelsWide, b.pixelsHigh])
          } else {
            r("\(e.map { "\($0)" } ?? "没截到")")
          }
        }
      case "state":
        let w = { (p: Page) -> [String: Any] in
          [
            "role": p.role, "frame": Geo.out(p.win.frame), "level": p.win.level.rawValue, "key": p.win.isKeyWindow,
            "shown": p.win.isVisible, "through": p.win.ignoresMouseEvents,
            "hot": p.hot?.map { [$0.minX, $0.minY, $0.width, $0.height] } ?? NSNull(), "space": p.win.isOnActiveSpace,
            "drag": p.drag != nil, "inside": p.inside,
          ] as [String: Any]
        }
        let b = App.me.item?.button?.window?.frame
        r(
          [
            "pages": ([App.me.main!] + Array(Wall.shared.pages.values)).map(w), "active": NSApp.isActive,
            "jobs": Runner.shared.jobs.count, "bars": Screens.bars().map { [$0.minX, $0.minY, $0.width, $0.height] },
            "tray": b.map { Geo.out($0) } ?? NSNull(), "title": App.me.item?.button?.title ?? "",
            "menu": titles(App.me.item?.menu), "front": NSWorkspace.shared.frontmostApplication?.localizedName ?? "",
            "bar": titles(NSApp.mainMenu), "dock": titles(Bar.me.short()), "badge": NSApp.dockTile.badgeLabel ?? "",
            "regular": NSApp.activationPolicy() == .regular, "set": Bar.me.set.map { Geo.out($0.win.frame) } ?? NSNull(),
            "book": Bar.me.book.map { Geo.out($0.win.frame) } ?? NSNull(),
            "order": Self.order(),
            "alive": Self.seen.allObjects.map(\.role).sorted(),
          ] as [String: Any])
      case "pick", "bar", "dock":
        let k = o["op"] as? String
        var m = k == "bar" ? NSApp.mainMenu : k == "dock" ? Bar.me.short() : App.me.item?.menu
        var i: NSMenuItem?
        for t in s.split(separator: "/").map(String.init) {
          i = m?.items.first { $0.title.hasPrefix(t) }
          m = i?.submenu
        }
        // 灰着的不算；快捷键也一并报出来
        if let i, let a = i.action, i.isEnabled {
          NSApp.sendAction(a, to: i.target, from: i)
          r(i.title + (i.keyEquivalent.isEmpty ? "" : "　⌘" + i.keyEquivalent.uppercased()))
        } else {
          r("没有这一项：\(s)")
        }
      case "place": // 把哪扇窗挪到哪儿、多大：屏幕上的位置，从主屏左上角数起
        guard let p, let v = (try? JSONSerialization.jsonObject(with: Data(s.utf8))) as? [Double], v.count == 4 else {
          return r("没挪成")
        }
        p.win.setFrame(Geo.into(v[0], v[1], v[2], v[3]), display: true)
        r(p.win.backingScaleFactor)
      case "close":
        p?.win.performClose(nil)
        r(true)
      case "url":
        App.me.application(NSApp, open: [URL(string: s)!])
        r(true)
      case "quit":
        r(true)
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.2) { NSApp.terminate(nil) }
      default: r("不认识")
      }
    }
    func titles(_ m: NSMenu?) -> [String] {
      m?.items.map {
        ($0.state == .on ? "✓" : "") + $0.title
          + ($0.submenu == nil ? "" : "[" + titles($0.submenu).joined(separator: "|") + "]")
      } ?? []
    }
  }
#endif

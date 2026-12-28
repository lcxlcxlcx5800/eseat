// 试车用的一只手：真的去移鼠标、点、拖、敲键盘。坐标以主屏左上角为原点。
import AppKit
let a = CommandLine.arguments.dropFirst().map { $0 }, src = CGEventSource(stateID: .hidSystemState)
func at(_ i: Int) -> CGPoint { CGPoint(x: Double(a[i])!, y: Double(a[i + 1])!) }
func post(_ t: CGEventType, _ p: CGPoint, _ n: Int64 = 1) {
  let e = CGEvent(
    mouseEventSource: src, mouseType: t, mouseCursorPosition: p,
    mouseButton: t == .rightMouseDown || t == .rightMouseUp ? .right : .left)!
  e.setIntegerValueField(.mouseEventClickState, value: n)
  e.post(tap: .cghidEventTap)
}
func now() -> CGPoint { CGEvent(source: nil)!.location }
func go(_ p: CGPoint, _ t: CGEventType = .mouseMoved, _ ms: Double = 220) {
  let o = now(), n = max(1, Int(ms / 12))
  for i in 1...n {
    let k = Double(i) / Double(n), s = k * k * (3 - 2 * k)
    post(t, CGPoint(x: o.x + (p.x - o.x) * s, y: o.y + (p.y - o.y) * s))
    usleep(12000)
  }
}
func key(_ c: CGKeyCode, _ f: CGEventFlags) {
  for d in [true, false] {
    let e = CGEvent(keyboardEventSource: src, virtualKey: c, keyDown: d)!
    e.flags = f
    e.post(tap: .cghidEventTap)
    usleep(18000)
  }
}
// 按名字找界面上的东西：先列出来，再按下去
func ax(_ e: AXUIElement, _ k: String) -> AnyObject? {
  var v: AnyObject?
  return AXUIElementCopyAttributeValue(e, k as CFString, &v) == .success ? v : nil
}
func words(_ e: AXUIElement) -> String {
  ["AXTitle", "AXDescription", "AXValue", "AXIdentifier"].compactMap { ax(e, $0) as? String }.filter { !$0.isEmpty }
    .joined(separator: "|")
}
func spot(_ e: AXUIElement) -> CGRect {
  var p = CGPoint.zero, z = CGSize.zero
  if let v = ax(e, "AXPosition") { AXValueGetValue(v as! AXValue, .cgPoint, &p) }
  if let v = ax(e, "AXSize") { AXValueGetValue(v as! AXValue, .cgSize, &z) }
  return CGRect(origin: p, size: z)
}
func walk(_ e: AXUIElement, _ d: Int, _ f: (AXUIElement, Int) -> Bool) -> AXUIElement? {
  if f(e, d) { return e }
  if d > 14 { return nil }
  for k in ["AXChildren", "AXWindows", "AXMenuBar", "AXExtrasMenuBar"] where k == "AXChildren" || d == 0 {
    let v = ax(e, k)
    for c in (v as? [AXUIElement])
      ?? (v.map { CFGetTypeID($0) == AXUIElementGetTypeID() ? [$0 as! AXUIElement] : [] } ?? [])
    { if let r = walk(c, d + 1, f) { return r } }
  }
  return nil
}
func apps(_ n: String) -> [AXUIElement] {
  NSWorkspace.shared.runningApplications.filter {
    ($0.bundleIdentifier ?? $0.localizedName ?? "").localizedCaseInsensitiveContains(n)
  }.map { AXUIElementCreateApplication($0.processIdentifier) }
}
switch a[0] {
case "list": // list 应用 [最多几行]
  var n = 0
  for x in apps(a[1]) {
    _ = walk(x, 0) { e, d in
      let w = words(e), r = spot(e)
      if !w.isEmpty, n < (a.count > 2 ? Int(a[2])! : 120) {
        n += 1
        print(
          String(repeating: " ", count: d) + ((ax(e, "AXRole") as? String) ?? "?") + " "
            + w.prefix(90).replacingOccurrences(of: "\n", with: " ")
            + " \(Int(r.minX)),\(Int(r.minY)),\(Int(r.width)),\(Int(r.height))")
      }
      return false
    }
  }
case "press", "find": // press 应用 名字；名字前面加=，就要一字不差
  let hit = { (w: String) -> Bool in
    a[2].hasPrefix("=") ? w == a[2].dropFirst() : w.localizedCaseInsensitiveContains(a[2])
  }
  for x in apps(a[1]) {
    if let e = walk(x, 0, { e, _ in hit(words(e)) && spot(e).width > 0 }) {
      let r = spot(e)
      print(words(e), Int(r.midX), Int(r.midY))
      if a[0] == "press", AXUIElementPerformAction(e, kAXPressAction as CFString) != .success {
        post(.leftMouseDown, CGPoint(x: r.midX, y: r.midY))
        usleep(60000)
        post(.leftMouseUp, CGPoint(x: r.midX, y: r.midY))
      }
      exit(0)
    }
  }
  print("没找到")
  exit(1)
case "move": go(at(1))
case "click":
  go(at(1))
  usleep(60000)
  post(.leftMouseDown, at(1))
  usleep(50000)
  post(.leftMouseUp, at(1))
case "right":
  go(at(1))
  usleep(60000)
  post(.rightMouseDown, at(1))
  usleep(50000)
  post(.rightMouseUp, at(1))
case "drag":
  go(at(1))
  usleep(60000)
  post(.leftMouseDown, at(1))
  usleep(60000)
  go(at(3), .leftMouseDragged, 420)
  usleep(60000)
  post(.leftMouseUp, at(3))
case "down": // 按住不放，拖，再松开：中间可以停一停
  go(at(1))
  usleep(60000)
  post(.leftMouseDown, at(1))
case "pull": go(at(1), .leftMouseDragged, 300)
case "up": post(.leftMouseUp, at(1))
case "wheel":
  let e = CGEvent(
    scrollWheelEvent2Source: src, units: .pixel, wheelCount: 2, wheel1: Int32(a[2])!, wheel2: Int32(a[1])!, wheel3: 0)!
  e.post(tap: .cghidEventTap)
case "key":
  var f: CGEventFlags = []
  for m in a.dropFirst(2) {
    f.insert(["alt": .maskAlternate, "shift": .maskShift, "cmd": .maskCommand, "ctrl": .maskControl][m]!)
  }
  key(CGKeyCode(a[1])!, f)
case "type":
  for ch in a[1] {
    let u = Array(String(ch).utf16)
    for d in [true, false] {
      let e = CGEvent(keyboardEventSource: src, virtualKey: 0, keyDown: d)!
      e.keyboardSetUnicodeString(stringLength: u.count, unicodeString: u)
      e.flags = [] // 刚按过⌘W的话，系统还记着⌘，字就写不进去
      e.post(tap: .cghidEventTap)
      usleep(12000)
    }
  }
case "where": print(now().x, now().y)
default: print("?")
}
usleep(30000)

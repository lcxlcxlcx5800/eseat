// 整张桌面：每块屏幕一扇，垫在壁纸上面、图标下面。被窗口盖住多少，就少画多少。
import AppKit
import IOKit.ps

@MainActor final class Wall: NSObject {
  static let shared = Wall()
  var pages: [Int: Page] = [:]
  var on = false, every = false, id: Int? // 画在哪块屏幕；没指定就是主屏
  private var timer: Timer?, said: [Int: String] = [:], over: Int?
  func set(_ on: Bool, every: Bool, id: Int?) {
    self.on = on
    self.every = every
    self.id = id
    layout()
    timer?.invalidate()
    timer =
      on
      ? .scheduledTimer(timeInterval: 1.2, target: self, selector: #selector(look), userInfo: nil, repeats: true) : nil
  }
  // 接上、拔掉显示器，换分辨率，都重排一遍
  func layout() {
    let want = on ? (every ? NSScreen.screens : Screens.by(id).map { [$0] } ?? []) : []
    for (id, p) in pages where !want.contains(where: { Screens.id($0) == id }) {
      Runner.shared.drop(p)
      pages[id] = nil
      said[id] = nil
      NSAnimationContext.runAnimationGroup({ // 慢慢隐下去，露出原来的壁纸
        $0.duration = 0.6
        p.win.animator().alphaValue = 0
      }) {
        p.win.orderOut(nil)
        p.web.stopLoading()
        p.win.contentView = nil
      }
    }
    for s in want {
      let id = Screens.id(s)
      if let p = pages[id] {
        if p.win.frame != s.frame { p.win.setFrame(s.frame, display: true) }
      } else {
        let p = Page(role: "wall", frame: s.frame)
        pages[id] = p
        p.win.setFrame(s.frame, display: true)
        p.win.orderFrontRegardless()
      }
    }
  }
  static var power: String {
    if ProcessInfo.processInfo.isLowPowerModeEnabled { return "low" }
    guard let i = IOPSCopyPowerSourcesInfo()?.takeRetainedValue(),
      let t = IOPSGetProvidingPowerSourceType(i)?.takeUnretainedValue() as String?
    else { return "ac" }
    return t == kIOPSBatteryPowerValue ? "battery" : "ac"
  }
  // 桌面露出来多少：把屏幕分成小格，数没被窗口盖住的
  @objc private func look() {
    guard on,
      let L = CGWindowListCopyWindowInfo([.optionOnScreenOnly, .excludeDesktopElements], kCGNullWindowID)
        as? [[String: Any]]
    else { return }
    let R: [CGRect] = L.compactMap { w in
      guard (w[kCGWindowLayer as String] as? Int) == 0, (w[kCGWindowAlpha as String] as? Double ?? 1) > 0.85,
        let b = w[kCGWindowBounds as String] as? NSDictionary
      else { return nil }
      return CGRect(dictionaryRepresentation: b)
    }
    let pow = Self.power
    for (id, p) in pages {
      guard let s = Screens.by(id) else { continue }
      let f = s.frame, o = CGPoint(x: f.minX, y: Geo.top - f.maxY), X = 24, Y = 16
      var n = 0, x0 = X, y0 = Y, x1 = -1, y1 = -1
      for y in 0..<Y {
        for x in 0..<X {
          let q = CGPoint(
            x: o.x + (CGFloat(x) + 0.5) * f.width / CGFloat(X), y: o.y + (CGFloat(y) + 0.5) * f.height / CGFloat(Y))
          if !R.contains(where: { $0.contains(q) }) {
            n += 1
            x0 = min(x0, x)
            x1 = max(x1, x)
            y0 = min(y0, y)
            y1 = max(y1, y)
          }
        }
      }
      let open = Double(n) / Double(X * Y), k = "\(Int(open * 20))\(pow)\(x0),\(y0),\(x1),\(y1)"
      if said[id] == k { continue }
      said[id] = k
      p.send(
        "cover",
        [
          [
            "open": open, "power": pow,
            "box": n == 0
              ? [0, 0, 0, 0]
              : [
                Double(x0) / Double(X), Double(y0) / Double(Y), Double(x1 + 1 - x0) / Double(X),
                Double(y1 + 1 - y0) / Double(Y),
              ],
          ]
        ])
    }
  }
  // 鼠标停在露出来的桌面上，窗外照样起雾显字
  func mouse(_ p: NSPoint) {
    guard on, !pages.isEmpty else { return }
    var hit: Int?
    for (id, g) in pages where NSMouseInRect(p, g.win.frame, false) {
      let n = NSWindow.windowNumber(at: p, belowWindowWithWindowNumber: 0)
      if let w = (CGWindowListCopyWindowInfo([.optionIncludingWindow], CGWindowID(n)) as? [[String: Any]])?.first,
        let l = w[kCGWindowLayer as String] as? Int, l <= Int(CGWindowLevelForKey(.desktopIconWindow)) + 1
      {
        hit = id
      }
    }
    if let o = over, o != hit { pages[o]?.send("mouse", [nil, nil]) }
    over = hit
    if let h = hit, let g = pages[h] { g.send("mouse", [p.x - g.win.frame.minX, g.win.frame.maxY - p.y]) }
  }
}

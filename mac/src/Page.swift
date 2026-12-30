// 一扇窗和里面的网页：无边框、透明，不抢走你正在用的那个应用的焦点。
import AppKit
import WebKit

let HOST = "eseat-app://localhost/"

// 页面文件都在应用包里，用自己的协议读出来，不开端口
@MainActor final class Assets: NSObject, WKURLSchemeHandler {
  static let root = Bundle.main.resourceURL!.appendingPathComponent("web").standardizedFileURL
  static let type = [
    "html": "text/html; charset=utf-8", "js": "text/javascript; charset=utf-8", "webp": "image/webp",
    "woff2": "font/woff2", "png": "image/png", "txt": "text/plain; charset=utf-8", "svg": "image/svg+xml",
  ]
  func webView(_ v: WKWebView, start t: WKURLSchemeTask) {
    let u = t.request.url!, p = u.path.isEmpty || u.path == "/" ? "/index.html" : u.path
    let f = Self.root.appendingPathComponent(p).standardizedFileURL
    guard f.path.hasPrefix(Self.root.path), let d = try? Data(contentsOf: f) else {
      t.didReceive(HTTPURLResponse(url: u, statusCode: 404, httpVersion: "HTTP/1.1", headerFields: nil)!)
      t.didFinish()
      return
    }
    t.didReceive(
      HTTPURLResponse(
        url: u, statusCode: 200, httpVersion: "HTTP/1.1",
        headerFields: [
          "Content-Type": Self.type[f.pathExtension] ?? "application/octet-stream", "Content-Length": "\(d.count)",
          "Cache-Control": "no-store", "Access-Control-Allow-Origin": "*",
          // 只许读应用包里的东西：说了不联网，就让它想联也联不上
          "Content-Security-Policy": "default-src eseat-app: data: blob: 'unsafe-inline'",
        ])!)
    t.didReceive(d)
    t.didFinish()
  }
  func webView(_ v: WKWebView, stop t: WKURLSchemeTask) {}
}

final class Glass: WKWebView {
  override func acceptsFirstMouse(for e: NSEvent?) -> Bool { true } // 别的应用在前面时，第一下就算数
  override var mouseDownCanMoveWindow: Bool { false }
  var greedy = true // 点一下就要键盘。名签形式下不要：点流苏、点签都不该打断你正在别处打的字
  override var needsPanelToBecomeKey: Bool { greedy }
  var edge = 0.0 // 车窗四周那圈光：捏住它，窗就跟着走
  func rim(_ e: NSEvent) -> Bool {
    edge > 0 && !bounds.insetBy(dx: edge, dy: edge).contains(convert(e.locationInWindow, from: nil))
  }
}

final class Panel: NSPanel {
  override var canBecomeKey: Bool { true }
  override var canBecomeMain: Bool { false }
  override func performClose(_ s: Any?) { App.me.main.send("shut", []) } // ⌘W：车窗收起来，⌥⇧E再叫出来
  override func constrainFrameRect(_ r: NSRect, to s: NSScreen?) -> NSRect { r } // 可以贴到屏幕最上沿，垫在菜单栏后面
}

// 屏幕坐标：页面里以主屏左上角为原点，和AppKit上下相反
@MainActor enum Geo {
  static var top: CGFloat { NSScreen.screens.first?.frame.maxY ?? 0 }
  static func out(_ r: NSRect) -> [String: Double] {
    ["x": r.minX, "y": top - r.maxY, "width": r.width, "height": r.height]
  }
  static func into(_ x: Double, _ y: Double, _ w: Double, _ h: Double) -> NSRect {
    NSRect(x: x, y: Double(top) - y - h, width: w, height: h)
  }
}

@MainActor
final class Page: NSObject, WKScriptMessageHandlerWithReply, WKNavigationDelegate, WKUIDelegate, NSWindowDelegate {
  let role: String
  let win: NSWindow
  let web: Glass
  var hot: [NSRect]? // 只有这几块接鼠标，别处点下去落到后面的应用上；nil是整块都接
  var inside = false
  var top = true
  var hung = false // 挂在屏幕顶上的形式
  var drag: (NSPoint, NSPoint)?
  var press: (NSPoint, NSPoint)? // 按下去那一刻，鼠标和窗各在哪儿
  var rimmed = false // 是捏着窗边拖的
  var ready = false
  var queue: [() -> Void] = []

  init(role: String, frame: NSRect) {
    self.role = role
    let c = WKWebViewConfiguration(), u = WKUserContentController()
    c.userContentController = u // 要在开窗之前放好：macOS 15里，晚了就成了另外一份，页面收不到
    c.setURLSchemeHandler(Assets(), forURLScheme: "eseat-app")
    c.preferences.isElementFullscreenEnabled = false
    c.mediaTypesRequiringUserActionForPlayback = []
    c.suppressesIncrementalRendering = false
    if Press.roles.contains(role), #available(macOS 14.0, *) { // 从来不上屏幕的网页，系统会叫它睡着，画就印到一半
      c.preferences.inactiveSchedulingPolicy = .none
    }
    web = Glass(frame: NSRect(origin: .zero, size: frame.size), configuration: c)
    if Press.roles.contains(role) { // 看不见，也不进窗口列表
      win = NSWindow(contentRect: frame, styleMask: [.borderless], backing: .buffered, defer: true)
    } else if role == "wall" {
      win = NSWindow(contentRect: frame, styleMask: [.borderless], backing: .buffered, defer: false)
      win.level = NSWindow.Level(rawValue: Int(CGWindowLevelForKey(.desktopWindow)) + 1) // 壁纸上面，桌面图标下面
      win.collectionBehavior = [.canJoinAllSpaces, .stationary, .ignoresCycle, .fullScreenNone]
      win.ignoresMouseEvents = true
    } else if role == "set" { // 设置：一扇普普通通的窗
      win = NSWindow(
        contentRect: frame, styleMask: [.titled, .closable, .fullSizeContentView], backing: .buffered, defer: true)
      win.title = "E席"
      win.titleVisibility = .hidden
      win.titlebarAppearsTransparent = true
      win.collectionBehavior = [.moveToActiveSpace, .fullScreenAuxiliary]
    } else if role == "book" { // 票夹：和别的应用的窗口一样，能拉大，会被别的窗盖住
      win = NSWindow(
        contentRect: frame, styleMask: [.titled, .closable, .miniaturizable, .resizable, .fullSizeContentView],
        backing: .buffered, defer: true)
      win.title = "票夹"
      win.titleVisibility = .hidden
      win.titlebarAppearsTransparent = true
      win.minSize = NSSize(width: 480, height: 420)
      win.collectionBehavior = [.moveToActiveSpace, .fullScreenPrimary]
    } else {
      win = Panel(contentRect: frame, styleMask: [.borderless, .nonactivatingPanel], backing: .buffered, defer: false)
      (win as! NSPanel).becomesKeyOnlyIfNeeded = true
      (win as! NSPanel).hidesOnDeactivate = false
    }
    super.init()
    win.isReleasedWhenClosed = false
    win.isOpaque = plain
    win.backgroundColor = !plain ? .clear : NSColor(name: nil) { [role] in
      let dark = $0.bestMatch(from: [.aqua, .darkAqua]) == .darkAqua
      return role == "book"
        ? dark ? NSColor(red: 0.086, green: 0.106, blue: 0.149, alpha: 1) : NSColor(red: 0.87, green: 0.835, blue: 0.77, alpha: 1)
        : dark ? NSColor(red: 0.055, green: 0.09, blue: 0.18, alpha: 1) : NSColor(red: 0.95, green: 0.915, blue: 0.83, alpha: 1)
    }
    #if DRIVE // 有的虚拟机不把网页画到屏幕上，窗口全透明，点击就漏过去了；垫一层几乎看不见的底
      Drive.seen.add(self)
      if ProcessInfo.processInfo.environment["ESEAT_BLANK"] == "1" {
        win.backgroundColor = NSColor(white: 0, alpha: 0.03)
      }
    #endif
    win.hasShadow = plain
    win.animationBehavior = .none
    win.canHide = plain // 别的应用叫“隐藏其他”，桌面上的画和顶上的签不跟着没了
    win.delegate = self
    win.contentView = web
    web.autoresizingMask = [.width, .height]
    web.setValue(false, forKey: "drawsBackground")
    web.navigationDelegate = self
    web.uiDelegate = self
    u.addScriptMessageHandler(self, contentWorld: .page, name: "eseat")
    #if DRIVE // 页面里出的错，记到日志里
      let tell = "webkit.messageHandlers.eseat.postMessage({ op: 'log', a: ['页面出错 ' + "
      u.addUserScript(
        WKUserScript(
          source: "addEventListener('error', (e) => \(tell)e.message + ' ' + e.filename + ':' + e.lineno] }));"
            + "addEventListener('unhandledrejection', (e) => \(tell)(e.reason?.stack || e.reason)] }));",
          injectionTime: .atDocumentStart, forMainFrameOnly: true))
    #endif
    if let s = try? String(contentsOf: Bundle.main.resourceURL!.appendingPathComponent("shim.js"), encoding: .utf8) {
      u.addUserScript(WKUserScript(source: s, injectionTime: .atDocumentStart, forMainFrameOnly: true))
    }
    style()
    load()
  }
  func load() {
    ready = false
    let file = ["set": "set.html", "book": "book.html", "dark": "dark.html"][role]
    var q = role == "main" || file != nil ? "" : "?role=" + role
    if let e = Env.extra { q += (q.isEmpty ? "?" : "&") + e }
    web.load(URLRequest(url: URL(string: HOST + (file ?? "index.html") + q)!))
  }
  // 这一扇不要了。传话的那根线把网页和这个对象牵在一起，不先摘掉，两边都走不了，网页那个进程就一直占着内存
  func quit() {
    Runner.shared.drop(self)
    web.stopLoading()
    let u = web.configuration.userContentController
    u.removeAllScriptMessageHandlers()
    u.removeAllUserScripts()
    web.navigationDelegate = nil
    web.uiDelegate = nil
    queue = []
    win.delegate = nil
    win.contentView = nil
    win.close()
  }
  // 画画的归系统里另一个进程。显卡挂过一回，它就坏在里头了：还活着，可谁去要都是断的，再也画不出东西。
  // 收掉它，系统马上另起一个，窗外的画、平铺的画布各自会重画。隔得太近的不理，别来回收
  private static var revived = Date.distantPast
  func revive() -> Bool {
    let k = "_gpuProcessIdentifier"
    guard Date().timeIntervalSince(Page.revived) > 30, web.responds(to: NSSelectorFromString(k)),
      let p = (web.value(forKey: k) as? NSNumber)?.int32Value, p > 1
    else { return false }
    Page.revived = Date()
    return Darwin.kill(p, SIGKILL) == 0
  }
  // 层级和跨桌面的规矩
  func style(spaces: Bool = true, full: Bool = false) {
    guard role == "main" else { return }
    hung = full
    win.canHide = !full
    web.greedy = !full
    win.level = full ? NSWindow.Level(rawValue: 21) : top && ahead == nil ? .floating : .normal // 名签：高过程序坞和全屏应用，低于菜单栏
    var b: NSWindow.CollectionBehavior = [.ignoresCycle, full ? .fullScreenAuxiliary : .fullScreenNone]
    if spaces { b.insert(.canJoinAllSpaces) } else { b.insert(.managed) }
    if full { b.insert(.stationary) }
    win.collectionBehavior = b
    under()
  }
  // 设置、票夹是两扇平常的窗，排在一层，点到谁谁在前。用着它们的时候，车窗让到后面；关了、去了别处，再回到最前
  var plain: Bool { role == "set" || role == "book" }
  private weak var ahead: NSWindow? // 让着哪一扇
  func yield(to w: NSWindow?) {
    guard role == "main", ahead != nil || w != nil else { return }
    ahead = w
    guard !hung, top else { return }
    win.level = w != nil ? .normal : .floating
    under()
  }
  // 一换层级，系统就把它摆到那一层的最前头，所以得再排一回。另一扇紧挨在后面的话，也让到它后面去，别夹在当中
  func under() {
    guard !hung, win.isVisible, let w = ahead else { return }
    var low = w.windowNumber
    for n in (NSWindow.windowNumbers(options: .allApplications) ?? []).map(\.intValue).drop(while: { $0 != low }) where n != win.windowNumber {
      guard Bar.me.plain.contains(n) else { break }
      low = n
    }
    win.order(.below, relativeTo: low)
  }
  func windowDidBecomeKey(_ n: Notification) { if plain { App.me.main.yield(to: win) } }
  func windowDidResignKey(_ n: Notification) { // 从设置点到票夹，当中有一下谁都不是，等这一下过去再看
    if plain { DispatchQueue.main.async { App.me.main.yield(to: Bar.me.using) } }
  }
  // ── 往页面里送消息 ──
  func send(_ fn: String, _ a: [Any?]) {
    let go = { [weak self] in
      guard let self else { return }
      self.web.callAsyncJavaScript(
        "window.__eseat && window.__eseat[f](...a)", arguments: ["f": fn, "a": a.map { $0 ?? NSNull() }], in: nil,
        in: .page
      ) { _ in }
    }
    ready ? go() : queue.append(go)
  }
  func webView(_ v: WKWebView, didFinish n: WKNavigation!) {
    ready = true
    queue.forEach { $0() }
    queue = []
  }
  func webViewWebContentProcessDidTerminate(_ v: WKWebView) {
    Runner.shared.drop(self)
    DispatchQueue.main.asyncAfter(deadline: .now() + 1) { self.load() }
  }
  func webView(
    _ v: WKWebView, decidePolicyFor n: WKNavigationAction,
    decisionHandler d: @escaping (WKNavigationActionPolicy) -> Void
  ) {
    guard let u = n.request.url else { return d(.cancel) }
    if u.scheme == "eseat-app" { return d(.allow) }
    if u.scheme == "https", n.navigationType == .linkActivated { NSWorkspace.shared.open(u) }
    d(.cancel)
  }
  func webView(
    _ v: WKWebView, createWebViewWith c: WKWebViewConfiguration, for n: WKNavigationAction,
    windowFeatures w: WKWindowFeatures
  ) -> WKWebView? {
    if let u = n.request.url, u.scheme == "https" { NSWorkspace.shared.open(u) }
    return nil
  }
  // ── 页面叫我做事 ──
  func userContentController(
    _ c: WKUserContentController, didReceive m: WKScriptMessage, replyHandler r: @escaping (Any?, String?) -> Void
  ) {
    guard m.frameInfo.isMainFrame, m.frameInfo.securityOrigin.protocol == "eseat-app", let b = m.body as? [String: Any],
      let op = b["op"] as? String
    else { return r(nil, "EINVAL: 看不懂") }
    App.me.call(self, op, b["a"] as? [Any] ?? [], r)
  }
  // ── 鼠标 ──这扇窗多半不是当前窗口，系统不会把鼠标移动告诉它，得自己看着。
  // 按着的时候系统自己会送，再补一份，拖到一半就会乱跳
  func mouse(_ p: NSPoint) {
    guard win.isVisible, role == "main", drag == nil, NSEvent.pressedMouseButtons == 0 else { return }
    let f = win.frame, x = p.x - f.minX, y = f.maxY - p.y
    var on = NSMouseInRect(p, f, false)
    if let h = hot {
      on = on && h.contains { $0.contains(NSPoint(x: x, y: y)) }
      if win.ignoresMouseEvents == on { win.ignoresMouseEvents = !on }
    } else if win.ignoresMouseEvents {
      win.ignoresMouseEvents = false
    }
    if on { inside = true; point(x, y, p) } else if inside { inside = false; send("mouse", [nil, nil]) }
  }
  // 窗口里的位置，和屏幕上的位置，都告诉它。屏幕上的从这块屏的左上角数起，和网页自己收到的一样
  func point(_ x: CGFloat, _ y: CGFloat, _ p: NSPoint) {
    send("mouse", [x, y, p.x, (win.screen?.frame.maxY ?? Geo.top) - p.y])
  }
  // 菜单开着的时候，右键抬起的那一下被菜单收走了。网页会一直以为右键还按着，下一次按下就不算数。补给它
  func release() {
    if let e = NSEvent.mouseEvent(
      with: .rightMouseUp, location: win.mouseLocationOutsideOfEventStream, modifierFlags: [],
      timestamp: ProcessInfo.processInfo.systemUptime, windowNumber: win.windowNumber, context: nil, eventNumber: 0,
      clickCount: 1, pressure: 0)
    {
      web.rightMouseUp(with: e)
    }
  }
  func windowWillClose(_ n: Notification) { if role == "set" || role == "book" { Bar.me.closed(self) } }
  private var settled: Timer?
  func windowDidMove(_ n: Notification) { // 停下来以后记住位置
    guard role == "main", !hung else { return }
    settled?.invalidate()
    settled = .scheduledTimer(
      timeInterval: 0.6, target: self, selector: #selector(rested), userInfo: nil, repeats: false)
  }
  @objc private func rested() { send("dropped", []) }
  // 抓着玻璃拖，由页面来叫：它先认出这不是点一下。从按下去的地方算起，开头那几步不会丢
  func grab() {
    guard NSEvent.pressedMouseButtons & 1 == 1 else { return }
    drag = press ?? (NSEvent.mouseLocation, win.frame.origin)
    rimmed = false
    haul()
  }
  func haul(_ at: NSPoint? = nil) {
    guard let (m, o) = drag, at != nil || !rimmed else { return }
    let p = at ?? NSEvent.mouseLocation
    win.setFrameOrigin(NSPoint(x: o.x + p.x - m.x, y: o.y + p.y - m.y))
    if at == nil, NSEvent.pressedMouseButtons & 1 == 0 { drag = nil }
  }
}

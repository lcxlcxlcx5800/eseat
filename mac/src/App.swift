// E席：把页面摆到Mac该在的地方。画面、会话、交互都在网页里，这里只管窗口、菜单栏、快捷键和读写。
import AppKit
import Carbon.HIToolbox
import ServiceManagement
import UserNotifications
import WebKit
import WidgetKit

// 试的时候可以换一个家目录，免得动到真的记录
enum Env {
  static let home = ProcessInfo.processInfo.environment["ESEAT_HOME"] ?? NSHomeDirectory()
  static let extra = ProcessInfo.processInfo.environment["ESEAT_QUERY"]
}

@MainActor final class App: NSObject, NSApplicationDelegate, NSMenuDelegate, UNUserNotificationCenterDelegate {
  static let me = App()
  var main: Page!
  var item: NSStatusItem?
  var picks: [Int: (Page, String)] = [:]
  var npick = 0
  var keys: [UInt32: (EventHotKeyRef, Page, String)] = [:]
  var tick: Timer?, last = NSPoint.zero, moved = Date.distantPast, ears: [Any] = []
  var asked = false
  var before: NSRunningApplication? // 它到前面来之前，你在用的那个应用
  var early: [URL] = []
  var term: DispatchSourceSignal?

  func applicationDidFinishLaunching(_ n: Notification) {
    if moveIn() { return NSApp.terminate(nil) }
    Bar.me.start()
    UNUserNotificationCenter.current().delegate = self
    let s = NSScreen.screens.first?.visibleFrame ?? NSRect(x: 0, y: 0, width: 1440, height: 900)
    main = Page(role: "main", frame: NSRect(x: s.maxX - 712, y: s.minY, width: 712, height: 414))
    main.win.orderFrontRegardless()
    if !early.isEmpty { application(NSApp, open: early); early = [] }
    hotkeys()
    let c = NotificationCenter.default, w = NSWorkspace.shared.notificationCenter
    c.addObserver(
      self, selector: #selector(screens), name: NSApplication.didChangeScreenParametersNotification, object: nil)
    w.addObserver(self, selector: #selector(screens), name: NSWorkspace.activeSpaceDidChangeNotification, object: nil)
    before = NSWorkspace.shared.frontmostApplication
    w.addObserver(self, selector: #selector(turned(_:)), name: NSWorkspace.didActivateApplicationNotification, object: nil)
    let kinds: NSEvent.EventTypeMask = [.mouseMoved, .leftMouseDragged, .leftMouseUp, .scrollWheel]
    ears = [
      NSEvent.addGlobalMonitorForEvents(matching: kinds) { [weak self] _ in self?.stir() } as Any,
      NSEvent.addLocalMonitorForEvents(matching: kinds) { [weak self] e in
        self?.stir()
        return e
      } as Any,
      NSEvent.addLocalMonitorForEvents(matching: [.leftMouseDown, .leftMouseDragged, .leftMouseUp]) { [weak self] e in
        self.map { $0.pull(e) } ?? e
      } as Any,
    ]
    stir()
    // 命令行里叫它停，也好好收拾完再走
    signal(SIGTERM, SIG_IGN)
    term = DispatchSource.makeSignalSource(signal: SIGTERM, queue: .main)
    term?.setEventHandler { NSApp.terminate(nil) }
    term?.resume()
    #if DRIVE
      Drive.start()
    #endif
  }
  // 从安装盘或者下载文件夹里直接打开，系统会把它挪到一个临时的地方跑，登录时打开和小组件都不管用。问一声，替你放进“应用程序”
  private func moveIn() -> Bool {
    let p = Bundle.main.bundlePath, m = FileManager.default
    guard p.contains("/AppTranslocation/") || p.hasPrefix("/Volumes/") || p.hasPrefix(NSHomeDirectory() + "/Downloads/")
    else { return false }
    let a = NSAlert()
    a.messageText = "把E席放进“应用程序”？"
    a.informativeText = "在这里直接打开，登录时自动打开和小组件都用不了。"
    a.addButton(withTitle: "放进去，再打开")
    a.addButton(withTitle: "先这样")
    NSApp.activate(ignoringOtherApps: true)
    guard a.runModal() == .alertFirstButtonReturn else { return false }
    let all = m.isWritableFile(atPath: "/Applications") ? "/Applications" : NSHomeDirectory() + "/Applications",
      to = all + "/E席.app"
    try? m.createDirectory(atPath: all, withIntermediateDirectories: true)
    // 先抄好再换上；同一个应用不许开两份，所以等这一份退了，才开新的那一份
    let q = Process()
    q.executableURL = URL(fileURLWithPath: "/bin/sh")
    q.arguments = [
      "-c",
      "ditto --noqtn \"$1\" \"$2.new\" && rm -rf \"$2\" && mv \"$2.new\" \"$2\" || exit 1; while kill -0 $3 2>/dev/null; do sleep 0.1; done; open \"$2\"",
      "_", p, to, "\(getpid())",
    ]
    return (try? q.run()) != nil
  }
  @objc private func turned(_ n: Notification) {
    guard let a = n.userInfo?[NSWorkspace.applicationUserInfoKey] as? NSRunningApplication, a != .current else { return }
    before = a
    main.yield(to: Bar.me.using)
  }
  // 名签、桌面这两种放法，它自己没有窗口要用。从程序坞点出立轴，写完收起来，就回到刚才那个应用
  private func handBack() {
    guard NSApp.isActive, main.hung, Bar.me.set == nil, Bar.me.book == nil, let a = before, a != .current, !a.isTerminated else { return }
    if #available(macOS 14, *) {
      NSApp.yieldActivation(to: a)
      a.activate(from: .current)
    } else {
      a.activate(options: [.activateIgnoringOtherApps])
    }
  }
  // 把键盘还给刚才那个应用：撤下来再摆回去，中间不隔一帧
  private func unkey(_ g: Page) {
    if g.win.isKeyWindow { g.win.orderOut(nil); g.win.orderFrontRegardless() }
    if g.role == "main" { handBack() }
  }
  // 换了显示器、换了桌面，或者哪个应用进出全屏：菜单栏在不在、多高，都再量一遍
  @objc private func screens() {
    Wall.shared.layout()
    main.send("screens", [])
    DispatchQueue.main.asyncAfter(deadline: .now() + 0.9) { self.main.send("screens", []) } // 全屏的动画要走一会儿
  }
  // 捏住窗边那圈光拖着走，不要键盘。位置用事件自己带的，应用忙的时候也不会丢掉开头那一截
  private func pull(_ e: NSEvent) -> NSEvent? {
    guard let g = main, e.window === g.win, let c = e.cgEvent?.location else { return e }
    let p = NSPoint(x: c.x, y: Geo.top - c.y)
    if e.type == .leftMouseDown {
      // 和别的应用一样，点了车窗，屏幕左上角就换成它。名签不算：那是顺手看一眼，不该打断你
      if !g.hung, Bar.me.dock, !NSApp.isActive { NSApp.activate(ignoringOtherApps: true) }
      g.press = (p, g.win.frame.origin)
      guard g.web.rim(e) else {
        // 应用本来就在前面（刚合上票夹、关了设置）：系统不把键盘交给这扇窗，拿起一张票，按空格、Esc都没反应
        if !g.hung, NSApp.isActive, !g.win.isKeyWindow { g.win.makeKey() }
        return e
      }
      g.drag = (p, g.win.frame.origin)
      g.rimmed = true
      return nil
    }
    guard g.drag != nil, g.rimmed else { return e }
    g.haul(p)
    if e.type == .leftMouseUp { g.drag = nil }
    return nil
  }
  // 鼠标动了才看着它；停下来、又不在自己的窗上，就不看了，平时一次也不醒
  private func stir() {
    moved = Date()
    if main.drag != nil { main.haul() }
    if tick == nil {
      tick = .scheduledTimer(
        timeInterval: 1 / 40, target: self, selector: #selector(watch), userInfo: nil, repeats: true)
    }
  }
  @objc private func watch() {
    let p = NSEvent.mouseLocation
    if p != last {
      last = p
      moved = Date()
    } else if -moved.timeIntervalSinceNow > 0.5 {
      if !main.inside && main.drag == nil { tick?.invalidate(); tick = nil }
      return
    }
    if main.drag != nil { return main.haul() }
    if NSEvent.pressedMouseButtons != 0 { return } // 按着的时候，系统自己会把移动送过去
    main.mouse(p)
    Wall.shared.mouse(p)
  }
  func applicationWillTerminate(_ n: Notification) {
    guard main != nil else { return }
    Runner.shared.stop()
    // 关掉以后，小组件换成一张“车窗关着”
    let d = URL(fileURLWithPath: Files.full("~/Library/Application Support/eseat/widget"))
    if let off = try? Data(contentsOf: d.appendingPathComponent("off.json")) {
      try? off.write(to: d.appendingPathComponent("now.json"), options: .atomic)
      WidgetCenter.shared.reloadAllTimelines()
    }
  }
  func applicationShouldHandleReopen(_ s: NSApplication, hasVisibleWindows v: Bool) -> Bool {
    guard let main else { return false }
    main.win.orderFrontRegardless()
    if !main.hung { main.win.makeKey() }
    main.send("reopen", [])
    return false
  }
  // 切到它的时候，车窗接着键盘，直接打字就能写
  func applicationDidBecomeActive(_ n: Notification) {
    if let main, !main.hung, main.win.isVisible, NSApp.keyWindow == nil { main.win.makeKey() }
  }
  func applicationDockMenu(_ s: NSApplication) -> NSMenu? { Bar.me.short() }
  // eseat://session/会话号 跳到那个会话；eseat://shade/down、up、toggle 落帘收帘，快捷指令里也能用
  func application(_ a: NSApplication, open u: [URL]) {
    guard let main else { return early += u } // 是这条链接把它叫起来的，等窗开好了再办
    for x in u where x.scheme == "eseat" {
      main.send("open", [x.host ?? "", x.path.hasPrefix("/") ? String(x.path.dropFirst()) : x.path])
    }
  }
  // ── 页面叫我做的事 ──
  func call(_ g: Page, _ op: String, _ a: [Any], _ r: @escaping (Any?, String?) -> Void) {
    let d = a.first as? [String: Any] ?? [:], s = a.first as? String ?? ""
    let num = { (v: Any?) -> Double? in (v as? NSNumber)?.doubleValue }
    switch op {
    case "win.get":
      var o: [String: Any] = Geo.out(g.win.frame)
      o["top"] = g.top
      r(o, nil)
    case "win.set":
      let f = Geo.out(g.win.frame), w = num(d["width"]) ?? f["width"]!, h = num(d["height"]) ?? f["height"]!
      let z = Geo.into(num(d["x"]) ?? f["x"]!, num(d["y"]) ?? f["y"]!, w, h)
      if g.role == "main", z != g.win.frame { g.win.setFrame(z, display: true) }
      r(nil, nil)
    case "win.top":
      g.top = a.first as? Bool ?? true
      if !g.hung { g.style() }
      r(nil, nil)
    case "win.spaces":
      g.style(spaces: a.first as? Bool ?? true, full: a.count > 1 ? a[1] as? Bool ?? false : false)
      r(nil, nil)
    case "win.show":
      g.win.orderFrontRegardless()
      if a.first as? Bool == true { g.win.makeKey(); g.web.window?.makeFirstResponder(g.web) } else { g.under() }
      r(nil, nil)
    case "win.hide":
      g.win.orderOut(nil)
      r(nil, nil)
    case "win.key":
      g.win.makeKey()
      g.win.makeFirstResponder(g.web)
      r(nil, nil)
    case "win.unkey":
      unkey(g)
      r(nil, nil)
    case "win.drag":
      g.grab()
      r(nil, nil)
    case "win.grip":
      g.web.edge = num(a.first) ?? 0
      r(nil, nil)
    case "win.hot":
      g.hot = (a.first as? [[Any]])?.map { q in
        let v = q.compactMap { num($0) }
        return v.count == 4 ? NSRect(x: v[0], y: v[1], width: v[2], height: v[3]) : .zero
      }
      if g.hot == nil { g.win.ignoresMouseEvents = false }
      g.mouse(NSEvent.mouseLocation)
      r(nil, nil)
    case "screen.all": r(Screens.all(), nil)
    case "screen.cursor":
      let p = NSEvent.mouseLocation
      r(["x": p.x, "y": Geo.top - p.y], nil)
    case "os":
      r(
        [
          "home": Env.home, "version": ProcessInfo.processInfo.operatingSystemVersionString,
          "app": Bundle.main.infoDictionary?["CFBundleShortVersionString"] as? String ?? "",
        ], nil)
    case "fs":
      let b = Array(a.dropFirst())
      DispatchQueue.global(qos: .utility).async {
        do { let v = try Files.call(s, b); DispatchQueue.main.async { r(v, nil) } } catch {
          let e = error as NSError,
            m = e.domain == NSCocoaErrorDomain && [4, 260].contains(e.code) ? "ENOENT: 没有这个文件" : e.localizedDescription
          DispatchQueue.main.async { r(nil, m) }
        }
      }
    case "proc.spawn":
      let o = a.count > 3 ? a[3] as? [String: Any] ?? [:] : [:]
      do {
        r(
          try Runner.shared.spawn(
            g, s, a[1] as? String ?? "", (a[2] as? [Any])?.map { "\($0)" } ?? [], o["env"] as? [String: String] ?? [:],
            o["cwd"] as? String), nil)
      } catch { r(nil, "ENOENT: \(error.localizedDescription)") }
    case "proc.write":
      Runner.shared.write(s, a.count > 1 ? a[1] as? String ?? "" : "")
      r(nil, nil)
    case "proc.end":
      Runner.shared.end(s)
      r(nil, nil)
    case "proc.kill":
      Runner.shared.kill(s, a.count > 1 ? a[1] as? String ?? "" : "")
      r(nil, nil)
    case "reveal":
      NSWorkspace.shared.activateFileViewerSelecting([URL(fileURLWithPath: Files.full(s))])
      r(nil, nil)
    case "tray":
      if g.role == "main" { tray(g, d) }
      r(true, nil)
    case "tray.off":
      if let i = item { NSStatusBar.system.removeStatusItem(i); item = nil }
      r(nil, nil)
    case "menu":
      let m = build(g, a.first as? [[String: Any]] ?? []), had = g.win.isKeyWindow
      m.popUp(positioning: nil, at: NSEvent.mouseLocation, in: nil)
      g.release()
      // 出菜单的时候，系统把键盘也交了过来。本来没要的，菜单收了就还回去；选的那一项要用键盘，它自己会再要
      if g.hung, !had { unkey(g) }
      r(nil, nil)
    case "key": r(key(g, s, a.count > 1 ? a[1] as? String ?? "" : ""), nil)
    case "notify":
      notify(s, a.count > 1 ? a[1] as? String ?? "" : "")
      r(nil, nil)
    case "wall":
      Wall.shared.set(
        d["on"] as? Bool ?? false, every: d["every"] as? Bool ?? false, id: (d["id"] as? NSNumber)?.intValue)
      r(nil, nil)
    case "bus": // 一扇窗说的话，转给别的窗
      for p in [main!] + Array(Wall.shared.pages.values) + [Bar.me.set, Bar.me.book].compactMap({ $0 }) where p !== g {
        p.send("bus", [a.first])
      }
      r(nil, nil)
    case "login":
      if let on = a.first as? Bool { try? on ? SMAppService.mainApp.register() : SMAppService.mainApp.unregister() }
      r(SMAppService.mainApp.status == .enabled, nil)
    case "dock":
      if let on = a.first as? Bool { Bar.me.dock = on }
      r(Bar.me.dock, nil)
    case "badge": // 几趟在等你，写在程序坞的图标上
      NSApp.dockTile.badgeLabel = s.isEmpty ? nil : s
      r(nil, nil)
    case "bar":
      if g.role == "main" { Bar.me.fill(g, a.first as? [[String: Any]] ?? []) }
      r(nil, nil)
    case "prefs":
      Bar.me.prefs()
      r(nil, nil)
    case "book":
      Bar.me.purse()
      r(nil, nil)
    case "widget": // 画写好了，叫小组件换上；顺便看看摆了几个
      if a.first as? Bool == true { WidgetCenter.shared.reloadAllTimelines(); return r(nil, nil) }
      WidgetCenter.shared.getCurrentConfigurations { q in
        let n = (try? q.get().count) ?? 0
        DispatchQueue.main.async { r(n, nil) }
      }
    case "press":
      Press.shared.take(g, a.first)
      r(nil, nil)
    case "revive": r(g.revive(), nil)
    case "dark": // 旧票没留影的，补画一张
      Press.dark.take(g, a.first)
      r(nil, nil)
    case "open":
      if let u = URL(string: s), ["https", "x-apple.systempreferences"].contains(u.scheme) {
        NSWorkspace.shared.open(u)
      }
      r(nil, nil)
    case "quit":
      r(nil, nil)
      NSApp.terminate(nil)
    case "log":
      print("LOG", s)
      fflush(stdout)
      r(nil, nil)
    default: r(nil, "ENOSYS: \(op)")
    }
  }

  // ── 菜单栏 ──
  private func picture(_ u: String, _ side: CGFloat, _ tint: Bool) -> NSImage? {
    guard let i = u.firstIndex(of: ","), let d = Data(base64Encoded: String(u[u.index(after: i)...])),
      let m = NSImage(data: d)
    else { return nil }
    m.size = NSSize(width: side, height: side)
    m.isTemplate = tint
    return m
  }
  private func tray(_ g: Page, _ d: [String: Any]) {
    if item == nil { item = NSStatusBar.system.statusItem(withLength: NSStatusItem.variableLength) }
    guard let b = item?.button else { return }
    if let u = d["icon"] as? String { b.image = picture(u, 18, d["iconIsTemplate"] as? Bool ?? true) }
    b.title = d["title"] as? String ?? ""
    b.imagePosition = b.title.isEmpty ? .imageOnly : .imageLeading
    b.toolTip = d["toolTip"] as? String
    if let m = d["menu"] as? [[String: Any]] { item?.menu = build(g, m) }
  }
  func build(_ g: Page, _ t: [[String: Any]]) -> NSMenu {
    let m = NSMenu()
    m.autoenablesItems = false
    for x in t {
      if x["type"] as? String == "separator" { m.addItem(.separator()); continue }
      let i = NSMenuItem(
        title: x["label"] as? String ?? "", action: #selector(pick(_:)), keyEquivalent: x["key"] as? String ?? "")
      i.target = self
      i.isEnabled = x["enabled"] as? Bool ?? true
      if x["checked"] as? Bool == true { i.state = .on }
      if let s = x["submenu"] as? [[String: Any]] {
        i.submenu = build(g, s)
        i.action = nil
      } else if let c = x["id"] as? String {
        npick += 1
        i.tag = npick
        picks[npick] = (g, c)
      }
      m.addItem(i)
    }
    if picks.count > 3000 { for k in picks.keys.sorted().prefix(1500) { picks[k] = nil } }
    return m
  }
  @objc private func pick(_ i: NSMenuItem) { if let (g, c) = picks[i.tag] { g.send("pick", [c]) } }

  // ── 全局快捷键 ──
  private func hotkeys() {
    var t = EventTypeSpec(eventClass: OSType(kEventClassKeyboard), eventKind: UInt32(kEventHotKeyPressed))
    InstallEventHandler(
      GetApplicationEventTarget(),
      { _, e, _ in
        var h = EventHotKeyID()
        GetEventParameter(
          e, EventParamName(kEventParamDirectObject), EventParamType(typeEventHotKeyID), nil,
          MemoryLayout<EventHotKeyID>.size, nil, &h)
        let n = h.id
        MainActor.assumeIsolated { if let (_, g, c) = App.me.keys[n] { g.send("pick", [c]) } }
        return noErr
      }, 1, &t, nil, nil)
  }
  private func key(_ g: Page, _ a: String, _ c: String) -> Bool {
    var m = 0, k = -1
    for x in a.split(separator: "+") {
      switch x.lowercased() {
      case "alt", "option": m |= optionKey
      case "shift": m |= shiftKey
      case "cmd", "command", "cmdorctrl": m |= cmdKey
      case "ctrl", "control": m |= controlKey
      default:
        k = ["E": kVK_ANSI_E, "S": kVK_ANSI_S, "D": kVK_ANSI_D, "K": kVK_ANSI_K, "L": kVK_ANSI_L][x.uppercased()] ?? -1
      }
    }
    guard k >= 0 else { return false }
    for (n, v) in keys where v.1 === g && v.2 == c { UnregisterEventHotKey(v.0); keys[n] = nil }
    let n = (keys.keys.max() ?? 0) + 1
    var h: EventHotKeyRef?
    guard
      RegisterEventHotKey(
        UInt32(k), UInt32(m), EventHotKeyID(signature: OSType(0x4553_4554), id: n), GetApplicationEventTarget(), 0, &h)
        == noErr, let h
    else { return false }
    keys[n] = (h, g, c)
    return true
  }

  // ── 通知 ──
  // 点了哪一条，就去哪一趟
  nonisolated func userNotificationCenter(
    _ c: UNUserNotificationCenter, didReceive r: UNNotificationResponse,
    withCompletionHandler done: @escaping () -> Void
  ) {
    let id = r.notification.request.content.userInfo["id"] as? String ?? ""
    DispatchQueue.main.async { if !id.isEmpty { self.main.send("open", ["session", id]) } }
    done()
  }
  private func notify(_ t: String, _ id: String) {
    let c = UNUserNotificationCenter.current(),
      go = {
        let n = UNMutableNotificationContent()
        let p = t.split(separator: "：", maxSplits: 1).map(String.init)
        n.title = p.count > 1 ? p[0] : "E席"
        n.body = p.last ?? t
        n.userInfo = ["id": id]
        c.add(UNNotificationRequest(identifier: UUID().uuidString, content: n, trigger: nil))
      }
    if asked { return go() }
    c.requestAuthorization(options: [.alert]) { ok, _ in
      DispatchQueue.main.async {
        self.asked = ok
        if ok { go() }
      }
    }
  }
}

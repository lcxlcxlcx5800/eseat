// 和别的Mac应用一样的那几样：屏幕左上角的菜单、程序坞里的图标、设置窗口。
import AppKit
import WebKit

@MainActor final class Bar: NSObject {
  static let me = Bar()
  private let menu = NSMenu()
  private var mine: [NSMenuItem] = [] // 页面给的几项：会话、放在哪儿、声音、窗口
  private var said: [[String: Any]] = [], late = false, open = false
  private weak var from: Page?
  var set: Page?, book: Page? // 设置、票夹，开着才有
  var using: NSWindow? { [set, book].compactMap { $0?.win }.first { $0.isKeyWindow } } // 正用着的那一扇
  var plain: [Int] { [set, book].compactMap { $0?.win.windowNumber } }

  // 程序坞里放不放图标。不放，屏幕左上角也就没有它，和从前一样只在菜单栏右边
  var dock: Bool {
    get { UserDefaults.standard.object(forKey: "dock") as? Bool ?? true }
    set {
      UserDefaults.standard.set(newValue, forKey: "dock")
      dress()
    }
  }
  private func dress() {
    let p: NSApplication.ActivationPolicy = dock ? .regular : .accessory
    if NSApp.activationPolicy() != p { NSApp.setActivationPolicy(p) }
  }

  func start() {
    dress()
    let top = { (t: String, m: NSMenu) -> NSMenuItem in
      let i = NSMenuItem(title: t, action: nil, keyEquivalent: "")
      m.title = t
      i.submenu = m
      return i
    }
    let a = NSMenu(), e = NSMenu(), h = NSMenu()
    a.items = [
      row("关于E席", #selector(NSApplication.orderFrontStandardAboutPanel(_:))), .separator(),
      row("设置…", #selector(prefs), ",", to: self), .separator(),
      row("隐藏E席", #selector(NSApplication.hide(_:)), "h"),
      row("隐藏其他", #selector(NSApplication.hideOtherApplications(_:)), "h", [.command, .option]),
      row("全部显示", #selector(NSApplication.unhideAllApplications(_:))), .separator(),
      row("退出E席", #selector(NSApplication.terminate(_:)), "q"),
    ]
    // 有这几项，复制粘贴撤销才管用
    e.items = [
      row("撤销", Selector(("undo:")), "z"), row("重做", Selector(("redo:")), "Z"), .separator(),
      row("剪切", #selector(NSText.cut(_:)), "x"), row("拷贝", #selector(NSText.copy(_:)), "c"),
      row("粘贴", #selector(NSText.paste(_:)), "v"), row("全选", #selector(NSText.selectAll(_:)), "a"),
    ]
    h.items = [
      row("怎么用", #selector(web(_:)), to: self, url: "#use"),
      row("看看有没有新版", #selector(web(_:)), to: self, url: "/releases/latest"),
      row("提个意见", #selector(web(_:)), to: self, url: "/issues/new"),
    ]
    menu.items = [top("E席", a), top("编辑", e), top("帮助", h)]
    NSApp.mainMenu = menu
    NSApp.helpMenu = h
    let c = NotificationCenter.default
    c.addObserver(self, selector: #selector(began), name: NSMenu.didBeginTrackingNotification, object: menu)
    c.addObserver(self, selector: #selector(ended), name: NSMenu.didEndTrackingNotification, object: menu)
  }
  private func row(
    _ t: String, _ a: Selector, _ k: String = "", _ f: NSEvent.ModifierFlags = .command, to: AnyObject? = nil,
    url: String? = nil
  ) -> NSMenuItem {
    let i = NSMenuItem(title: t, action: a, keyEquivalent: k)
    if !k.isEmpty { i.keyEquivalentModifierMask = k == "Z" ? [.command, .shift] : f }
    i.target = to
    i.representedObject = url
    return i
  }
  @objc private func web(_ i: NSMenuItem) {
    NSWorkspace.shared.open(URL(string: "https://github.com/lcxlcxlcx5800/eseat" + (i.representedObject as? String ?? ""))!)
  }

  // 页面每有变化就重给一遍。正打开着的时候先不换，合上再换
  @objc private func began() { open = true }
  @objc private func ended() {
    open = false
    if late, let g = from { fill(g, said) }
  }
  func fill(_ g: Page, _ t: [[String: Any]]) {
    from = g
    said = t
    late = open
    if open { return }
    for (n, x) in t.enumerated() {
      let name = x["label"] as? String ?? "", m = App.me.build(g, x["submenu"] as? [[String: Any]] ?? [])
      m.title = name
      if name == "窗口" {
        m.addItem(.separator())
        let i = row("关闭", #selector(NSWindow.performClose(_:)), "w")
        i.isEnabled = true
        m.addItem(i)
      }
      if n == mine.count {
        let i = NSMenuItem(title: name, action: nil, keyEquivalent: "")
        mine.append(i)
        menu.insertItem(i, at: 2 + n)
      }
      mine[n].title = name
      mine[n].submenu = m
    }
  }
  // 在程序坞的图标上点右键：哪几趟车，放在哪儿
  func short() -> NSMenu? {
    guard let g = from else { return nil }
    let part = { (n: String) -> [[String: Any]] in
      self.said.first { $0["label"] as? String == n }?["submenu"] as? [[String: Any]] ?? []
    }
    var t = Array(part("会话").prefix { $0["type"] as? String != "separator" }.filter { $0["id"] != nil })
    if !t.isEmpty { t.append(["type": "separator"]) }
    t += part("放在哪儿")
    let m = App.me.build(g, t)
    for i in m.items { i.keyEquivalent = "" }
    m.addItem(.separator())
    m.addItem(row("设置…", #selector(prefs), to: self))
    return m
  }

  // ── 设置 ──
  @objc func prefs() {
    if set == nil {
      let room = (NSScreen.main?.visibleFrame.height ?? 900) - 12 // 屏幕矮就开得矮一点，里面能往下翻
      set = Page(role: "set", frame: NSRect(x: 0, y: 0, width: 800, height: min(886, room)))
      set?.win.center()
    }
    show(set)
  }
  // ── 票夹 ──开过多大、放在哪儿，下回还是那样
  @objc func purse() {
    if book == nil {
      let v = NSScreen.main?.visibleFrame ?? NSRect(x: 0, y: 0, width: 1440, height: 860)
      let g = Page(
        role: "book", frame: NSRect(x: 0, y: 0, width: min(1060, v.width - 40), height: min(760, v.height - 40)))
      g.win.center()
      g.win.setFrameAutosaveName("purse")
      book = g
    }
    show(book)
  }
  // 系统有时不肯把应用切到前面来，那样窗也要摆到最前头，别压在别的应用下面
  private func show(_ g: Page?) {
    guard let w = g?.win else { return }
    NSApp.activate(ignoringOtherApps: true)
    w.makeKeyAndOrderFront(nil)
    w.orderFrontRegardless()
    App.me.main.yield(to: w)
  }
  func closed(_ g: Page) {
    if g === set {
      set = nil
    } else if g === book {
      book = nil
      Press.dark.shut() // 票夹合上了，还没冲完的下回再冲
    } else {
      return
    }
    DispatchQueue.main.async { // 等它关完了再拆；关掉这扇，另一扇可能正好接着用
      g.quit()
      App.me.main.yield(to: self.using)
    }
  }
}

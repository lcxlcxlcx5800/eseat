// 试车时坐在旁边的一个普通应用：一扇能写字的窗。写了什么随时存到文件里；往命令文件里写full、back、away、quit，它就照做。
import AppKit
let dir = CommandLine.arguments[1]
final class N: NSObject, NSApplicationDelegate, NSTextViewDelegate {
  var w: NSWindow!, t: NSTextView!, n = 0
  func applicationDidFinishLaunching(_ x: Notification) {
    let s = NSScreen.screens[0].frame
    w = NSWindow(
      contentRect: NSRect(x: 90, y: s.maxY - 620, width: 640, height: 540),
      styleMask: [.titled, .closable, .resizable, .miniaturizable], backing: .buffered, defer: false)
    w.title = "代码"
    w.collectionBehavior = [.fullScreenPrimary]
    let v = NSScrollView(frame: w.contentView!.bounds)
    v.autoresizingMask = [.width, .height]
    t = NSTextView(frame: v.bounds)
    t.autoresizingMask = [.width]
    t.font = .monospacedSystemFont(ofSize: 13, weight: .regular)
    t.backgroundColor = NSColor(red: 0.10, green: 0.11, blue: 0.14, alpha: 1)
    t.textColor = NSColor(white: 0.82, alpha: 1)
    t.insertionPointColor = .white
    t.isAutomaticTextReplacementEnabled = false
    t.isAutomaticSpellingCorrectionEnabled = false
    t.string =
      (0..<30).map {
        [
          "export async function login(form) {", "  const user = await find(form.name);",
          "  if (!user) throw new NotFound();", "  return token(user, { days: 14 });", "}", "",
        ][$0 % 6]
      }.joined(separator: "\n") + "\n"
    t.delegate = self
    v.documentView = t
    w.contentView = v
    w.makeKeyAndOrderFront(nil)
    w.makeFirstResponder(t)
    NSApp.activate(ignoringOtherApps: true)
    Timer.scheduledTimer(timeInterval: 0.1, target: self, selector: #selector(look), userInfo: nil, repeats: true)
    save()
  }
  func textDidChange(_ x: Notification) { save() }
  func save() { try? t.string.write(toFile: dir + "/said.txt", atomically: true, encoding: .utf8) }
  @objc func look() {
    try? "\(w.isKeyWindow) \(NSApp.isActive) \(w.styleMask.contains(.fullScreen))".write(
      toFile: dir + "/is.txt", atomically: true, encoding: .utf8)
    let f = dir + "/do.txt"
    guard let c = try? String(contentsOfFile: f, encoding: .utf8) else { return }
    try? FileManager.default.removeItem(atPath: f)
    switch c.trimmingCharacters(in: .whitespacesAndNewlines) {
    case "full": if !w.styleMask.contains(.fullScreen) { w.toggleFullScreen(nil) }
    case "back":
      if w.styleMask.contains(.fullScreen) {
        w.toggleFullScreen(nil)
      } else {
        NSApp.activate(ignoringOtherApps: true)
        w.deminiaturize(nil)
        w.makeKeyAndOrderFront(nil)
      }
    case "away":
      w.orderOut(nil)
      NSApp.hide(nil)
    case "big": w.setFrame(NSScreen.screens[0].visibleFrame, display: true)
    case "quit": NSApp.terminate(nil)
    default: break
    }
  }
}
let d = N()
NSApplication.shared.setActivationPolicy(.regular)
NSApplication.shared.delegate = d
NSApplication.shared.run()

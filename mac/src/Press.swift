// 印画的那扇窗：有小组件摆着，又有新的一幅要印，才开它；歇两分钟就关掉，不占内存。
import AppKit

@MainActor final class Press: NSObject {
  static let shared = Press()
  private(set) var page: Page?
  private var job: Any?, ready = false, rest: Timer?
  func take(_ g: Page, _ m: Any?) {
    if g === page {
      ready = true
    } else { // 印画那扇说“好了”；别的窗送来的是活
      job = m
      if page == nil { page = Page(role: "press", frame: NSRect(x: 0, y: 0, width: 400, height: 400)) }
      rest?.invalidate()
      rest = .scheduledTimer(timeInterval: 120, target: self, selector: #selector(close), userInfo: nil, repeats: false)
    }
    if ready, let j = job { page?.send("bus", [["press": j]]); job = nil }
  }
  @objc private func close() {
    guard let p = page else { return }
    Runner.shared.drop(p)
    p.web.stopLoading()
    p.win.contentView = nil
    p.win.close()
    page = nil
    ready = false
  }
}

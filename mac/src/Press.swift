// 两扇看不见的窗。一扇给小组件印画，一扇给票夹补画没留影的旧票。有活才开，干完歇一会儿就关掉，不占内存。
import AppKit
import WebKit

@MainActor final class Press: NSObject {
  static let shared = Press("press", 40), dark = Press("dark", 8)
  static let roles = ["press", "dark"]
  private let role: String, rest: Double // 干完歇多久
  private(set) var page: Page?
  private var job: Any?, ready = false, busy = false, again = false, end: Timer?
  init(_ role: String, _ rest: Double) {
    self.role = role
    self.rest = rest
  }
  func take(_ g: Page, _ m: Any?) {
    if g === page { // 自己那扇说“好了”
      ready = true
      busy = false
    } else { // 别的窗送来的是活。手上那张还没印完，就先放着，只留最新的一张
      guard m is [String: Any] else { return } // 刚关掉的那扇迟来的一句，不算
      job = m
      again = false
      if page == nil {
        page = Page(role: role, frame: NSRect(x: 0, y: 0, width: 400, height: 400))
        close(120) // 一直没说“好了”，就是没开起来，别留着
      }
    }
    go()
  }
  // 交过去就一直等到它印完：这扇窗不在屏幕上，没有人等着的话，系统会让它印到一半就睡过去
  private func go() {
    guard ready, !busy, let p = page, let j = job else { return }
    job = nil
    busy = true
    close(180)
    p.web.callAsyncJavaScript("return await window.__eseat.print(j)", arguments: ["j": j], in: nil, in: .page) {
      [weak self, weak p] r in
      guard let self, let p, p === self.page else { return }
      self.busy = false
      self.close(self.rest)
      if case .failure = r { // 网页那个进程没了。它会自己重开，再说一声“好了”，这张重印一回
        self.ready = false
        if self.job == nil, !self.again { (self.job, self.again) = (j, true) }
      }
      self.go()
    }
  }
  // 过这么久还没有新的动静，就关掉
  private func close(_ s: Double) {
    end?.invalidate()
    end = .scheduledTimer(timeInterval: s, target: self, selector: #selector(shut), userInfo: nil, repeats: false)
  }
  @objc func shut() {
    end?.invalidate()
    page?.quit()
    (page, job, ready, busy) = (nil, nil, false, false)
  }
}

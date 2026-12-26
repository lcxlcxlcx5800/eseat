// 小组件：桌面和通知中心里的一幅画。画由E席画好存成图片，这里只管挂出来，点哪张签就去哪一趟。
import AppKit
import SwiftUI
import WidgetKit

// E席写下的那一份：每种尺寸一张图，图上每张签各在什么地方
struct Sheet: Codable {
  struct Spot: Codable { var id: String; var x, y, w, h: Double } // 占整幅的几分之几
  struct Art: Codable { var img: String; var spots: [Spot]? }
  var at: Double
  var id: String?
  var arts: [String: Art]
}

struct Entry: TimelineEntry {
  let date: Date
  var art: NSImage?
  var id: String?
  var spots: [Sheet.Spot] = []
}

enum Shelf {
  // 沙盒里的家目录是假的，得找真的那个
  static let dir: URL = {
    let home = getpwuid(getuid()).flatMap { $0.pointee.pw_dir }.map { String(cString: $0) } ?? NSHomeDirectory()
    return URL(fileURLWithPath: home + "/Library/Application Support/eseat/widget", isDirectory: true)
  }()
  static func take(_ f: WidgetFamily) -> Entry {
    var e = Entry(date: .now, art: own(f, "off"))
    let k = f == .systemSmall ? "small" : f == .systemMedium ? "medium" : "large"
    guard let d = try? Data(contentsOf: dir.appendingPathComponent("now.json")),
      let s = try? JSONDecoder().decode(Sheet.self, from: d), let a = s.arts[k]
    else { return e }
    guard let m = NSImage(contentsOf: dir.appendingPathComponent(a.img)) else { return e }
    e.art = m
    e.id = s.id
    e.spots = a.spots ?? []
    return e
  }
  // 应用自带的几幅：样子给小组件库里看，还没有画的时候挂一扇关着的窗
  static func own(_ f: WidgetFamily, _ kind: String) -> NSImage? {
    let k = f == .systemSmall ? "small" : f == .systemMedium ? "medium" : "large"
    return Bundle.main.url(forResource: "\(kind)-\(k)", withExtension: "jpg").flatMap { NSImage(contentsOf: $0) }
  }
}

struct Provider: TimelineProvider {
  func placeholder(in c: Context) -> Entry { Entry(date: .now, art: Shelf.own(c.family, "off")) }
  func getSnapshot(in c: Context, completion: @escaping (Entry) -> Void) {
    completion(c.isPreview ? Entry(date: .now, art: Shelf.own(c.family, "demo")) : Shelf.take(c.family))
  }
  func getTimeline(in c: Context, completion: @escaping (Timeline<Entry>) -> Void) {
    let e = Shelf.take(c.family)
    // 有事的时候E席会来叫；万一没叫到，一刻钟自己看一眼
    completion(Timeline(entries: [e], policy: .after(.now + 900)))
  }
}

extension Image {
  @ViewBuilder func colours() -> some View {
    if #available(macOS 15.0, *) { self.resizable().widgetAccentedRenderingMode(.fullColor) } else { self.resizable() }
  }
}

struct Face: View {
  let e: Entry
  var body: some View {
    GeometryReader { g in
      ZStack(alignment: .topLeading) {
        if let a = e.art {
          Image(nsImage: a).colours().aspectRatio(contentMode: .fill).frame(width: g.size.width, height: g.size.height)
            .clipped()
        }
        ForEach(Array(e.spots.enumerated()), id: \.offset) { _, s in
          Link(destination: URL(string: "eseat://session/\(s.id)")!) { Color.white.opacity(0.001) }
            .frame(width: s.w * g.size.width, height: s.h * g.size.height)
            .offset(x: s.x * g.size.width, y: s.y * g.size.height)
        }
      }
    }
    .widgetURL(URL(string: e.id.map { "eseat://session/\($0)" } ?? "eseat://show"))
    .containerBackground(Color(red: 0.06, green: 0.10, blue: 0.21), for: .widget)
  }
}

struct Window: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: "eseat", provider: Provider()) { Face(e: $0) }
      .configurationDisplayName("E席")
      .description("窗外是你的会话。到站、问你、红灯，画面跟着换。")
      .supportedFamilies([.systemSmall, .systemMedium, .systemLarge])
      .contentMarginsDisabled()
      .containerBackgroundRemovable(false)
  }
}

@main struct Windows: WidgetBundle { var body: some Widget { Window() } }

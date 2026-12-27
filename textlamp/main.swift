// Text Lamp: a small Mac app that notices a new text message and tells the lantern in the den so.
// Messages keeps what it gets in a database, which macOS only lets an app read with Full Disk Access. This opens it for reading only, and asks one thing: how many new ones there are, and when the last came.
// It never asks for a name, a number or a word of any message. The window, and the connection to the headset, are page.html and page.js, which are inside the app: nothing is loaded from the internet.
import Cocoa
import SQLite3
import WebKit

final class Messages {
  private var db: OpaquePointer?, seen: Int64 = -1
  private let path: String
  init(_ path: String) { self.path = path }
  private func ask(_ sql: String, _ values: [Int64] = []) -> [Int64]? {
    var q: OpaquePointer?; defer { sqlite3_finalize(q) }
    guard sqlite3_prepare_v2(db, sql, -1, &q, nil) == SQLITE_OK else { return nil }
    for (i, v) in values.enumerated() { sqlite3_bind_int64(q, Int32(i + 1), v) }
    let r = sqlite3_step(q); if r == SQLITE_DONE { return [] }; guard r == SQLITE_ROW else { return nil }
    return (0..<sqlite3_column_count(q)).map { sqlite3_column_int64(q, $0) }
  }
  private func shut() { sqlite3_close(db); db = nil }
  // new: how many came since the last look. last: when the latest did. nil if it can't be read.
  func look() -> (new: Int64, last: Date?)? {
    if db == nil {
      let uri = URL(fileURLWithPath: path).absoluteString + "?mode=ro"
      guard sqlite3_open_v2(uri, &db, SQLITE_OPEN_READONLY | SQLITE_OPEN_URI, nil) == SQLITE_OK else { shut(); return nil }
      sqlite3_busy_timeout(db, 500)
    }
    // Only what other people wrote: not a heart on a message, and not somebody joining a group. Dates are in billionths of a second since 2001.
    let theirs = "is_from_me = 0 AND item_type = 0 AND associated_message_type = 0"
    guard let top = ask("SELECT COALESCE(MAX(ROWID), 0) FROM message")?.first, let late = ask("SELECT date FROM message WHERE \(theirs) ORDER BY ROWID DESC LIMIT 1") else { shut(); return nil }
    var new: Int64 = 0
    if seen >= 0 && top > seen { // an hour: when a Mac catches up on old messages, they are no news
      let hour = Int64((Date().timeIntervalSinceReferenceDate - 3600) * 1e9)
      guard let n = ask("SELECT COUNT(*) FROM message WHERE ROWID > ? AND ROWID <= ? AND is_read = 0 AND date > ? AND \(theirs)", [seen, top, hour])?.first else { shut(); return nil }
      new = n
    }
    seen = top
    return (new, late.first.map { Date(timeIntervalSinceReferenceDate: Double($0) / 1e9) })
  }
}

final class App: NSObject, NSApplicationDelegate, WKScriptMessageHandler, WKNavigationDelegate {
  private var window: NSWindow!, web: WKWebView!, messages: Messages!, awake: NSObjectProtocol?, busy: NSObjectProtocol?, told = ""
  private let queue = DispatchQueue(label: "messages"), words = RelativeDateTimeFormatter()

  func applicationDidFinishLaunching(_ n: Notification) {
    var path = NSHomeDirectory() + "/Library/Messages/chat.db", from = "https://bcgordon.github.io/runaway-anchor-vr/"
    #if TRY // the copy for trying it out: made-up messages, and a go-between on this Mac
    path = ProcessInfo.processInfo.environment["TEXTLAMP_DB"] ?? "/dev/null"; from = "http://localhost/"
    #endif
    messages = Messages(path)
    busy = ProcessInfo.processInfo.beginActivity(options: .userInitiatedAllowingIdleSystemSleep, reason: "Watching for messages") // or macOS puts it to sleep behind other windows
    let c = WKWebViewConfiguration(); c.preferences.inactiveSchedulingPolicy = .none; c.userContentController.add(self, name: "mac"); c.websiteDataStore = .nonPersistent()
    web = WKWebView(frame: NSRect(x: 0, y: 0, width: 480, height: 640), configuration: c); web.navigationDelegate = self
    window = NSWindow(contentRect: web.frame, styleMask: [.titled, .closable, .miniaturizable], backing: .buffered, defer: false); window.title = "Text Lamp"; window.contentView = web; window.isReleasedWhenClosed = false; window.center(); window.makeKeyAndOrderFront(nil)
    #if TRY
    if ProcessInfo.processInfo.environment["TEXTLAMP_SHUT"] != nil { DispatchQueue.main.asyncAfter(deadline: .now() + 2) { self.window.close() } }
    #else
    NSApp.activate(ignoringOtherApps: true)
    #endif
    web.loadHTMLString(try! String(contentsOf: Bundle.main.url(forResource: "page", withExtension: "html")!, encoding: .utf8), baseURL: URL(string: from)) // the address is only a name for it. Nothing is fetched from there
  }
  // The page inside may not go anywhere else.
  func webView(_ w: WKWebView, decidePolicyFor a: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) { decisionHandler(a.navigationType == .other && a.targetFrame?.isMainFrame == true && told.isEmpty ? .allow : .cancel) }

  func userContentController(_ u: WKUserContentController, didReceive m: WKScriptMessage) {
    guard let d = m.body as? [String: Any] else { return }
    if d["ready"] != nil && told.isEmpty { told = "-"; tell("lamp.begin", [UserDefaults.standard.string(forKey: "code") ?? ""]); Timer.scheduledTimer(withTimeInterval: 2, repeats: true) { _ in self.look() }.tolerance = 0.5; look() }
    if let c = d["code"] as? String { UserDefaults.standard.set(c, forKey: "code") }
    if d["settings"] != nil { NSWorkspace.shared.open(URL(string: "x-apple.systempreferences:com.apple.preference.security?Privacy_AllFiles")!) }
    if let live = d["live"] as? Bool { // while the lantern is there, the Mac doesn't doze off by itself. Its screen still may
      if live && awake == nil { awake = ProcessInfo.processInfo.beginActivity(options: .idleSystemSleepDisabled, reason: "The lantern in the den is listening") }
      if !live, let a = awake { ProcessInfo.processInfo.endActivity(a); awake = nil }
    }
  }
  private func tell(_ f: String, _ args: [Any]) { let a = String(data: try! JSONSerialization.data(withJSONObject: args), encoding: .utf8)!; web.evaluateJavaScript("\(f)(...\(a)); 0") }
  private func look() {
    queue.async {
      let found = self.messages.look()
      DispatchQueue.main.async {
        let last = found?.last.map { self.words.localizedString(for: min($0, Date()), relativeTo: Date()) } ?? "", now = "\(found != nil) \(last)"
        if now != self.told { self.told = now; self.tell("lamp.texts", [found != nil, last]) }
        if (found?.new ?? 0) > 0 { self.tell("lamp.ring", []) }
      }
    }
  }
  func applicationShouldHandleReopen(_ a: NSApplication, hasVisibleWindows: Bool) -> Bool { window.makeKeyAndOrderFront(nil); return true }
}

let app = NSApplication.shared, it = App(), menu = NSMenu(), first = NSMenuItem(), sub = NSMenu(), second = NSMenuItem(), edit = NSMenu(title: "Edit")
sub.addItem(withTitle: "Hide Text Lamp", action: #selector(NSApplication.hide(_:)), keyEquivalent: "h"); sub.addItem(withTitle: "Quit Text Lamp", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
edit.addItem(withTitle: "Paste", action: #selector(NSText.paste(_:)), keyEquivalent: "v"); edit.addItem(withTitle: "Select All", action: #selector(NSText.selectAll(_:)), keyEquivalent: "a")
first.submenu = sub; second.submenu = edit; menu.addItem(first); menu.addItem(second); app.mainMenu = menu; app.delegate = it; app.setActivationPolicy(.regular); app.run()

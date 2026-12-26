import SwiftUI
import UIKit
import WebKit
import Capacitor
import SafariServices

extension Notification.Name {
    static let shelfOpenURL = Notification.Name("shelfOpenURL")
}

enum ShelfChrome {
    static let dark = UIColor(red: 0x10 / 255, green: 0x12 / 255, blue: 0x19 / 255, alpha: 1)
    static let cream = UIColor(red: 0xF6 / 255, green: 0xE1 / 255, blue: 0xC6 / 255, alpha: 1)
    static let red = UIColor(red: 0xA8 / 255, green: 0x16 / 255, blue: 0x22 / 255, alpha: 1)
    static let dim = UIColor(red: 0x9A / 255, green: 0x94 / 255, blue: 0x88 / 255, alpha: 1)
}

enum ShelfTab: Int, CaseIterable {
    case arcade, shelf, lists, demo

    var path: String {
        switch self {
        case .arcade: return "/arcade/index.html"
        case .shelf: return "/index.html"
        case .lists: return "/rankings.html"
        case .demo: return "/play/index.html"
        }
    }

    var title: String {
        switch self {
        case .arcade: return "Arcade"
        case .shelf: return "Shelf"
        case .lists: return "Rankings"
        case .demo: return "Demo"
        }
    }

    var symbol: String {
        switch self {
        case .arcade: return "gamecontroller.fill"
        case .shelf: return "square.stack.3d.up.fill"
        case .lists: return "list.bullet.rectangle"
        case .demo: return "play.rectangle.fill"
        }
    }

    static func matching(path: String) -> ShelfTab? {
        let p = path.lowercased()
        if p.hasPrefix("/arcade") { return .arcade }
        if p.hasPrefix("/play") { return .demo }
        if p == "/lists.html" || p == "/reviews.html" || p == "/rankings.html" || p == "/rank.html" || p == "/overrated.html" {
            return .lists
        }
        if p == "/" || p == "/index.html" || p.hasPrefix("/shelf") || p.hasPrefix("/console") || p.hasPrefix("/game/")
            || p.hasPrefix("/movies") || p.hasPrefix("/tv") || p.hasPrefix("/music") || p.hasPrefix("/anniversaries")
            || p.hasPrefix("/onthisday") || p.hasPrefix("/books") || p.hasPrefix("/comics") || p.hasPrefix("/cards")
            || p.hasPrefix("/board") || p.hasPrefix("/media") || p.hasPrefix("/stats") || p.hasPrefix("/streaks") {
            return .shelf
        }
        return nil
    }
}

enum ShelfRoutes {
    static weak var shell: ShelfShellController?
    static var pending: String?

    static func path(for url: URL) -> String? {
        guard url.scheme?.lowercased() == "nostalgiapro" else { return nil }
        let host = (url.host ?? "").lowercased()
        switch host {
        case "arcade": return "/arcade/index.html"
        case "shelf": return "/index.html"
        case "lists": return "/rankings.html"
        case "demo": return "/play/index.html"
        case "anniversaries": return "/anniversaries.html"
        case "onthisday": return "/onthisday.html"
        case "reviews": return "/reviews.html"
        case "game":
            let slug = url.path.trimmingCharacters(in: CharacterSet(charactersIn: "/"))
            if slug.isEmpty { return "/arcade/index.html" }
            return "/arcade/\(slug)/index.html?npstart=1"
        default:
            return "/arcade/index.html"
        }
    }

    static func path(for shortcut: UIApplicationShortcutItem) -> String? {
        switch shortcut.type {
        case "com.thenostalgiapro.shelf.arcade": return "/arcade/index.html"
        case "com.thenostalgiapro.shelf.shelf": return "/index.html"
        default: return nil
        }
    }

    static func deliver(url: URL) {
        guard let path = path(for: url) else { return }
        deliver(path: path)
    }

    static func deliver(shortcut: UIApplicationShortcutItem) {
        guard let path = path(for: shortcut) else { return }
        deliver(path: path)
    }

    static func deliver(path: String) {
        if let shell {
            shell.loadLocal(path)
        } else {
            pending = path
        }
    }
}

struct ShelfRootView: UIViewControllerRepresentable {
    func makeUIViewController(context: Context) -> ShelfShellController {
        ShelfShellController()
    }

    func updateUIViewController(_ uiViewController: ShelfShellController, context: Context) {}
}

final class ShelfShellController: UIViewController, UITabBarDelegate {
    let bridge = ShelfBridgeController()
    private let navBar = UINavigationBar()
    private let navItem = UINavigationItem(title: "Arcade")
    private let tabBar = UITabBar()
    private let splash = UIView()
    private let sectionLabel = UILabel()
    private var backItem: UIBarButtonItem?
    private var shareItem: UIBarButtonItem?
    private let lightHaptic = UIImpactFeedbackGenerator(style: .light)
    private let mediumHaptic = UIImpactFeedbackGenerator(style: .medium)
    private var didOpenArcade = false

    override var preferredStatusBarStyle: UIStatusBarStyle { .lightContent }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = ShelfChrome.dark
        ShelfRoutes.shell = self
        bridge.host = self
        addChild(bridge)
        layoutChrome()
        bridge.didMove(toParent: self)
        lightHaptic.prepare()
        if let pending = ShelfRoutes.pending {
            ShelfRoutes.pending = nil
            loadLocal(pending)
        }
        NotificationCenter.default.addObserver(self, selector: #selector(onOpenURL(_:)), name: .shelfOpenURL, object: nil)
    }

    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        ShelfRoutes.shell = self
        if !didOpenArcade {
            didOpenArcade = true
            let path = initialPath()
            NSLog("ShelfShell started %@", path)
            print("ShelfShell started \(path)")
            loadLocal(path)
            #if DEBUG
            rawTestNavigation()
            #endif
        }
    }

    #if DEBUG
    /// Test hook: `--np-raw /arcade/<slug>/` loads that bundle path the way a tapped link does
    /// (straight into the web view, through decidePolicyFor), so CI can check folder links.
    private func rawTestNavigation() {
        let args = ProcessInfo.processInfo.arguments
        guard let i = args.firstIndex(of: "--np-raw"), i + 1 < args.count,
              let server = bridge.bridge?.config.serverURL else { return }
        let raw = args[i + 1]
        DispatchQueue.main.asyncAfter(deadline: .now() + 3) { [weak self] in
            let base = server.absoluteString.trimmingCharacters(in: CharacterSet(charactersIn: "/"))
            guard let url = URL(string: base + raw) else { return }
            NSLog("ShelfShell raw %@", url.absoluteString)
            print("ShelfShell raw \(url.absoluteString)")
            self?.bridge.webView?.load(URLRequest(url: url))
        }
    }
    #endif

    /// simctl launch passes a nostalgiapro URL as an argument. openurl on the
    /// simulator stops at a confirmation dialog and never reaches the app.
    private func initialPath() -> String {
        let args = ProcessInfo.processInfo.arguments
        NSLog("ShelfShell args %@", args.joined(separator: " | "))
        print("ShelfShell args \(args.joined(separator: " | "))")
        for arg in args {
            if let url = URL(string: arg), let path = ShelfRoutes.path(for: url) {
                return path
            }
        }
        return "/arcade/index.html"
    }

    private func layoutChrome() {
        navBar.translatesAutoresizingMaskIntoConstraints = false
        tabBar.translatesAutoresizingMaskIntoConstraints = false
        bridge.view.translatesAutoresizingMaskIntoConstraints = false
        splash.translatesAutoresizingMaskIntoConstraints = false

        let appearance = UINavigationBarAppearance()
        appearance.configureWithOpaqueBackground()
        appearance.backgroundColor = ShelfChrome.dark
        appearance.shadowColor = ShelfChrome.red
        appearance.titleTextAttributes = [.foregroundColor: ShelfChrome.cream]
        navBar.standardAppearance = appearance
        navBar.scrollEdgeAppearance = appearance
        navBar.compactAppearance = appearance
        navBar.tintColor = ShelfChrome.cream

        let mark = UIImageView(image: UIImage(named: "Wordmark"))
        mark.contentMode = .scaleAspectFit
        mark.translatesAutoresizingMaskIntoConstraints = false
        NSLayoutConstraint.activate([
            mark.widthAnchor.constraint(equalToConstant: 148),
            mark.heightAnchor.constraint(equalToConstant: 32),
        ])
        sectionLabel.text = "Arcade"
        sectionLabel.textColor = ShelfChrome.cream
        sectionLabel.font = .systemFont(ofSize: 13, weight: .heavy)
        let titleStack = UIStackView(arrangedSubviews: [mark, sectionLabel])
        titleStack.axis = .horizontal
        titleStack.spacing = 8
        titleStack.alignment = .center
        navItem.titleView = titleStack

        backItem = UIBarButtonItem(image: UIImage(systemName: "chevron.backward"), style: .plain, target: self, action: #selector(goBack))
        shareItem = UIBarButtonItem(image: UIImage(systemName: "square.and.arrow.up"), style: .plain, target: self, action: #selector(shareCurrent))
        shareItem?.accessibilityLabel = "Share"
        backItem?.accessibilityLabel = "Back"
        navItem.rightBarButtonItem = shareItem
        navBar.items = [navItem]

        let tabAppearance = UITabBarAppearance()
        tabAppearance.configureWithOpaqueBackground()
        tabAppearance.backgroundColor = ShelfChrome.dark
        tabAppearance.shadowColor = ShelfChrome.red
        let item = tabAppearance.stackedLayoutAppearance
        item.normal.iconColor = ShelfChrome.dim
        item.normal.titleTextAttributes = [.foregroundColor: ShelfChrome.dim]
        item.selected.iconColor = ShelfChrome.red
        item.selected.titleTextAttributes = [.foregroundColor: ShelfChrome.cream]
        tabBar.standardAppearance = tabAppearance
        tabBar.scrollEdgeAppearance = tabAppearance
        tabBar.tintColor = ShelfChrome.red
        tabBar.unselectedItemTintColor = ShelfChrome.dim
        tabBar.items = ShelfTab.allCases.map { tab in
            let item = UITabBarItem(title: tab.title, image: UIImage(systemName: tab.symbol), tag: tab.rawValue)
            item.accessibilityLabel = tab.title
            return item
        }
        tabBar.selectedItem = tabBar.items?.first
        tabBar.delegate = self

        splash.backgroundColor = ShelfChrome.dark
        let logo = UIImageView(image: UIImage(named: "Splash"))
        logo.contentMode = .scaleAspectFit
        logo.translatesAutoresizingMaskIntoConstraints = false
        splash.addSubview(logo)

        view.addSubview(navBar)
        view.addSubview(bridge.view)
        view.addSubview(tabBar)
        view.addSubview(splash)

        NSLayoutConstraint.activate([
            navBar.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor),
            navBar.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            navBar.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            tabBar.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            tabBar.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            tabBar.bottomAnchor.constraint(equalTo: view.safeAreaLayoutGuide.bottomAnchor),
            bridge.view.topAnchor.constraint(equalTo: navBar.bottomAnchor),
            bridge.view.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            bridge.view.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            bridge.view.bottomAnchor.constraint(equalTo: tabBar.topAnchor),
            splash.topAnchor.constraint(equalTo: view.topAnchor),
            splash.bottomAnchor.constraint(equalTo: view.bottomAnchor),
            splash.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            splash.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            logo.centerXAnchor.constraint(equalTo: splash.centerXAnchor),
            logo.centerYAnchor.constraint(equalTo: splash.centerYAnchor),
            logo.widthAnchor.constraint(equalTo: splash.widthAnchor, multiplier: 0.78),
            logo.heightAnchor.constraint(lessThanOrEqualTo: splash.heightAnchor, multiplier: 0.42),
        ])
    }

    func tabBar(_ tabBar: UITabBar, didSelect item: UITabBarItem) {
        guard let tab = ShelfTab(rawValue: item.tag) else { return }
        lightHaptic.impactOccurred()
        lightHaptic.prepare()
        loadLocal(tab.path)
    }

    func loadLocal(_ pathAndQuery: String) {
        guard let url = localURL(pathAndQuery) else { return }
        bridge.webView?.load(URLRequest(url: url))
    }

    private func localURL(_ pathAndQuery: String) -> URL? {
        guard let server = bridge.bridge?.config.serverURL else { return nil }
        let pieces = pathAndQuery.split(separator: "?", maxSplits: 1, omittingEmptySubsequences: false)
        var path = String(pieces[0])
        if !path.hasPrefix("/") { path = "/" + path }
        if path.hasSuffix("/") { path += "index.html" }
        else if (path as NSString).pathExtension.isEmpty { path += "/index.html" }
        var components = URLComponents(url: server, resolvingAgainstBaseURL: false)
        components?.path = path
        var query = pieces.count > 1 ? String(pieces[1]) : ""
        if !query.contains("app=ios") {
            query = query.isEmpty ? "app=ios" : query + "&app=ios"
        }
        components?.query = query
        if let url = components?.url, url.path == path {
            return url
        }
        let base = server.absoluteString.trimmingCharacters(in: CharacterSet(charactersIn: "/"))
        return URL(string: base + path + "?" + query)
    }

    func webDidFinish(_ webView: WKWebView) {
        let path = webView.url?.path ?? ""
        if path.contains("offline.html") {
            NSLog("ShelfShell error %@", path)
            print("ShelfShell error \(path)")
            return
        }
        if let tab = ShelfTab.matching(path: path) {
            sectionLabel.text = tab.title
            tabBar.selectedItem = tabBar.items?.first { $0.tag == tab.rawValue }
        }
        navItem.leftBarButtonItem = webView.canGoBack ? backItem : nil
        let shown = path.isEmpty ? "/" : path
        NSLog("ShelfShell loaded %@", shown)
        print("ShelfShell loaded \(shown)")
        hideSplash()
    }

    func hideSplash() {
        guard !splash.isHidden else { return }
        UIView.animate(withDuration: 0.25, animations: { self.splash.alpha = 0 }) { _ in
            self.splash.isHidden = true
        }
    }

    /// Returns true when the shell consumed the navigation and the web view should cancel it.
    func handleNavigation(_ url: URL, action: WKNavigationAction, webView: WKWebView) -> Bool {
        let scheme = url.scheme?.lowercased() ?? ""
        let main = action.targetFrame == nil || action.targetFrame?.isMainFrame == true
        if !main && action.targetFrame != nil {
            // Cancel YouTube (and related) iframe loads so embeds never run in the web view.
            if isYouTube(url) { return true }
            return false
        }
        if isRetired(url) {
            loadLocal("/index.html")
            return true
        }
        if scheme == "nostalgiapro" {
            if let path = ShelfRoutes.path(for: url) { loadLocal(path) }
            return true
        }
        if isDonate(url) { return true }
        if isItch(url) {
            loadLocal("/play/index.html")
            return true
        }
        if isOurSite(url) {
            let path = url.path.isEmpty ? "/" : url.path
            let query = url.query.map { "?\($0)" } ?? ""
            loadLocal(path + query)
            return true
        }
        if scheme == "capacitor" || scheme == "ionic" {
            // Capacitor's iOS asset handler serves the root /index.html (the Shelf page) for any
            // path without a file extension, so folder links like /arcade/clutch-ball-4000/ opened
            // the Shelf instead of the game. Point folder URLs at their own index.html.
            let p = url.path
            if !p.isEmpty && p != "/" && (p as NSString).pathExtension.isEmpty {
                let query = url.query.map { "?\($0)" } ?? ""
                loadLocal((p.hasSuffix("/") ? p : p + "/") + query)
                return true
            }
            return false
        }
        if scheme == "file" || scheme == "about" || scheme == "blob" {
            return false
        }
        if scheme == "http" || scheme == "https" {
            openExternal(url)
            return true
        }
        return false
    }

    func playHaptic(style: String) {
        if style == "medium" || style == "heavy" {
            mediumHaptic.impactOccurred()
            mediumHaptic.prepare()
        } else {
            lightHaptic.impactOccurred()
            lightHaptic.prepare()
        }
    }

    private func isRetired(_ url: URL) -> Bool {
        let path = url.path.lowercased()
        return path.contains("daily.html") || path.hasSuffix("/data/daily.json") || path.hasSuffix("/daily.json")
    }

    private func isDonate(_ url: URL) -> Bool {
        let host = (url.host ?? "").lowercased()
        let path = url.path.lowercased()
        if path.contains("/pages/donate") { return true }
        if host.contains("fourthwall.com") && path.contains("donate") { return true }
        return false
    }

    private func isItch(_ url: URL) -> Bool {
        (url.host ?? "").lowercased().contains("itch.io")
    }

    private func isYouTube(_ url: URL) -> Bool {
        let host = (url.host ?? "").lowercased()
        if host == "youtu.be" { return true }
        if host == "youtube.com" || host.hasSuffix(".youtube.com") { return true }
        if host == "youtube-nocookie.com" || host.hasSuffix(".youtube-nocookie.com") { return true }
        if host == "googlevideo.com" || host.hasSuffix(".googlevideo.com") { return true }
        if host == "ytimg.com" || host.hasSuffix(".ytimg.com") { return true }
        return false
    }

    private func isOurSite(_ url: URL) -> Bool {
        let host = (url.host ?? "").lowercased()
        return host == "thenostalgiapro.com" || host == "www.thenostalgiapro.com" || host == "nostalgiapro.github.io"
    }

    private func openExternal(_ url: URL) {
        let safari = SFSafariViewController(url: url)
        safari.preferredBarTintColor = ShelfChrome.dark
        safari.preferredControlTintColor = ShelfChrome.cream
        present(safari, animated: true)
    }

    @objc private func goBack() {
        lightHaptic.impactOccurred()
        bridge.webView?.goBack()
    }

    @objc private func shareCurrent() {
        lightHaptic.impactOccurred()
        let webView = bridge.webView
        webView?.evaluateJavaScript("document.title") { [weak self] result, _ in
            guard let self else { return }
            let title = (result as? String).flatMap { $0.isEmpty ? nil : $0 } ?? "Nostalgia Pro"
            let path = webView?.url?.path ?? "/"
            let page = URL(string: "https://thenostalgiapro.com" + (path.isEmpty ? "/" : path))
            var items: [Any] = [title]
            if let page { items.append(page) }
            let sheet = UIActivityViewController(activityItems: items, applicationActivities: nil)
            if let pop = sheet.popoverPresentationController {
                pop.barButtonItem = self.shareItem
            }
            self.present(sheet, animated: true)
        }
    }

    @objc private func onOpenURL(_ note: Notification) {
        guard let url = note.object as? URL else { return }
        ShelfRoutes.deliver(url: url)
    }
}

final class ShelfBridgeController: CAPBridgeViewController {
    weak var host: ShelfShellController?
    private var navGate: NavGate?
    private var scriptBridge: ShelfScriptBridge?

    override func capacitorDidLoad() {
        super.capacitorDidLoad()
        guard let webView else { return }
        webView.backgroundColor = ShelfChrome.dark
        webView.scrollView.backgroundColor = ShelfChrome.dark
        webView.isOpaque = true
        setStatusBarStyle(.lightContent)

        let userScript = WKUserScript(source: ShelfUserScript.source, injectionTime: .atDocumentStart, forMainFrameOnly: true)
        webView.configuration.userContentController.addUserScript(userScript)
        let bridge = ShelfScriptBridge()
        bridge.shell = host
        scriptBridge = bridge
        webView.configuration.userContentController.add(bridge, name: "npShell")

        let gate = NavGate()
        gate.shell = host
        gate.forwardNav = webView.navigationDelegate
        gate.forwardUI = webView.uiDelegate
        navGate = gate
        webView.navigationDelegate = gate
        webView.uiDelegate = gate
    }
}

final class ShelfScriptBridge: NSObject, WKScriptMessageHandler {
    weak var shell: ShelfShellController?

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        let origin = message.frameInfo.securityOrigin
        if origin.protocol.lowercased() != "capacitor" { return }
        guard message.name == "npShell",
              let body = message.body as? [String: Any],
              let type = body["type"] as? String else { return }
        if type == "haptic" {
            let style = (body["style"] as? String) ?? "light"
            shell?.playHaptic(style: style)
        }
    }
}

final class NavGate: NSObject, WKNavigationDelegate, WKUIDelegate {
    weak var shell: ShelfShellController?
    weak var forwardNav: WKNavigationDelegate?
    weak var forwardUI: WKUIDelegate?

    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        if let url = navigationAction.request.url, shell?.handleNavigation(url, action: navigationAction, webView: webView) == true {
            decisionHandler(.cancel)
            return
        }
        let actionSelector = Selector(("webView:decidePolicyForNavigationAction:decisionHandler:"))
        if let forwardNav, forwardNav.responds(to: actionSelector) {
            forwardNav.webView?(webView, decidePolicyFor: navigationAction, decisionHandler: decisionHandler)
        } else {
            decisionHandler(.allow)
        }
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        shell?.webDidFinish(webView)
        forwardNav?.webView?(webView, didFinish: navigation)
    }

    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        forwardNav?.webView?(webView, didFail: navigation, withError: error)
        shell?.hideSplash()
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        forwardNav?.webView?(webView, didFailProvisionalNavigation: navigation, withError: error)
        shell?.hideSplash()
    }

    func webView(_ webView: WKWebView, decidePolicyFor navigationResponse: WKNavigationResponse, decisionHandler: @escaping (WKNavigationResponsePolicy) -> Void) {
        let responseSelector = Selector(("webView:decidePolicyForNavigationResponse:decisionHandler:"))
        if let forwardNav, forwardNav.responds(to: responseSelector) {
            forwardNav.webView?(webView, decidePolicyFor: navigationResponse, decisionHandler: decisionHandler)
        } else {
            decisionHandler(.allow)
        }
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        forwardNav?.webViewWebContentProcessDidTerminate?(webView)
    }

    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let url = navigationAction.request.url {
            _ = shell?.handleNavigation(url, action: navigationAction, webView: webView)
        }
        return nil
    }

    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
        let selector = Selector(("webView:runJavaScriptAlertPanelWithMessage:initiatedByFrame:completionHandler:"))
        if let forwardUI, forwardUI.responds(to: selector) {
            forwardUI.webView?(webView, runJavaScriptAlertPanelWithMessage: message, initiatedByFrame: frame, completionHandler: completionHandler)
        } else {
            completionHandler()
        }
    }

    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        let selector = Selector(("webView:runJavaScriptConfirmPanelWithMessage:initiatedByFrame:completionHandler:"))
        if let forwardUI, forwardUI.responds(to: selector) {
            forwardUI.webView?(webView, runJavaScriptConfirmPanelWithMessage: message, initiatedByFrame: frame, completionHandler: completionHandler)
        } else {
            completionHandler(false)
        }
    }

    func webView(_ webView: WKWebView, runJavaScriptTextInputPanelWithPrompt prompt: String, defaultText: String?, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (String?) -> Void) {
        let selector = Selector(("webView:runJavaScriptTextInputPanelWithPrompt:defaultText:initiatedByFrame:completionHandler:"))
        if let forwardUI, forwardUI.responds(to: selector) {
            forwardUI.webView?(webView, runJavaScriptTextInputPanelWithPrompt: prompt, defaultText: defaultText, initiatedByFrame: frame, completionHandler: completionHandler)
        } else {
            completionHandler(nil)
        }
    }
}

enum ShelfUserScript {
    static let source = """
    (function () {
      var ua = navigator.userAgent || "";
      if (ua.indexOf("NostalgiaProShelf") < 0) return;
      try {
        sessionStorage.setItem("np-ios-app", "1");
        sessionStorage.setItem("np-twa", "1");
        sessionStorage.setItem("npInApp", "1");
      } catch (e) {}
      var root = document.documentElement;
      root.classList.add("np-twa", "np-ios-app");
      var css = document.createElement("style");
      css.textContent = "html.np-twa [data-donate],html.np-twa a[href*='/pages/donate'],html.np-ios-app a[href*='itch.io'],a[href*='daily.html'],.ht-daily,.ht-act-daily{display:none!important}";
      root.appendChild(css);
      try {
        if (navigator.serviceWorker) {
          navigator.serviceWorker.register = function () { return Promise.resolve(); };
        }
      } catch (e) {}
      function post(msg) {
        try { window.webkit.messageHandlers.npShell.postMessage(msg); } catch (e) {}
      }
      function haptic(kind) {
        var style = kind === "medium" ? "MEDIUM" : "LIGHT";
        try {
          var cap = window.Capacitor;
          if (cap && cap.isPluginAvailable && cap.isPluginAvailable("Haptics")) {
            cap.registerPlugin("Haptics").impact({ style: style });
            return;
          }
        } catch (e) {}
        post({ type: "haptic", style: kind || "light" });
      }
      var last = 0;
      document.addEventListener("pointerdown", function (e) {
        var t = e.target;
        if (!t || !t.closest) return;
        var hit = t.closest("canvas, button, .np-btn, .pill, .tab, .abtn, .cart-item");
        if (!hit) return;
        var now = Date.now();
        if (now - last < 90) return;
        last = now;
        haptic(hit.tagName === "CANVAS" ? "medium" : "light");
      }, true);
      function scrub(node) {
        if (!node || !node.querySelectorAll) return;
        var links = node.querySelectorAll("a[href*='itch.io']");
        for (var i = 0; i < links.length; i++) {
          links[i].setAttribute("href", "/play/?app=ios");
          links[i].removeAttribute("target");
        }
        var donate = node.querySelectorAll("[data-donate], a[href*='/pages/donate']");
        for (var j = 0; j < donate.length; j++) donate[j].hidden = true;
        var daily = node.querySelectorAll("a[href*='daily.html'], .ht-daily, .ht-act-daily");
        for (var d = 0; d < daily.length; d++) daily[d].remove();
      }
      document.addEventListener("DOMContentLoaded", function () { scrub(document); });
      try {
        new MutationObserver(function (recs) {
          for (var i = 0; i < recs.length; i++) {
            var nodes = recs[i].addedNodes;
            for (var n = 0; n < nodes.length; n++) if (nodes[n].querySelectorAll) scrub(nodes[n]);
          }
        }).observe(root, { childList: true, subtree: true });
      } catch (e) {}
    })();
    """
}

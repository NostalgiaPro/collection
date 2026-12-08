import UIKit

// SwiftUI owns the window. This scene delegate only receives home-screen quick actions,
// which SwiftUI does not surface. URL delivery stays on App.swift's onOpenURL.
class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        if let shortcut = connectionOptions.shortcutItem {
            ShelfRoutes.deliver(shortcut: shortcut)
        }
    }

    func windowScene(_ windowScene: UIWindowScene, performActionFor shortcutItem: UIApplicationShortcutItem, completionHandler: @escaping (Bool) -> Void) {
        ShelfRoutes.deliver(shortcut: shortcutItem)
        completionHandler(true)
    }
}

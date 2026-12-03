import SwiftUI
import Capacitor

@main
struct CapacitorApp: App {
    @UIApplicationDelegateAdaptor(AppDelegate.self) var appDelegate

    var body: some Scene {
        WindowGroup {
            ShelfRootView()
                .ignoresSafeArea()
                .background(Color(red: 16 / 255, green: 18 / 255, blue: 25 / 255))
                .onOpenURL { url in
                    NotificationCenter.default.post(name: .shelfOpenURL, object: url)
                    ShelfRoutes.deliver(url: url)
                    SceneDelegateProxy.shared.handle(openURL: url)
                }
                .onContinueUserActivity(NSUserActivityTypeBrowsingWeb) { activity in
                    SceneDelegateProxy.shared.handle(userActivity: activity)
                }
        }
    }
}

import SwiftUI
import UIKit
import WidgetKit

/// Comme l'appli : elle passe derrière, elle demande aux widgets de se redessiner (« -fois 3 » : trois fois de suite).
final class Derriere: NSObject, UIApplicationDelegate {
    func application(_ a: UIApplication, didFinishLaunchingWithOptions o: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        let args = ProcessInfo.processInfo.arguments
        let fois = args.firstIndex(of: "-fois").flatMap { args.count > $0 + 1 ? Int(args[$0 + 1]) : nil } ?? 1
        NotificationCenter.default.addObserver(forName: UIApplication.didEnterBackgroundNotification, object: nil, queue: .main) { _ in
            let t = a.beginBackgroundTask()
            for i in 0..<fois { DispatchQueue.main.asyncAfter(deadline: .now() + 2.5 + Double(i) * 1.5) { WidgetCenter.shared.reloadAllTimelines() } }
            DispatchQueue.main.asyncAfter(deadline: .now() + 14) { a.endBackgroundTask(t) }
        }
        return true
    }
}

@main struct Film: App {
    @UIApplicationDelegateAdaptor(Derriere.self) var derriere
    var body: some Scene { WindowGroup { Color(red: 0.96, green: 0.94, blue: 1).ignoresSafeArea() } }
}

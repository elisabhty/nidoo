import SwiftUI
import UIKit
import WidgetKit

/// Une appli vide : elle demande aux widgets de se redessiner quand on l'ouvre, et « Notre maison » quand on la quitte, comme Nidoo.
@main struct Film: App {
    var body: some Scene {
        WindowGroup {
            Color(red: 0.96, green: 0.94, blue: 1).ignoresSafeArea()
                .onAppear { WidgetCenter.shared.reloadAllTimelines() }
                .onReceive(NotificationCenter.default.publisher(for: UIApplication.didEnterBackgroundNotification)) { _ in WidgetCenter.shared.reloadTimelines(ofKind: "NidooMaison") }
        }
    }
}

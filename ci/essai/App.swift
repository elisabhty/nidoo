import SwiftUI
import Intents
@main struct Essai: App {
    var body: some Scene {
        WindowGroup {
            Color(red: 0.96, green: 0.94, blue: 1).ignoresSafeArea().onAppear {
                Siri.demander { e in print("SIRI", e) }
            }
        }
    }
}

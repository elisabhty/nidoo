import SwiftUI
import UIKit
import WidgetKit

/// La déco de Noël, donnée comme par le pont de Nidoo (NidooPlugin.deco) : d'abord sans images, puis avec celles qui manquent.
private func decorer() {
    guard let u = Bundle.main.url(forResource: "decos", withExtension: "json"), let texte = try? String(contentsOf: u, encoding: .utf8),
          let noel = texte.split(separator: "\n").first(where: { $0.contains("\"id\":\"noel\"") }) else { return }
    let json = "[" + String(noel).trimmingCharacters(in: CharacterSet(charactersIn: ",")).replacingOccurrences(of: "2001-01-02", with: "2099-12-31").replacingOccurrences(of: "\"du\":\"2099-12-31\"", with: "\"du\":\"2000-01-01\"") + "]"
    let manquent = Decos.garder(json, [:]).manquent
    let images = Dictionary(uniqueKeysWithValues: manquent.compactMap { n in Bundle.main.url(forResource: n, withExtension: "webp").flatMap { try? Data(contentsOf: $0) }.map { (n, $0) } })
    let r = Decos.garder(json, images)
    NSLog("NIDOOESSAI deco : %d manquaient, il en manque %d, change %d", manquent.count, r.manquent.count, r.change ? 1 : 0)
}

/// Une appli vide : elle demande aux widgets de se redessiner quand on l'ouvre, et « Notre maison » quand on la quitte, comme Nidoo.
@main struct Film: App {
    var body: some Scene {
        WindowGroup {
            Color(red: 0.96, green: 0.94, blue: 1).ignoresSafeArea()
                .onAppear {
                    decorer()
                    WidgetCenter.shared.reloadAllTimelines()
                }
                .onReceive(NotificationCenter.default.publisher(for: UIApplication.didEnterBackgroundNotification)) { _ in WidgetCenter.shared.reloadTimelines(ofKind: "NidooMaison") }
        }
    }
}

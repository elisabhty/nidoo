import ActivityKit
import SwiftUI
import UIKit
import WidgetKit

// Une petite appli d'essai (jamais livrée) : elle donne aux vrais widgets une famille, les images de ses gestes, un serveur
// (celui de serveur.py), et lance les activités en direct.
@main
struct Essai: App {
    var body: some Scene { WindowGroup { Color(red: 0.95, green: 0.92, blue: 1).ignoresSafeArea().onAppear { preparer() } } }

    private func preparer() {
        let d = Partage.reglages
        let args = ProcessInfo.processInfo.arguments
        d.set("http://127.0.0.1:8787", forKey: "url")
        d.set("publique", forKey: "apikey")
        d.set("nw_" + String(repeating: "a", count: 64), forKey: "cle")
        if args.contains("-neuf") { for k in ["etat", "etat_le", "local", "cle_refusee"] { d.removeObject(forKey: k) } }
        let images = Bundle.main.resourceURL!.appendingPathComponent("images")
        for f in (try? FileManager.default.contentsOfDirectory(at: images, includingPropertiesForKeys: nil)) ?? [] where f.pathExtension == "png" {
            try? Data(contentsOf: f).write(to: Partage.fichierPerso(f.deletingPathExtension().lastPathComponent), options: .atomic)
        }
        WidgetCenter.shared.reloadAllTimelines()
        Task {
            for a in Activity<RendezVous>.activities { await a.end(nil, dismissalPolicy: .immediate) }
            for a in Activity<GesteDirect>.activities { await a.end(nil, dismissalPolicy: .immediate) }
            if args.contains("-rdv") {
                let s = RendezVous.ContentState(titre: "Dentiste de Léa", debut: Date().addingTimeInterval(42 * 60), lieu: "Cabinet du Dr Martin", avec: "Avec Léa et Papa",
                                                apres: "route", gens: ["lea", "papa"], depuis: Date().addingTimeInterval(-50 * 60))
                do { _ = try Activity.request(attributes: RendezVous(id: "e1", genre: "rdv"), content: ActivityContent(state: s, staleDate: s.debut), pushType: nil) } catch { print("RDV", error) }
            }
            if args.contains("-geste") {
                let k = args.last ?? "calin"
                do { _ = try Activity.request(attributes: GesteDirect(id: "g0", de: "mamie", nom: "Mamie", moi: "moi", monNom: "Elisa"), content: ActivityContent(state: .init(k: k, mot: k == "mot" ? "Tu as oublié ton écharpe, ma chérie. Je te la garde au chaud !" : nil), staleDate: nil), pushType: nil) } catch { print("GESTE", error) }
            }
        }
    }
}

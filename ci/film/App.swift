import ActivityKit
import SwiftUI
import WidgetKit

@main struct Film: App {
    var body: some Scene {
        WindowGroup { Color(red: 0.96, green: 0.94, blue: 1).ignoresSafeArea().task { await Self.direct() } }
    }

    /// Une activité en direct, au choix de l'argument de lancement.
    static func direct() async {
        guard let k = ProcessInfo.processInfo.arguments.first(where: { $0.hasPrefix("direct:") })?.dropFirst(7) else { return }
        for a in Activity<RendezVous>.activities { await a.end(nil, dismissalPolicy: .immediate) }
        for a in Activity<GesteDirect>.activities { await a.end(nil, dismissalPolicy: .immediate) }
        for a in Activity<GardeNuit>.activities { await a.end(nil, dismissalPolicy: .immediate) }
        let d = Date()
        do {
            switch k {
            case "rdv":
                _ = try Activity.request(attributes: RendezVous(id: "e1", genre: "sortie"), content: .init(state: .init(titre: "Marché de Noël de la Villette", debut: d.addingTimeInterval(6418), lieu: "Marché de Noël de la Villette", avec: nil, apres: "route", gens: nil, depuis: d.addingTimeInterval(-500)), staleDate: nil), pushType: nil)
            case let t where t.hasPrefix("t-"):
                _ = try Activity.request(attributes: RendezVous(id: "e1", genre: "sortie"), content: .init(state: .init(titre: "Marché de Noël", debut: d.addingTimeInterval(6418), lieu: "La Villette", avec: String(t.dropFirst(2)), apres: "route", gens: nil, depuis: d.addingTimeInterval(-500)), staleDate: nil), pushType: nil)
            case let t where t.hasPrefix("c-"):
                // la règle de l'appli : le cercle entier, deux heures
                _ = try Activity.request(attributes: RendezVous(id: "e1", genre: "sortie"), content: .init(state: .init(titre: "Fête foraine", debut: d.addingTimeInterval((Double(t.dropFirst(2)) ?? 60) * 60 + 20), lieu: "Place du marché", avec: nil, apres: "route", gens: nil, depuis: nil), staleDate: nil), pushType: nil)
            case let t where t.hasPrefix("m-"):
                // l'ancienne règle : plein au moment où l'on ouvre l'appli
                _ = try Activity.request(attributes: RendezVous(id: "e1", genre: "sortie"), content: .init(state: .init(titre: "Fête foraine", debut: d.addingTimeInterval((Double(t.dropFirst(2)) ?? 5) * 60), lieu: "Place du marché", avec: nil, apres: "route", gens: nil, depuis: d), staleDate: nil), pushType: nil)
            case "garde":
                _ = try Activity.request(attributes: GardeNuit(cle: "n1"), content: .init(state: .init(bebes: [.init(id: "b", n: "Lou", repas: "sein", dernier: d.addingTimeInterval(-5400), genre: "gauche", suivant: "droit")], depuis: d, jusqua: d.addingTimeInterval(20000), fin: "7 h"), staleDate: nil), pushType: nil)
            default:
                _ = try Activity.request(attributes: GesteDirect(id: "g1", de: "m", nom: "Mamie", moi: "e", monNom: "Elisa"), content: .init(state: .init(k: String(k)), staleDate: nil), pushType: nil)
            }
            print("DIRECT ok", k)
        } catch { print("DIRECT rate", error) }
    }
}

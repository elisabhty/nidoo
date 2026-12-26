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
            case "rdv", "rdv28", "rdv45", "rdv80":
                let (t, l, g, a): (String, String, [String]?, String) = k == "rdv28" ? ("Marché de Noël de la Villette", "Marché de Noël de la Villette", nil, "route")
                    : k == "rdv45" ? ("Réunion parents-professeurs de Tom au collège", "12 avenue du Général de Gaulle, 91100 Corbeil-Essonnes", ["exemple:ex-4", "exemple:ex-3"], "route")
                    : k == "rdv80" ? ("Spectacle de fin d’année de la chorale et de l’orchestre du conservatoire de Paris", "Salle des fêtes", ["exemple:ex-2", "exemple:ex-3", "exemple:ex-4"], "billet")
                    : ("Dentiste de Léa", "Cabinet du Dr Martin", ["exemple:ex-4", "exemple:ex-3"], "route")
                _ = try Activity.request(attributes: RendezVous(id: "e1", genre: "sortie"), content: .init(state: .init(titre: t, debut: d.addingTimeInterval(6418), lieu: l, avec: nil, apres: a, gens: g, depuis: d.addingTimeInterval(-500)), staleDate: nil), pushType: nil)
            case let t where t.hasPrefix("t-"):
                _ = try Activity.request(attributes: RendezVous(id: "e1", genre: "sortie"), content: .init(state: .init(titre: "Marché de Noël", debut: d.addingTimeInterval(6418), lieu: "La Villette", avec: String(t.dropFirst(2)), apres: "route", gens: nil, depuis: d.addingTimeInterval(-500)), staleDate: nil), pushType: nil)
            case "garde":
                _ = try Activity.request(attributes: GardeNuit(cle: "n1"), content: .init(state: .init(bebes: [.init(id: "b", n: "Lou", repas: "sein", dernier: d.addingTimeInterval(-5400), genre: "gauche", suivant: "droit")], depuis: d, jusqua: d.addingTimeInterval(20000), fin: "7 h"), staleDate: nil), pushType: nil)
            default:
                // « coeur-L » : sans personnages (les initiales) ; « coeur-P » : avec leurs poses
                let q = k.split(separator: "-"), genre = String(q[0]), perso = q.count > 1 && q[1] == "P"
                _ = try Activity.request(attributes: GesteDirect(id: "g-\(UUID().uuidString)", de: perso ? (genre == "coeur" ? "exemple:ex-1" : "exemple:ex-2") : "m", nom: "Mamie", moi: perso ? "exemple:ex-1" : "e", monNom: "Elisa"), content: .init(state: .init(k: genre, mot: genre == "mot" ? "Bravo pour ton contrôle, on est fiers de toi" : nil), staleDate: nil), pushType: nil)
            }
            print("DIRECT ok", k)
        } catch { print("DIRECT rate", error) }
    }
}

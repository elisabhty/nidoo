import ActivityKit
import AppIntents
import Foundation
import WidgetKit

/// L'activité en direct d'un geste reçu (Elisa, 25 déc. : « retranscrire de la manière la plus mignonne les gestes, câlin
/// etc., pour celui qui reçoit, et la possibilité de le rendre ») : Mamie te fait un câlin dans l'île dynamique et sur
/// l'écran verrouillé, avec le bouton pour le lui rendre. L'appli la lance tant qu'un geste attend une réponse
/// (NidooPlugin), l'extension des widgets la dessine (VuesDirect.swift).
@available(iOS 16.2, *)
struct GesteDirect: ActivityAttributes {
    struct ContentState: Codable, Hashable {
        /// coeur, calin, courage, bisou, mot ; et le petit mot
        var k: String
        var mot: String? = nil
        /// ce que je viens de lui renvoyer : on le voit un instant, puis l'activité s'en va
        var rendu: String? = nil
        /// le renvoi n'est pas parti (pas de réseau) : le bouton propose de réessayer
        var rate: Bool? = nil
    }

    /// le geste, celui qui l'a envoyé (son identifiant, son prénom), et moi (« Allez Elisa ! »)
    var id: String
    var de: String
    var nom: String
    var moi: String
    var monNom: String
}

/// « Rendre le câlin », depuis l'île dynamique ou l'écran verrouillé. Le bouton d'une activité en direct tourne dans
/// l'appli, qu'iOS réveille sans l'ouvrir ; ceux des widgets, eux, tournent dans leur extension (Gestes.swift).
@available(iOS 17.0, *)
struct RendreDirect: LiveActivityIntent {
    static var title: LocalizedStringResource = "Rendre le geste"
    static var isDiscoverable: Bool = false

    @Parameter(title: "Attention") var id: String
    @Parameter(title: "À") var a: String
    @Parameter(title: "Geste") var k: String

    init() {}
    init(id: String, a: String, k: String) {
        self.id = id
        self.a = a
        self.k = k
    }

    func perform() async throws -> some IntentResult {
        let id = self.id, a = self.a, k = self.k
        let parti = await Attentions.envoyer(a: a, k: k, pour: id)
        for activite in Activity<GesteDirect>.activities where activite.attributes.id == id {
            var etat = activite.content.state
            etat.rendu = parti ? k : nil
            etat.rate = parti ? nil : true
            let contenu = ActivityContent(state: etat, staleDate: nil)
            await activite.update(contenu)
            guard parti else { continue }
            // le temps de voir le câlin rendu
            try? await Task.sleep(nanoseconds: 4_000_000_000)
            await activite.end(contenu, dismissalPolicy: .immediate)
        }
        return .result()
    }
}

/// Envoyer un geste avec la clé widget, hors des widgets : l'état de la maison que le serveur rend est gardé pour eux.
enum Attentions {
    static func envoyer(a: String, k: String, pour id: String) async -> Bool {
        guard Partage.branche, let base = Partage.url, let apikey = Partage.apikey, let cle = Partage.cle,
              let url = URL(string: base + "/rest/v1/rpc/widget_agir")
        else { return false }
        var requete = URLRequest(url: url, timeoutInterval: 12)
        requete.httpMethod = "POST"
        requete.setValue("application/json", forHTTPHeaderField: "Content-Type")
        requete.setValue(apikey, forHTTPHeaderField: "apikey")
        let corps: [String: Any] = ["p_key": cle, "p_action": "attention", "p_args": ["a": a, "k": k]]
        requete.httpBody = try? JSONSerialization.data(withJSONObject: corps)
        guard let r = try? await URLSession.shared.data(for: requete),
              let http = r.1 as? HTTPURLResponse, http.statusCode < 300
        else { return false }
        let d = Partage.reglages
        d.set(r.0, forKey: "etat")
        d.set(Date().timeIntervalSince1970, forKey: "etat_le")
        noter(id: id, a: a, k: k)
        WidgetCenter.shared.reloadAllTimelines()
        return true
    }

    /// Ce que le widget « Câlins et bisous » garde pour lui (Local, dans Modeles.swift) : ce geste a sa réponse, et celui qui
    /// vient de partir, à montrer un moment.
    private static func noter(id: String, a: String, k: String) {
        let d = Partage.reglages
        var local: [String: Any] = [:]
        if let data = d.data(forKey: "local"), let lu = try? JSONSerialization.jsonObject(with: data) as? [String: Any] { local = lu }
        let le = Date().timeIntervalSince1970
        local["envoi"] = ["a": a, "k": k, "le": le] as [String: Any]
        var rendus = local["rendus"] as? [String: Double] ?? [:]
        rendus[id] = le
        local["rendus"] = rendus
        if let data = try? JSONSerialization.data(withJSONObject: local) { d.set(data, forKey: "local") }
    }
}

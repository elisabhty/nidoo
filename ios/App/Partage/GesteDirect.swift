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
        guard EnRoute.commencer(id) else { return .result() }
        defer { EnRoute.finir(id) }
        // tout de suite, sans attendre le réseau : ils se serrent, les cœurs s'envolent
        let debut = Date()
        await Self.montrer(id, rendu: k)
        let parti = await Attentions.envoyer(a: a, k: k, pour: id)
        // (une seconde fois : au réveil de l'appli, iOS ne connaît pas toujours l'activité du premier coup)
        await Self.montrer(id, rendu: parti ? k : nil)
        guard parti else { return .result() }
        // le temps de voir le câlin rendu
        let reste = 4 - Date().timeIntervalSince(debut)
        if reste > 0 { try? await Task.sleep(nanoseconds: UInt64(reste * 1_000_000_000)) }
        for x in Activity<GesteDirect>.activities where x.attributes.id == id { await x.end(x.content, dismissalPolicy: .immediate) }
        return .result()
    }

    /// Rendu, ou pas parti : le bouton propose de réessayer.
    private static func montrer(_ id: String, rendu: String?) async {
        for x in Activity<GesteDirect>.activities where x.attributes.id == id {
            var etat = x.content.state
            etat.rendu = rendu
            etat.rate = rendu == nil ? true : nil
            if etat != x.content.state { await x.update(ActivityContent(state: etat, staleDate: nil)) }
        }
    }
}

/// Les gestes qu'on est en train de rendre : un double toucher n'en envoie qu'un, et l'appli qui se réveille pour l'envoyer
/// n'efface pas l'île avant qu'on ait vu le câlin rendu.
enum EnRoute {
    private static let verrou = NSLock()
    private static var ids: Set<String> = []

    static func commencer(_ id: String) -> Bool {
        verrou.lock()
        defer { verrou.unlock() }
        return ids.insert(id).inserted
    }

    static func finir(_ id: String) {
        verrou.lock()
        defer { verrou.unlock() }
        ids.remove(id)
    }

    static func contient(_ id: String) -> Bool {
        verrou.lock()
        defer { verrou.unlock() }
        return ids.contains(id)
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
        Fraicheur.lu(r.0)
        noter(id: id, a: a, k: k)
        Fraicheur.redessiner()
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

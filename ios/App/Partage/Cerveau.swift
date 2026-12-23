import Foundation
import JavaScriptCore

/// L'intelligence de l'appli, lue par Siri sans ouvrir la page : cerveau.js est fabriqué à partir de src/lib/siriCerveau.ts
/// (scripts/siri_cerveau.mjs). « Dentiste de Léa mardi à 15 h » donne la même ligne que tapé dans Nidoo : le nom, le jour,
/// l'heure, la personne, la catégorie. Rien ne quitte l'iPhone pour ça.
struct Compris {
    /// les lignes à écrire, telles que le serveur les attend (public.widget_noter)
    var lignes: [[String: Any]] = []
    /// ce qu'il faut encore demander : "quoi", "genre", "quand", "heure" ; nil : tout y est
    var manque: String?
    var question = ""
    var emoji = "✨"
    var titre = ""
    var detail = ""
    var dit = ""
}

enum Cerveau {
    /// Le fichier, à côté de l'appli ou de l'extension (l'essai de ci/siri le donne lui-même).
    static var fichier = Bundle.main.url(forResource: "cerveau", withExtension: "js")

    private static let moteur: JSContext? = {
        guard let u = fichier, let code = try? String(contentsOf: u, encoding: .utf8), let c = JSContext() else { return nil }
        c.evaluateScript(code)
        guard let f = c.objectForKeyedSubscript("lire"), !f.isUndefined else { return nil }
        return c
    }()

    /// Ce que l'appli sait de la maison (src/lib/siri.ts) : les prénoms, les lieux, les derniers événements.
    static var contexte: String { Partage.reglages.string(forKey: "siri_contexte") ?? #"{"moi":"","membres":[]}"# }

    /// `genre` : "auto", "course", "tache", "evenement", "envie", "lieu", "repas", "mot". nil : le cerveau n'a pas pu démarrer.
    static func lire(_ genre: String, _ texte: String, quand: String? = nil, heure: String? = nil, contexte: String? = nil, le: Date = Date()) -> Compris? {
        var d: [String: Any] = ["genre": genre, "texte": texte, "le": ISO8601DateFormatter().string(from: le)]
        if let quand { d["quand"] = quand }
        if let heure { d["heure"] = heure }
        guard let demande = try? JSONSerialization.data(withJSONObject: d), let f = moteur?.objectForKeyedSubscript("lire"),
              let rendu = f.call(withArguments: [String(decoding: demande, as: UTF8.self), contexte ?? self.contexte]), rendu.isString,
              let o = try? JSONSerialization.jsonObject(with: Data(rendu.toString().utf8)) as? [String: Any] else { return nil }
        return Compris(lignes: o["lignes"] as? [[String: Any]] ?? [], manque: o["manque"] as? String, question: o["question"] as? String ?? "",
                       emoji: o["emoji"] as? String ?? "✨", titre: o["titre"] as? String ?? "", detail: o["detail"] as? String ?? "", dit: o["dit"] as? String ?? "")
    }
}

import Foundation
import JavaScriptCore

/// L'intelligence de l'appli, lue par Siri sans ouvrir la page : cerveau.js est fabriqué à partir de src/lib/siriCerveau.ts
/// (scripts/siri_cerveau.mjs). « Dentiste de Léa mardi à 15 h » donne la même ligne que tapé dans Nidoo : le nom, le jour,
/// l'heure, la personne, la catégorie. Rien ne quitte l'iPhone pour ça.
struct Compris {
    /// les lignes à écrire, telles que le serveur les attend (public.widget_noter)
    var lignes: [[String: Any]] = []
    /// ce qu'il faut encore demander : "quoi", "genre", "quand", "heure", "combien" ; nil : tout y est
    var manque: String?
    var question = ""
    var emoji = "✨"
    var titre = ""
    var detail = ""
    var dit = ""
    /// la même chose sous la carte, qui montre déjà quoi et quand : « C'est noté dans l'agenda. »
    var court = ""
}

enum Cerveau {
    /// Le fichier, à côté de l'appli ou de l'extension (l'essai de ci/siri le donne lui-même).
    static var fichier = Bundle.main.url(forResource: "cerveau", withExtension: "js")

    private static let verrou = NSLock()
    private static var pret: JSContext?
    private static var moteur: JSContext? {
        verrou.lock()
        defer { verrou.unlock() }
        if pret == nil { pret = [appris, fichier].lazy.compactMap { $0 }.compactMap { try? String(contentsOf: $0, encoding: .utf8) }.compactMap(allumer).first }
        return pret
    }

    private static func allumer(_ code: String) -> JSContext? {
        guard let c = JSContext() else { return nil }
        c.evaluateScript(code)
        guard let f = c.objectForKeyedSubscript("lire"), !f.isUndefined else { return nil }
        return c
    }

    // Mieux comprendre sans repasser par Apple : la page donne à l'appli son cerveau du moment (src/lib/siri.ts), le même
    // fichier en plus récent. Gardé seulement s'il lit bien une phrase connue, et jusqu'à la prochaine version de l'appli.
    // (L'extension Siri n'a pas ces réglages : elle garde le sien.)
    private static var version: String { Bundle.main.object(forInfoDictionaryKey: "CFBundleVersion") as? String ?? "" }
    private static var place: URL? { FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask).first?.appendingPathComponent("cerveau.js") }
    private static var appris: URL? { empreinte == nil ? nil : place }
    /// Le cerveau appris par cette version de l'appli ; nil : celui d'origine.
    static var empreinte: String? {
        let d = UserDefaults.standard
        return d.string(forKey: "cerveau_version") == version ? d.string(forKey: "cerveau_empreinte") : nil
    }

    static func apprendre(_ code: String, empreinte: String) -> Bool {
        guard let neuf = allumer(code), let place,
              let r = neuf.objectForKeyedSubscript("lire")?.call(withArguments: [#"{"genre":"auto","texte":"Dentiste demain à 16 h","le":"2026-12-23T15:30:00Z"}"#, #"{"moi":"","membres":[]}"#]), r.isString,
              r.toString().contains(#""titre":"Dentiste""#) else { return false }
        do {
            try FileManager.default.createDirectory(at: place.deletingLastPathComponent(), withIntermediateDirectories: true)
            try code.write(to: place, atomically: true, encoding: .utf8)
        } catch { return false }
        UserDefaults.standard.set(version, forKey: "cerveau_version")
        UserDefaults.standard.set(empreinte, forKey: "cerveau_empreinte")
        verrou.lock()
        pret = neuf
        verrou.unlock()
        return true
    }

    /// Ce que l'appli sait de la maison (src/lib/siri.ts) : les prénoms, les lieux, les derniers événements.
    static var contexte: String { Partage.texte("siri_contexte") ?? #"{"moi":"","membres":[]}"# }

    /// `genre` : "auto", "course", "tache", "evenement", "envie", "lieu", "repas", "mot". nil : le cerveau n'a pas pu démarrer.
    static func lire(_ genre: String, _ texte: String, quand: String? = nil, heure: String? = nil, combien: String? = nil, demander: Bool = false, contexte: String? = nil, le: Date = Date()) -> Compris? {
        var d: [String: Any] = ["genre": genre, "texte": texte, "le": ISO8601DateFormatter().string(from: le)]
        if let quand { d["quand"] = quand }
        if let heure { d["heure"] = heure }
        if let combien { d["combien"] = combien }
        // (« Pour combien de personnes ? » : seulement là où Siri peut poser la question)
        if demander { d["demander"] = true }
        guard let demande = try? JSONSerialization.data(withJSONObject: d), let f = moteur?.objectForKeyedSubscript("lire"),
              let rendu = f.call(withArguments: [String(decoding: demande, as: UTF8.self), contexte ?? self.contexte]), rendu.isString,
              let o = try? JSONSerialization.jsonObject(with: Data(rendu.toString().utf8)) as? [String: Any] else { return nil }
        return Compris(lignes: o["lignes"] as? [[String: Any]] ?? [], manque: o["manque"] as? String, question: o["question"] as? String ?? "",
                       emoji: o["emoji"] as? String ?? "✨", titre: o["titre"] as? String ?? "", detail: o["detail"] as? String ?? "", dit: o["dit"] as? String ?? "", court: o["court"] as? String ?? "")
    }
}

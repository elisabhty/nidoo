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
    // ── une question, une correction (26 déc.) ──
    /// il faut d'abord relire la maison (public.widget_siri_etat), puis redemander
    var besoin = false
    /// pas sur un téléphone verrouillé : l'agenda, déplacer, supprimer
    var prive = false
    /// la réponse est dans `dit` : rien à écrire
    var reponse = false
    /// ce qui change (public.widget_changer), et la question à poser avant (« Supprimer « Dentiste », mardi à 14 h ? »)
    var changements: [[String: Any]] = []
    var confirmer: String?
    /// ce qui sonne sur ce téléphone, une fois écrit : la ligne, et le moment
    var rappels: [(ligne: Int, le: Date, titre: String)] = []
    /// ce que Siri propose une fois que c'est écrit, une seule chose : les courses du plat, un article qui revient (27 déc.)
    var suite: (question: String, lignes: [[String: Any]], dit: String)?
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
    static func lire(_ genre: String, _ texte: String, quand: String? = nil, heure: String? = nil, combien: String? = nil, demander: Bool = false, contexte: String? = nil, le: Date = Date(),
                     peut: Bool = false, sonne: Bool? = nil, frais: String? = nil, dialogue: Bool = false, traduit: Bool = false) -> Compris? {
        var d: [String: Any] = ["genre": genre, "texte": texte, "le": ISO8601DateFormatter().string(from: le)]
        if let quand { d["quand"] = quand }
        if let heure { d["heure"] = heure }
        if let combien { d["combien"] = combien }
        // (« Pour combien de personnes ? » : seulement là où Siri peut poser la question)
        if demander { d["demander"] = true }
        // cette version sait répondre et changer (`peut`), et faire sonner une tâche (`sonne` ; faux : les notifications sont coupées) ;
        // `frais` : la maison vient d'être relue (« oui »), ou il n'y a pas de réseau (« non »)
        if peut { d["peut"] = true }
        if let sonne { d["sonne"] = sonne }
        if let frais { d["frais"] = frais }
        // Siri peut demander avant d'écrire (une allergie), et proposer une chose après (l'extension ne sait pas)
        if dialogue { d["dialogue"] = true }
        // dans la langue de Siri (src/langues/siriLangue.ts) ; `traduit` : la phrase est de nous, en français
        if Langue.siri != "fr" {
            d["langue"] = Langue.siri
            d["locale"] = Langue.siriLocale
            if traduit { d["traduit"] = true }
        }
        guard let demande = try? JSONSerialization.data(withJSONObject: d), let f = moteur?.objectForKeyedSubscript("lire"),
              let rendu = f.call(withArguments: [String(decoding: demande, as: UTF8.self), contexte ?? self.contexte]), rendu.isString,
              let o = try? JSONSerialization.jsonObject(with: Data(rendu.toString().utf8)) as? [String: Any] else { return nil }
        return Compris(lignes: o["lignes"] as? [[String: Any]] ?? [], manque: o["manque"] as? String, question: o["question"] as? String ?? "",
                       emoji: o["emoji"] as? String ?? "✨", titre: o["titre"] as? String ?? "", detail: o["detail"] as? String ?? "", dit: o["dit"] as? String ?? "", court: o["court"] as? String ?? "",
                       besoin: o["besoin"] as? Bool ?? false, prive: o["prive"] as? Bool ?? false, reponse: o["reponse"] as? Bool ?? false,
                       changements: o["changements"] as? [[String: Any]] ?? [], confirmer: o["confirmer"] as? String,
                       rappels: (o["rappels"] as? [[String: Any]] ?? []).compactMap { r in
                           guard let i = r["ligne"] as? Int, let a = (r["a"] as? String).flatMap(moment) else { return nil }
                           return (i, a, r["titre"] as? String ?? "")
                       },
                       suite: (o["suite"] as? [String: Any]).flatMap { s in
                           guard let q = s["question"] as? String, let l = s["lignes"] as? [[String: Any]], !l.isEmpty else { return nil }
                           return (q, l, s["dit"] as? String ?? "")
                       })
    }

    /// Une phrase que l'iPhone compose lui-même (« C'est noté : mangue et pommes. Et avec ça ? »), dans la langue de Siri.
    static func dire(_ t: String) -> String {
        let l = Langue.siri
        guard l != "fr" else { return t }
        guard let f = moteur?.objectForKeyedSubscript("dire"), !f.isUndefined,
              let d = try? JSONSerialization.data(withJSONObject: ["langue": l, "locale": Langue.siriLocale, "ecrits": Proche.tous(contexte).map(\.nom)]),
              let r = f.call(withArguments: [t, String(decoding: d, as: UTF8.self)]), r.isString else { return Langue.tr(t) }
        return r.toString()
    }

    /// « 2026-12-27T17:00:00.000Z », tel que l'écrit le cerveau.
    static func moment(_ iso: String) -> Date? {
        let f = ISO8601DateFormatter()
        f.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        return f.date(from: iso)
    }

    /// Ce que l'appli sait de la maison, avec ce que le serveur vient de dire (l'agenda, les tâches, les courses, le menu).
    static func contexte(avec etat: [String: Any]?) -> String {
        guard let etat, var c = (try? JSONSerialization.jsonObject(with: Data(contexte.utf8))) as? [String: Any] else { return contexte }
        for k in ["evenements", "taches", "courses", "menus", "derniers"] { if let v = etat[k] { c[k] = v } }
        return (try? JSONSerialization.data(withJSONObject: c)).map { String(decoding: $0, as: UTF8.self) } ?? contexte
    }
}

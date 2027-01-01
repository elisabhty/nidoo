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
    /// « un câlin à Papa et du lait » : les gestes à envoyer, à part du reste (28 déc.)
    var gestes: [(geste: GesteDit, a: [Proche])] = []
    /// ce que cette question demande de relire en plus de la maison : la garde, les nuits, le budget (28 déc.)
    var plus: [String] = []
    /// ce que l'iPhone écrit lui-même : un biberon dans les nuits du bébé
    var appels: [(fonction: String, args: [String: Any])] = []
    /// « ajoute du pain et supprime le lait » : la deuxième chose, faite après la première
    var puis: [Compris] = []
    /// « un rendez-vous demain à 7 h », sans dire lequel : le jour et l'heure, à garder pour la réponse
    var garde: String?
    /// (la suite d'une demande dont le début est fait : un non n'annule que celle-ci)
    var ensuite = false
}

extension Compris {
    /// Ce que rend le cerveau (src/lib/siriCerveau.ts, ComprisSiri).
    init(_ o: [String: Any]) {
        self.init(lignes: o["lignes"] as? [[String: Any]] ?? [], manque: o["manque"] as? String, question: o["question"] as? String ?? "",
                  emoji: o["emoji"] as? String ?? "✨", titre: o["titre"] as? String ?? "", detail: o["detail"] as? String ?? "", dit: o["dit"] as? String ?? "", court: o["court"] as? String ?? "",
                  besoin: o["besoin"] as? Bool ?? false, prive: o["prive"] as? Bool ?? false, reponse: o["reponse"] as? Bool ?? false,
                  changements: o["changements"] as? [[String: Any]] ?? [], confirmer: o["confirmer"] as? String)
        for r in o["rappels"] as? [[String: Any]] ?? [] {
            guard let i = r["ligne"] as? Int, let a = (r["a"] as? String).flatMap(Cerveau.moment) else { continue }
            rappels.append((ligne: i, le: a, titre: r["titre"] as? String ?? ""))
        }
        if let s = o["suite"] as? [String: Any], let q = s["question"] as? String, let l = s["lignes"] as? [[String: Any]], !l.isEmpty { suite = (question: q, lignes: l, dit: s["dit"] as? String ?? "") }
        plus = (o["plus"] as? [String] ?? []).filter(Cerveau.sources.contains)
        for a in o["appels"] as? [[String: Any]] ?? [] {
            guard let f = a["fonction"] as? String, f == "widget_nuit_noter", let args = a["args"] as? [String: Any] else { continue }
            appels.append((fonction: f, args: args))
        }
        puis = (o["puis"] as? [String: Any]).map { [Compris($0)] } ?? []
        garde = o["garde"] as? String
    }
}

enum Cerveau {
    /// Le fichier, à côté de l'appli ou de l'extension (l'essai de ci/siri le donne lui-même).
    static var fichier = Bundle.main.url(forResource: "cerveau", withExtension: "js")

    private static let verrou = NSLock()
    private static var pret: JSContext?
    private static var moteur: JSContext? {
        verrou.lock()
        defer { verrou.unlock() }
        if pret == nil { pret = prete.flatMap(allumer) ?? [appris, fichier].lazy.compactMap { $0 }.compactMap { try? String(contentsOf: $0, encoding: .utf8) }.compactMap(allumer).first }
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
    // L'extension Siri n'a pas ces réglages : l'appli le lui prête, serré, dans le trousseau partagé (28 déc. : la phrase libre et les
    // raccourcis pouvaient comprendre différemment jusqu'à la version suivante).
    private static var prete: String? {
        #if NIDOO_SIRI
        guard Coffre.lire("cerveau_version") == Data(version.utf8), let d = Coffre.lire("cerveau"), let clair = try? (d as NSData).decompressed(using: .lzfse) else { return nil }
        return String(data: clair as Data, encoding: .utf8)
        #else
        return nil
        #endif
    }
    private static var version: String { Bundle.main.object(forInfoDictionaryKey: "CFBundleVersion") as? String ?? "" }
    private static var place: URL? { FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask).first?.appendingPathComponent("cerveau.js") }
    private static var appris: URL? { empreinte == nil ? nil : place }
    /// Le cerveau appris par cette version de l'appli ; nil : celui d'origine.
    static var empreinte: String? {
        let d = UserDefaults.standard
        return d.string(forKey: "cerveau_version") == version ? d.string(forKey: "cerveau_empreinte") : nil
    }

    /// Une phrase de chaque sorte, et ce qui doit se trouver dans la réponse. (Le jour sans son dernier chiffre : à cet instant-là, demain est
    /// le 24 à Paris et déjà le 25 à Tokyo ou à Sydney, où l'épreuve ratait : ces iPhone refusaient tous les progrès de Siri, 1er janv.)
    static let epreuves: [(demande: String, attendu: [String])] = [
        (#"{"genre":"auto","texte":"Dentiste demain à 16 h","le":"2026-12-23T15:30:00Z"}"#, [#""genre":"evenement""#, #""titre":"Dentiste""#]),
        (#"{"genre":"course","texte":"une mangue et du lait","le":"2026-12-23T15:30:00Z"}"#, [#""titre":"Mangue""#, #""titre":"Lait""#]),
        (#"{"genre":"tache","texte":"sortir les poubelles demain","le":"2026-12-23T15:30:00Z"}"#, [#""genre":"tache""#, #""echeance":"2026-12-2"#]),
        (#"{"genre":"repas","texte":"des lasagnes demain soir","le":"2026-12-23T15:30:00Z"}"#, [#""genre":"repas""#, #""jour":"2026-12-2"#]),
        (#"{"genre":"auto","texte":"supprime le dentiste","le":"2026-12-23T15:30:00Z","peut":true}"#, [#""besoin":true"#]),
    ]

    static func bon(_ c: JSContext) -> Bool {
        guard let f = c.objectForKeyedSubscript("lire"), let dire = c.objectForKeyedSubscript("dire"), !dire.isUndefined else { return false }
        return epreuves.allSatisfy { e in
            guard let r = f.call(withArguments: [e.demande, #"{"moi":"","membres":[]}"#]), r.isString, let t = r.toString() else { return false }
            return e.attendu.allSatisfy(t.contains)
        }
    }

    static func apprendre(_ code: String, empreinte: String) -> Bool {
        guard let neuf = allumer(code), let place, bon(neuf) else { return false }
        do {
            try FileManager.default.createDirectory(at: place.deletingLastPathComponent(), withIntermediateDirectories: true)
            try code.write(to: place, atomically: true, encoding: .utf8)
        } catch { return false }
        UserDefaults.standard.set(version, forKey: "cerveau_version")
        UserDefaults.standard.set(empreinte, forKey: "cerveau_empreinte")
        // (la version en dernier : l'extension ne lit jamais un cerveau à moitié posé)
        Coffre.ecrire("cerveau_version", nil)
        if let serre = try? (Data(code.utf8) as NSData).compressed(using: .lzfse), Coffre.ecrire("cerveau", serre as Data) { Coffre.ecrire("cerveau_version", Data(version.utf8)) }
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
        d["sait"] = sait
        // dans la langue de Siri (src/langues/siriLangue.ts) ; `traduit` : la phrase est de nous, en français
        if Langue.siri != "fr" {
            d["langue"] = Langue.siri
            d["locale"] = Langue.siriLocale
            if traduit { d["traduit"] = true }
        }
        guard let demande = try? JSONSerialization.data(withJSONObject: d), let f = moteur?.objectForKeyedSubscript("lire"),
              let rendu = f.call(withArguments: [String(decoding: demande, as: UTF8.self), contexte ?? self.contexte]), rendu.isString,
              let o = try? JSONSerialization.jsonObject(with: Data(rendu.toString().utf8)) as? [String: Any] else { return nil }
        return Compris(o)
    }

    /// Ce que Siri peut relire en plus : les mêmes fonctions que les widgets, donc seulement ce que cette personne voit dans l'appli.
    static let sources: Set<String> = ["widget_deux", "widget_nuits", "widget_budgets"]

    /// Ce que cette version de l'appli sait faire de ce que le cerveau rend (DemandeSiri.sait) : un petit mot ou une dépense qui attendent
    /// l'ouverture de l'appli ; et, dans les raccourcis, deux choses à la suite, les nuits du bébé, la garde, le budget.
    #if NIDOO_SIRI
    private static let sait = ["appli"]
    #else
    private static let sait = ["appli", "puis", "nuits"] + sources.sorted()
    #endif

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
    static func contexte(avec etat: [String: Any]?, plus: [String: Any] = [:]) -> String {
        guard let etat, var c = (try? JSONSerialization.jsonObject(with: Data(contexte.utf8))) as? [String: Any] else { return contexte }
        for k in ["evenements", "taches", "courses", "menus", "derniers", "lieux", "envies"] { if let v = etat[k] { c[k] = v } }
        for (k, v) in plus { c[k] = v }
        return (try? JSONSerialization.data(withJSONObject: c)).map { String(decoding: $0, as: UTF8.self) } ?? contexte
    }
}

import Foundation

// « Dis Siri, ajoute une mangue à ma liste de courses dans Nidoo » (Elisa, 23 déc.), un rendez-vous, une envie, un repas… Deux
// chemins mènent ici : l'extension NidooSiri (la phrase libre de Siri) et les raccourcis de l'appli (SiriRaccourcis.swift). Ce
// qui a été dit est lu par DitSiri.swift (les courses) et Cerveau.swift (tout le reste). Rien n'ouvre l'appli : la ligne part au
// serveur avec la clé widget de ce téléphone ; sans réseau (ou si le serveur ne sait pas encore), elle attend ici et l'appli
// l'écrit dès qu'elle s'ouvre (src/lib/siri.ts).

enum SiriListe {
    struct Reponse {
        var ajoutes: [String] = []
        /// déjà notés : on ne les met pas deux fois
        var deja: [String] = []
        /// sans réseau : ils attendent que l'appli s'ouvre
        var attend = false
        /// le serveur ne connaît plus ce téléphone (retiré de la maison, trop d'appareils) : ils attendent aussi, mais rien n'est promis
        var debranche = false
    }

    /// Une ligne dite à Siri que l'appli n'a pas encore écrite.
    struct Attente: Codable {
        var id: String
        /// la ligne, en JSON (src/lib/siriCerveau.ts, LigneSiri)
        var ligne: String
        var famille: String
        var le: Double
        /// qui l'a dite (absent : une version d'avant)
        var moi: String?
    }

    private static let cle = "siri_attente"
    /// Deux demandes en même temps, ou l'appli qui efface pendant qu'on ajoute : un seul à la fois touche à la liste de l'appli.
    private static let verrou = NSLock()

    private static func lire(_ d: Data?) -> [Attente] { d.flatMap { try? JSONDecoder().decode([Attente].self, from: $0) } ?? [] }

    // Dans l'extension Siri, le trousseau partagé, une entrée par demande ; dans l'appli, ses réglages (elle ramasse aussi ce que
    // l'extension a laissé). Rien ne se jette : avant, la centième chassait la plus ancienne (28 déc.).
    private static var duCoffre: [Attente] {
        // (`cle` tout court : la liste d'un seul tenant des versions d'avant)
        lire(Coffre.lire(cle)) + Coffre.tous("\(cle)|").values.compactMap { try? JSONDecoder().decode(Attente.self, from: $0) }
    }

    static var attente: [Attente] {
        #if NIDOO_SIRI
        return duCoffre.sorted { $0.le < $1.le }
        #else
        verrou.lock()
        defer { verrou.unlock() }
        return (lire(Partage.reglages.data(forKey: cle)) + duCoffre).sorted { $0.le < $1.le }
        #endif
    }

    #if !NIDOO_SIRI
    private static func ranger(_ l: [Attente]) {
        if !l.isEmpty, let d = try? JSONEncoder().encode(l) { Partage.reglages.set(d, forKey: cle) } else { Partage.reglages.removeObject(forKey: cle) }
    }

    /// Écrites par l'appli : elles n'attendent plus.
    static func oublier(_ ids: Set<String>) {
        verrou.lock()
        defer { verrou.unlock() }
        ranger(lire(Partage.reglages.data(forKey: cle)).filter { !ids.contains($0.id) })
        let avant = lire(Coffre.lire(cle)), reste = avant.filter { !ids.contains($0.id) }
        if reste.count < avant.count { Coffre.ecrire(cle, reste.isEmpty ? nil : try? JSONEncoder().encode(reste)) }
        for id in ids { Coffre.ecrire("\(cle)|\(id)", nil) }
    }

    /// On quitte la maison : plus rien n'attend.
    static func toutOublier() {
        verrou.lock()
        defer { verrou.unlock() }
        ranger([])
        Coffre.ecrire(cle, nil)
        for nom in Coffre.tous("\(cle)|").keys { Coffre.ecrire(nom, nil) }
    }
    #endif

    /// Faux : l'iPhone n'a pas pu les garder (jamais déverrouillé depuis qu'il s'est allumé) ; on ne dit pas « c'est noté ».
    private static func garder(_ lignes: [[String: Any]]) -> Bool {
        let famille = Partage.texte("famille") ?? "", moi = Partage.texte("moi"), maintenant = Date().timeIntervalSince1970
        let l = lignes.enumerated().compactMap { i, x -> Attente? in
            guard let d = try? JSONSerialization.data(withJSONObject: x) else { return nil }
            return Attente(id: UUID().uuidString, ligne: String(decoding: d, as: UTF8.self), famille: famille, le: maintenant + Double(i) / 1_000, moi: moi)
        }
        guard !famille.isEmpty, l.count == lignes.count else { return false }
        #if NIDOO_SIRI
        return l.allSatisfy { a in (try? JSONEncoder().encode(a)).map { Coffre.ecrire("\(cle)|\(a.id)", $0) } ?? false }
        #else
        verrou.lock()
        defer { verrou.unlock() }
        ranger(lire(Partage.reglages.data(forKey: cle)) + l)
        return true
        #endif
    }

    /// (src/lib/siriCerveau.ts, POUR_L_APPLI)
    private static let pourLAppli: Set<String> = ["petitmot", "geste", "depense"]

    /// Écrit, et dit ce qui s'est passé ; nil : ce téléphone n'a pas encore de maison (il faut ouvrir l'appli une fois).
    static func noter(_ lignes: [[String: Any]]) async -> Reponse? {
        guard Partage.branche, !lignes.isEmpty else { return nil }
        // un petit mot, une dépense : avec le compte seulement. L'appli les écrit en s'ouvrant, et Siri l'a déjà dit.
        let plusTard = lignes.filter { pourLAppli.contains($0["genre"] as? String ?? "") }
        if !plusTard.isEmpty {
            guard garder(plusTard) else { return nil }
            var r = Reponse(ajoutes: plusTard.compactMap { $0["titre"] as? String })
            let reste = lignes.filter { !pourLAppli.contains($0["genre"] as? String ?? "") }
            guard !reste.isEmpty else { return r }
            guard let s = await noter(reste) else { return nil }
            r.ajoutes += s.ajoutes
            r.deja = s.deja
            r.attend = s.attend
            r.debranche = s.debranche
            return r
        }
        let r = await demander("widget_noter", ["p_lignes": lignes])
        if case let .oui(o) = r { return Reponse(ajoutes: o["ajoutes"] as? [String] ?? [], deja: o["deja"] as? [String] ?? []) }
        guard garder(lignes) else { return nil }
        if case .refus(Self.cleInconnue) = r { return Reponse(attend: true, debranche: true) }
        return Reponse(ajoutes: lignes.compactMap { $0["titre"] as? String }, attend: true)
    }

    /// La même chose, et ce qui a une heure sonne (« rappelle-moi à 18 h »). L'iPhone choisit l'identifiant de la tâche : la notification
    /// et la tâche se reconnaissent, même écrite plus tard par l'appli.
    static func noter(_ c: Compris) async -> Reponse? {
        var lignes = c.lignes
        for i in lignes.indices where lignes[i]["genre"] as? String == "tache" { lignes[i]["id"] = UUID().uuidString.lowercased() }
        guard let r = await noter(lignes) else { return nil }
        // (plus de la maison, peut-être : on ne sonne pas pour une tâche qui ne sera jamais écrite)
        guard !r.debranche else { return r }
        let maison = Partage.texte("famille") ?? ""
        for x in c.rappels where lignes.indices.contains(x.ligne) {
            // (déjà notée : la sienne est déjà posée)
            guard let id = lignes[x.ligne]["id"] as? String, let titre = lignes[x.ligne]["titre"] as? String, !r.deja.contains(titre) else { continue }
            await RappelTache.poser(id, maison: maison, titre: titre, le: x.le)
        }
        return r
    }

    /// Ce que le serveur sait de la maison, pour répondre ou changer ; nil : pas de réseau.
    static func etat() async -> [String: Any]? { await appeler("widget_siri_etat", [:]) }

    /// Ce qu'on relit pour répondre : la maison ; ce téléphone n'en est plus (retiré, sorti de la maison) ; ou pas de réseau.
    enum Relu { case oui([String: Any], plus: [String: Any]), debranche, rien }

    /// La maison, et ces sources en plus, toutes en même temps.
    static func relire(_ plus: [String]) async -> Relu {
        async let maison = demander("widget_siri_etat", [:])
        let l = await withTaskGroup(of: (String, [String: Any]?).self) { g -> [String: Any]? in
            for f in plus where Cerveau.sources.contains(f) { g.addTask { (f, await appeler(f, [:])) } }
            var l: [String: Any] = [:]
            for await (f, r) in g { guard let r else { return nil }; l[f] = r }
            return l
        }
        let m = await maison
        if case .refus(Self.cleInconnue) = m { return .debranche }
        guard case let .oui(e) = m, let l else { return .rien }
        return .oui(e, plus: l)
    }

    /// Coche, déplace, supprime. Lesquels sont faits, combien sont refusés (pas à moi, ou déjà partis) ; nil : pas de réseau.
    static func changer(_ l: [[String: Any]]) async -> (faits: Set<String>, refus: Int)? {
        guard let r = await appeler("widget_changer", ["p_changements": l]) else { return nil }
        let faits = Set((r["faits"] as? [String] ?? []).map { $0.lowercased() }), maison = Partage.texte("famille") ?? ""
        for c in l where c["sorte"] as? String == "tache" {
            guard let id = c["id"] as? String, faits.contains(id.lowercased()) else { continue }
            RappelTache.retirer([id], maison: maison)
            if let le = (c["rappel"] as? String).flatMap(Cerveau.moment), let titre = c["titre"] as? String { await RappelTache.poser(id, maison: maison, titre: titre, le: le) }
        }
        return (faits, (r["refus"] as? [String] ?? []).count)
    }

    /// Un geste à un ou plusieurs proches, tous en même temps ; rend ceux qui l'ont reçu. S'il en manque, le leur part à l'ouverture de
    /// l'appli (28 déc. : un seul reçu suffisait pour que Siri les dise tous envoyés). Aucun : rien n'est promis, on peut redemander.
    static func geste(_ cle: String, _ proches: [Proche]) async -> [Proche] {
        let partis = await withTaskGroup(of: String?.self) { g -> Set<String> in
            for p in proches { g.addTask { await appeler("widget_agir", ["p_action": "attention", "p_args": ["a": p.id, "k": cle]]) == nil ? nil : p.id } }
            var l = Set<String>()
            for await id in g { if let id { l.insert(id) } }
            return l
        }
        let reste = proches.filter { !partis.contains($0.id) }
        if !partis.isEmpty, !reste.isEmpty { _ = garder(reste.map { ["genre": "geste", "k": cle, "titre": GesteDit.noms[cle] ?? "Attention", "pour": $0.id] }) }
        return proches.filter { partis.contains($0.id) }
    }

    /// Un petit mot à une seule personne : le serveur ne sait l'écrire qu'avec le compte, l'appli l'envoie dès qu'elle s'ouvre.
    @discardableResult
    static func petitMot(_ texte: String, _ proches: [Proche]) -> Bool { garder(proches.map { ["genre": "petitmot", "titre": texte, "pour": $0.id] }) }

    /// Ce que le serveur a dit : sa réponse, le mot de son refus, ou rien (pas de réseau, trop lent, en panne).
    enum Retour { case oui([String: Any]), refus(String), rien }
    static let cleInconnue = "CLE_INCONNUE"

    /// Une fonction du serveur, avec la clé widget ; nil : pas de réseau, ou le serveur a dit non.
    static func appeler(_ fonction: String, _ corps: [String: Any]) async -> [String: Any]? {
        if case let .oui(o) = await demander(fonction, corps) { return o }
        return nil
    }

    static func demander(_ fonction: String, _ corps: [String: Any]) async -> Retour {
        guard let base = Partage.url, let apikey = Partage.apikey, let cle = Partage.cle, let url = URL(string: base + "/rest/v1/rpc/" + fonction) else { return .rien }
        // Siri n'attend que quelques secondes
        var requete = URLRequest(url: url, timeoutInterval: 6)
        requete.httpMethod = "POST"
        requete.setValue("application/json", forHTTPHeaderField: "Content-Type")
        requete.setValue(apikey, forHTTPHeaderField: "apikey")
        requete.httpBody = try? JSONSerialization.data(withJSONObject: corps.merging(["p_key": cle]) { $1 })
        guard let (data, reponse) = try? await envoyer(requete), let http = reponse as? HTTPURLResponse else { return .rien }
        let objet = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any]
        if http.statusCode < 300 { return objet.map(Retour.oui) ?? .rien }
        guard http.statusCode < 500, let mot = objet?["message"] as? String else { return .rien }
        // la clé n'est plus bonne : l'appli en demandera une autre en s'ouvrant, si on est toujours de la maison
        if mot == cleInconnue {
            #if NIDOO_SIRI
            Coffre.ecrire("cle_refusee", Data(cle.utf8))
            #else
            Partage.reglages.set(cle, forKey: "cle_refusee")
            #endif
        }
        return .refus(mot)
    }

    private static func envoyer(_ r: URLRequest) async throws -> (Data, URLResponse) {
        try await withCheckedThrowingContinuation { suite in
            URLSession.shared.dataTask(with: r) { data, reponse, erreur in
                if let data, let reponse { suite.resume(returning: (data, reponse)) } else { suite.resume(throwing: erreur ?? URLError(.unknown)) }
            }.resume()
        }
    }

    static let plusTard = "Ta famille le verra dès que tu ouvriras Nidoo."
    static let debranche = "Cet iPhone n’est plus relié à ta maison. Ouvre Nidoo pour que je puisse le noter."

    /// Ce que Siri répond pour des courses : « C'est noté : mangue et pommes. »
    static func phrase(_ r: Reponse) -> String {
        if r.debranche { return Cerveau.dire(debranche) }
        let nom = { (t: String) -> String in
            let n = t.components(separatedBy: " · ")
            let bas = n[0].prefix(1).lowercased() + n[0].dropFirst()
            return n.count > 1 ? "\(bas), \(n[1])" : bas
        }
        let suite = { (l: [String]) -> String in
            l.count < 2 ? (l.first ?? "") : l.dropLast().joined(separator: ", ") + " et " + l.last!
        }
        var mots: [String] = []
        if !r.ajoutes.isEmpty { mots.append("C’est noté : \(suite(r.ajoutes.map(nom))).") }
        if !r.deja.isEmpty { mots.append(r.deja.count > 1 ? "Déjà dans la liste : \(suite(r.deja.map(nom)))." : "\(r.deja[0].components(separatedBy: " · ")[0]) : c’est déjà dans la liste.") }
        if r.attend { mots.append(plusTard) }
        return Cerveau.dire(mots.joined(separator: " "))
    }
}

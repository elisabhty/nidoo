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
    }

    /// Une ligne dite à Siri que l'appli n'a pas encore écrite.
    struct Attente: Codable {
        var id: String
        /// la ligne, en JSON (src/lib/siriCerveau.ts, LigneSiri)
        var ligne: String
        var famille: String
        var le: Double
    }

    private static let cle = "siri_attente"

    private static func lire(_ d: Data?) -> [Attente] { d.flatMap { try? JSONDecoder().decode([Attente].self, from: $0) } ?? [] }

    /// Dans l'extension Siri, le trousseau partagé ; dans l'appli, ses réglages (elle ramasse aussi ce que l'extension a laissé).
    private static func ranger(_ l: [Attente]) {
        let d = l.isEmpty ? nil : try? JSONEncoder().encode(Array(l.suffix(100)))
        #if NIDOO_SIRI
        Coffre.ecrire(cle, d)
        #else
        if let d { Partage.reglages.set(d, forKey: cle) } else { Partage.reglages.removeObject(forKey: cle) }
        #endif
    }

    static var attente: [Attente] {
        #if NIDOO_SIRI
        return lire(Coffre.lire(cle))
        #else
        return lire(Partage.reglages.data(forKey: cle)) + lire(Coffre.lire(cle))
        #endif
    }

    /// Écrites par l'appli : elles n'attendent plus.
    static func oublier(_ ids: Set<String>) {
        let reste = attente.filter { !ids.contains($0.id) }
        ranger(reste)
        #if !NIDOO_SIRI
        Coffre.ecrire(cle, nil)
        #endif
    }

    private static func ajouterEnAttente(_ l: [Attente]) {
        #if NIDOO_SIRI
        ranger(attente + l)
        #else
        // (seulement les siennes : celles de l'extension restent dans le trousseau jusqu'à ce que l'appli les écrive)
        ranger(lire(Partage.reglages.data(forKey: cle)) + l)
        #endif
    }

    static func courses(_ titres: [String]) async -> Reponse? { await noter(titres.map { ["genre": "course", "titre": $0] }) }

    /// Écrit, et dit ce qui s'est passé ; nil : ce téléphone n'a pas encore de maison (il faut ouvrir l'appli une fois).
    static func noter(_ lignes: [[String: Any]]) async -> Reponse? {
        guard Partage.branche, !lignes.isEmpty else { return nil }
        if let o = await appeler("widget_noter", ["p_lignes": lignes]) {
            return Reponse(ajoutes: o["ajoutes"] as? [String] ?? [], deja: o["deja"] as? [String] ?? [])
        }
        let famille = Partage.texte("famille") ?? ""
        let maintenant = Date().timeIntervalSince1970
        let gardees = lignes.compactMap { l -> Attente? in
            guard let d = try? JSONSerialization.data(withJSONObject: l) else { return nil }
            return Attente(id: UUID().uuidString, ligne: String(decoding: d, as: UTF8.self), famille: famille, le: maintenant)
        }
        ajouterEnAttente(gardees)
        return Reponse(ajoutes: lignes.compactMap { $0["titre"] as? String }, attend: true)
    }

    /// La même chose, et ce qui a une heure sonne (« rappelle-moi à 18 h »). L'iPhone choisit l'identifiant de la tâche : la notification
    /// et la tâche se reconnaissent, même écrite plus tard par l'appli.
    static func noter(_ c: Compris) async -> Reponse? {
        var lignes = c.lignes
        for i in lignes.indices where lignes[i]["genre"] as? String == "tache" { lignes[i]["id"] = UUID().uuidString.lowercased() }
        guard let r = await noter(lignes) else { return nil }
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

    /// Coche, déplace, supprime. Combien sont faits, combien sont refusés (pas à moi, ou déjà partis) ; nil : pas de réseau.
    static func changer(_ l: [[String: Any]]) async -> (faits: Int, refus: Int)? {
        guard let r = await appeler("widget_changer", ["p_changements": l]) else { return nil }
        let faits = Set((r["faits"] as? [String] ?? []).map { $0.lowercased() }), maison = Partage.texte("famille") ?? ""
        for c in l where c["sorte"] as? String == "tache" {
            guard let id = c["id"] as? String, faits.contains(id.lowercased()) else { continue }
            RappelTache.retirer([id], maison: maison)
            if let le = (c["rappel"] as? String).flatMap(Cerveau.moment), let titre = c["titre"] as? String { await RappelTache.poser(id, maison: maison, titre: titre, le: le) }
        }
        return (faits.count, (r["refus"] as? [String] ?? []).count)
    }

    /// Un geste à un ou plusieurs proches ; faux si aucun n'est parti.
    static func geste(_ cle: String, _ proches: [Proche]) async -> Bool {
        var partis = 0
        for p in proches where await appeler("widget_agir", ["p_action": "attention", "p_args": ["a": p.id, "k": cle]]) != nil { partis += 1 }
        return partis > 0
    }

    /// Un petit mot à une seule personne : le serveur ne sait l'écrire qu'avec le compte, l'appli l'envoie dès qu'elle s'ouvre.
    static func petitMot(_ texte: String, _ proches: [Proche]) {
        let famille = Partage.texte("famille") ?? "", maintenant = Date().timeIntervalSince1970
        ajouterEnAttente(proches.compactMap { p in
            guard let d = try? JSONSerialization.data(withJSONObject: ["genre": "petitmot", "titre": texte, "pour": p.id]) else { return nil }
            return Attente(id: UUID().uuidString, ligne: String(decoding: d, as: UTF8.self), famille: famille, le: maintenant)
        })
    }

    /// Une fonction du serveur, avec la clé widget ; nil : pas de réseau, ou le serveur a dit non.
    static func appeler(_ fonction: String, _ corps: [String: Any]) async -> [String: Any]? {
        guard let base = Partage.url, let apikey = Partage.apikey, let cle = Partage.cle, let url = URL(string: base + "/rest/v1/rpc/" + fonction) else { return nil }
        // Siri n'attend que quelques secondes
        var requete = URLRequest(url: url, timeoutInterval: 6)
        requete.httpMethod = "POST"
        requete.setValue("application/json", forHTTPHeaderField: "Content-Type")
        requete.setValue(apikey, forHTTPHeaderField: "apikey")
        requete.httpBody = try? JSONSerialization.data(withJSONObject: corps.merging(["p_key": cle]) { $1 })
        guard let (data, reponse) = try? await envoyer(requete), let http = reponse as? HTTPURLResponse, http.statusCode < 300 else { return nil }
        return (try? JSONSerialization.jsonObject(with: data)) as? [String: Any]
    }

    private static func envoyer(_ r: URLRequest) async throws -> (Data, URLResponse) {
        try await withCheckedThrowingContinuation { suite in
            URLSession.shared.dataTask(with: r) { data, reponse, erreur in
                if let data, let reponse { suite.resume(returning: (data, reponse)) } else { suite.resume(throwing: erreur ?? URLError(.unknown)) }
            }.resume()
        }
    }

    static let plusTard = "Ta famille le verra dès que tu ouvriras Nidoo."

    /// Ce que Siri répond pour des courses : « C'est noté : mangue et pommes. »
    static func phrase(_ r: Reponse) -> String {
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

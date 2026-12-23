import Foundation

// « Dis Siri, ajoute une mangue à ma liste de courses dans NIDOO » (Elisa, 23 déc.). Deux chemins mènent ici : l'extension
// NidooSiri (la phrase libre de Siri) et les raccourcis de l'appli (SiriRaccourcis.swift). DitSiri.swift relit ce qui a été
// dit. Rien n'ouvre l'appli : l'article part au serveur avec la clé widget de ce téléphone ; sans réseau (ou si le serveur ne
// sait pas encore), il attend ici et l'appli l'ajoute dès qu'elle s'ouvre (src/lib/siri.ts).

/// La liste de la maison, vue de Siri.
enum SiriListe {
    enum Genre: String { case course, tache }

    struct Reponse {
        var ajoutes: [String] = []
        /// déjà dans la liste : on ne les met pas deux fois
        var deja: [String] = []
        /// sans réseau : ils attendent que l'appli s'ouvre
        var attend = false
    }

    /// Un article dit à Siri que l'appli n'a pas encore ajouté.
    struct Attente: Codable {
        var id: String
        var titre: String
        var genre: String
        var famille: String
        var le: Double
    }

    private static let cle = "siri_attente"

    static var attente: [Attente] {
        get {
            guard let d = Partage.reglages.data(forKey: cle), let l = try? JSONDecoder().decode([Attente].self, from: d) else { return [] }
            return l
        }
        set {
            if newValue.isEmpty { Partage.reglages.removeObject(forKey: cle) }
            else if let d = try? JSONEncoder().encode(newValue) { Partage.reglages.set(d, forKey: cle) }
        }
    }

    /// Ajoute, et dit ce qui s'est passé ; nil : ce téléphone n'a pas encore de maison (il faut ouvrir l'appli une fois).
    static func ajouter(_ titres: [String], genre: Genre = .course) async -> Reponse? {
        guard Partage.branche, !titres.isEmpty else { return nil }
        if let r = await serveur(titres, genre) { return r }
        let famille = Partage.reglages.string(forKey: "famille") ?? ""
        let maintenant = Date().timeIntervalSince1970
        attente = Array((attente + titres.map { Attente(id: UUID().uuidString, titre: $0, genre: genre.rawValue, famille: famille, le: maintenant) }).suffix(100))
        return Reponse(ajoutes: titres, attend: true)
    }

    private static func serveur(_ titres: [String], _ genre: Genre) async -> Reponse? {
        guard let base = Partage.url, let apikey = Partage.apikey, let cle = Partage.cle, let url = URL(string: base + "/rest/v1/rpc/widget_ajouter") else { return nil }
        // Siri n'attend que quelques secondes
        var requete = URLRequest(url: url, timeoutInterval: 6)
        requete.httpMethod = "POST"
        requete.setValue("application/json", forHTTPHeaderField: "Content-Type")
        requete.setValue(apikey, forHTTPHeaderField: "apikey")
        requete.httpBody = try? JSONSerialization.data(withJSONObject: ["p_key": cle, "p_titres": titres, "p_genre": genre.rawValue] as [String: Any])
        guard let (data, reponse) = try? await envoyer(requete), let http = reponse as? HTTPURLResponse, http.statusCode < 300,
              let o = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else { return nil }
        return Reponse(ajoutes: o["ajoutes"] as? [String] ?? [], deja: o["deja"] as? [String] ?? [])
    }

    private static func envoyer(_ r: URLRequest) async throws -> (Data, URLResponse) {
        try await withCheckedThrowingContinuation { suite in
            URLSession.shared.dataTask(with: r) { data, reponse, erreur in
                if let data, let reponse { suite.resume(returning: (data, reponse)) } else { suite.resume(throwing: erreur ?? URLError(.unknown)) }
            }.resume()
        }
    }

    /// Ce que Siri répond : « C'est noté : mangue et pommes. »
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
        if r.attend { mots.append("Ta famille le verra dès que tu ouvriras NIDOO.") }
        return mots.joined(separator: " ")
    }
}

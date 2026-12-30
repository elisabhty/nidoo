import Foundation

/// La déco de « Notre maison » (Elisa, 28 déc. : « est-ce que c'est possible de changer la déco, par exemple pour Noël, sans faire un
/// TestFlight ? ») : l'appli, qui se met à jour toute seule, en donne les images et le mode d'emploi (src/lib/decos.ts) ; l'iPhone
/// les garde, et le widget les pose entre ses dates, même si on n'ouvre pas Nidoo ce jour-là.
struct Deco: Codable, Equatable {
    struct Couche: Codable, Equatable {
        /// son image, dans le dossier « decos »
        var i: String
        /// « fond » : dans le paysage (x, y et h en part du widget entier) ; « maison » : sur la maison (en part de son image) ;
        /// « sol » : devant elle, derrière la famille ; « devant » : devant tout le monde (en part de l'intérieur du widget)
        var ou: String
        /// son milieu, son pied, sa hauteur ; `l` : sa largeur, pour l'étirer
        var x: Double
        var y: Double
        var h: Double
        var l: Double?
        /// « petit » ou « moyen » ; rien : les deux
        var t: String?
        /// seulement la nuit, ou seulement le jour
        var nuit: Bool?
        /// seulement devant une maison, un appartement ou un chalet
        var m: String?
        /// seulement jusqu'à tant de personnes devant la maison
        var max: Int?
        /// à la place de la maison d'origine
        var remplace: Bool?
    }

    var id: String
    /// du premier au dernier jour (AAAA-MM-JJ), compris
    var du: String
    var au: String
    var couches: [Couche]
    /// les couleurs de l'herbe, puis du ciel, de haut en bas (« #CDE9CC »), par moment : « matin », « jour », « soir », « nuit » ; un
    /// moment qui n'y est pas prend celles du jour (l'herbe) ou celles d'origine (le ciel)
    var sol: [String: [String]]?
    var ciel: [String: [String]]?
    /// seulement pour cette maison (un anniversaire) ; rien : toutes
    var f: String?
}

enum Decos {
    /// (la même saison pour toutes ses maisons : rangée une fois pour l'iPhone)
    private static let cle = "decos"
    static var dossier: URL {
        let u = Partage.dossier.appendingPathComponent("decos", isDirectory: true)
        try? FileManager.default.createDirectory(at: u, withIntermediateDirectories: true)
        return u
    }

    static func fichier(_ nom: String) -> URL {
        dossier.appendingPathComponent(String(nom.map { $0.isLetter || $0.isNumber || $0 == "-" ? $0 : "_" }) + ".img")
    }

    /// Celles que l'appli a données. (une déco d'une appli plus récente, qu'on ne sait pas lire : laissée de côté, pas les autres)
    static func lire(_ json: String) -> [Deco] {
        guard let l = (try? JSONSerialization.jsonObject(with: Data(json.utf8))) as? [Any] else { return [] }
        return l.compactMap { x in (try? JSONSerialization.data(withJSONObject: x)).flatMap { try? JSONDecoder().decode(Deco.self, from: $0) } }
    }

    /// Celle du jour.
    static func du(_ d: Date, parmi l: [Deco]? = nil, maison: String? = nil) -> Deco? {
        let c = Calendar(identifier: .gregorian).dateComponents([.year, .month, .day], from: d)
        let j = String(format: "%04d-%02d-%02d", c.year ?? 0, c.month ?? 0, c.day ?? 0)
        return (l ?? lire(Partage.commun.string(forKey: cle) ?? "")).first { $0.du <= j && j <= $0.au && ($0.f == nil || $0.f == maison) }
    }

    /// Range ce que l'appli donne. Rend les images qui manquent encore, et si quelque chose a changé.
    static func garder(_ json: String, _ images: [String: Data]) -> (manquent: [String], change: Bool) {
        var change = false
        for (nom, d) in images where (try? Data(contentsOf: fichier(nom))) != d {
            if (try? d.write(to: fichier(nom), options: .atomic)) != nil { change = true }
        }
        let voulues = Set(lire(json).flatMap(\.couches).map(\.i))
        let manquent = voulues.filter { !FileManager.default.fileExists(atPath: fichier($0).path) }.sorted()
        // (tant qu'une image manque, on garde la déco d'avant : jamais une maison à moitié décorée)
        guard manquent.isEmpty else { return (manquent, false) }
        if (Partage.commun.string(forKey: cle) ?? "") != json {
            Partage.commun.set(json, forKey: cle)
            change = true
        }
        let noms = Set(voulues.map { fichier($0).lastPathComponent })
        for f in (try? FileManager.default.contentsOfDirectory(atPath: dossier.path)) ?? [] where !noms.contains(f) {
            try? FileManager.default.removeItem(at: dossier.appendingPathComponent(f))
        }
        return ([], change)
    }
}

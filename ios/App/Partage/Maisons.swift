import Foundation

// ───────── Plusieurs maisons (Elisa, 28 déc. : « ceux qui ont 2 maisons, les widgets, c'est comment ? ») ─────────

/// Un widget peut montrer une maison précise, pas seulement la dernière ouverte. Tout ce qu'il fait se passe alors « dans » cette
/// maison : la clé, la mémoire, les boutons, les liens.
enum Maison {
    /// Ce que l'iPhone sait de chacune de mes maisons, dit par l'appli (NidooPlugin.maisons).
    struct Fiche: Codable, Hashable {
        var id: String
        /// son nom, et sa forme (maison, appartement, chalet)
        var n: String
        var m: String
        /// le toit violet (0) ou vert (1), comme sur « Ses deux maisons »
        var t: Int

        /// son dessin (les mêmes dans l'appli : src/components/deuxMaisons.tsx)
        var image: String { "\(t == 0 ? "maison" : "autre")-\(["maison", "appartement", "chalet"].contains(m) ? m : "maison")" }
    }

    /// La maison dans laquelle on travaille en ce moment ; rien : la dernière ouverte.
    @TaskLocal static var choisie: String?

    /// La dernière ouverte dans l'appli.
    static var ouverte: String? { Partage.commun.string(forKey: "famille").flatMap { $0.isEmpty ? nil : $0 } }
    static var ici: String { choisie ?? ouverte ?? "" }

    static var toutes: [Fiche] {
        Partage.commun.data(forKey: "maisons").flatMap { try? JSONDecoder().decode([Fiche].self, from: $0) } ?? []
    }

    /// Une maison qu'on a quittée n'est plus la sienne : rien ne doit s'y faire, ni ailleurs à sa place.
    static func connue(_ id: String) -> Bool { id.isEmpty || id == ouverte || toutes.contains { $0.id == id } }

    /// Fait tout le reste dans cette maison. Rien (ou une maison quittée) : la dernière ouverte, et elle ne change plus en route,
    /// même si on en ouvre une autre pendant que le serveur répond.
    static func dans<T>(_ id: String?, _ f: () async throws -> T) async rethrows -> T {
        let voulue = id.flatMap { $0.isEmpty || !connue($0) ? nil : $0 } ?? choisie ?? ouverte
        return try await $choisie.withValue(voulue, operation: f)
    }

    /// Celle d'un proche, d'après ce que chacune a gardé (une activité lancée à distance ne dit pas d'où elle vient).
    static func de(membre: String) -> String? {
        toutes.map(\.id).first { id in
            guard let d = Tiroir(maison: id).data(forKey: "etat"), let e = try? JSONSerialization.jsonObject(with: d) as? [String: Any] else { return false }
            return (e["membres"] as? [[String: Any]] ?? []).contains { $0["id"] as? String == membre }
        }
    }

    /// Pour une activité en direct qu'on lance : d'où elle vient (rien, avec une seule maison).
    static var pourActivite: String? { toutes.count > 1 ? ici : nil }

    /// Un widget montre celle-là : on la relit aussi quand l'appli passe derrière, ou quand un proche y fait quelque chose.
    static func epingler() {
        let d = Partage.reglages
        if Date().timeIntervalSince1970 - d.double(forKey: "epinglee_le") > 3600 { d.set(Date().timeIntervalSince1970, forKey: "epinglee_le") }
    }

    /// Celles qu'un widget a montrées ces trois derniers jours, à part celle qui est ouverte.
    static var epinglees: [String] {
        let il = Date().timeIntervalSince1970
        return toutes.map(\.id).filter { $0 != ouverte && il - Tiroir(maison: $0).double(forKey: "epinglee_le") < 3 * 86_400 }
    }
}

/// Le tiroir d'une maison, dans les réglages partagés : les mêmes gestes que UserDefaults. Ce qui n'appartient à aucune maison (la
/// langue, l'adresse du serveur, le contact d'urgence…) reste commun à tout le téléphone.
struct Tiroir {
    let maison: String

    private static let siennes: Set<String> = [
        "cle", "moi", "cle_refusee", "etat", "etat_le", "etat_lu", "etat_dessine", "local", "photos_vues",
        "soins_attente", "soin_montre", "soin_debut", "epinglee_le",
    ]
    private static let familles = ["nuits", "budgets", "deux", "mois", "coucou_depart"]

    static func sienne(_ k: String) -> Bool { siennes.contains(k) || familles.contains { k == $0 || k.hasPrefix($0 + "_") } }

    private var d: UserDefaults { Partage.commun }
    private static func debut(_ maison: String) -> String { "m.\(maison)." }
    private func nom(_ k: String) -> String { !maison.isEmpty && Self.sienne(k) ? Self.debut(maison) + k : k }

    func string(forKey k: String) -> String? { d.string(forKey: nom(k)) }
    func data(forKey k: String) -> Data? { d.data(forKey: nom(k)) }
    func double(forKey k: String) -> Double { d.double(forKey: nom(k)) }
    func integer(forKey k: String) -> Int { d.integer(forKey: nom(k)) }
    func bool(forKey k: String) -> Bool { d.bool(forKey: nom(k)) }
    func dictionary(forKey k: String) -> [String: Any]? { d.dictionary(forKey: nom(k)) }
    func stringArray(forKey k: String) -> [String]? { d.stringArray(forKey: nom(k)) }
    func set(_ v: Any?, forKey k: String) { d.set(v, forKey: nom(k)) }
    func removeObject(forKey k: String) { d.removeObject(forKey: nom(k)) }

    /// Une fois par lancement, avant la première lecture.
    static let pret: Void = demenager()

    /// Avant (jusqu'au 28 déc.), une seule maison à la fois, sans tiroir : ce qu'on gardait d'elle va dans le sien. La clé en dernier :
    /// arrêté en route, il recommence.
    private static func demenager() {
        let d = Partage.commun
        guard let maison = Maison.ouverte, d.object(forKey: "cle") != nil else { return }
        for (k, v) in d.dictionaryRepresentation().filter({ sienne($0.key) }).sorted(by: { a, b in b.key == "cle" && a.key != "cle" }) {
            if d.object(forKey: debut(maison) + k) == nil { d.set(v, forKey: debut(maison) + k) }
            d.removeObject(forKey: k)
        }
    }

    static func vider(seulement maison: String) {
        let d = Partage.commun
        for k in d.dictionaryRepresentation().keys where k.hasPrefix(debut(maison)) { d.removeObject(forKey: k) }
    }

    /// Les tiroirs des maisons qu'on n'a plus (toutes, si on se déconnecte) : vidés.
    static func vider(sauf gardees: Set<String> = []) {
        let d = Partage.commun
        for k in d.dictionaryRepresentation().keys where k.hasPrefix("m.") {
            let maison = k.dropFirst(2).prefix { $0 != "." }
            if !gardees.contains(String(maison)) { d.removeObject(forKey: k) }
        }
    }
}

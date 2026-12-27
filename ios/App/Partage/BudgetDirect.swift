import Foundation

// Les widgets du budget (Elisa, 27 déc. : « Parfait les 4 ») : ce que ce téléphone en garde, comment il le relit, et noter une dépense
// habituelle d'un toucher. Le serveur (20261227170000_widgets_budget.sql) ne donne des montants qu'à ceux qui voient déjà le budget : des
// sommes, jamais la liste des dépenses. Tout s'efface quand on change de maison ou de compte. Le dessin : NidooWidgets/VuesBudget.swift.

struct BudgetEtat: Codable, Equatable {
    struct Poste: Codable, Equatable { var k: String; var t: Int }
    struct Budget: Codable, Equatable {
        /// ce qu'on s'est donné pour le mois ; nil : rien
        var repere: Int?
        var total: Int
        /// "bien", "doucement" ou "depasse" ; nil : sans budget fixé
        var moment: String?
        var postes: [Poste]

        var reste: Int { (repere ?? 0) - total }
        /// Ce qu'on peut dépenser d'ici la fin du mois : « 41 € par jour », ou par semaine tant qu'il en reste plus d'une (`rythme`,
        /// src/lib/budget.ts). `jours` : aujourd'hui compris.
        func rythme(_ jours: Int) -> (c: Int, semaine: Bool)? {
            let semaine = jours > 7, c = semaine ? reste * 7 / jours : jours > 0 ? reste / jours : 0
            return jours > 1 && c >= 100 ? (c, semaine) : nil
        }
        /// Ce qui est déjà dépensé, de 0 à 1.
        var part: Double { repere.map { $0 > 0 ? min(1, max(0, Double(total) / Double($0))) : 0 } ?? 0 }
    }
    /// Le même endroit, le même montant, déjà noté au moins deux fois.
    struct Habitude: Codable, Hashable { var ou: String; var t: Int; var k: String }

    /// le jour du téléphone quand on l'a lu : « 2026-12-27 »
    var jour: String
    var devise: String?
    var ouvert: Bool
    /// nil : je ne vois pas le budget de la maison (ou il n'y en a pas)
    var budget: Budget?
    var habitudes: [Habitude]
}

enum BudgetMemoire {
    static let genres = ["NidooBudget", "NidooBudgetMochi", "NidooBudgetNoter"]
    private static var d: UserDefaults { Partage.reglages }
    private static let cles = ["budget", "budget_le", "budget_note", "budget_erreur"]

    static func oublier() { for k in cles { d.removeObject(forKey: k) } }

    /// Celle qu'on vient de noter depuis le widget : « Annuler » reste deux minutes. `rate` : elle n'est pas partie, on peut retoucher.
    struct Note: Codable, Equatable {
        static let duree = 120.0, dureeErreur = 8.0
        var id: String
        var h: BudgetEtat.Habitude
        var at: Double
        var rate = false

        func visible(_ ici: Date) -> Bool { ici.timeIntervalSince1970 - at < (rate ? Self.dureeErreur : Self.duree) }
    }

    private static func lire<T: Decodable>(_ k: String) -> T? { d.data(forKey: k).flatMap { try? JSONDecoder().decode(T.self, from: $0) } }
    private static func mettre<T: Encodable>(_ k: String, _ v: T?) {
        if let v, let data = try? JSONEncoder().encode(v) { d.set(data, forKey: k) } else { d.removeObject(forKey: k) }
    }

    static var etat: BudgetEtat? { lire("budget") }
    static var note: Note? {
        get { lire("budget_note") }
        set { mettre("budget_note", newValue) }
    }
    /// Il y a combien de secondes on l'a lu.
    static var age: Double { Date().timeIntervalSince1970 - d.double(forKey: "budget_le") }

    /// Le jour de ce téléphone, comme la base l'attend.
    static func jour(_ x: Date = Date()) -> String {
        let c = Calendar(identifier: .gregorian).dateComponents([.year, .month, .day], from: x)
        return String(format: "%04d-%02d-%02d", c.year ?? 2026, c.month ?? 1, c.day ?? 1)
    }

    fileprivate static func garder(_ data: Data?, _ cle: String?) -> Bool {
        // (une autre maison pendant la question : cette réponse n'est plus pour elle)
        guard let data, let e = try? JSONDecoder().decode(BudgetEtat.self, from: data), Partage.cle == cle else { return false }
        mettre("budget", e)
        d.set(Date().timeIntervalSince1970, forKey: "budget_le")
        return true
    }

    /// Relit le budget ; sans réseau, celui d'avant reste affiché.
    @discardableResult
    static func actualiser() async -> BudgetEtat? {
        await BudgetDemande.commune.relire()
        return etat
    }

    /// Notée d'un toucher. Rejouée (le réseau a coupé après l'envoi), elle garde son numéro : la base ne la compte qu'une fois.
    static func noter(_ h: BudgetEtat.Habitude) async {
        let ici = Date().timeIntervalSince1970, avant = note
        var n = Note(id: UUID().uuidString.lowercased(), h: h, at: ici)
        if let avant, avant.rate, avant.h == h, ici - avant.at < 600 { n.id = avant.id }
        let cle = Partage.cle
        let r = await NuitsServeur.demander("widget_depense", ["p_id": n.id, "p_ou": h.ou, "p_total": h.t, "p_poste": h.k, "p_jour": jour()])
        n.at = Date().timeIntervalSince1970
        n.rate = !garder(r.data, cle)
        note = n
        // (elle n'est plus dans mes habitudes : on relira la liste)
        if r.refus != nil { d.removeObject(forKey: "budget_le") }
    }

    static func annuler(_ id: String) async {
        let cle = Partage.cle
        let r = await NuitsServeur.demander("widget_depense_retirer", ["p_id": id, "p_jour": jour()])
        if garder(r.data, cle), note?.id == id { note = nil }
    }
}

/// Trois widgets se redessinent souvent en même temps : une seule question au serveur.
actor BudgetDemande {
    static let commune = BudgetDemande()
    private var enCours: Task<Void, Never>?

    func relire() async {
        if let enCours { return await enCours.value }
        let t = Task {
            let cle = Partage.cle
            _ = BudgetMemoire.garder(await NuitsServeur.demander("widget_budget", ["p_jour": BudgetMemoire.jour()]).data, cle)
        }
        enCours = t
        await t.value
        enCours = nil
    }
}

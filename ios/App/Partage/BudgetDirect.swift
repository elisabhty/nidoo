import Foundation

// « Budget » : ce que ce téléphone garde des budgets, et comment il les relit. L'argent d'une famille ne regarde qu'elle : il ne
// quitte pas les réglages de l'appli, dans le tiroir de sa maison (Maisons.swift) : il s'efface quand on la quitte, ou qu'on change de compte. Les règles sont dans BudgetRegles.swift,
// le dessin dans NidooWidgets/VuesBudget.swift.

enum BudgetMemoire {
    static let genre = "NidooBudget"
    private static let cles = ["budgets", "budgets_le", "budgets_vus", "budgets_page", "budgets_sens", "budgets_touche"]
    private static var d: Tiroir { Partage.reglages }

    static func oublier() { for k in cles { d.removeObject(forKey: k) } }

    static var etat: BudgetEtat? { d.data(forKey: "budgets").flatMap { try? JSONDecoder().decode(BudgetEtat.self, from: $0) } }

    /// Il y a combien de secondes on l'a lu.
    static var age: Double { Date().timeIntervalSince1970 - d.double(forKey: "budgets_le") }

    /// Relit les budgets ; sans réseau, ceux d'avant restent bons (le 1er du mois, le widget repart tout seul).
    static func actualiser() async -> BudgetEtat? {
        let cle = Partage.cle
        if let data = await NuitsServeur.demander("widget_budgets").data, let e = try? JSONDecoder().decode(BudgetEtat.self, from: data),
           // (une autre maison pendant la question : cette réponse n'est plus pour elle)
           Partage.cle == cle, let propre = try? JSONEncoder().encode(e) {
            d.set(propre, forKey: "budgets")
            d.set(Date().timeIntervalSince1970, forKey: "budgets_le")
        }
        return etat
    }

    // ───── Celui qu'on regarde ─────
    // Le petit et le grand widget retiennent un budget, le moyen une page de quatre ; chacun le sien.

    static func vu(_ place: String) -> String? { (d.dictionary(forKey: "budgets_vus") as? [String: String])?[place] }
    static var page: Int { d.integer(forKey: "budgets_page") }
    /// D'où arrive le suivant : 1, de la droite (ou du bas) ; -1, de la gauche (ou du haut).
    static var sens: Int { d.integer(forKey: "budgets_sens") < 0 ? -1 : 1 }

    static func montrer(_ id: String, _ place: String, sens: Int) {
        var l = d.dictionary(forKey: "budgets_vus") as? [String: String] ?? [:]
        l[place] = id
        d.set(l, forKey: "budgets_vus")
        toucher(sens)
    }

    static func tourner(page: Int, sens: Int) {
        d.set(page, forKey: "budgets_page")
        toucher(sens)
    }

    private static func toucher(_ sens: Int) {
        d.set(sens, forKey: "budgets_sens")
        d.set(Date().timeIntervalSince1970, forKey: "budgets_touche")
    }

    /// On vient de toucher une flèche : on répond tout de suite, sans attendre le réseau.
    static var touche: Bool { Date().timeIntervalSince1970 - d.double(forKey: "budgets_touche") < 6 }
}

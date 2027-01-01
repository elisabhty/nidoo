import Foundation

// Le widget « Budget » (Elisa, 27 déc. : « il n'y a pas de widgets pour les budgets ») : ce que le serveur donne (widget_budgets,
// 20261227200000_widget_budgets.sql), et les mêmes chiffres, les mêmes mots que la page Budget (src/lib/budget.ts, src/lib/devise.ts).
// ci/budget/essais.swift vérifie que les deux disent pareil.

struct BudgetEtat: Codable, Equatable {
    struct Part: Codable, Equatable {
        var k: String
        var t: Int
    }

    struct Derniere: Codable, Equatable {
        var ou: String
        var k: String
        var t: Int
        var j: String
    }

    struct Budget: Codable, Equatable, Identifiable {
        /// « maison », ou l'identifiant d'un budget à part
        var id: String
        /// son nom et son image, choisis par la famille (rien : la maison)
        var n: String?
        var i: String?
        /// ce qu'on s'est donné, en centièmes ; facultatif
        var m: Int?
        /// il repart de zéro chaque mois ; sinon, en tout
        var mois: Bool
        /// dépensé, et ce qui est déjà compté pour le mois d'après
        var d: Int
        var s: Int?
        /// où c'est parti, du plus gros au plus petit
        var p: [Part]
        var l: Derniere?
    }

    var v: Int
    /// le jour où on l'a lu (AAAA-MM-JJ)
    var jour: String
    var devise: String
    var budgets: [Budget]
}

enum BudgetRegles {
    // ───── L'argent ─────

    /// Le signe et les centimes de chaque monnaie : les mêmes que src/lib/devises.ts.
    static let signes: [String: String] = [
        "EUR": "€", "GBP": "£", "USD": "$", "CAD": "$", "CHF": "CHF", "BRL": "R$", "MAD": "DH", "DZD": "DA", "TND": "DT", "XOF": "F CFA", "XAF": "F CFA", "XPF": "F",
        "KMF": "FC", "MGA": "Ar", "HTG": "G", "EGP": "E£", "LBP": "LL", "ILS": "₪", "TRY": "₺", "DKK": "kr", "SEK": "kr", "NOK": "kr", "PLN": "zł", "RON": "lei",
        "RUB": "₽", "CNY": "¥", "JPY": "¥", "INR": "₹", "VND": "₫", "AUD": "$", "NZD": "$", "ZAR": "R", "SGD": "$", "MXN": "$", "ARS": "$", "COP": "$",
        "CLP": "$", "PEN": "S/", "UYU": "$", "AOA": "Kz", "MZN": "MT", "CVE": "Esc", "CDF": "FC", "GNF": "FG", "CZK": "Kč", "HUF": "Ft", "UAH": "₴",
    ]
    static let sansCentimes: Set<String> = ["XOF", "XAF", "XPF", "KMF", "MGA", "LBP", "JPY", "VND", "COP", "CLP", "CVE", "CDF", "GNF", "HUF"]
    static let millimes: Set<String> = ["TND"]

    private static func milliers(_ n: Int, _ langue: String) -> String {
        var t = "", i = 0
        for c in String(n).reversed() {
            if i > 0, i % 3 == 0 { t.append(langue == "en" ? "," : "\u{202F}") }
            t.append(c)
            i += 1
        }
        return String(t.reversed())
    }

    /// Le moitié du haut, comme Math.round : 50 centimes font un euro.
    private static func arrondi(_ c: Int) -> Int { (c + 50) / 100 }

    /// « 84,20 € », « £84.20 », « 12 500 F CFA » ; `c` en centièmes ; `rond` : sans les centimes.
    static func prix(_ c: Int, rond: Bool = true, devise: String, langue: String) -> String {
        let x = abs(c), s = signes[devise] ?? devise
        let chiffres: String
        if rond || sansCentimes.contains(devise) {
            chiffres = milliers(arrondi(x), langue)
        } else {
            let cent = x % 100
            chiffres = milliers(x / 100, langue) + (langue == "en" ? "." : ",") + (cent < 10 ? "0" : "") + "\(cent)" + (millimes.contains(devise) ? "0" : "")
        }
        let moins = c < 0 && chiffres.contains(where: { $0 >= "1" && $0 <= "9" }) ? "−" : ""
        let lettre = s.last?.isLetter ?? false
        if langue == "en", !lettre { return moins + s + (s.count > 1 ? "\u{00A0}" : "") + chiffres }
        if langue == "pt", devise == "BRL" { return moins + s + "\u{00A0}" + chiffres }
        return moins + chiffres + "\u{00A0}" + s
    }

    // ───── Un jour donné ─────

    /// Un budget, vu un jour donné : le 1er à minuit, un budget au mois repart avec ce qui est déjà compté.
    struct Vu: Equatable {
        var b: BudgetEtat.Budget
        let depense: Int
        let parts: [BudgetEtat.Part]
        let derniere: BudgetEtat.Derniere?
        let jour: (a: Int, m: Int, j: Int)

        static func == (x: Vu, y: Vu) -> Bool { x.b == y.b && x.jour == y.jour }

        init(_ b: BudgetEtat.Budget, lu: String, jour: (a: Int, m: Int, j: Int)) {
            self.b = b
            self.jour = jour
            let mois = BudgetRegles.cle(jour)
            let passe = b.mois && !lu.hasPrefix(mois) && lu < mois
            depense = passe ? b.s ?? 0 : b.d
            parts = passe ? [] : b.p
            derniere = passe ? nil : b.l
        }

        /// ce qu'on s'est donné (rien : on ne montre que ce qui est dépensé)
        var donne: Int? { b.m.flatMap { $0 > 0 ? $0 : nil } }
        var reste: Int { (donne ?? 0) - depense }
        var trop: Bool { donne != nil && reste < 0 }
        /// la barre : ce qui est dépensé, de 0 à 1
        var part: Double { donne.map { min(1, max(0, Double(depense) / Double($0))) } ?? 0 }
        /// le grand nombre
        var montre: Int { donne == nil ? depense : abs(reste) }

        /// Ce qu'il reste jusqu'à la fin du mois, aujourd'hui compris : par jour, ou par semaine tant qu'il y en a plus d'une.
        var allure: (c: Int, semaine: Bool)? {
            guard b.mois, donne != nil, reste > 0 else { return nil }
            let jours = BudgetRegles.jours(jour.a, jour.m) - jour.j + 1
            guard jours > 1 else { return nil }
            let c = jours > 7 ? Double(reste) / Double(jours) * 7 : Double(reste) / Double(jours)
            return c >= 100 ? (Int(c.rounded(.down)), jours > 7) : nil
        }
    }

    static func cle(_ j: (a: Int, m: Int, j: Int)) -> String { "\(j.a)-\(j.m < 10 ? "0" : "")\(j.m)" }

    static func jours(_ a: Int, _ m: Int) -> Int {
        if m == 2 { return (a % 4 == 0 && a % 100 != 0) || a % 400 == 0 ? 29 : 28 }
        return [4, 6, 9, 11].contains(m) ? 30 : 31
    }

    static func jour(_ d: Date, _ cal: Calendar = .current) -> (a: Int, m: Int, j: Int) {
        var g = Calendar(identifier: .gregorian)
        g.timeZone = cal.timeZone
        let c = g.dateComponents([.year, .month, .day], from: d)
        return (c.year ?? 2026, c.month ?? 1, c.day ?? 1)
    }

    static func vus(_ e: BudgetEtat, _ d: Date, _ cal: Calendar = .current) -> [Vu] {
        let j = jour(d, cal)
        return e.budgets.map { Vu($0, lu: e.jour, jour: j) }
    }

    // ───── Les images ─────

    /// Mochi en situation (2 janv.), comme dans l'appli : public/art/mochi, « mochi-shopping » ici. Un budget garde sa clé d'avant
    /// (src/lib/enveloppes.ts) : « sapin » montre le Mochi de Noël.
    private static let mochis = [
        "avion": "vacances", "montagne": "neige", "sapin": "noel", "gateau": "anniversaire", "fete": "fetes", "cadeau": "cadeaux",
        "alliances": "mariage", "fauteuil": "deco", "carton": "demenagement", "poussette": "bebe", "cartable": "ecole", "basket": "enfants",
        "ballon": "sport", "guitare": "musique", "patte": "animaux", "vetements": "shopping", "assiette": "resto", "panier": "courses",
        "roue": "sorties", "tirelire": "epargne", "coeur": "dons", "etoile": "champion",
    ]
    static func image(_ i: String?) -> String { "mochi-\(i.map { mochis[$0] ?? $0 } ?? "logement")" }

    /// Les catégories (LISTE, src/lib/budget.ts) ; une plus récente que ce widget : « Autres ».
    private static let postes = [
        "courses": "Courses", "resto": "Restos", "shopping": "Shopping", "sante": "Santé", "beaute": "Beauté", "animaux": "Animaux",
        "logement": "Logement", "energie": "Énergie", "telephone": "Téléphone", "deco": "Déco", "travaux": "Travaux", "jardin": "Jardin",
        "menage": "Ménage", "enfants": "Enfants", "bebe": "Bébé", "ecole": "École", "sport": "Sport", "cadeaux": "Cadeaux",
        "fetes": "Fêtes", "voiture": "Voiture", "carburant": "Carburant", "transports": "Transports", "vacances": "Vacances", "sorties": "Sorties",
        "loisirs": "Loisirs", "livres": "Livres", "abonnements": "Abonnements", "hightech": "High-tech", "assurances": "Assurances", "banque": "Banque",
        "impots": "Impôts", "epargne": "Épargne", "dons": "Dons", "travail": "Travail", "autres": "Autres",
    ]
    static func poste(_ k: String) -> (nom: String, image: String) {
        postes[k].map { ($0, "mochi-\(k)") } ?? ("Autres", "mochi-autres")
    }
}

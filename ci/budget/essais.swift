import Foundation

// Le widget « Budget » et la page disent la même chose : chaque cas de cas.json (fabriqué par src/lib/budget.ts et src/lib/devise.ts)
// passe par BudgetRegles.swift. swiftc ios/App/Partage/BudgetRegles.swift ci/budget/essais.swift -parse-as-library -o budget && ./budget ci/budget/cas.json

struct Tout: Decodable {
    struct Prix: Decodable { var c: Int; var devise: String; var langue: String; var rond: String; var exact: String }
    struct Allure: Decodable { var auj: String; var reste: Int; var c: Int?; var semaine: Bool? }
    var prix: [Prix]
    var allures: [Allure]
}

@main
struct Essais {
    static func main() throws {
        let tout = try JSONDecoder().decode(Tout.self, from: Data(contentsOf: URL(fileURLWithPath: CommandLine.arguments[1])))
        var rates = 0
        func voir(_ quoi: String, _ widget: String, _ appli: String) {
            guard widget != appli else { return }
            rates += 1
            print("✗ \(quoi) : le widget dit « \(widget) », l'appli dit « \(appli) »")
        }
        for p in tout.prix {
            voir("\(p.c) \(p.devise) \(p.langue)", BudgetRegles.prix(p.c, rond: true, devise: p.devise, langue: p.langue), p.rond)
            voir("\(p.c) \(p.devise) \(p.langue), exact", BudgetRegles.prix(p.c, rond: false, devise: p.devise, langue: p.langue), p.exact)
        }
        func jour(_ t: String) -> (a: Int, m: Int, j: Int) { let l = t.split(separator: "-").compactMap { Int($0) }; return (l[0], l[1], l[2]) }
        func budget(_ m: Int?, _ d: Int, s: Int? = 0, mois: Bool = true) -> BudgetEtat.Budget { .init(id: "maison", n: nil, i: nil, m: m, mois: mois, d: d, s: s, p: [.init(k: "courses", t: d)], l: nil) }
        for a in tout.allures {
            let v = BudgetRegles.Vu(budget(10_000_000, 10_000_000 - a.reste), lu: a.auj, jour: jour(a.auj))
            voir("il reste \(a.reste) le \(a.auj)", v.allure.map { "\($0.c) \($0.semaine)" } ?? "rien", a.c.map { "\($0) \(a.semaine ?? false)" } ?? "rien")
        }
        // le 1er à minuit : le mois repart avec ce qui est déjà compté ; un budget « en tout », non
        let suite = BudgetRegles.Vu(budget(60000, 31200, s: 7500), lu: "2026-12-31", jour: (2027, 1, 1))
        voir("le 1er janvier", "\(suite.reste) \(suite.parts.count)", "52500 0")
        voir("le 1er janvier, en tout", "\(BudgetRegles.Vu(budget(60000, 31200, s: nil, mois: false), lu: "2026-12-31", jour: (2027, 1, 1)).reste)", "28800")
        voir("le même mois", "\(BudgetRegles.Vu(budget(60000, 31200, s: 7500), lu: "2026-12-27", jour: (2026, 12, 31)).reste)", "28800")
        // dépassé, sans montant, un remboursement
        let trop = BudgetRegles.Vu(budget(30000, 34000), lu: "2026-12-27", jour: (2026, 12, 27))
        voir("dépassé", "\(trop.trop) \(trop.montre) \(trop.part)", "true 4000 1.0")
        let sans = BudgetRegles.Vu(budget(nil, 6400), lu: "2026-12-27", jour: (2026, 12, 27))
        voir("sans montant", "\(sans.trop) \(sans.montre) \(sans.part)", "false 6400 0.0")
        voir("remboursé", "\(BudgetRegles.Vu(budget(10000, -2000), lu: "2026-12-27", jour: (2026, 12, 27)).part)", "0.0")
        print(rates == 0 ? "✓ \(tout.prix.count * 2 + tout.allures.count + 6) réponses, les mêmes que l'appli" : "\(rates) écarts")
        if rates > 0 { exit(1) }
    }
}

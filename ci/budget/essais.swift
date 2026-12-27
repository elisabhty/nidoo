import Foundation

// Les widgets du budget et l'appli écrivent les mêmes montants : chaque cas de cas.json (fabriqué par src/lib/devise.ts et budget.ts) passe
// par Monnaie.swift et BudgetDirect.swift.
//     swiftc ios/App/Partage/Monnaie.swift ios/App/Partage/BudgetDirect.swift ios/App/Partage/Langue.swift ci/budget/essais.swift -parse-as-library -o budget
//     ./budget ci/budget/cas.json

/// Le vrai (Partage.swift) parle à l'iPhone ; ici, juste la langue de l'essai, et aucun réseau.
enum Partage {
    static var langue = "fr"
    static var cle: String?
    static let reglages = UserDefaults.standard
    static func texte(_ k: String) -> String? { k == "langue" ? langue : nil }
}
enum NuitsServeur {
    static func demander(_ fonction: String, _ arguments: [String: Any] = [:]) async -> (data: Data?, refus: String?) { (nil, nil) }
}

@main
struct Essais {
    static func main() {
        guard CommandLine.arguments.count > 1, let d = FileManager.default.contents(atPath: CommandLine.arguments[1]),
              let cas = try? JSONSerialization.jsonObject(with: d) as? [String: [[Any]]], let montants = cas["montants"], let rythmes = cas["rythmes"]
        else { print("::error::cas.json ne se lit pas"); exit(1) }
        var rates = 0
        for m in montants {
            Partage.langue = m[1] as! String
            let dit = Monnaie.prix(m[2] as! Int, m[0] as? String, exact: m[3] as! Bool).replacingOccurrences(of: "[\u{00A0}\u{202F}]", with: " ", options: .regularExpression)
            if dit != m[4] as! String { rates += 1; print("::error::\(m[0]) \(m[1]) \(m[2]) → \(dit), l’appli écrit \(m[4])") }
        }
        for r in rythmes {
            let b = BudgetEtat.Budget(repere: r[0] as? Int, total: 0, moment: nil, postes: []), dit = b.rythme(r[1] as! Int)
            if dit?.c != r[2] as? Int || dit.map({ $0.semaine ? "semaine" : "jour" }) != r[3] as? String { rates += 1; print("::error::\(r) → \(String(describing: dit))") }
        }
        // ce que la base répond, et ce qu'on ne connaît pas encore
        let e = try? JSONDecoder().decode(BudgetEtat.self, from: Data(#"{"v":1,"jour":"2026-12-16","devise":null,"ouvert":true,"budget":null,"habitudes":[{"ou":"Pain","t":340,"k":"courses"}],"plus":1}"#.utf8))
        if e?.habitudes.first?.t != 340 || e?.budget != nil { rates += 1; print("::error::la réponse de la base ne se lit pas") }
        print("\(montants.count) montants, \(rythmes.count) rythmes, \(rates) différences")
        if rates > 0 { exit(1) }
    }
}

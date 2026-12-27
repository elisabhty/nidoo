import Foundation

// Les widgets et l'appli traduisent pareil : chaque texte de cas.json (fabriqué par src/langues/moteur.ts) passe par Langue.swift.
//     swiftc ios/App/Partage/Langue.swift ci/langues/essais.swift -parse-as-library -o langues
//     ./langues ios/App/Partage ci/langues/cas.json -AppleLanguages "(en-GB, es-ES, pt-BR, it-IT, de-DE)"

/// Le vrai (Partage.swift) parle à l'iPhone ; ici, juste la langue de l'essai.
enum Partage {
    static var langue = "fr"
    static func texte(_ k: String) -> String? { k == "langue" ? langue : nil }
}

struct Cas: Decodable {
    var noms: [String]
    var textes: [String]
    var attendu: [String: [String]]
}

@main
struct Essais {
    static func main() {
        let a = CommandLine.arguments
        guard a.count > 2, let d = FileManager.default.contents(atPath: a[2]), let cas = try? JSONDecoder().decode(Cas.self, from: d) else { print("::error::cas.json ne se lit pas"); exit(1) }
        Dictionnaire.dossier = URL(fileURLWithPath: a[1])
        Langue.propres = Set(cas.noms)
        let lisse = { (t: String) in t.replacingOccurrences(of: "[\\s\u{00A0}\u{202F}\u{2009}]+", with: " ", options: .regularExpression) }
        var rates = 0
        for l in cas.attendu.keys.sorted() {
            Partage.langue = l
            let ouvre = Date()
            _ = Dictionnaire.de(l)
            let debut = Date()
            for (t, veut) in zip(cas.textes, cas.attendu[l] ?? []) {
                let dit = lisse(Langue.tr(t))
                if dit != lisse(veut) { rates += 1; print("::error::\(l) « \(t) » → \(dit), l’appli dit \(veut)") }
            }
            print("\(l) : dictionnaire ouvert en \(Int(debut.timeIntervalSince(ouvre) * 1000)) ms, \(cas.textes.count) textes en \(Int(Date().timeIntervalSince(debut) * 1000)) ms")
        }
        // ce que seuls les widgets écrivent : une heure à côté d'autre chose, un compte après une humeur, l'espace entre deux couleurs
        Partage.langue = "de"
        for (t, veut) in [("Aujourd’hui · 17 h", "Heute · 17:00"), (" te fait un câlin", " umarmt dich"), ("Mamie Jo : Nostalgie +3", "Mamie Jo: Nostalgisch +3"), ("🥗 Salade de lentilles", "🥗 Linsensalat"), ("Aujourd’hui à 16 h 30\nà l’école", "Heute um 16:30 in der Schule")] where lisse(Langue.tr(t)) != veut {
            rates += 1; print("::error::de « \(t) » → \(Langue.tr(t)), attendu \(veut)")
        }
        if rates > 0 { print("\(rates) différences"); exit(1) }
    }
}

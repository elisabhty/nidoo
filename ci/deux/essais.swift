import Foundation

// Le widget « Ses deux maisons » et l'appli disent la même chose : chaque cas de cas.json (fabriqué par src/lib/garde.ts) passe
// par DeuxRegles.swift. swiftc ios/App/Partage/DeuxRegles.swift ci/deux/essais.swift -parse-as-library -o deux && TZ=Europe/Paris ./deux ci/deux/cas.json

struct Cas: Decodable {
    struct Passage: Decodable {
        var jour: String
        var de: String
        var vers: String
        var heure: String
        var ecole: Bool
    }

    struct Attendu: Decodable {
        var ici: String
        var ceSoir: String
        var passage: Passage?
        var nuits: String
        var quand: String?
        var ou: String?
    }

    var nom: String
    var maintenant: String
    var enfant: DeuxEtat.Enfant
    var attendu: Attendu
}

struct Noms: Decodable {
    var l: [String]
    var dit: String
}

struct Tout: Decodable {
    var cas: [Cas]
    var noms: [Noms]
}

@main
struct Essais {
    static func main() throws {
        let tout = try JSONDecoder().decode(Tout.self, from: Data(contentsOf: URL(fileURLWithPath: CommandLine.arguments[1])))
        let lire = ISO8601DateFormatter()
        lire.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        var cal = Calendar(identifier: .gregorian)
        cal.timeZone = TimeZone(identifier: "Europe/Paris")!
        var rates = 0
        for c in tout.cas {
            guard let quand = lire.date(from: c.maintenant), let g = Deux.Garde(c.enfant) else { fatalError(c.nom) }
            let a = c.attendu, m = g.moment(quand, cal), auj = Deux.jour(quand, cal), moi = Character(c.enfant.cote)
            var ecarts: [String] = []
            func voir(_ quoi: String, _ widget: String?, _ appli: String?) {
                let w = widget?.replacingOccurrences(of: "\u{00A0}", with: " ")
                if w != appli { ecarts.append("\(quoi) : le widget dit \(w ?? "rien"), l'appli dit \(appli ?? "rien")") }
            }
            voir("où il est", String(m.ici), a.ici)
            voir("ce soir", String(m.ceSoir), a.ceSoir)
            voir("le relais", m.prochain.map { "\(Deux.ecrire($0.jour)) \($0.de)\($0.vers) \($0.heure) \($0.ecole)" }, a.passage.map { "\($0.jour) \($0.de)\($0.vers) \($0.heure) \($0.ecole)" })
            voir("les nuits", String((-1..<20).map { g.nuit(auj + $0) }), a.nuits)
            voir("quand", m.prochain.map { Deux.quand($0.jour, auj) }, a.quand)
            voir("où", m.prochain.map { Deux.ouQuand($0, g, moi: moi, autre: c.enfant.autre) }, a.ou)
            if !ecarts.isEmpty {
                rates += 1
                print("✗ \(c.nom)\n   " + ecarts.joined(separator: "\n   "))
            }
        }
        for n in tout.noms where Deux.ensemble(n.l) != n.dit {
            rates += 1
            print("✗ \(n.l) : \(Deux.ensemble(n.l)), l'appli dit \(n.dit)")
        }
        for j in -800..<40000 where Deux.num(Deux.ecrire(j)) != j {
            rates += 1
            print("✗ le jour \(j) : \(Deux.ecrire(j))")
        }
        print("\(tout.cas.count) cas, \(rates) raté(s)")
        if rates > 0 { exit(1) }
    }
}

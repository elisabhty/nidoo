import Foundation

// Le ciel des widgets et celui de l'appli : chaque cas de cas.json (fabriqué par src/lib/soleil.ts) passe par Soleil.swift.
// swiftc -D NIDOO_ESSAIS ios/App/Partage/Soleil.swift ci/ciel/essais.swift -parse-as-library -o ciel && ./ciel ios/App/Partage/fuseaux.json ci/ciel/cas.json

struct Cas: Decodable {
    var zone: String
    var maison: [Double]?
    var lieu: [Double]?
    var quand: Double
    var decalage: Int
    var ciel: String
    var soleil: [Double]?
}

@main
struct Essais {
    static func main() throws {
        Soleil.fichier = URL(fileURLWithPath: CommandLine.arguments[1])
        let cas = try JSONDecoder().decode([Cas].self, from: Data(contentsOf: URL(fileURLWithPath: CommandLine.arguments[2])))
        var rates = 0, vieux = Set<String>()
        func rate(_ t: String) { rates += 1; print("RATÉ", t) }
        for c in cas {
            var cal = Calendar(identifier: .gregorian)
            cal.timeZone = TimeZone(identifier: c.zone)!
            let d = Date(timeIntervalSince1970: c.quand)
            // les fuseaux de ce Mac sont en retard sur ceux de l'appli : on garde l'heure de l'appli (fabriquer.mjs)
            if cal.timeZone.secondsFromGMT(for: d) != c.decalage * 60 {
                vieux.insert(c.zone)
                cal.timeZone = TimeZone(secondsFromGMT: c.decalage * 60)!
            }
            let l = Soleil.lieu(maison: c.maison.map { Lieu(lat: $0[0], lon: $0[1]) }, zone: c.zone)
            if l != c.lieu.map({ Lieu(lat: $0[0], lon: $0[1]) }) { rate("\(c.zone) : le lieu \(String(describing: l))") }
            let vu = Soleil.ciel(d, l, cal)
            if vu.rawValue != c.ciel { rate("\(c.zone) \(d) : \(vu) au lieu de \(c.ciel)") }
            if let l, let s = c.soleil {
                let m = Soleil.moments(d, l)
                for (x, y) in zip([m.aube, m.lever, m.midi, m.coucher, m.nuit], s) where abs(x.timeIntervalSince1970 - y) > 2 { rate("\(c.zone) \(d) : \(x) loin de \(y)") }
            }
            // d'un changement à l'autre, le ciel ne bouge pas ; à chacun, il change
            var avant = vu, t = d
            for q in Soleil.changements(d, l, cal) {
                let milieu = t.addingTimeInterval(q.timeIntervalSince(t) / 2)
                if Soleil.ciel(milieu, l, cal) != avant { rate("\(c.zone) \(d) : un changement oublié vers \(milieu)") }
                let neuf = Soleil.ciel(q, l, cal)
                if neuf == avant { rate("\(c.zone) \(q) : rien n’y change") }
                (avant, t) = (neuf, q)
            }
        }
        if !vieux.isEmpty { print("fuseaux en retard sur ce Mac :", vieux.sorted().joined(separator: ", ")) }
        print("\(cas.count) cas, \(rates) ratés")
        exit(rates == 0 ? 0 : 1)
    }
}

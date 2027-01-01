import Foundation

// Les widgets et l'appli disent la même chose des nuits : chaque cas de cas.json (fabriqué par src/lib/nuits.ts) passe par
// NuitsRegles.swift. swiftc ios/App/Partage/NuitsRegles.swift ci/nuits/essais.swift -parse-as-library -o nuits && ./nuits ci/nuits/cas.json

struct Cas: Decodable {
    struct Attendu: Decodable {
        /// un parent seul : ni tour, ni relais à comparer
        var seul: Bool?
        var enCours: Bool
        var premier: String
        var second: String
        var qui: String?
        var avantReleve: Bool
        var debut: Double
        var releve: Double
        var fin: Double
        var repas: Int?
        var coteSuivant: String?
        var couche: Int?
        var hier: Int
        var heureReleve: String
        var heureFin: String
    }

    var nom: String
    var maintenant: String
    var bebe: NuitsEtat.Bebe
    var attendu: Attendu
}

@main
struct Essais {
    static func main() throws {
        let cas = try JSONDecoder().decode([Cas].self, from: Data(contentsOf: URL(fileURLWithPath: CommandLine.arguments[1])))
        var rates = 0
        for c in cas {
            guard let quand = Nuits.date(c.maintenant) else { fatalError(c.maintenant) }
            let b = c.bebe, a = c.attendu
            let g = Nuits.garde(b, quand), d = Nuits.derniers(b, quand), cal = Nuits.calendrier(b)
            var ecarts: [String] = []
            func voir(_ quoi: String, _ widget: String, _ appli: String) {
                let w = widget.replacingOccurrences(of: "\u{00A0}", with: " ")
                if w != appli { ecarts.append("\(quoi) : le widget dit \(w), l'appli dit \(appli)") }
            }
            func il(_ r: NuitsEtat.Reveil?) -> String {
                guard let r, let le = Nuits.date(r.at) else { return "rien" }
                return String(Nuits.depuis(le, quand))
            }
            func ou(_ n: Int?) -> String { n.map { String($0) } ?? "rien" }
            func s(_ d: Date) -> String { String(Int(d.timeIntervalSince1970)) }
            voir("en cours", String(g.enCours), String(a.enCours))
            voir("seul", String(Nuits.seul(b, quand)), String(a.seul ?? false))
            if a.seul != true {
                voir("premier", g.premier, a.premier)
                voir("second", g.second, a.second)
                voir("de garde", g.qui ?? "personne", a.qui ?? "personne")
            }
            voir("avant la relève", String(g.avantReleve), String(a.avantReleve))
            voir("début", s(g.debut), String(Int(a.debut)))
            voir("relève", s(g.releve), String(Int(a.releve)))
            voir("fin", s(g.fin), String(Int(a.fin)))
            voir("repas", il(d.repas), ou(a.repas))
            voir("côté suivant", d.coteSuivant ?? "rien", a.coteSuivant ?? "rien")
            voir("couche", il(d.couche), ou(a.couche))
            voir("la nuit dernière", String(Nuits.reveilsHier(b, quand)), String(a.hier))
            voir("heure de la relève", Nuits.heure(g.releve, cal), a.heureReleve)
            voir("heure de la fin", Nuits.heure(g.fin, cal), a.heureFin)
            for e in ecarts { print("::error::\(c.nom) · \(e)") }
            if !ecarts.isEmpty { rates += 1 }
        }
        let mots: [(String, String)] = [
            (Nuits.duree(170), "2\u{00A0}h\u{00A0}50"), (Nuits.duree(60), "1\u{00A0}h"), (Nuits.duree(4), "4\u{00A0}min"),
            (Nuits.prenomBebe("Bébé Lou"), "Lou"), (Nuits.prenomBebe("Emma"), "Emma"), (Nuits.de("Emma"), "d’Emma"), (Nuits.de("Lou"), "de Lou"), (Nuits.de("Hugo"), "d’Hugo"), (Nuits.de("Yann"), "de Yann"),
            (Nuits.ensemble(["Lou", "Sam"]), "Lou et Sam"), (Nuits.nom("tetee", "d"), "Tétée, côté droit"),
        ]
        for m in mots where m.0 != m.1 { print("::error::« \(m.0) », pas « \(m.1) »"); rates += 1 }
        print("\(cas.count) cas, \(rates) raté(s)")
        exit(rates == 0 && cas.count > 40 ? 0 : 1)
    }
}

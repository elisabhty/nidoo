import Foundation

// Un enfant, deux maisons, vu du widget « Ses deux maisons » (Elisa, 25 déc.) : ce que le serveur donne
// (supabase/migrations/20261226020000_widgets_deux.sql), et les mêmes règles que l'appli (src/lib/garde.ts), pour que le
// widget sache tout seul, sans réseau et pendant des semaines, chez qui il dort ce soir et quand il change de maison.
// ci/deux compare les deux, cas par cas, à chaque compilation. (Rien que Foundation ici : ci/deux le compile seul.)

struct DeuxEtat: Codable, Equatable {
    /// l'école de l'enfant (absente : un planning d'avant, à l'école en France)
    struct Ecole: Codable, Equatable {
        var pays: String
        /// « 09-01 » : le début de l'année scolaire
        var debut: String? = nil
        /// « 12345 » : du lundi au vendredi ; « 71234 » : du dimanche au jeudi
        var jours: String? = nil
    }

    struct Rythme: Codable, Equatable {
        /// deux semaines, du lundi au dimanche : « a » ou « b »
        var cycle: String
        /// le lundi où elles commencent
        var ref: String
        /// « 16:30 »
        var heure: String
        /// les jours de classe : ecole, maison
        var lieu: String
        /// les autres jours : a, b, autre
        var ou: String? = nil
        var adresse: String? = nil
        /// moitie, rythme
        var vacances: String
        var premiere: String
        var annee: Int
        var ecole: Ecole? = nil
    }

    struct Vacance: Codable, Equatable {
        var debut: String
        var fin: String
    }

    struct Echange: Codable, Equatable {
        var pour: String
        var prend: String
        var rend: String? = nil
    }

    struct Demande: Codable, Equatable {
        /// rythme, echange
        var genre: String
        /// ma proposition à l'autre parent (sinon : la sienne, elle m'attend)
        var mien: Bool
        var prend: String? = nil
        var rend: String? = nil
    }

    struct Enfant: Codable, Equatable, Identifiable {
        var id: String
        var n: String
        var c: String
        /// ses deux parents : le même pour ses frères et sœurs
        var lien: String
        /// ma maison : a ou b
        var cote: String
        var decide: Bool
        /// je suis le seul à le voir dans ma maison : le cadenas
        var prive: Bool = false
        /// « Papa »
        var autre: String
        var rythme: Rythme? = nil
        var vacances: [Vacance] = []
        var echanges: [Echange] = []
        var relie: Bool
        var expire: Bool = false
        var ouvert: Bool = false
        var demandes: [Demande] = []
        /// son personnage, pour la famille d'exemple seulement
        var a: String? = nil
    }

    /// ma maison, comme sur l'accueil : maison, appartement, chalet
    var maison: String? = nil
    var enfants: [Enfant]
}

enum Deux {
    struct Passage: Equatable {
        /// le jour, compté depuis le 1er janvier 1970
        var jour: Int
        var de: Character
        var vers: Character
        var heure: String
        var ecole: Bool
    }

    struct Moment: Equatable {
        var ici: Character
        var ceSoir: Character
        var prochain: Passage?
        /// aujourd'hui (à 2 h du matin, c'est encore la nuit d'hier)
        var nuitDe: Int
    }

    // ───── Les jours ─────

    /// « 2027-01-15 », en jours depuis 1970 (sans calendrier ni fuseau : une date écrite reste la même partout).
    static func num(_ j: String) -> Int? {
        let p = j.split(separator: "-")
        guard j.utf8.count == 10, p.count == 3, let a = Int(p[0]), let m = Int(p[1]), let d = Int(p[2]), (1...12).contains(m), (1...31).contains(d) else { return nil }
        let y = m <= 2 ? a - 1 : a
        let ere = (y >= 0 ? y : y - 399) / 400
        let an = y - ere * 400
        let jour = (153 * (m + (m > 2 ? -3 : 9)) + 2) / 5 + d - 1
        return ere * 146097 + an * 365 + an / 4 - an / 100 + jour - 719468
    }

    static func date(_ n: Int) -> (a: Int, m: Int, j: Int) {
        let z = n + 719468
        let ere = (z >= 0 ? z : z - 146096) / 146097
        let e = z - ere * 146097
        let an = (e - e / 1460 + e / 36524 - e / 146096) / 365
        let jour = e - (365 * an + an / 4 - an / 100)
        let mp = (5 * jour + 2) / 153
        let m = mp < 10 ? mp + 3 : mp - 9
        return (an + ere * 400 + (m <= 2 ? 1 : 0), m, jour - (153 * mp + 2) / 5 + 1)
    }

    static func ecrire(_ n: Int) -> String {
        let d = date(n)
        return String(format: "%04d-%02d-%02d", d.a, d.m, d.j)
    }

    /// 0 : lundi … 6 : dimanche
    static func jourSemaine(_ n: Int) -> Int { reste(n + 3, 7) }
    private static func reste(_ a: Int, _ b: Int) -> Int { ((a % b) + b) % b }
    private static func autre(_ c: Character) -> Character { c == "a" ? "b" : "a" }
    private static func anneeScolaire(_ n: Int, _ debut: Int) -> Int {
        let d = date(n)
        return d.m * 100 + d.j >= debut ? d.a : d.a - 1
    }

    /// Un jour férié, partout en France : l'école est fermée (src/lib/garde.ts, ferie).
    static func ferie(_ n: Int) -> Bool {
        let d = date(n)
        if [101, 501, 508, 714, 815, 1101, 1111, 1225].contains(d.m * 100 + d.j) { return true }
        let a = d.a % 19, b = d.a / 100, c = d.a % 100
        let h = (19 * a + b - b / 4 - (b - (b + 8) / 25 + 1) / 3 + 15) % 30
        let l = (32 + 2 * (b % 4) + 2 * (c / 4) - h - c % 4) % 7
        let m = h + l - 7 * ((a + 11 * h + 22 * l) / 451) + 114
        guard let paques = num(String(format: "%04d-%02d-%02d", d.a, m / 31, m % 31 + 1)) else { return false }
        return [1, 39, 50].contains(n - paques)
    }

    /// Le jour d'un instant, là où est ce téléphone.
    static func jour(_ d: Date, _ cal: Calendar) -> Int {
        // (un iPhone au calendrier bouddhiste ou persan : on compte quand même comme le serveur)
        var g = Calendar(identifier: .gregorian)
        g.timeZone = cal.timeZone
        let c = g.dateComponents([.year, .month, .day], from: d)
        return num(String(format: "%04d-%02d-%02d", c.year ?? 2026, c.month ?? 1, c.day ?? 1)) ?? 0
    }

    // ───── Le planning d'un enfant ─────

    struct Garde {
        let cycle: [Character]
        let ref: Int
        let heure: String
        let ecole: Bool
        let ou: String?
        let adresse: String?
        let moitie: Bool
        let premiere: Character
        let annee: Int
        /// 901 : l'année scolaire commence le 1er septembre
        let rentree: Int
        /// les jours d'école, 1 lundi … 7 dimanche
        let semaine: [Int]
        let france: Bool
        let vacances: [(debut: Int, fin: Int)]
        let echanges: [(pour: Character, prend: Int, rend: Int?)]

        /// nil : pas encore de planning (ou illisible : on ne devine pas).
        init?(_ e: DeuxEtat.Enfant) {
            guard let r = e.rythme, r.cycle.count == 14, r.cycle.allSatisfy({ $0 == "a" || $0 == "b" }), r.cycle.contains("a"), r.cycle.contains("b"),
                  let ref = Deux.num(r.ref), r.heure.count == 5
            else { return nil }
            cycle = Array(r.cycle)
            self.ref = ref
            heure = r.heure
            ecole = r.lieu == "ecole"
            ou = r.ou
            adresse = r.adresse
            moitie = r.vacances == "moitie"
            premiere = r.premiere == "a" ? "a" : "b"
            annee = r.annee
            let d = (r.ecole?.debut ?? "").split(separator: "-").compactMap { Int($0) }
            rentree = d.count == 2 ? d[0] * 100 + d[1] : 901
            let s = (r.ecole?.jours ?? "").compactMap { $0.wholeNumberValue }.filter { (1...7).contains($0) }
            semaine = s.isEmpty ? [1, 2, 3, 4, 5] : s
            france = (r.ecole?.pays ?? "FR") == "FR"
            vacances = e.vacances.compactMap { v -> (debut: Int, fin: Int)? in
                guard let d = Deux.num(v.debut), let f = Deux.num(v.fin) else { return nil }
                return (d, f)
            }
            echanges = e.echanges.compactMap { x -> (pour: Character, prend: Int, rend: Int?)? in
                guard let p = Deux.num(x.prend) else { return nil }
                return (x.pour == "a" ? "a" : "b", p, x.rend.flatMap { Deux.num($0) })
            }
        }

        private func echange(_ j: Int) -> Character? {
            for e in echanges.reversed() {
                if e.prend == j { return e.pour }
                if e.rend == j { return Deux.autre(e.pour) }
            }
            return nil
        }

        /// Les nuits de vacances vont du dernier soir de classe à l'avant-dernier ; en dessous de dix, le rythme continue.
        private func vacance(_ j: Int) -> Character? {
            guard moitie else { return nil }
            for v in vacances {
                let n = v.fin - v.debut, i = j - (v.debut - 1)
                if n < 10 || i < 0 || i >= n { continue }
                let qui = (Deux.anneeScolaire(v.debut, rentree) - annee) % 2 == 0 ? premiere : Deux.autre(premiere)
                return i < n / 2 ? qui : Deux.autre(qui)
            }
            return nil
        }

        /// Chez qui il dort, la nuit qui commence ce jour-là.
        func nuit(_ j: Int) -> Character { echange(j) ?? vacance(j) ?? cycle[Deux.reste(j - ref, 14)] }

        /// (les jours fériés de la France ne ferment que ses écoles ; ailleurs, ils sont dans `vacances`)
        func classe(_ j: Int) -> Bool { semaine.contains(Deux.jourSemaine(j) + 1) && !(france && Deux.ferie(j)) && !vacances.contains { j >= $0.debut && j < $0.fin } }

        func passage(_ j: Int) -> Passage? {
            let de = nuit(j - 1), vers = nuit(j)
            guard de != vers else { return nil }
            let habituel = echange(j) == nil && echange(j - 1) == nil && vacance(j) == nil && vacance(j - 1) == nil
            let ecoleOuverte = classe(j)
            let veille = Deux.jourSemaine(j) == (semaine[0] + 5) % 7
            let h = ecoleOuverte || habituel ? heure : veille && classe(j + 1) ? "18:00" : "10:00"
            return Passage(jour: j, de: de, vers: vers, heure: h, ecole: ecoleOuverte && ecole)
        }

        /// Là où il est, chez qui il dort ce soir, et le prochain relais.
        func moment(_ maintenant: Date, _ cal: Calendar) -> Moment {
            let c = cal.dateComponents([.hour, .minute], from: maintenant)
            let reel = Deux.jour(maintenant, cal)
            let j = (c.hour ?? 12) < 5 ? Deux.jour(maintenant.addingTimeInterval(-5 * 3600), cal) : reel
            let heure = String(format: "%02d:%02d", c.hour ?? 0, c.minute ?? 0)
            let aujourdhui = passage(j)
            var avant = false
            if let p = aujourdhui, j == reel, heure < p.heure { avant = true }
            var prochain = avant ? aujourdhui : nil
            if prochain == nil {
                for k in 1...75 {
                    if let p = passage(j + k) { prochain = p; break }
                }
            }
            return Moment(ici: avant ? aujourdhui!.de : nuit(j), ceSoir: nuit(j), prochain: prochain, nuitDe: j)
        }
    }

    // ───── Les mots (src/lib/garde.ts, src/lib/deuxMots.ts) ─────

    static let jours = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"]
    static let lettres = ["L", "M", "M", "J", "V", "S", "D"]
    private static let mois = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"]

    static func direDate(_ n: Int) -> String {
        let d = date(n)
        return "\(d.j == 1 ? "1er" : String(d.j))\u{00A0}\(mois[d.m - 1])"
    }

    /// « demain », « vendredi », « vendredi 22 », « le 13 février » : sans ambiguïté, vu d'aujourd'hui.
    static func quand(_ j: Int, _ aujourdhui: Int) -> String {
        let n = j - aujourdhui
        if n == 0 { return "aujourd’hui" }
        if n == 1 { return "demain" }
        if n > 1, n < 7 { return jours[jourSemaine(j)] }
        if n >= 7, n < 21 { return "\(jours[jourSemaine(j)])\u{00A0}\(date(j).j)" }
        return "le \(direDate(j))"
    }

    /// « 16 h 30 »
    static func direHeure(_ h: String) -> String {
        let p = h.split(separator: ":")
        guard p.count == 2, let a = Int(p[0]) else { return h }
        return p[1] == "00" ? "\(a)\u{00A0}h" : "\(a)\u{00A0}h\u{00A0}\(p[1])"
    }

    /// « à l'école », « chez Papa », « devant la gare », ou rien si on ne l'a pas dit (« chez toi » : s'il arrive, ça va de soi).
    static func direLieu(_ p: Passage, _ g: Garde, moi: Character, autre: String) -> String {
        if p.ecole { return "à l’école" }
        if g.ou == "autre" { return String((g.adresse ?? "").trimmingCharacters(in: .whitespacesAndNewlines).prefix(60)) }
        guard let ou = g.ou else { return "" }
        return ou == String(moi) ? (p.vers == moi ? "" : "chez toi") : "chez \(autre)"
    }

    /// « 16 h 30, à l'école »
    static func ouQuand(_ p: Passage, _ g: Garde, moi: Character, autre: String) -> String {
        let l = direLieu(p, g, moi: moi, autre: autre)
        return direHeure(p.heure) + (l.isEmpty ? "" : ", \(l)")
    }

    /// « Noé », « Noé et Lou », « Noé, Lou et Léa »
    static func ensemble(_ l: [String]) -> String {
        guard l.count > 1, let fin = l.last else { return l.first ?? "" }
        return "\(l.dropLast().joined(separator: ", ")) et \(fin)"
    }
}

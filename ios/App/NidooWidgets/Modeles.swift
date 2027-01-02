import Foundation

/// L'état de la maison tel que le serveur le donne aux widgets (fonction widget_etat de la base).
struct Etat: Codable {
    struct Famille: Codable {
        var id: String
        var n: String
        /// maison, appartement ou chalet
        var m: String
        /// les étoiles de la maison
        var e: Int
    }

    struct Membre: Codable, Identifiable {
        var id: String
        var n: String
        /// son personnage (« exemple:ex-1 » pour les proches d'exemple)
        var a: String
        var c: String
        /// son humeur du jour
        var h: String?
        /// a un téléphone (on peut jouer contre lui)
        var tel: Bool
    }

    struct Recue: Codable, Identifiable {
        var id: String
        var de: String
        var k: String
        var m: String?
        var q: String
        var vu: Bool
    }

    struct Envoyee: Codable {
        var a: String
        var k: String
        var q: String
    }

    struct Jour: Codable, Identifiable {
        var id: String
        var t: String
        var k: String
        var s: String?
        /// le jour (AAAA-MM-JJ) de la prochaine fois, et son dernier jour
        var j: String
        var f: String
        var h: String?
        var l: String?
        /// le lien de sa visio, et s'il y a un endroit où aller (Elisa, 18 déc. : « la rejoindre via le widget ») ;
        /// absents des états gardés avant
        var v: String?
        var ya: Bool?
        var an: Bool

        /// Un rendez-vous d'un seul jour, trois heures après son heure : il est passé (on ne connaît pas son heure de fin).
        var fini: Date? {
            guard let h, j == f, let jour = Temps.jour(j) else { return nil }
            let p = h.split(separator: ":").compactMap { Int($0) }
            guard p.count >= 2, let debut = Calendar.nidoo.date(bySettingHour: p[0], minute: p[1], second: 0, of: jour) else { return nil }
            return debut.addingTimeInterval(3 * 3600)
        }
    }

    struct Chose: Codable, Identifiable {
        var id: String
        /// course ou tache
        var k: String
        var t: String
        var p: String?
        /// qui la voit : famille, prive (moi seul), selection ; et à qui d'autre elle est confiée (22 déc. ; absents des
        /// états gardés avant)
        var v: String? = nil
        var a: [String]? = nil

        /// Ceux à qui elle est confiée : la personne choisie, puis les autres.
        var pour: [String] { ([p].compactMap { $0 } + (a ?? [])).reduce(into: [String]()) { if !$0.contains($1) { $0.append($1) } } }
        var acces: String { v ?? "famille" }
    }

    struct Partie: Codable, Identifiable {
        var id: String
        var k: String
        var p1: String
        var p2: String
        var tour: String?
        var fini: Bool
        var gagne: String?
        /// la grille : 0 vide, 1 celui qui a invité, 2 l'autre
        var g: [Int]
        var der: Int?
        var ligne: [Int]?
        var q: String

        func adversaire(de moi: String) -> String { p1 == moi ? p2 : p1 }
        func camp(de qui: String) -> Int { p1 == qui ? 1 : 2 }
    }

    struct Compagnon: Codable {
        var e: String
        var n: String
        var a: Int
        var tenue: String?
        var friandises: Int
        /// Absents d'un ancien serveur (avant le 27 déc.) : a-t-il eu son repas aujourd'hui, combien de croquettes au placard, et
        /// les jouets de la maison (« jeu:balle »).
        var repas: Bool? = nil
        var croquettes: Int? = nil
        var jouets: [String]? = nil
        /// Les gestes qui m'ont déjà rapporté de l'amour aujourd'hui (caresse, jeu, brosse) : les suivants sont pour le plaisir.
        var faits: [String]? = nil
    }

    struct Sondage: Codable {
        var id: String
        var q: String?
        var de: String
        var choix: [String]
        var voix: [Int]
        var moi: Int?
        /// Identifiants des votants, par choix. Absent sur un ancien état ou serveur.
        var votants: [[String]]? = nil
        /// « Qui veut quoi ? » accepte plusieurs réponses : toutes les miennes, et combien de personnes ont répondu. Absents sur un ancien état.
        var plusieurs: Bool? = nil
        var mes: [Int]? = nil
        var gens: Int? = nil

        var miennes: [Int] { mes ?? moi.map { [$0] } ?? [] }
        var personnes: Int { gens ?? voix.reduce(0, +) }
    }

    /// « Photos et dessins » : une photo du fil ou du défi, une photo, un dessin ou une carte reçus (l'image vient à part, voir PhotoWidget).
    struct Photo: Codable, Identifiable {
        var id: String
        /// qui l'a prise, quand
        var de: String
        var q: String
        /// le défi photo, la légende
        var d: String?
        var l: String?
        /// Absent avec un ancien serveur ou un état sauvegardé avant les réactions.
        var aime: Bool? = nil
        /// Une photo (ou un dessin) qu'un proche a envoyée : à moi, ou à toute la famille. Absent : une photo du fil.
        var pour: String? = nil
        /// Ce qu'il a envoyé : « photo », « dessin » (ou un coloriage), « carte ». Absent d'un ancien serveur : une photo.
        var s: String? = nil

        var ephemere: Bool? = nil
        var billet: Bool { ["mot", "bisou", "calin", "coeur", "courage", "biscuit"].contains(s ?? "") }
        var fin: Date? {
            guard recue || ephemere == true else { return nil }
            return Temps.date(q)?.addingTimeInterval(86400) ?? .distantPast
        }

        var recue: Bool { pour != nil }

        /// Envoyé à toute la famille : le même mot que dans l'appli, à la place du défi (src/lib/defisFil.ts, POUR_TOUS).
        var pourTous: String? {
            switch d {
            case "Photo pour toute la famille": return "photo"
            case "Dessin pour toute la famille": return "dessin"
            case "Carte pour toute la famille": return "carte"
            default: return nil
            }
        }
        /// Le défi photo relevé, s'il y en a un.
        var defi: String? { pourTous == nil ? d : nil }
        /// Un tirage, en entier avec son bord blanc : ce qu'on envoie. Une photo du fil ou du défi remplit tout le widget.
        var tirage: Bool { recue || pourTous != nil }
    }

    var v: Int
    var maintenant: String
    var jour: String
    var moi: String
    var famille: Famille
    var membres: [Membre]

    mutating func effacerHumeurs() {
        for i in membres.indices { membres[i].h = nil }
    }
    var recues: [Recue]
    var envoyees: [Envoyee]
    /// la scène de chaque attention reçue, et la dernière que j'ai envoyée à chacun, geste par geste (Scenes, GesteDirect.swift)
    var scenes: [String: Int]? = nil
    var tour: [String: [String: Int]]? = nil
    var recues_jour: Int
    var dates: [Jour]
    var liste: [Chose]
    var parties: [Partie]
    var compagnon: Compagnon?
    var sondage: Sondage?
    /// absent des états gardés avant le widget photo
    var photo: Photo?
    /// toutes les photos à feuilleter, la plus récente d'abord (25 déc.) ; absentes d'un ancien serveur : `photo` seule
    var photos: [Photo]? = nil
    var courrier: [Photo]? = nil
    /// ai-je déjà relevé le défi photo du jour ? (absent d'un ancien serveur)
    var defi_fait: Bool? = nil
    /// absent des états gardés avant « Repas de la semaine » (20 déc.)
    var menus: [Plat]?

    /// Un plat de la semaine (menus) : le jour (AAAA-MM-JJ), midi ou soir, son nom et son émoji (une recette).
    struct Plat: Codable, Identifiable {
        var id: String
        var j: String
        var r: String
        var t: String?
        var e: String?
    }

    func membre(_ id: String?) -> Membre? {
        guard let id else { return nil }
        return membres.first { $0.id == id }
    }

    var moiMeme: Membre? { membre(moi) }
    var autres: [Membre] { membres.filter { $0.id != moi } }

    /// Le proche d'un widget : celui qu'on a choisi, sinon le dernier à avoir pensé à moi, sinon le premier de la famille.
    func proche(_ choisi: String?, avecTelephone: Bool = false) -> Membre? {
        let possibles = avecTelephone ? autres.filter { $0.tel } : autres
        if let choisi, let m = possibles.first(where: { $0.id == choisi }) { return m }
        if let r = recues.first, let m = possibles.first(where: { $0.id == r.de }) { return m }
        return possibles.first(where: { $0.tel }) ?? possibles.first
    }

    /// Les dates qui ne sont pas encore finies ce jour-là (un état gardé d'hier, ou minuit passé, ne doit pas annoncer
    /// « C'est aujourd'hui » pour un rendez-vous déjà passé), ni celui de ce matin (28 déc. : il restait « auj. » jusqu'à minuit).
    func datesAVenir(_ date: Date) -> [Jour] {
        dates.filter { d in Temps.dans(d.f, depuis: date) >= 0 && (d.fini.map { date < $0 } ?? true) }
    }

    /// Ce midi est passé à partir de 14 h, ce soir à partir de 22 h (28 déc. : « Ce soir » restait jusqu'à minuit).
    static let repasPasse = ["midi": 14, "soir": 22]

    /// Les heures où ce qu'on montre change tout seul : la fin d'un rendez-vous d'aujourd'hui, et celle des repas s'il y en a.
    func passages(_ date: Date) -> [Date] {
        let cal = Calendar.nidoo
        let repas = (menus ?? []).filter { Temps.dans($0.j, depuis: date) == 0 }.compactMap { m in
            Self.repasPasse[m.r].flatMap { cal.date(bySettingHour: $0, minute: 0, second: 1, of: date) }
        }
        return Set(dates.compactMap(\.fini) + repas).filter { $0 > date && cal.isDate($0, inSameDayAs: date) }.sorted()
    }

    /// Les proches qui ont NIDOO sur leur téléphone (ils reçoivent les cœurs).
    var autresAvecTelephone: [Membre] { autres.filter(\.tel) }

    func choses(_ liste: String) -> [Chose] {
        switch liste {
        case "courses": return self.liste.filter { $0.k == "course" }
        case "tout": return self.liste
        default: return self.liste.filter { $0.k == "tache" }
        }
    }
}

/// Ce que les widgets gardent pour eux sur le téléphone : la confirmation d'un envoi, la dernière erreur.
struct Local: Codable {
    struct Envoi: Codable {
        var a: String
        var k: String
        var le: Double
        /// sa scène (Scenes, GesteDirect.swift)
        var s: Int? = nil
    }

    /// Je viens de m'occuper du compagnon : il réagit quelques secondes (Compagnon.swift).
    struct Soin: Codable {
        /// repas, friandise, caresse, jeu ou brosse
        var g: String
        /// le jouet avec lequel il joue
        var j: String? = nil
        var le: Double
        /// quand le widget a commencé à le montrer (Soins.enCours)
        var debut: Double? = nil
        /// l'amour gagné
        var gain: Int? = nil
    }
    var soin: Soin?

    var envoi: Envoi?
    var erreur: String?
    var erreurLe: Double?

    struct Validation: Codable {
        var liste: String
        var le: Double
    }
    var validation: Validation?

    func vientDeCocher(_ liste: String, _ date: Date) -> Bool {
        guard erreur == nil, let v = validation, liste == "tout" || liste == v.liste else { return false }
        let depuis = date.timeIntervalSince1970 - v.le
        return depuis >= 0 && depuis < Local.dureeConfirmation
    }
    /// « Mon humeur » en petit : la page d'humeurs affichée (quatre par page)
    var pageHumeur: Int?
    /// « Câlins et bisous » : les gestes qui ont eu leur réponse (lequel → quand), celui qu'on a choisi de regarder, et le
    /// geste qu'on s'apprête à envoyer (un câlin, sauf si on en choisit un autre)
    var rendus: [String: Double]?
    var geste: Choix?
    var aEnvoyer: String?
    /// « Photos et dessins » : celle qu'on a choisi de regarder (« defi » et « envoyer » : les cartes du bout de la pile)
    var photo: Choix?
    /// « Photos et dessins » : celui avec qui on s'apprête à partager un instant
    var avecQui: Choix?

    /// Le proche choisi, deux minutes : après, le widget repose la question.
    func partageAvec(_ date: Date) -> String? {
        guard let avecQui, date.timeIntervalSince1970 - avecQui.le < Local.dureeAvecQui else { return nil }
        return avecQui.id
    }
    static let dureeAvecQui: Double = 120

    /// « À faire » et « Sondage » : la page qu'on regarde, liste par liste (Elisa, 28 déc. : « passer la page s'il y a plus de
    /// cases à cocher ») ; une demi-heure après, on repart du début. `avance` : le sens du glissé.
    var pages: [String: Choix]?
    var avance: Bool?

    /// La page à montrer, parmi `n` : la dernière case d'une page cochée, on revient sur celle d'avant.
    func page(_ cle: String, sur n: Int, _ date: Date) -> Int {
        guard let c = pages?[cle], c.valable(date), let p = Int(c.id) else { return 0 }
        return max(0, min(p, n - 1))
    }

    mutating func tourner(_ cle: String, vers page: Int, _ date: Date) {
        var l = (pages ?? [:]).filter { $0.value.valable(date) }
        avance = page >= (l[cle].flatMap { Int($0.id) } ?? 0)
        l[cle] = Choix(id: String(max(0, page)), le: date.timeIntervalSince1970)
        pages = l
    }

    /// Ce qu'on a choisi de regarder dans un widget, et quand : un moment après, il reprend la main.
    struct Choix: Codable {
        var id: String
        var le: Double
        func valable(_ date: Date) -> Bool { date.timeIntervalSince1970 - le < 1800 }
    }

    /// Vient-on d'envoyer ce geste à ce proche ? (la confirmation reste quelques secondes)
    func vientDEnvoyer(a: String, k: String? = nil, date: Date) -> Bool {
        guard let envoi, envoi.a == a, k == nil || envoi.k == k else { return false }
        let depuis = date.timeIntervalSince1970 - envoi.le
        return depuis >= -2 && depuis < Local.dureeConfirmation
    }

    func erreurVisible(_ date: Date) -> String? {
        guard let erreur, let erreurLe else { return nil }
        let depuis = date.timeIntervalSince1970 - erreurLe
        return depuis >= -2 && depuis < Local.dureeErreur ? erreur : nil
    }

    static let dureeConfirmation: Double = 6
    static let dureeErreur: Double = 8
}

/// La mémoire des widgets, dans le groupe d'apps.
enum Memoire {
    /// Les prénoms et le nom de la maison ne se traduisent pas (Langue.swift).
    private static func noms(_ e: Etat) { connaitre(e.membres.map(\.n) + [e.compagnon?.n ?? ""]) }
    /// Ceux des bébés (Nos nuits) et de l'autre maison (Ses deux maisons) non plus.
    static func connaitre(_ l: [String]) {
        let garde = Langue.gardes
        let tous = Langue.propres.union(garde).union(l.flatMap { [$0, String($0.split(separator: " ").first ?? "")] }).subtracting(["", "Bébé", "Mamie", "Papi", "Papy", "Tata", "Tonton", "Petit", "Petite", "Le", "La"])
        if tous != Langue.propres { Langue.propres = tous }
        if tous != garde { Partage.reglages.set(tous.sorted().joined(separator: "\n"), forKey: "noms") }
    }
    static func garder(_ e: Etat) {
        noms(e)
        guard let d = try? JSONEncoder().encode(e) else { return }
        Partage.reglages.set(d, forKey: "etat")
        Partage.reglages.set(Date().timeIntervalSince1970, forKey: "etat_le")
    }

    /// Le dernier état connu ; `moinsDe` : seulement s'il a été reçu depuis moins de tant de secondes.
    static func etat(moinsDe age: Double = .infinity) -> Etat? {
        let le = Partage.reglages.double(forKey: "etat_le")
        guard Date().timeIntervalSince1970 - le < age, let d = Partage.reglages.data(forKey: "etat") else { return nil }
        var e = try? JSONDecoder().decode(Etat.self, from: d)
        if !Calendar.nidoo.isDateInToday(Date(timeIntervalSince1970: le)) { e?.effacerHumeurs() }
        if let e { noms(e) }
        return e
    }

    static var local: Local {
        get {
            guard let d = Partage.reglages.data(forKey: "local"), let l = try? JSONDecoder().decode(Local.self, from: d) else { return Local() }
            return l
        }
        set {
            if let d = try? JSONEncoder().encode(newValue) { Partage.reglages.set(d, forKey: "local") }
        }
    }
}

/// Les dates et les durées, dites simplement.
enum Temps {
    /// (celle de l'appli : Langue.swift)
    static var fr: Locale { Langue.locale }

    static func date(_ iso: String) -> Date? {
        let f = ISO8601DateFormatter()
        f.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        if let d = f.date(from: iso) { return d }
        f.formatOptions = [.withInternetDateTime]
        if let d = f.date(from: iso) { return d }
        guard let r = iso.range(of: #"\.\d+"#, options: .regularExpression) else { return nil }
        var sans = iso
        sans.removeSubrange(r)
        return f.date(from: sans)
    }

    /// « à l’instant », « il y a 5 min », « il y a 2 h », « hier », « le 12 nov. »
    static func ilYA(_ iso: String, maintenant: Date) -> String {
        guard let d = date(iso) else { return "" }
        let min = max(0, Int((maintenant.timeIntervalSince(d) / 60).rounded()))
        if min < 2 { return "à l’instant" }
        if min < 60 { return "il y a \(min) min" }
        let cal = Calendar.nidoo
        if min < 6 * 60 || cal.isDate(d, inSameDayAs: maintenant) { return "il y a \(Int((Double(min) / 60).rounded())) h" }
        if let hier = cal.date(byAdding: .day, value: -1, to: maintenant), cal.isDate(d, inSameDayAs: hier) { return "hier" }
        return Langue.francais ? "le \(Langue.date(d, "d MMM"))" : Langue.date(d, "d MMM")
    }

    /// « 48 min », « 3 h », « hier », « le 12 nov. » ; à l'instant : rien.
    static func depuisCourt(_ iso: String, maintenant: Date) -> String {
        let long = ilYA(iso, maintenant: maintenant)
        return long == "à l’instant" ? "" : long.replacingOccurrences(of: "il y a ", with: "")
    }

    /// « AAAA-MM-JJ » : ce jour-là, à minuit, ici.
    static func jour(_ texte: String) -> Date? {
        let p = texte.split(separator: "-").compactMap { Int($0) }
        guard p.count == 3 else { return nil }
        return Calendar.nidoo.date(from: DateComponents(year: p[0], month: p[1], day: p[2]))
    }

    /// Dans combien de jours (0 : aujourd'hui ; négatif : déjà commencé).
    static func dans(_ texte: String, depuis: Date) -> Int {
        guard let j = jour(texte) else { return 0 }
        let cal = Calendar.nidoo
        return cal.dateComponents([.day], from: cal.startOfDay(for: depuis), to: j).day ?? 0
    }

    static func dansTexte(_ n: Int, court: Bool = false) -> String {
        if n <= 0 { return court ? "auj." : "Aujourd’hui" }
        if n == 1 { return court ? "demain" : "Demain" }
        return court ? "\(n) j" : "Dans \(n) jours"
    }

    /// « mer. 25 nov. »
    static func jourCourt(_ texte: String) -> String {
        guard let j = jour(texte) else { return texte }
        return Langue.date(j, "EEE d MMM")
    }

    /// « 18 h 30 », « 19 h »
    static func heure(_ d: Date) -> String {
        let c = Calendar.nidoo.dateComponents([.hour, .minute], from: d)
        let h = c.hour ?? 0, m = c.minute ?? 0
        if !Langue.francais { return Langue.heure(h, m) }
        return m == 0 ? "\(h)\u{00A0}h" : String(format: "%d\u{00A0}h\u{00A0}%02d", h, m)
    }

    /// « 09:00 » → « 9h00 », « 12:30 » → « 12h30 » : l'heure d'un événement, telle que la base la donne, écrite comme dans l'agenda de l'appli
    static func heureDe(_ hhmm: String) -> String {
        let p = hhmm.split(separator: ":").compactMap { Int($0) }
        guard p.count >= 2 else { return hhmm }
        if !Langue.francais { return Langue.heure(p[0], p[1]) }
        return String(format: "%dh%02d", p[0], p[1])
    }

    static func numero(_ texte: String) -> String {
        guard let j = jour(texte) else { return "" }
        return String(Calendar.nidoo.component(.day, from: j))
    }

    /// « nov. »
    static func mois(_ texte: String) -> String {
        guard let j = jour(texte) else { return "" }
        return Langue.date(j, "MMM")
    }

    /// « à l’instant », « il y a 5 min », « il y a 2 h », « hier », « lun. »
    static func ilYA(_ iso: String, depuis: Date) -> String {
        guard let d = date(iso) else { return "" }
        let s = max(0, depuis.timeIntervalSince(d))
        if s < 90 { return "à l’instant" }
        if s < 3600 { return "il y a \(Int(s / 60)) min" }
        if s < 86400 { return "il y a \(Int(s / 3600)) h" }
        let cal = Calendar.nidoo
        if let hier = cal.date(byAdding: .day, value: -1, to: depuis), cal.isDate(d, inSameDayAs: hier) { return "hier" }
        return Langue.date(d, "EEE d MMM")
    }
}

/// Les mots de l'appli.
enum Mots {
    static let gestes = ["coeur", "calin", "courage", "bisou"]

    /// Un prénom long, là où il n'a presque pas de place (écran verrouillé) : « Jean-Baptiste » → « Jean-B. », « Tata
    /// Bénédicte » → « Tata B. ». Coupé au milieu, « Jean-B… » ne disait rien de plus.
    static func prenomCourt(_ n: String) -> String {
        guard n.count > 8 else { return n }
        // un seul mot : « Christophe » → « Chris. », « Abdelkader » → « Abdel. », « Clémentine » → « Clém. »
        guard let i = n.firstIndex(where: { $0 == "-" || $0 == " " }) else {
            let voyelles = "aeiouyàâäéèêëîïôöûüœæ"
            var debut = n.prefix(5)
            while debut.count > 3, let l = debut.last, voyelles.contains(l) { debut = debut.dropLast() }
            return "\(debut)."
        }
        guard n.count > 9 else { return n }
        let suite = n[n.index(after: i)...].split(whereSeparator: { $0 == " " || $0 == "-" }).filter { $0.first?.isUppercase == true }
        guard let lettre = suite.last?.first else { return n }
        return "\(n[..<i])\(n[i])\(lettre)."
    }

    /// « Mamie… t’envoie des bisous »
    static func dit(_ geste: String) -> String {
        switch geste {
        case "coeur": return "pense à toi"
        case "calin": return "t’envoie un gros câlin"
        case "courage": return "t’envoie du courage"
        case "bisou": return "t’envoie des bisous"
        default: return "t’a écrit un petit mot"
        }
    }

    static func gesteNom(_ geste: String) -> String {
        switch geste {
        case "coeur": return "Je pense à toi"
        case "calin": return "Câlin"
        case "courage": return "Courage"
        case "bisou": return "Bisou"
        default: return "Petit mot"
        }
    }

    static let humeurs: [(cle: String, nom: String, couleur: UInt32)] = [
        ("heureux", "Au top", 0xF5B700), ("serein", "Zen", 0x12A594), ("motive", "À fond", 0xF76B15), ("fete", "En fête", 0xD6409F),
        ("fatigue", "Fatigue", 0x8E8AA6), ("stresse", "Stress", 0xE5484D), ("nostalgique", "Nostalgie", 0x6E56CF), ("triste", "Coup de mou", 0x3E9BE9),
    ]

    /// Le nom d'une humeur, les douze de l'appli comprises (le widget n'en propose que huit).
    static func nomHumeur(_ h: String?) -> String? {
        guard let h else { return nil }
        if let n = humeurs.first(where: { $0.cle == h })?.nom { return n }
        return ["bof": "Bof", "malade": "Pas en forme", "agace": "Agacé", "chagrin": "Triste"][h]
    }

    /// L'illustration d'un événement, la même que dans l'appli (src/lib/categories.ts).
    static func art(date k: String) -> String {
        switch k {
        case "anniversaire": return "mochi-anniversaire"
        case "rdv", "repas", "vacances", "ecole": return "mochi-\(k)"
        case "activite": return "mochi-sport"
        case "sortie": return "mochi-sorties"
        case "autre": return "mochi-autres"
        default: return "mochi-fetes"
        }
    }

    static func erreur(_ e: Error) -> String {
        guard let e = e as? API.Erreur else { return "Ça n’a pas marché" }
        switch e {
        case .pasBranche: return "Ouvre NIDOO d’abord"
        case .reseau: return "Pas de réseau"
        case .serveur(let code):
            switch code {
            case "CLE_INCONNUE": return "Ouvre NIDOO pour rebrancher"
            case "PHOTO_CHANGE": return "La photo a changé"
            case "PAS_TON_TOUR": return "Pas encore ton tour"
            case "COUP_INTERDIT", "COLONNE_PLEINE": return "Case déjà prise"
            case "PARTIE_FINIE": return "La partie est finie"
            case "ADVERSAIRE_INCONNU": return "Ce proche n’a pas de téléphone"
            case "TROP_DE_PARTIES": return "Trop de parties en cours"
            case "DOUCEMENT": return "Doucement ! Réessaie dans un instant"
            case "PLUS_DE_FRIANDISES": return "Plus de friandises"
            case "PERSONNE_A_PREVENIR": return "Personne à prévenir pour l’instant"
            case "ACTION_INCONNUE": return "Ouvre NIDOO pour la mettre à jour"
            case "PAS_DE_COMPAGNON": return "Pas encore de compagnon"
            case "DEJA_FAIT": return "Déjà fait aujourd’hui"
            case "TACHE_INCONNUE": return "Déjà faite, ou retirée"
            case "PROCHE_INCONNU": return "Ce proche n’est plus dans la maison"
            case "SONDAGE_INVALIDE": return "Ce sondage a changé"
            case "PAS_MEMBRE": return "Ouvre NIDOO pour rebrancher"
            case "ATTENTION_INCONNUE", "HUMEUR_INCONNUE", "JEU_INCONNU": return "Ouvre NIDOO pour la mettre à jour"
            default: return "Ça n’a pas marché"
            }
        }
    }
}

extension Array {
    subscript(sur i: Int) -> Element? { indices.contains(i) ? self[i] : nil }
}

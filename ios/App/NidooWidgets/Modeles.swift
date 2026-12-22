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
    }

    struct Sondage: Codable {
        var id: String
        var q: String?
        var de: String
        var choix: [String]
        var voix: [Int]
        var moi: Int?
    }

    /// « Où sont mes proches ? » : la dernière position de ceux qui la partagent.
    struct Position: Codable, Identifiable {
        var id: String
        var la: Double
        var lo: Double
        var p: Int?
        /// la rue (ou le nom d'un de nos lieux), la ville, la batterie du téléphone
        var l: String?
        var v: String?
        var b: Int?
        var q: String
        /// partagée jusqu'à (pour un temps) ; approximative (la ville, à 1 km près)
        var j: String?
        var a: Bool?

        var approx: Bool { a == true }

        /// À plus de 200 m près : une position des antennes (l'appli fermée, iOS ne rallume pas le GPS). Sa rue serait
        /// fausse (Elisa, 20 déc. : « c'est la mauvaise localisation ») : on dit la ville, avec « ≈ », et un halo.
        var imprecise: Bool { !approx && (p ?? 0) > 200 }
        /// Approximative, qu'on l'ait voulu (la ville, à 1 km près) ou non (la mesure).
        var floue: Bool { approx || imprecise }
        /// Le rayon de son halo sur la carte, en mètres.
        var rayonFlou: Double { approx ? max(Double(p ?? 0), 1000) : Double(p ?? 0) }

        /// « Rue Sainte-Claire, Annecy » ; sans rue : la ville ; approximative : « ≈ Annecy ».
        var libelle: String {
            if floue { return "≈ " + (v ?? "Position approximative") }
            if let l, let v, !l.localizedCaseInsensitiveContains(v) { return "\(l), \(v)" }
            return l ?? v ?? "Position partagée"
        }

        /// Partagée pour un temps, et l'heure est passée.
        func finie(_ maintenant: Date) -> Bool {
            guard let j, let fin = Temps.date(j) else { return false }
            return fin <= maintenant
        }
    }

    /// « Notre photo » : le souvenir du jour partagé sur les widgets (l'image vient à part, voir PhotoWidget).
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
    }

    var v: Int
    var maintenant: String
    var jour: String
    var moi: String
    var famille: Famille
    var membres: [Membre]
    var recues: [Recue]
    var envoyees: [Envoyee]
    var recues_jour: Int
    var dates: [Jour]
    var liste: [Chose]
    var parties: [Partie]
    var compagnon: Compagnon?
    var sondage: Sondage?
    /// absent des états gardés avant « Où est la famille »
    var positions: [Position]?
    /// le serveur sait faire « Je suis en route » (sinon, le widget n'en montre pas le bouton)
    var en_route: Bool?
    /// absent des états gardés avant « Notre photo »
    var photo: Photo?
    /// absent des états gardés avant « Notre série » (écran verrouillé, 20 déc.)
    var serie: Serie?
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

    /// Les jours de suite où j'ai gagné au moins une étoile (jusqu'à aujourd'hui, ou hier tant qu'aujourd'hui n'a pas
    /// compté), comme dans l'appli.
    struct Serie: Codable {
        var n: Int
        var ajd: Bool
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
    /// « C'est aujourd'hui » pour un rendez-vous déjà passé).
    func datesAVenir(_ date: Date) -> [Jour] {
        dates.filter { Temps.dans($0.f, depuis: date) >= 0 }
    }

    /// Les proches qui ont NIDOO sur leur téléphone (ils reçoivent les cœurs, « Je suis en route »).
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
    }

    var envoi: Envoi?
    var erreur: String?
    var erreurLe: Double?
    /// « Mon humeur » en petit : la page d'humeurs affichée (quatre par page)
    var pageHumeur: Int?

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
    static func garder(_ e: Etat) {
        guard let d = try? JSONEncoder().encode(e) else { return }
        Partage.reglages.set(d, forKey: "etat")
        Partage.reglages.set(Date().timeIntervalSince1970, forKey: "etat_le")
    }

    /// Le dernier état connu ; `moinsDe` : seulement s'il a été reçu depuis moins de tant de secondes.
    static func etat(moinsDe age: Double = .infinity) -> Etat? {
        let le = Partage.reglages.double(forKey: "etat_le")
        guard Date().timeIntervalSince1970 - le < age, let d = Partage.reglages.data(forKey: "etat") else { return nil }
        return try? JSONDecoder().decode(Etat.self, from: d)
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
    static let fr = Locale(identifier: "fr_FR")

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
        let cal = Calendar.current
        if min < 6 * 60 || cal.isDate(d, inSameDayAs: maintenant) { return "il y a \(Int((Double(min) / 60).rounded())) h" }
        if let hier = cal.date(byAdding: .day, value: -1, to: maintenant), cal.isDate(d, inSameDayAs: hier) { return "hier" }
        let f = DateFormatter()
        f.locale = fr
        f.dateFormat = "d MMM"
        return "le \(f.string(from: d))"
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
        return Calendar.current.date(from: DateComponents(year: p[0], month: p[1], day: p[2]))
    }

    /// Dans combien de jours (0 : aujourd'hui ; négatif : déjà commencé).
    static func dans(_ texte: String, depuis: Date) -> Int {
        guard let j = jour(texte) else { return 0 }
        let cal = Calendar.current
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
        let f = DateFormatter()
        f.locale = fr
        f.dateFormat = "EEE d MMM"
        return f.string(from: j)
    }

    /// « 18 h 30 », « 19 h »
    static func heure(_ d: Date) -> String {
        let c = Calendar.current.dateComponents([.hour, .minute], from: d)
        let h = c.hour ?? 0, m = c.minute ?? 0
        return m == 0 ? "\(h)\u{00A0}h" : String(format: "%d\u{00A0}h\u{00A0}%02d", h, m)
    }

    /// « 09:00 » → « 9 h », « 12:30 » → « 12 h 30 » (l'heure d'un événement, telle que la base la donne)
    static func heureDe(_ hhmm: String) -> String {
        let p = hhmm.split(separator: ":").compactMap { Int($0) }
        guard p.count >= 2 else { return hhmm }
        return p[1] == 0 ? "\(p[0])\u{00A0}h" : String(format: "%d\u{00A0}h\u{00A0}%02d", p[0], p[1])
    }

    static func numero(_ texte: String) -> String {
        guard let j = jour(texte) else { return "" }
        return String(Calendar.current.component(.day, from: j))
    }

    /// « nov. »
    static func mois(_ texte: String) -> String {
        guard let j = jour(texte) else { return "" }
        let f = DateFormatter()
        f.locale = fr
        f.dateFormat = "MMM"
        return f.string(from: j)
    }

    /// « à l’instant », « il y a 5 min », « il y a 2 h », « hier », « lun. »
    static func ilYA(_ iso: String, depuis: Date) -> String {
        guard let d = date(iso) else { return "" }
        let s = max(0, depuis.timeIntervalSince(d))
        if s < 90 { return "à l’instant" }
        if s < 3600 { return "il y a \(Int(s / 60)) min" }
        if s < 86400 { return "il y a \(Int(s / 3600)) h" }
        if s < 172800 { return "hier" }
        let f = DateFormatter()
        f.locale = fr
        f.dateFormat = "EEE d MMM"
        return f.string(from: d)
    }
}

/// Les mots de l'appli.
enum Mots {
    static let gestes = ["coeur", "calin", "courage", "bisou"]
    /// le petit mot du bouton « Je suis en route » (le même que dans l'appli, sans l'heure)
    static let enRoute = "Je suis en route\u{00A0}🚗"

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

    static func art(date k: String) -> String {
        switch k {
        case "anniversaire": return "picto-gateau"
        case "rdv": return "picto-lieu"
        default: return "picto-fete"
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

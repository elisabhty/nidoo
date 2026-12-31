import Foundation

// Les nuits du bébé, vues des widgets, de l'île dynamique et de l'écran verrouillé (Elisa, 25 déc.) : ce que le serveur
// donne (supabase/migrations/20261226010000_widgets_nuits.sql), et les mêmes règles que l'appli (src/lib/nuits.ts), pour que
// le widget sache tout seul, sans réseau, à qui c'est le tour. ci/nuits compare les deux, cas par cas, à chaque compilation.
// (Rien que Foundation ici : ci/nuits le compile seul.)

struct NuitsEtat: Codable, Equatable {
    struct Parent: Codable, Equatable {
        var id: String
        var n: String
        var c: String
        /// encore dans la maison
        var la: Bool
        /// son personnage, pour la famille d'exemple seulement (« exemple:ex-1 »)
        var a: String? = nil
    }

    /// Les heures d'avant un changement : la nuit en cours garde celles avec lesquelles elle a commencé.
    struct Changement: Codable, Equatable {
        var at: String
        var debut: Int
        var releve: Int
        var fin: Int
    }

    struct Reveil: Codable, Equatable {
        var id: String
        /// tetee, biberon, couche, calin
        var k: String
        /// « g » ou « d », pour une tétée
        var c: String? = nil
        var at: String
        var de: String
    }

    struct Bebe: Codable, Equatable, Identifiable {
        var id: String
        var n: String
        var c: String
        /// en minutes depuis minuit, à l'heure de là où dort le bébé
        var debut: Int
        var releve: Int
        var fin: Int
        var premier: String
        /// la nuit de référence (AAAA-MM-JJ)
        var ref: String
        /// sein, biberon, mixte
        var repas: String
        var fuseau: String? = nil
        var parents: [Parent]
        /// les nuits à part (« Qui veille cette nuit ? », 31 déc.) : le soir → qui veille avant et après le relais ; deux fois la
        /// même personne : toute la nuit. Rien : un serveur d'avant.
        var apart: [String: [String]]? = nil
        /// ceux qui y veillent sans partager ces nuits : mamie, un proche
        var autres: [Parent]? = nil
        var changements: [Changement] = []
        var reveils: [Reveil] = []
        var a: String? = nil
    }

    var moi: String
    var bebes: [Bebe]
}

enum Nuits {
    struct Heures: Equatable {
        var debut: Int
        var releve: Int
        var fin: Int
    }

    /// Une nuit (celle en cours, sinon celle de ce soir), et qui veille.
    struct Garde: Equatable {
        /// le jour du soir où elle commence (en jours depuis 1970)
        var cle: Int
        var enCours: Bool
        var premier: String
        var second: String
        var debut: Date
        var releve: Date
        var fin: Date
        var avantReleve: Bool
        /// la même personne du soir au matin : pas de relais
        var entiere = false

        /// Qui est de garde en ce moment ; personne, le jour.
        var qui: String? { enCours ? (avantReleve ? premier : second) : nil }
        var depuis: Date { avantReleve || entiere ? debut : releve }
        var jusqua: Date { avantReleve ? releve : fin }
    }

    /// Ce que celui qui se lève a besoin de savoir.
    struct Derniers: Equatable {
        /// la dernière tétée ou le dernier biberon (sur 12 h)
        var repas: NuitsEtat.Reveil?
        /// le côté de la prochaine tétée : l'autre que la dernière
        var coteSuivant: String?
        var couche: NuitsEtat.Reveil?
    }

    private static let jour = 1440
    private static func reste(_ a: Int, _ b: Int) -> Int { ((a % b) + b) % b }

    // ───── Les jours, comptés depuis 1970 ─────

    private static let utc: Calendar = {
        var c = Calendar(identifier: .gregorian)
        c.timeZone = TimeZone(identifier: "UTC") ?? .current
        return c
    }()

    /// L'heure de là où dort le bébé, même quand un parent est loin.
    static func calendrier(_ b: NuitsEtat.Bebe) -> Calendar {
        var c = Calendar(identifier: .gregorian)
        c.timeZone = b.fuseau.flatMap { TimeZone(identifier: $0) } ?? .current
        return c
    }

    static func numero(_ d: Date, _ cal: Calendar) -> Int {
        let c = cal.dateComponents([.year, .month, .day], from: d)
        let u = utc.date(from: DateComponents(year: c.year, month: c.month, day: c.day)) ?? d
        return Int((u.timeIntervalSince1970 / 86400).rounded(.down))
    }

    /// « 2026-12-25 »
    static func numero(_ cle: String) -> Int {
        let p = cle.split(separator: "-").compactMap { Int($0) }
        guard p.count == 3, let u = utc.date(from: DateComponents(year: p[0], month: p[1], day: p[2])) else { return 0 }
        return Int((u.timeIntervalSince1970 / 86400).rounded(.down))
    }

    /// Le moment `apres` minutes après le début de la nuit qui commence le soir `cle`.
    private static func aLaNuit(_ cle: Int, _ debut: Int, _ apres: Int, _ cal: Calendar) -> Date {
        let total = debut + apres
        let u = utc.dateComponents([.year, .month, .day], from: Date(timeIntervalSince1970: Double(cle + total / jour) * 86400))
        let m = total % jour
        return cal.date(from: DateComponents(year: u.year, month: u.month, day: u.day, hour: m / 60, minute: m % 60)) ?? Date(timeIntervalSince1970: Double(cle) * 86400)
    }

    static func minutes(_ d: Date, _ cal: Calendar) -> Int {
        let c = cal.dateComponents([.hour, .minute], from: d)
        return (c.hour ?? 0) * 60 + (c.minute ?? 0)
    }

    // ───── Les gardes ─────

    static func longueur(_ h: Heures) -> Int {
        let l = reste(h.fin - h.debut, jour)
        return l == 0 ? jour : l
    }

    static func premiereGarde(_ h: Heures) -> Int { reste(h.releve - h.debut, jour) }

    private static func concernee(_ h: Heures, _ maintenant: Date, _ cal: Calendar) -> (cle: Int, enCours: Bool) {
        let t = minutes(maintenant, cal), n = numero(maintenant, cal)
        if reste(t - h.debut, jour) < longueur(h) { return (t >= h.debut ? n : n - 1, true) }
        return (n, false)
    }

    /// On alterne chaque soir, à partir de la nuit de référence.
    static func quiCommence(_ b: NuitsEtat.Bebe, _ cle: Int) -> String {
        abs(cle - numero(b.ref)) % 2 == 0 ? b.premier : autre(b, b.premier)
    }

    static func autre(_ b: NuitsEtat.Bebe, _ id: String) -> String { b.parents.first { $0.id != id }?.id ?? id }

    /// Les heures de cette nuit-là : celles qui valaient quand elle a commencé.
    private static func heures(_ b: NuitsEtat.Bebe, laNuit cle: Int, _ cal: Calendar) -> Heures {
        var v = Heures(debut: b.debut, releve: b.releve, fin: b.fin)
        // du plus récent au plus ancien, tant qu'ils sont venus après le début de cette nuit
        for c in b.changements.sorted(by: { (date($0.at) ?? .distantPast) > (date($1.at) ?? .distantPast) }) {
            guard let le = date(c.at), le > aLaNuit(cle, c.debut, 0, cal) else { break }
            v = Heures(debut: c.debut, releve: c.releve, fin: c.fin)
        }
        return v
    }

    static func heures(_ b: NuitsEtat.Bebe, _ maintenant: Date) -> Heures {
        let cal = calendrier(b), n = numero(maintenant, cal)
        for cle in [n, n - 1] {
            let v = heures(b, laNuit: cle, cal)
            let c = concernee(v, maintenant, cal)
            if c.enCours, c.cle == cle { return v }
        }
        return Heures(debut: b.debut, releve: b.releve, fin: b.fin)
    }

    static func garde(_ b: NuitsEtat.Bebe, _ maintenant: Date) -> Garde {
        let cal = calendrier(b), h = heures(b, maintenant)
        let c = concernee(h, maintenant, cal)
        let choisis = apart(b, c.cle), premier = choisis?[0] ?? quiCommence(b, c.cle), second = choisis?[1] ?? autre(b, premier)
        let entiere = choisis != nil && premier == second
        let releve = aLaNuit(c.cle, h.debut, premiereGarde(h), cal)
        return Garde(
            cle: c.cle, enCours: c.enCours, premier: premier, second: second,
            debut: aLaNuit(c.cle, h.debut, 0, cal), releve: releve, fin: aLaNuit(c.cle, h.debut, longueur(h), cal),
            avantReleve: c.enCours && !entiere && maintenant < releve, entiere: entiere
        )
    }

    /// La nuit arrangée à part, s'il y en a une ce soir-là.
    private static func apart(_ b: NuitsEtat.Bebe, _ cle: Int) -> [String]? {
        guard let nuits = b.apart, let x = nuits.first(where: { numero($0.key) == cle })?.value, x.count == 2 else { return nil }
        return x
    }

    /// Personne à qui passer le relais, cette nuit-là : un parent seul, sans rien d'arrangé.
    static func seul(_ b: NuitsEtat.Bebe, _ maintenant: Date) -> Bool {
        seul(b) && apart(b, garde(b, maintenant).cle) == nil
    }

    /// Un parent seul (l'autre n'est pas dans Nidoo : une place vide à côté de lui, 26 déc.), ou l'autre a quitté la maison : ni
    /// tour, ni relais, on note seulement.
    static func seul(_ b: NuitsEtat.Bebe) -> Bool { b.parents.count < 2 || b.parents.contains { !$0.la } }

    // ───── Les réveils ─────

    private struct Moment {
        var le: Date
        var r: NuitsEtat.Reveil
    }

    /// Les réveils notés entre deux moments, du plus récent au plus ancien.
    private static func entre(_ b: NuitsEtat.Bebe, _ de: Date, _ a: Date) -> [Moment] {
        var l: [Moment] = []
        for r in b.reveils {
            if let le = date(r.at), le >= de, le <= a { l.append(Moment(le: le, r: r)) }
        }
        return l.sorted { $0.le > $1.le }
    }

    static func derniers(_ b: NuitsEtat.Bebe, _ maintenant: Date) -> Derniers {
        let l = entre(b, maintenant.addingTimeInterval(-12 * 3600), maintenant.addingTimeInterval(60)).map(\.r)
        let repas = l.first { $0.k == "tetee" || $0.k == "biberon" }
        let couche = l.first { $0.k == "couche" }
        var suivant: String?
        if let cote = l.first(where: { $0.k == "tetee" && $0.c != nil })?.c { suivant = cote == "g" ? "d" : "g" }
        return Derniers(repas: repas, coteSuivant: suivant, couche: couche)
    }

    /// Combien de fois il s'est réveillé la nuit dernière : à moins de 30 min d'écart, c'est le même réveil.
    static func reveilsHier(_ b: NuitsEtat.Bebe, _ maintenant: Date) -> Int {
        let cal = calendrier(b), h = heures(b, maintenant)
        let cle = concernee(h, maintenant, cal).cle - 1
        let de = aLaNuit(cle, h.debut, 0, cal).addingTimeInterval(-3600)
        let a = min(aLaNuit(cle, h.debut, longueur(h), cal).addingTimeInterval(3600), maintenant.addingTimeInterval(60))
        let l = entre(b, de, a).map(\.le).sorted()
        var n = 0
        for i in l.indices where i == 0 || l[i].timeIntervalSince(l[i - 1]) > 1800 { n += 1 }
        return n
    }

    // ───── Les mots ─────

    /// L'heure du serveur : « 2026-12-25T02:10:11.123456+00:00 ».
    static func date(_ iso: String) -> Date? {
        var s = iso
        if let r = s.range(of: #"\.\d+"#, options: .regularExpression) { s.removeSubrange(r) }
        return lecteur.date(from: s)
    }

    private static let lecteur: ISO8601DateFormatter = {
        let f = ISO8601DateFormatter()
        f.formatOptions = [.withInternetDateTime]
        return f
    }()

    static func iso(_ d: Date) -> String { lecteur.string(from: d) }

    /// « 7 h », « 2 h 30 », « minuit »
    static func heure(_ d: Date, _ cal: Calendar) -> String {
        let m = minutes(d, cal)
        if m == 0 { return "minuit" }
        return m % 60 == 0 ? "\(m / 60)\u{00A0}h" : "\(m / 60)\u{00A0}h\u{00A0}\(deux(m % 60))"
    }

    private static func deux(_ n: Int) -> String { n < 10 ? "0\(n)" : "\(n)" }

    static func depuis(_ d: Date, _ maintenant: Date) -> Int { max(0, Int((maintenant.timeIntervalSince(d) / 60).rounded(.down))) }

    /// « 25 min », « 2 h 50 »
    static func duree(_ min: Int) -> String {
        if min < 60 { return "\(min)\u{00A0}min" }
        return min % 60 == 0 ? "\(min / 60)\u{00A0}h" : "\(min / 60)\u{00A0}h\u{00A0}\(deux(min % 60))"
    }

    /// « Lou » plutôt que « Bébé Lou »
    static func prenomBebe(_ n: String) -> String {
        let court = n.replacingOccurrences(of: #"^[Bb][ée]b[ée]\s+"#, with: "", options: .regularExpression).trimmingCharacters(in: .whitespaces)
        return court.isEmpty ? n : court
    }

    static func prenom(_ n: String) -> String { n.split(separator: " ").first.map(String.init) ?? n }

    /// « de Lou », « d’Emma » (src/lib/elision.ts)
    static func de(_ n: String) -> String {
        n.range(of: #"^(?:[aeiouàâäéèêëîïôöûüœæ]|h[eéèêiîoôuy]|y[^aeiouéè])"#, options: [.regularExpression, .caseInsensitive]) != nil ? "d’\(n)" : "de \(n)"
    }

    /// « Lou », « Lou et Sam », « Lou, Sam et Zoé »
    static func ensemble(_ noms: [String]) -> String {
        noms.count < 2 ? (noms.first ?? "") : noms.dropLast().joined(separator: ", ") + " et " + (noms.last ?? "")
    }

    static func nomRepas(_ k: String) -> String { k == "biberon" ? "biberon" : "tétée" }

    /// « Tétée, côté droit », « Biberon », « Couche », « Câlin »
    static func nom(_ k: String, _ cote: String?) -> String {
        switch k {
        case "tetee": return cote == nil ? "Tétée" : "Tétée, côté \(cote == "g" ? "gauche" : "droit")"
        case "biberon": return "Biberon"
        case "couche": return "Couche"
        default: return "Câlin"
        }
    }

    /// Ce qui vient d'être noté : « Tétée notée », « Biberon noté »
    static func fait(_ k: String) -> String {
        switch k {
        case "tetee": return "Tétée notée"
        case "biberon": return "Biberon noté"
        case "couche": return "Couche notée"
        default: return "Câlin noté"
        }
    }

    /// « côté droit » ; rien pour un biberon
    static func cote(_ c: String?) -> String? { c.map { "côté \($0 == "g" ? "gauche" : "droit")" } }
}

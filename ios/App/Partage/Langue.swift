import Foundation
#if os(iOS)
import Intents
#endif

extension Calendar {
    /// Le calendrier de Nidoo : celui du serveur (« 2027-01-05 »), à l'heure d'ici. Celui de l'iPhone peut être bouddhiste (d'office en
    /// Thaïlande), persan ou japonais : 2027 y devient l'an 1484, et tous les rendez-vous disparaissaient des widgets (l'essai
    /// international du 1er janv.). Ne pas lire un jour du serveur avec `Calendar.current`.
    static let nidoo: Calendar = {
        var c = Calendar(identifier: .gregorian)
        c.timeZone = .autoupdatingCurrent
        return c
    }()
}

/// La langue de NIDOO, pour ce que l'iPhone dessine lui-même : les widgets, les activités en direct, l'île dynamique et Siri.
/// Celle choisie dans l'appli (réglage « langue », donné par la page : src/lib/langueIphone.ts) ; tant qu'elle n'a rien dit, celle
/// du téléphone. Le code écrit ses textes en français, comme la page ; `tr` les dit dans la langue, avec les dictionnaires
/// langue-<langue>.json (scripts/langues-swift.mjs les tire de src/langues/textes). Un texte inconnu reste en français.
enum Langue {
    static let parlees = ["fr", "en", "es", "pt", "it", "de"]

    static var code: String {
        if let c = Partage.texte("langue"), parlees.contains(c) { return c }
        for l in Locale.preferredLanguages {
            let c = String(l.prefix(2)).lowercased()
            if parlees.contains(c) { return c }
        }
        return Locale.preferredLanguages.isEmpty ? "fr" : "en"
    }
    static var francais: Bool { code == "fr" }

    /// La langue dans laquelle Siri parle : c'est sa voix qui lit la réponse, pas l'appli. (`forcee` : les essais sur le Mac.)
    static var forcee: String?
    static var siri: String {
        if let forcee { return forcee }
        let c = String(voixDeSiri.prefix(2)).lowercased()
        return parlees.contains(c) ? c : code
    }
    /// « en-US » : la façon d'y dire l'heure.
    static var siriLocale: String { forcee == nil ? voixDeSiri : siri }
    private static var voixDeSiri: String {
        #if os(iOS)
        INPreferences.siriLanguageCode().replacingOccurrences(of: "_", with: "-")
        #else
        "fr-FR" // les essais sur le Mac : pas de Siri à qui demander
        #endif
    }

    /// Ce que Siri connaît d'avance dans sa langue (langue-<langue>.json, « #questions », « #articles »…) ; vide : en français.
    static func liste(_ cle: String) -> [String] {
        siri == "fr" ? [] : (Dictionnaire.de(siri).dit(cle) ?? "").components(separatedBy: "|").filter { !$0.isEmpty }
    }

    /// Le pays donne la façon d'écrire une date et une heure (« 2:30 PM » à New York, « 14:30 » à Londres).
    static var locale: Locale {
        let c = code
        if c == "fr" { return Locale(identifier: "fr_FR") }
        if let l = Locale.preferredLanguages.first(where: { $0.lowercased().hasPrefix(c) }), l.count > 2 { return Locale(identifier: l) }
        return Locale(identifier: ["en": "en_GB", "es": "es_ES", "pt": "pt_BR", "it": "it_IT", "de": "de_DE"][c] ?? c)
    }

    /// Les prénoms de la maison : jamais traduits (« Rose » n'est pas une couleur). Gardés d'une fois à l'autre (Modeles.swift).
    static var propres: Set<String> = gardes
    /// Ceux que l'appli a donnés, ou qu'un widget a déjà vus.
    static var gardes: Set<String> { Set((Partage.texte("noms") ?? "").components(separatedBy: "\n").filter { !$0.isEmpty }) }

    // ───── Traduire ─────

    static func tr(_ t: String) -> String {
        let c = code
        guard c != "fr", !t.isEmpty else { return t }
        guard let r = Dictionnaire.de(c).traduire(normal(t)) else {
            // (« Aujourd'hui à 16 h 30 », et le lieu dessous) : ligne par ligne
            return t.contains("\n") ? t.components(separatedBy: "\n").map(tr).joined(separator: "\n") : t
        }
        // (« Mamie » puis « te fait un câlin », dans deux couleurs : l'espace entre les deux reste)
        return (t.first?.isWhitespace == true ? " " : "") + r + (t.last?.isWhitespace == true ? " " : "")
    }

    /// « 7 h », « 18h30 », « minuit » : une heure, comme on la lit ici.
    static func heure(_ t: String) -> String {
        guard !francais else { return t }
        if normal(t) == "minuit" { return heure(0, 0) }
        guard let (h, m) = lireHeure(normal(t)) else { return tr(t) }
        return heure(h, m)
    }
    static func heure(_ h: Int, _ m: Int) -> String {
        guard let d = Calendar(identifier: .gregorian).date(from: DateComponents(year: 2026, month: 1, day: 5, hour: h % 24, minute: m)) else { return "\(h):\(m)" }
        let f = DateFormatter()
        f.locale = locale
        f.calendar = .nidoo
        f.setLocalizedDateFormatFromTemplate("jmm")
        // (« 3:00 », comme dans l'appli, plutôt que « 03:00 »)
        f.dateFormat = f.dateFormat.replacingOccurrences(of: "HH", with: "H")
        return f.string(from: d)
    }
    /// Une date, avec les morceaux de ce modèle (« EEE d MMM ») dans l'ordre de la langue.
    static func date(_ d: Date, _ modele: String) -> String {
        let f = DateFormatter()
        f.locale = locale
        f.calendar = .nidoo
        if francais { f.dateFormat = modele } else if modele == "EEEE d", code == "de" { f.dateFormat = "EEEE, d." } else { f.setLocalizedDateFormatFromTemplate(modele.replacingOccurrences(of: " ", with: "")) }
        return f.string(from: d)
    }

    /// « M », « T », « W »… : l'initiale du jour (0 : lundi) ; nil : en français, le widget a les siennes.
    static func initiale(_ jour: Int) -> String? {
        guard !francais else { return nil }
        var c = Calendar(identifier: .gregorian)
        c.locale = locale
        return c.veryShortStandaloneWeekdaySymbols[(jour + 1) % 7]
    }

    // ───── Lire ce qui est écrit en français ─────

    static func normal(_ t: String) -> String {
        t.replacingOccurrences(of: "[\\s\u{00A0}\u{202F}]+", with: " ", options: .regularExpression).replacingOccurrences(of: "'", with: "’").trimmingCharacters(in: .whitespaces)
    }
    static func lireHeure(_ t: String) -> (Int, Int)? {
        guard t.range(of: "^\\d{1,2} ?h(?: ?\\d{2})?$", options: .regularExpression) != nil else { return nil }
        let p = t.split(whereSeparator: { $0 == "h" || $0 == " " }).compactMap { Int($0) }
        return p.isEmpty ? nil : (p[0], p.count > 1 ? p[1] : 0)
    }
    /// Le petit mot d'une date au milieu d'une phrase : « el viernes », « am Freitag », « na sexta » ; rien devant « demain ».
    static func devant(_ t: String, _ c: String) -> String {
        // (« hasta las 3:00 », « hasta la 1:00 »)
        if c == "es", let (h, _) = lireHeure(normal(t)) { return h == 1 ? "la " : "las " }
        guard lireDate(t) != nil, let j = t.lowercased().split(separator: " ").first.map(String.init), j != "le" else { return "" }
        let jour = jours.contains(j)
        switch c {
        case "pt": return jour ? (["dimanche", "samedi"].contains(j) ? "no " : "na ") : "em "
        case "it": return jour ? "" : "il "
        default: return ["en": "on ", "es": "el ", "de": "am "][c] ?? ""
        }
    }
    private static let jours = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"]
    private static let mois = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"]
    /// « vendredi », « vendredi 22 », « le 13 février », « 1er mars » ; nil : ce n'est pas une date.
    static func lireDate(_ t: String) -> String? {
        var m = t.lowercased().split(separator: " ").map(String.init)
        let le = m.first == "le" && m.count > 1
        if le { m.removeFirst() }
        let cal = Calendar(identifier: .gregorian)
        guard let premier = m.first else { return nil }
        let tete = { (r: String) in t.first?.isUppercase == true ? r.prefix(1).uppercased() + r.dropFirst() : r }
        // « le 13 février » : « on 13 February », « am 13. Februar »
        let petit = le ? ["en": "on ", "es": "el ", "pt": "em ", "it": "il ", "de": "am "][code] ?? "" : ""
        let numero = { (x: String) in Int(x.replacingOccurrences(of: "er", with: "")) }
        if let j = jours.firstIndex(of: premier) {
            if m.count == 1 { return le ? nil : cal.date(from: DateComponents(year: 2026, month: 1, day: 4 + j, hour: 12)).map { tete(date($0, "EEEE")) } }
            guard m.count < 4, let n = numero(m[1]) else { return nil }
            // une année, ou un mois, où ce numéro tombe ce jour-là
            let mois = m.count == 3 ? Self.mois.firstIndex(of: m[2]) : nil
            if m.count == 3, mois == nil { return nil }
            for k in 0..<60 {
                let c = mois.map { DateComponents(year: 2024 + k, month: $0 + 1, day: n, hour: 12) } ?? DateComponents(year: 2026, month: 1 + k, day: n, hour: 12)
                if let d = cal.date(from: c), cal.component(.day, from: d) == n, cal.component(.weekday, from: d) == j + 1 { return tete(petit + date(d, mois == nil ? "EEEE d" : "EEEE d MMMM")) }
            }
            return nil
        }
        guard m.count == 2, let n = numero(premier), let k = mois.firstIndex(of: m[1]) else { return nil }
        return cal.date(from: DateComponents(year: 2028, month: k + 1, day: n, hour: 12)).map { tete(petit + date($0, "d MMMM")) }
    }
}

/// Le même moteur que la page (src/langues/moteur.ts), sans les icônes : une phrase telle quelle, une phrase à trous (« {0} attend ta
/// réponse »), ou des morceaux (« demain · 14 h 30 »). Ce que quelqu'un a écrit (« Acheter le cadeau de Papa ») n'est jamais traduit à
/// moitié. ci/langues/essais.swift vérifie sur le Mac qu'il répond comme la page.
final class Dictionnaire {
    /// `heures` : les trous où « 9 h » est une heure ; `cites` : ceux qui citent quelqu'un ; `nombres` : ceux d'une durée (« {0} h ») ;
    /// `grand` : la traduction garde sa majuscule au milieu d'une phrase (« Termin »).
    private struct Modele { let fixes: [String]; let trous: [Int]; let vers: String; let lettres: Double; let long: Int; let heures: Set<Int>; let cites: Set<Int>; let nombres: Set<Int>; let grand: Bool }
    private static var connus: [String: Dictionnaire] = [:]
    private static let verrou = NSLock()
    static func de(_ c: String) -> Dictionnaire {
        verrou.lock(); defer { verrou.unlock() }
        if let d = connus[c] { return d }
        let d = Dictionnaire(c)
        connus[c] = d
        return d
    }
    /// (les essais sur le Mac donnent le dossier des dictionnaires)
    static var dossier: URL?

    private let code: String
    private var exact: [String: String] = [:]
    private var grands: Set<String> = []
    private var modeles: [Modele] = []
    private var faits: [String: String] = [:]
    private var noms: Set<String> = []
    private let cle = NSLock()

    func dit(_ cle: String) -> String? { exact[cle] }

    private init(_ c: String) {
        code = c
        let u = Self.dossier?.appendingPathComponent("langue-\(c).json") ?? Bundle(for: Dictionnaire.self).url(forResource: "langue-\(c)", withExtension: "json")
        guard let u, let data = try? Data(contentsOf: u), let d = try? JSONDecoder().decode([String: String].self, from: data) else { return }
        for (fr, brut) in d {
            let grand = brut.hasPrefix("‡"), vers = grand ? String(brut.dropFirst()) : brut
            guard fr.contains("{0}") else { exact[fr] = vers; if grand { grands.insert(fr) }; continue }
            // (à la main, sans expressions régulières : il y en a trois mille, et un widget se dessine vite)
            var fixes: [String] = [], trous: [Int] = [], ici = ""
            for bout in fr.components(separatedBy: "{") {
                if let c = bout.first?.wholeNumberValue, let f = bout.firstIndex(of: "}") { fixes.append(ici); trous.append(c); ici = String(bout[bout.index(after: f)...]) } else { ici += bout }
            }
            fixes.append(ici)
            // après « à » ou « jusqu'à », « 7 h » est une heure ; ailleurs, une durée
            let heures = Set(trous.indices.filter { Self.devantUneHeure(fixes[$0]) || (fixes[$0].lowercased().hasSuffix("de ") && fixes[$0 + 1].hasPrefix(" à ")) })
            let cites = Set(trous.indices.filter { Self.cite(fixes[$0]) })
            let nombres = Set(trous.indices.filter { Self.unite(fixes[$0 + 1]) })
            var lettres = 0.0, long = 0
            for f in fixes { for c in f { long += 1; if c.isLetter { lettres += 1 } else if "«»?!.,:…·".contains(c) { lettres += 0.01 } } }
            modeles.append(Modele(fixes: fixes, trous: trous, vers: vers, lettres: (lettres * 100).rounded() / 100, long: long, heures: heures, cites: cites, nombres: nombres, grand: grand))
        }
        // (à égalité, toujours le même ordre : un dictionnaire Swift n'en a pas)
        modeles.sort { $0.lettres != $1.lettres ? $0.lettres > $1.lettres : $0.trous.count != $1.trous.count ? $0.trous.count < $1.trous.count : ($0.long, $1.vers) > ($1.long, $0.vers) }
    }

    private static func cite(_ f: String) -> Bool {
        guard let c = f.hasSuffix(" ") ? f.dropLast().last : f.last else { return false }
        return "«:·“\n".contains(c)
    }
    private static func unite(_ f: String) -> Bool {
        for u in [" h", " min"] where f.hasPrefix(u) { return f.dropFirst(u.count).first?.isLetter != true }
        return false
    }
    private static func devantUneHeure(_ f: String) -> Bool {
        guard f.hasSuffix(" ") else { return false }
        let mot = f.dropLast().reversed().prefix { $0 != " " && $0 != "(" }
        return ["à", "vers", "dès", "jusqu’à", "avant", "après", "entre"].contains(String(mot.reversed()).lowercased())
    }

    /// La traduction, ou nil : ce texte n'est pas à nous.
    func traduire(_ t: String) -> String? {
        cle.lock(); defer { cle.unlock() }
        if noms != Langue.propres { noms = Langue.propres; faits = [:] }
        if let f = faits[t] { return f.isEmpty ? nil : f }
        let r = chercher(t, 0)
        if faits.count > 800 { faits = [:] }
        faits[t] = r ?? ""
        return r
    }

    private func maj(_ t: String) -> String { t.prefix(1).uppercased() + t.dropFirst() }
    private func min(_ t: String) -> String { t.prefix(1).lowercased() + t.dropFirst() }
    private func lettre(_ t: String) -> Bool { t.contains(where: \.isLetter) }
    private func mot(_ t: String) -> String? {
        if let e = exact[t] { return e }
        if let m = exact[min(t)], t != min(t) { return maj(m) }
        if let m = exact[maj(t)], t != maj(t) { return grands.contains(maj(t)) ? m : min(m) }
        return nil
    }

    // ── ce qui remplit un trou ──

    /// Du français : « le plombier », « à la mer », « l’école ». Dans un trou, et inconnu : la phrase n'est pas de nous.
    private static let duFrancais = "(?:^|[ (])(?:le|la|les|du|des|de|un|une|mon|ma|mes|ton|ta|tes|son|sa|ses|au|aux|à|chez|qui|que|pour|en|et|ou|dans|avec|sur|ce|cette|tu|je|il|elle|on|nous|vous|ils|elles)(?= |$)|(?:^|[ (])[ldnscjtm]’(?=\\S)"
    private static let verbe = "^[A-ZÀ-Ýa-zà-ÿœ]+(?:er|ir|re) (?:l’|(?:le|la|les|un|une|des|du|de la|mon|ma|mes|ton|ta|tes|son|sa|ses) )"
    private func sansPetit(_ t: String) -> String {
        for p in ["de ", "d’", "que ", "qu’"] where t.hasPrefix(p) && t.count > p.count { return String(t.dropFirst(p.count)) }
        return t
    }
    private func duree(_ t: String) -> Bool { t.va("^\\d+(?:[.,]\\d+)? ?(?:h|min|s|j|kg|g|km|m|cm|l|ml|cl|dl|oz|°c|€|%)(?: ?\\d{1,2}(?: ?min)?)?$", true) }
    private func uneHeure(_ t: String) -> Bool { Langue.lireHeure(t) != nil || t.va("^\\d{1,2}[:.]\\d{2}(?:\\s?(?:[ap]\\.?\\s?m\\.?|uhr))?$|^\\d{1,2}\\s?(?:[ap]\\.?\\s?m\\.?|uhr)$", true) }
    private func sur(_ x: String) -> Bool { !lettre(x) || noms.contains(x) || duree(x) || mot(x) != nil || Langue.lireDate(x) != nil }
    /// « Léa, Tom » : rien que des noms.
    private func desNoms(_ t: String) -> Bool { noms.contains(t) || t.components(separatedBy: ", ").allSatisfy { noms.contains($0) || (!$0.va(Self.duFrancais, true) && !$0.va("^[a-zà-ÿœ]")) } }

    private func mele(_ m: Modele, _ g: [String], _ fond: Int) -> Bool {
        g.indices.contains { i in
            let n = g[i].trimmingCharacters(in: .whitespaces)
            // « Anniversaire de Léa · Dans 5 jours » n'est pas l'anniversaire de « Léa · Dans 5 jours » : les morceaux d'abord
            if n.va("^(?:[·:,;]|[!?](?: |$))") || (n.contains(" · ") && !m.cites.contains(i)) { return true }
            if m.cites.contains(i) || n.va("^« [^«»]+ »$") { return false }
            let nu = sansPetit(n)
            return (nu.va(Self.duFrancais, true) || nu.va("^[a-zà-ÿœ]")) && !desNoms(n) && !desNoms(nu) && chercher(n, fond + 2, net: true) == nil
        }
    }
    private func complet(_ g: [String], _ fond: Int) -> Bool {
        g.allSatisfy { let n = $0.trimmingCharacters(in: .whitespaces); return sur(n) || sur(sansPetit(n)) || chercher(n, fond + 1, net: true) != nil }
    }

    private func contenu(_ brut: String, _ fond: Int, heure: Bool) -> String {
        let x = brut.trimmingCharacters(in: .whitespaces)
        if x.va("^\\d[\\d ]*,\\d+$") { return code == "en" ? x.replacingOccurrences(of: ",", with: ".") : x }
        if !lettre(x) || noms.contains(x) { return brut }
        if heure, Langue.lireHeure(x) != nil { return Langue.heure(x) }
        if let (h, m) = Langue.lireHeure(x) { return code == "de" ? "\(h) Std.\(m > 0 ? " \(m) Min." : "")" : "\(h) h\(m > 0 ? " \(m) min" : "")" }
        // « le planning de Léa » : la phrase traduite a déjà son petit mot
        for p in ["de la ", "de l’", "des ", "du ", "de ", "d’", "que ", "qu’"] where x.hasPrefix(p) {
            let seul = String(x.dropFirst(p.count))
            if noms.contains(seul) { return seul }
            if seul.contains(" et ") || seul.contains(", "), seul.replacingOccurrences(of: " et ", with: ", ").components(separatedBy: ", ").allSatisfy({ noms.contains($0) }) { return chercher(seul, fond + 1) ?? seul }
            if p == "de " || p == "d’", let y = mot(seul) { return y }
        }
        if let r = chercher(x, fond + 1) { return r }
        if let q = groupes("^« ?([^«»]+?) ?»(?: ?([?!.:]))?$", x) {
            let dedans = chercher(q[1], fond + 1) ?? q[1]
            return (code == "es" ? "«\(dedans)»" : code == "de" ? "„\(dedans)“" : "“\(dedans)”") + q[2]
        }
        let nu = sansPetit(x)
        if nu != x { return contenu(nu, fond + 1, heure: false) }
        return x.replacingOccurrences(of: "\\s+([?!:;])$", with: "$1", options: .regularExpression)
    }

    private func remplir(_ m: Modele, _ t: String) -> [String]? {
        guard t.hasPrefix(m.fixes[0]), t.hasSuffix(m.fixes.last!), t.count >= m.long else { return nil }
        var ici = t.index(t.startIndex, offsetBy: m.fixes[0].count), r: [String] = []
        let fin = t.index(t.endIndex, offsetBy: -m.fixes.last!.count)
        for k in m.trous.indices {
            if k == m.trous.count - 1 { guard ici <= fin else { return nil }; r.append(String(t[ici..<fin])); break }
            let suite = m.fixes[k + 1]
            guard !suite.isEmpty, ici <= fin, let a = t.range(of: suite, range: ici..<fin) else { return nil }
            r.append(String(t[ici..<a.lowerBound]))
            ici = a.upperBound
        }
        return m.nombres.allSatisfy { r[$0].va("^\\d+$") } ? r : nil
    }

    private func parModele(_ t: String, _ fond: Int, _ net: Bool) -> (dit: String, grand: Bool)? {
        for m in modeles {
            guard let g = remplir(m, t) else { continue }
            // « {0} et {1} », « {0} de {1} » : trop peu pour être sûr, sauf si ce qui l'entoure est connu
            if m.lettres < 5, !g.allSatisfy({ sur($0.trimmingCharacters(in: .whitespaces)) }) { continue }
            // « {0} à {1} » relie une heure (« Dentiste à 14 h »), jamais un lieu ni quelqu'un (« Je pense à toi »)
            if m.lettres < 3, m.heures.contains(where: { !uneHeure(g[$0]) }) { continue }
            // « Acheter le cadeau de Papa » n'est pas un cadeau qui vient de lui : après un verbe, « {0} de {1} » ne suffit pas
            if m.lettres < 3, g[0].va(Self.verbe) { continue }
            if m.heures.contains(where: { g[$0].contains(" · ") }) { continue }
            if mele(m, g, fond) || (net && !complet(g, fond)) { continue }
            // « Retirer Léa ? » dans « Retirer {0} » : le signe est à la phrase, pas au prénom (« ¿Quitar a Léa? »)
            // (en allemand, le verbe passe après : « Léa entfernen? », pas « Léa? entfernen »)
            if code == "es" || !m.vers.va("\\{@?\\d+\\}$"), let bout = g.last, bout.va("[!?]$"), !m.cites.contains(g.count - 1), let q = groupes("^([\\s\\S]*[^.…:!?\\s])\\s?([!?])$", t), let r = parModele(q[1], fond, net) {
                return (ouvrir(r.dit, q[2]), r.grand)
            }
            var dit = m.vers
            for (k, n) in m.trous.enumerated() {
                let x = contenu(g[k], fond, heure: m.heures.contains(k))
                // « revient chez toi {@1} » : « vendredi » y devient « el viernes », « am Freitag » ; « demain » reste « mañana »
                dit = dit.replacingOccurrences(of: "{@\(n)}", with: Langue.devant(g[k], code) + x).replacingOccurrences(of: "{\(n)}", with: x)
            }
            // « Acheter le cadeau » → « Das Geschenk kaufen » : le trou passé en tête prend la majuscule de la phrase
            if m.vers.va("^\\{@?\\d"), t.first?.isUppercase == true, dit.first?.isLowercase == true, let n = m.vers.first(where: \.isNumber).flatMap({ Int(String($0)) }), let k = m.trous.firstIndex(of: n), !dit.hasPrefix(g[k]) { dit = maj(dit) }
            return (dit, m.grand)
        }
        return nil
    }

    /// « Léa, demain, 18 h » : tout doit être connu (une phrase avec des virgules n'est pas une liste).
    private func parListe(_ t: String, _ fond: Int) -> String? {
        let v = t.components(separatedBy: ", ")
        guard v.count > 1, v.count < 12 else { return nil }
        let r = v.map { x -> String? in
            if !lettre(x) || noms.contains(x) { return x }
            if let (h, _) = Langue.lireHeure(x), h > 5 { return Langue.heure(x) }
            return duree(x) ? contenu(x, fond, heure: false) : chercher(x, fond + 1, net: true)
        }
        guard r.allSatisfy({ $0 != nil }), zip(r, v).contains(where: { $0 != $1 }) else { return nil }
        return r.compactMap { $0 }.joined(separator: ", ")
    }
    /// « lait, œufs et 3 avocats » : seulement si tout en est connu.
    private func parEt(_ t: String, _ fond: Int) -> String? {
        guard let et = modeles.first(where: { $0.fixes == ["", " et ", ""] })?.vers, t.count < 240, let x = groupes("^(.+) et (.+?)$", t) else { return nil }
        let un = { (y: String) -> String? in self.noms.contains(y) ? y : self.chercher(y, fond + 1, net: true) }
        guard let b = un(x[2]) else { return nil }
        let a = x[1].components(separatedBy: ", ").map(un)
        guard a.allSatisfy({ $0 != nil }) else { return nil }
        return et.replacingOccurrences(of: "{0}", with: a.compactMap { $0 }.joined(separator: ", ")).replacingOccurrences(of: "{1}", with: b)
    }

    /// `net` : seulement si tout est connu, jamais une traduction à moitié.
    private func chercher(_ brut: String, _ fond: Int, net: Bool = false) -> String? {
        var t = brut
        if t.va("^\\d[\\d ]*,\\d+(?: ?(?:kg|g|l|cl|ml|km|m|cm|€|%))?$") { return code == "en" ? t.replacingOccurrences(of: ",", with: ".") : nil }
        guard lettre(t) else { return nil }
        // « 0 vote » (singulier en français) : « 0 votes » ailleurs
        if let z = groupes("^(0 [a-zà-ÿœ]{2,}[a-rt-wyzà-ÿœ])((?: .*)?)$", t), let r = chercher("\(z[1])s\(z[2])", fond + 1, net: true) { return r }
        if t.va("[!?…]\\.$") { t = String(t.dropLast()) }
        if noms.contains(t) { return t }
        if let e = mot(t) { return e }
        if let d = Langue.lireDate(t) { return d }
        guard fond <= 3 else { return nil }
        if t.contains(", "), let l = parListe(t, fond) { return l }
        if let m = parModele(t, fond, net) { return m.dit }
        if t.first?.isUppercase == true, let m = parModele(min(t), fond, net) { return maj(m.dit) }
        if t.first?.isLowercase == true, let m = parModele(maj(t), fond, net) { return m.grand ? m.dit : min(m.dit) }
        if let e = parEt(t, fond) { return e }
        for sep in [" · ", "\n", " | ", ". ", " — ", " – ", " ; ", " : "] {
            if sep == ". " {
                let ph = Self.parPhrases(t)
                guard ph.count > 1 else { continue }
                let r = ph.map { chercher($0, fond + 1, net: net) }
                if net ? r.allSatisfy({ $0 != nil }) : r.contains(where: { $0 != nil }) { return zip(ph, r).map { $1 ?? $0 }.joined(separator: " ") }
                continue
            }
            guard t.contains(sep) else { continue }
            let l = t.components(separatedBy: sep), r = l.map { chercher($0.trimmingCharacters(in: .whitespaces), fond + 1, net: net) }
            if net, zip(l, r).contains(where: { $1 == nil && lettre($0) }) { return nil }
            // (« Mamie Jo : Nostalgie » : l'humeur se traduit, le nom reste)
            if r.contains(where: { $0 != nil }), sep != " : " || l.count == 2 {
                return zip(l, r).map { $1 ?? (Langue.lireHeure($0) != nil && sep == " · " ? Langue.heure($0) : $0) }.joined(separator: sep == " : " ? ": " : sep == " ; " ? "; " : sep)
            }
        }
        // ce qui entoure un texte connu : un émoji, un nombre (« +3 »), une puce
        if let p = groupes("^([^a-zA-ZÀ-ÿœŒ«]*)([\\s\\S]*?)((?: \\(?\\+?[\\d ]+\\)?)?[^a-zA-ZÀ-ÿœŒ»?!.…)]*)$", t), !(p[1] + p[3]).isEmpty, !p[2].isEmpty, p[2] != t, let r = chercher(p[2], fond + 1, net: net) { return p[1] + r + p[3] }
        if let f = groupes("^([\\s\\S]*[^.…:!? ])( ?(?:\\.{1,3}|…|:|!|\\?))$", t), let r = mot(f[1]) ?? parModele(f[1], fond, net)?.dit { return ouvrir(r, f[2].trimmingCharacters(in: .whitespaces)) }
        return nil
    }

    /// « Copié » puis « ! » : en espagnol, la phrase s'ouvre aussi (« ¡Copiado! ») ; la dernière, s'il y en a plusieurs.
    private func ouvrir(_ r: String, _ fin: String) -> String {
        guard code == "es", let d = fin == "!" ? "¡" : fin == "?" ? "¿" : nil,
              let x = groupes("^([\\s\\S]*[.!?…] )?([^a-zA-ZÀ-ÿ¡¿«\\d]*)([\\s\\S]*)$", r), !x[3].contains(d) else { return r + fin }
        return x[1] + x[2] + d + x[3] + fin
    }

    /// « Bonjour. Ça va ? » → les deux phrases.
    static func parPhrases(_ t: String) -> [String] {
        var l: [String] = [], reste = Substring(t)
        while let a = reste.range(of: "[.!?…]+[»)]?\\s+(?=[A-ZÀ-Ý«\\d])", options: .regularExpression) {
            l.append(reste[..<a.upperBound].trimmingCharacters(in: .whitespaces))
            reste = reste[a.upperBound...]
        }
        return l + [String(reste)]
    }

    private static var lus: [String: NSRegularExpression] = [:]
    /// Le texte entier, puis chaque groupe (« » s'il est vide). Toujours sous `cle`.
    private func groupes(_ re: String, _ t: String) -> [String]? {
        Self.verrou.lock()
        let lu = Self.lus[re] ?? (try? NSRegularExpression(pattern: re))
        Self.lus[re] = lu
        Self.verrou.unlock()
        let n = t as NSString
        guard let m = lu?.firstMatch(in: t, range: NSRange(location: 0, length: n.length)) else { return nil }
        return (0..<m.numberOfRanges).map { m.range(at: $0).location == NSNotFound ? "" : n.substring(with: m.range(at: $0)) }
    }
}

private extension String {
    /// Ce texte contient-il ce motif ?
    func va(_ re: String, _ sansCasse: Bool = false) -> Bool { range(of: re, options: sansCasse ? [.regularExpression, .caseInsensitive] : .regularExpression) != nil }
}

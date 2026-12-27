import Foundation

// Le ciel des widgets suit le vrai soleil, là où est le téléphone (Elisa, 27 déc. : « il fait nuit à 18 h en France ; au Maroc, ça
// tombera un peu plus tard »). Le même calcul que l'accueil de l'appli (src/lib/soleil.ts, vérifié par ci/ciel) : le fuseau
// horaire du téléphone donne une ville de référence (fuseaux.json), sans jamais demander la position ; si la famille a
// enregistré l'adresse « Maison », c'est elle qui compte tant qu'on est dans les parages. En voyage, c'est le ciel de là-bas.

enum Ciel: String { case matin, jour, soir, nuit }

struct Lieu: Equatable {
    var lat: Double
    var lon: Double
}

enum Soleil {
    /// Le crépuscule commence un peu avant le coucher, quand la lumière devient dorée ; le matin dure au moins une heure.
    private static let avantCoucher: TimeInterval = 45 * 60
    private static let apresLever: TimeInterval = 60 * 60

    // ───────── Où ─────────

    /// (les essais sur le Mac donnent le fichier)
    static var fichier: URL?
    private final class Ici {}
    private static let villes: [String: String] = {
        let u = fichier ?? Bundle(for: Ici.self).url(forResource: "fuseaux", withExtension: "json")
        guard let u, let data = try? Data(contentsOf: u) else { return [:] }
        return (try? JSONDecoder().decode([String: String].self, from: data)) ?? [:]
    }()

    /// La ville de référence d'un fuseau (« Europe/Paris » : Paris).
    static func ville(_ zone: String) -> Lieu? {
        guard let i = zone.firstIndex(of: "/"), let region = villes[String(zone[..<i])] else { return nil }
        let nom = String(zone[zone.index(after: i)...]) + " "
        guard let ligne = region.split(separator: "|").first(where: { $0.hasPrefix(nom) }) else { return nil }
        let p = ligne.split(separator: " ")
        guard p.count >= 3, let lat = Double(p[1]), let lon = Double(p[2]) else { return nil }
        return Lieu(lat: lat, lon: lon)
    }

    private static func ecart(_ a: Double, _ b: Double) -> Double { abs((a - b + 540).truncatingRemainder(dividingBy: 360) - 180) }

    static func lieu(maison: Lieu?, zone: String) -> Lieu? {
        let v = ville(zone)
        if let m = maison {
            guard let v else { return m }
            if abs(m.lat - v.lat) <= 10, ecart(m.lon, v.lon) <= 10 { return m }
        }
        return v
    }

    // ───────── Quand ─────────

    /// Les moments du soleil autour d'un instant, à une ou deux minutes près.
    static func moments(_ d: Date, _ l: Lieu) -> (aube: Date, lever: Date, midi: Date, coucher: Date, nuit: Date) {
        let r = Double.pi / 180, j2000 = 2451545 - 2440587.5
        let n = (d.timeIntervalSince1970 / 86400 - j2000 - 0.0009 + l.lon / 360).rounded(.toNearestOrAwayFromZero)
        let m = n + 0.0009 - l.lon / 360
        let a = r * (357.5291 + 0.98560028 * m)
        let e = a + r * (1.9148 * sin(a) + 0.02 * sin(2 * a) + 0.0003 * sin(3 * a)) + r * 282.9372
        let midi = m + 0.0053 * sin(a) - 0.0069 * sin(2 * e)
        let decl = asin(sin(e) * sin(r * 23.44))
        func demi(_ hauteur: Double) -> Double {
            let c = (sin(r * hauteur) - sin(r * l.lat) * sin(decl)) / (cos(r * l.lat) * cos(decl))
            return acos(max(-1, min(1, c))) / (2 * Double.pi)
        }
        func date(_ j: Double) -> Date { Date(timeIntervalSince1970: (j + j2000) * 86400) }
        let jour = demi(-0.833), civil = demi(-6)
        return (date(midi - civil), date(midi - jour), date(midi), date(midi + jour), date(midi + civil))
    }

    /// Le ciel d'un instant. Fuseau inconnu : à l'heure de la montre.
    static func ciel(_ d: Date, _ lieu: Lieu?, _ cal: Calendar = .current) -> Ciel {
        let h = cal.component(.hour, from: d)
        guard let lieu else { return h >= 6 && h < 10 ? .matin : h >= 10 && h < 18 ? .jour : h >= 18 && h < 21 ? .soir : .nuit }
        let s = moments(d, lieu)
        if d < s.aube || d >= s.nuit { return .nuit }
        if d < s.midi { return h < 10 || d < s.lever.addingTimeInterval(apresLever) ? .matin : .jour }
        return d >= s.coucher.addingTimeInterval(-avantCoucher) ? .soir : .jour
    }

    /// Les instants où le ciel change, d'ici un jour : le widget les prévoit d'avance, il n'attend pas qu'iOS le réveille.
    static func changements(_ d: Date, _ lieu: Lieu?, _ cal: Calendar = .current) -> [Date] {
        var l: [Date] = []
        for j in [-1.0, 0, 1] {
            let x = d.addingTimeInterval(j * 86400)
            for h in [6, 10, 18, 21] { if let q = cal.date(bySettingHour: h, minute: 0, second: 0, of: x) { l.append(q) } }
            if let lieu {
                let s = moments(x, lieu)
                l += [s.aube, s.lever.addingTimeInterval(apresLever), s.midi, s.coucher.addingTimeInterval(-avantCoucher), s.nuit]
            }
        }
        // seulement ceux où il change vraiment
        return Array(Set(l)).sorted().map { $0.addingTimeInterval(1) }.filter {
            $0 > d && $0 <= d.addingTimeInterval(26 * 3600) && ciel($0, lieu, cal) != ciel(max(d, $0.addingTimeInterval(-2)), lieu, cal)
        }
    }

    // ───────── Ici, maintenant ─────────

    #if !NIDOO_ESSAIS
    /// La maison de la famille, si l'appli l'a dite (arrondie à une dizaine de kilomètres : le soleil n'en demande pas plus).
    static var maison: Lieu? {
        let p = (Partage.texte("maison_lieu") ?? "").split(separator: ",").compactMap { Double($0) }
        return p.count == 2 ? Lieu(lat: p[0], lon: p[1]) : nil
    }
    static var ici: Lieu? { lieu(maison: maison, zone: TimeZone.autoupdatingCurrent.identifier) }
    #endif
}

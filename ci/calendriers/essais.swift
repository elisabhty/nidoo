// Un iPhone réglé sur un autre calendrier que le nôtre (bouddhiste d'office en Thaïlande, persan en Iran, japonais, hébraïque…) lit les
// jours du serveur comme les autres : « 2027-01-05 » est dans quatre jours, pas en l'an 1484. Lancé par .github/workflows/ios.yml, une
// fois par calendrier (`defaults write -g AppleLocale th_TH@calendar=buddhist`).
import Foundation

/// (ce que Langue.swift lit d'habitude dans les réglages partagés)
enum Partage { static func texte(_ k: String) -> String? { k == "langue" ? "en" : nil } }

@main
enum Essais {
    static func main() {
        let voulu = CommandLine.arguments.dropFirst().first ?? "gregorian"
        var rates = 0
        func verifier(_ quoi: String, _ ok: Bool, _ vu: Any) { if !ok { rates += 1; print("RATÉ \(voulu) · \(quoi) : \(vu)") } }

        var civil = Calendar(identifier: .gregorian)
        civil.timeZone = .current
        guard let maintenant = civil.date(from: DateComponents(year: 2027, month: 1, day: 1, hour: 11, minute: 40)),
              let cinq = civil.date(from: DateComponents(year: 2027, month: 1, day: 5)) else { exit(1) }
        // ce que faisaient les widgets avant (pour voir que l'essai essaie bien quelque chose)
        let avant = Calendar.current.date(from: DateComponents(year: 2027, month: 1, day: 5)) ?? .distantPast
        print("\(Calendar.current.identifier) (\(Locale.current.identifier)) : avant, le 5 janvier tombait à \(Int(avant.timeIntervalSince(cinq) / 86_400)) jours du bon")
        if voulu != "gregorian" { verifier("le calendrier de l'iPhone est bien changé", Calendar.current.identifier != .gregorian, Calendar.current.identifier) }

        verifier("le jour", Temps.jour("2027-01-05") == cinq, Temps.jour("2027-01-05") as Any)
        verifier("dans combien de jours", Temps.dans("2027-01-05", depuis: maintenant) == 4, Temps.dans("2027-01-05", depuis: maintenant))
        verifier("hier", Temps.dans("2026-12-31", depuis: maintenant) == -1, Temps.dans("2026-12-31", depuis: maintenant))
        verifier("son numéro", Temps.numero("2027-01-05") == "5", Temps.numero("2027-01-05"))
        verifier("son mois", Temps.mois("2027-01-05").lowercased().hasPrefix("jan"), Temps.mois("2027-01-05"))
        verifier("écrit en court", Temps.jourCourt("2027-01-05").contains("5"), Temps.jourCourt("2027-01-05"))
        verifier("les deux maisons", Deux.jour(maintenant, .current) == Deux.jour(maintenant, civil), Deux.jour(maintenant, .current))
        if rates > 0 { exit(1) }
        print("\(voulu) : tout est bon")
    }
}

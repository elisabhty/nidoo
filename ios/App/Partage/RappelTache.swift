import Foundation
import UserNotifications

/// « Rappelle-moi à 18 h de sortir les poubelles » (Elisa, 26 déc.) : Siri écrit la tâche et pose tout de suite sa notification, sans
/// ouvrir l'appli. Le même numéro et le même contenu que src/lib/rappelsRegles.ts et rappelsTaches.ts : l'appli la reconnaît, la
/// repose si la tâche change, la retire si elle est cochée.
enum RappelTache {
    /// Celui de `numeroRappel` (src/lib/rappelsRegles.ts) ; tests/siriDemande.test.mjs et ci/siri/essais.swift donnent le même.
    static func numero(_ maison: String, _ tache: String) -> Int {
        var h: UInt32 = 0
        for u in "\(maison)|\(tache.lowercased())".utf16 { h = h &* 31 &+ UInt32(u) }
        return 9_000_000 + Int(h % 900_000)
    }

    /// Les notifications de Nidoo sont-elles permises sur cet iPhone ? (Siri le dit sinon : il ne promet pas de sonner.)
    static func autorise() async -> Bool {
        let etat = await UNUserNotificationCenter.current().notificationSettings().authorizationStatus
        return etat == .authorized || etat == .provisional
    }

    static func poser(_ tache: String, maison: String, titre: String, le: Date) async {
        guard le > Date(), await autorise() else { return }
        let c = UNMutableNotificationContent()
        c.title = titre
        let j = Calendar.current.dateComponents([.year, .month, .day, .hour, .minute], from: le)
        c.body = Langue.francais ? "C’est l’heure : \(j.hour ?? 0)h\(String(format: "%02d", j.minute ?? 0))" : Langue.tr("C’est l’heure : {0}").replacingOccurrences(of: "{0}", with: Langue.heure(j.hour ?? 0, j.minute ?? 0))
        c.sound = .default
        c.userInfo = ["cap_extra": ["ouvrir": "afaire", "maison": maison], "cap_schedule": [String: String]()]
        try? await UNUserNotificationCenter.current().add(UNNotificationRequest(identifier: String(numero(maison, tache)), content: c, trigger: UNCalendarNotificationTrigger(dateMatching: j, repeats: false)))
    }

    /// Cochée, supprimée ou déplacée : elle ne sonne plus à l'ancienne heure.
    static func retirer(_ taches: [String], maison: String) {
        UNUserNotificationCenter.current().removePendingNotificationRequests(withIdentifiers: taches.map { String(numero(maison, $0)) })
    }
}

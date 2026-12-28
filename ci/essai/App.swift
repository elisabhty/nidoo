import SwiftUI
import Intents
import EventKit
import UserNotifications
/// L'appli d'essai : Siri autorisé, et la liste « Courses » des Rappels comme NidooPlugin la prépare ; ce qui s'y trouve est
/// écrit dans le journal à chaque ouverture.
@main struct Essai: App {
    @Environment(\.scenePhase) var phase
    static let magasin = EKEventStore()
    var body: some Scene {
        WindowGroup {
            Color(red: 0.96, green: 0.94, blue: 1).ignoresSafeArea().onAppear { UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound, .provisional]) { ok, _ in Journal.dit("NOTIFICATIONS \(ok)"); Siri.demander { e in print("SIRI", e) } } }
        }
        .onChange(of: phase) { _, p in if p == .active { Self.lire(); Task { await Self.essayer() } } }
    }
    /// Les phrases dites à « Demander à Nidoo », par le même chemin que Siri, avec un oui puis un non à la question.
    static func essayer() async {
        guard FileManager.default.fileExists(atPath: "/tmp/essai-intents") else { return }
        try? FileManager.default.removeItem(atPath: "/tmp/essai-intents")
        for (dit, oui) in [("C’est quand le dentiste", true), ("Supprime le dentiste", false), ("Supprime le dentiste", true), ("Déplace le dentiste à jeudi", true), ("J’ai acheté le lait", true), ("Enlève les œufs des courses", true), ("Supprime le concert", true), ("Rappelle-moi demain à 18 heures de sortir la voiture", true), ("Reporte les poubelles à lundi 19 heures", true), ("Annule", true), ("Qu’est-ce que je dois faire demain", true)] {
            do {
                let c = try await SiriReponse.comprendre("auto", dit)
                var question = "-"
                struct Non: Error {}
                let r = await SiriReponse.finir(c) { d, _ in question = "posee"; if !oui { throw Non() } }
                Journal.dit("CHEMIN \(dit) [\(oui ? "oui" : "non")] manque=\(c.manque ?? "-") confirmer=\(c.confirmer ?? "-") question=\(question) → \(r.tout)")
            } catch { Journal.dit("CHEMIN \(dit) erreur \(error)") }
        }
        Journal.dit("CHEMIN fini")
    }
    static func lire() {
        UNUserNotificationCenter.current().getPendingNotificationRequests { l in Journal.dit("RAPPELS VUS PAR L'APPLI : " + l.map { "\($0.identifier) \($0.content.title) \(($0.trigger as? UNCalendarNotificationTrigger)?.nextTriggerDate()?.description ?? "?") \($0.content.userInfo["cap_extra"] ?? "-")" }.joined(separator: " | ")) }
        magasin.requestFullAccessToReminders { ok, _ in
            guard ok else { return Journal.dit("RAPPELS-APPLE refuses") }
            magasin.reset()
            for nom in ((try? String(contentsOfFile: "/tmp/essai-listes.txt", encoding: .utf8)) ?? "").components(separatedBy: ",") where !nom.isEmpty && !magasin.calendars(for: .reminder).contains(where: { $0.title == nom }) {
                let l = EKCalendar(for: .reminder, eventStore: magasin)
                l.title = nom
                l.source = magasin.defaultCalendarForNewReminders()?.source ?? magasin.sources.first { $0.sourceType == .local }
                do { try magasin.saveCalendar(l, commit: true) } catch { Journal.dit("RAPPELS-APPLE liste impossible \(error)") }
            }
            magasin.fetchReminders(matching: magasin.predicateForIncompleteReminders(withDueDateStarting: nil, ending: nil, calendars: nil)) { l in
                Journal.dit("RAPPELS-APPLE listes=\(magasin.calendars(for: .reminder).map(\.title).joined(separator: ",")) : " + (l ?? []).map { "\($0.calendar?.title ?? "?")/\($0.title ?? "?")" }.joined(separator: " | "))
            }
        }
    }
}

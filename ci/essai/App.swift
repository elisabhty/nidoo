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
        .onChange(of: phase) { _, p in if p == .active { Self.lire() } }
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

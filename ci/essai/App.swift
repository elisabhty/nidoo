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
        // (genre, ce qu'on dit, ce qu'on répond à chaque question ; « OUI », « NON » : à une confirmation)
        let conversations: [(String, String, [String])] = [
            ("auto", "Chez qui dort Tom ce soir", []), ("auto", "Quand est le prochain changement de maison", []), ("auto", "Qui veille cette nuit", []), ("auto", "Combien on a dépensé ce mois-ci", []),
            ("auto", "Supprime mon rendez-vous", ["le dentiste", "OUI"]), ("auto", "Supprime mon rendez-vous", ["le coiffeur", "NON"]), ("auto", "Décale mon rendez-vous de demain à vendredi", []),
            ("auto", "Ajoute du pain et supprime le lait", ["OUI"]), ("auto", "Ajoute du pain et supprime le lait", ["NON"]), ("auto", "Enlève le lait et le beurre", ["OUI"]),
            ("auto", "Dentiste demain à 14 heures non à 16 heures", []), ("auto", "Un rendez-vous demain à 7 heures", ["le garagiste"]), ("auto", "Coiffeur", ["samedi", "10 heures"]),
            ("auto", "Ajoute du lait mais pas de beurre", []), ("auto", "Ajoute encore deux pommes", []), ("auto", "Euh attends", ["du sel"]),
            ("auto", "Note un biberon de 120 millilitres", []), ("auto", "Dis à Papa que je rentre à 19 heures", []), ("auto", "Dis à Zoé que je rentre", []), ("auto", "Note une dépense de 35 euros pour les courses", []),
            ("auto", "Envoie un câlin à Papa et ajoute du pain", []), ("auto", "Un câlin à Papa et Léa", []), ("auto", "Enlève les œufs des courses", ["OUI"]),
            ("tache", "Reporte ma tâche à demain", []), ("auto", "Quels restaurants on a notés", []), ("auto", "Quel temps fait-il demain", []), ("auto", "Ajoute les ingrédients de cette recette", []),
        ]
        for (genre, dit, reponses) in conversations {
            var reste = reponses, recit: [String] = []
            struct Silence: Error {}
            func prochaine(_ q: String) -> String? { guard !reste.isEmpty else { return nil }; return reste.removeFirst() }
            do {
                let c = try await SiriReponse.completer(genre, dit, demander: false) { _ in
                    guard let r = prochaine("") else { throw Silence() }
                    recit.append("« \(r) »")
                    return r
                }
                let r = await SiriReponse.terminer(c) { _, _ in
                    let r = prochaine("")
                    recit.append(r ?? "(silence)")
                    if r != "OUI" { throw Silence() }
                }
                Journal.dit("CHEMIN [\(genre)] \(dit) \(recit.joined(separator: " puis ")) → carte : \(r.carte.titre) / \(r.carte.detail)")
            } catch { Journal.dit("CHEMIN [\(genre)] \(dit) \(recit.joined(separator: " puis ")) → rien (\(error))") }
        }
        // « Et avec ça ? » jusqu'à « c'est tout »
        var suite = ["euh attends", "encore deux pommes", "du beurre mais pas de sel", "enlève le lait", "c’est tout"]
        _ = await SiriReponse.panier(SiriReponse.articles("du lait"), demander: { _ in let r = suite.removeFirst(); Journal.dit("CHEMIN panier « \(r) »"); return r }, confirmer: { _, _ in })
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

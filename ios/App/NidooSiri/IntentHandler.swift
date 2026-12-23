import Intents
import WidgetKit

/// « Dis Siri, ajoute une mangue à ma liste de courses dans NIDOO » : la phrase libre de Siri (SiriKit, listes et notes). C'est
/// le seul chemin où l'article peut être n'importe quoi, sans liste apprise d'avance. Apple conseille désormais les App Intents,
/// mais son nouveau Siri n'est pas ouvert sur iPhone dans l'Union européenne (déc. 2026) : ici, c'est celui-ci qui comprend.
final class IntentHandler: INExtension, INAddTasksIntentHandling {
    override func handler(for intent: INIntent) -> Any { self }

    /// « ma liste de tâches », « à faire » : les tâches de la maison ; tout le reste : les courses.
    private func genre(_ liste: INTaskList?) -> SiriListe.Genre {
        let nom = (liste?.title.spokenPhrase ?? "").folding(options: [.diacriticInsensitive, .caseInsensitive], locale: Locale(identifier: "fr_FR"))
        return nom.contains("tache") || nom.contains("faire") ? .tache : .course
    }

    private func liste(_ g: SiriListe.Genre, _ taches: [INTask] = []) -> INTaskList {
        INTaskList(title: INSpeakableString(spokenPhrase: g == .tache ? "À faire" : "Courses"), tasks: taches, groupName: nil,
                   createdDateComponents: nil, modifiedDateComponents: nil, identifier: g.rawValue)
    }

    func resolveTargetTaskList(for intent: INAddTasksIntent, with completion: @escaping (INAddTasksTargetTaskListResolutionResult) -> Void) {
        completion(INAddTasksTargetTaskListResolutionResult(taskListResolutionResult: .success(with: liste(genre(intent.targetTaskList)))))
    }

    func resolveTaskTitles(for intent: INAddTasksIntent, with completion: @escaping ([INSpeakableStringResolutionResult]) -> Void) {
        guard let titres = intent.taskTitles, !titres.isEmpty else { return completion([.needsValue()]) }
        completion(titres.map { .success(with: $0) })
    }

    func handle(intent: INAddTasksIntent, completion: @escaping (INAddTasksIntentResponse) -> Void) {
        guard Partage.branche else { return completion(INAddTasksIntentResponse(code: .failureRequiringAppLaunch, userActivity: nil)) }
        let g = genre(intent.targetTaskList)
        let dits = (intent.taskTitles ?? []).map(\.spokenPhrase)
        // une tâche garde ses mots (« appeler Papi et Mamie » n'en fait pas deux)
        let titres = g == .tache ? dits.compactMap { d in d.first.map { String(($0.uppercased() + d.dropFirst()).prefix(80)) } } : dits.flatMap(Dit.articles)
        Task {
            guard let r = await SiriListe.ajouter(titres, genre: g) else {
                return completion(INAddTasksIntentResponse(code: .failure, userActivity: nil))
            }
            let taches = (r.ajoutes + r.deja).map {
                INTask(title: INSpeakableString(spokenPhrase: $0), status: .notCompleted, taskType: .completable, spatialEventTrigger: nil,
                       temporalEventTrigger: nil, createdDateComponents: nil, modifiedDateComponents: nil, identifier: nil)
            }
            let reponse = INAddTasksIntentResponse(code: .success, userActivity: nil)
            reponse.addedTasks = taches
            reponse.modifiedTaskList = self.liste(g, taches)
            Partage.reglages.removeObject(forKey: "etat_le")
            WidgetCenter.shared.reloadAllTimelines()
            completion(reponse)
        }
    }
}

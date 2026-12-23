import Intents
import WidgetKit

/// « Dis Siri, ajoute une mangue à ma liste de courses dans Nidoo », « ajoute un casque à ma wishlist dans Nidoo » : la phrase
/// libre de Siri (SiriKit, listes et notes). C'est le seul chemin où la chose peut être n'importe quoi, sans liste apprise
/// d'avance. Apple conseille désormais les App Intents, mais son nouveau Siri n'est pas ouvert sur iPhone dans l'Union
/// européenne (déc. 2026) : ici, c'est celui-ci qui comprend. Le nom de la liste dit où ranger.
final class IntentHandler: INExtension, INAddTasksIntentHandling {
    override func handler(for intent: INIntent) -> Any { self }

    /// « ma wishlist » → les envies, « mes tâches » → à faire, « l'agenda », « le menu », « mes restos » ; sinon les courses.
    private func genre(_ liste: INTaskList?) -> String {
        let nom = (liste?.title.spokenPhrase ?? "").folding(options: [.diacriticInsensitive, .caseInsensitive], locale: Locale(identifier: "fr_FR"))
        let dit = { (mots: [String]) in mots.contains { nom.contains($0) } }
        if dit(["course"]) { return "course" }
        if dit(["wish", "cadeau", "noel", "envie", "anniversaire"]) { return "envie" }
        if dit(["agenda", "calendrier", "rendez", "evenement"]) { return "evenement" }
        if dit(["menu", "repas"]) { return "repas" }
        if dit(["resto", "sortie", "adresse"]) { return "lieu" }
        if dit(["tache", "faire", "todo"]) { return "tache" }
        return "course"
    }

    private func liste(_ g: String, _ taches: [INTask] = []) -> INTaskList {
        let noms = ["course": "Courses", "envie": "Wishlist", "evenement": "Agenda", "repas": "Menu", "lieu": "Restos et sorties", "tache": "À faire"]
        return INTaskList(title: INSpeakableString(spokenPhrase: noms[g] ?? "Courses"), tasks: taches, groupName: nil, createdDateComponents: nil, modifiedDateComponents: nil, identifier: g)
    }

    func resolveTargetTaskList(for intent: INAddTasksIntent, with completion: @escaping (INAddTasksTargetTaskListResolutionResult) -> Void) {
        completion(INAddTasksTargetTaskListResolutionResult(taskListResolutionResult: .success(with: liste(genre(intent.targetTaskList)))))
    }

    func resolveTaskTitles(for intent: INAddTasksIntent, with completion: @escaping ([INSpeakableStringResolutionResult]) -> Void) {
        guard let titres = intent.taskTitles, !titres.isEmpty else { return completion([.needsValue()]) }
        completion(titres.map { .success(with: $0) })
    }

    /// Le moment que Siri a compris lui-même (« … demain à 15 h ») : redit au cerveau, en français.
    private func moment(_ intent: INAddTasksIntent) -> String? {
        guard let c = intent.temporalEventTrigger?.dateComponentsRange.startDateComponents, let d = Calendar.current.date(from: c) else { return nil }
        let f = DateFormatter()
        f.locale = Locale(identifier: "fr_FR")
        f.dateFormat = c.hour == nil ? "'le' d MMMM yyyy" : "'le' d MMMM yyyy 'à' H'h'mm"
        return f.string(from: d)
    }

    /// Les lignes à écrire. Un rendez-vous sans jour devient une chose à faire : ici, on ne peut pas redemander.
    private func lignes(_ g: String, _ dits: [String], _ quand: String?) -> [[String: Any]] {
        if g == "course" { return dits.flatMap(Dit.articles).map { ["genre": "course", "titre": $0] } }
        return dits.flatMap { dit -> [[String: Any]] in
            if let c = Cerveau.lire(g, dit, quand: quand, heure: g == "evenement" ? (quand ?? "toute la journée") : nil), c.manque == nil { return c.lignes }
            if let c = Cerveau.lire("tache", dit, quand: quand), c.manque == nil { return c.lignes }
            return []
        }
    }

    func handle(intent: INAddTasksIntent, completion: @escaping (INAddTasksIntentResponse) -> Void) {
        guard Partage.branche else { return completion(INAddTasksIntentResponse(code: .failureRequiringAppLaunch, userActivity: nil)) }
        let g = genre(intent.targetTaskList)
        let aEcrire = lignes(g, (intent.taskTitles ?? []).map(\.spokenPhrase), moment(intent))
        Task {
            guard let r = await SiriListe.noter(aEcrire) else {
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

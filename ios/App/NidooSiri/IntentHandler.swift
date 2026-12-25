import Intents
import WidgetKit

/// « Dis Siri, ajoute une mangue à ma liste de courses dans Nidoo », « ajoute un casque à ma wishlist dans Nidoo » : la phrase
/// libre de Siri (SiriKit, listes et notes). C'est le seul chemin où la chose peut être n'importe quoi, sans liste apprise
/// d'avance. Apple conseille désormais les App Intents, mais son nouveau Siri n'est pas ouvert sur iPhone dans l'Union
/// européenne (déc. 2026) : ici, c'est celui-ci qui comprend. Le nom de la liste dit où ranger.
final class IntentHandler: INExtension, INAddTasksIntentHandling, INCreateNoteIntentHandling {
    override func handler(for intent: INIntent) -> Any { self }

    /// « ma wishlist » → les envies, « mes tâches » → à faire, « l'agenda », « le menu », « mes restos ». Sans liste
    /// (« rappelle-moi d'aller à la CPAM demain dans Nidoo »), la phrase dit elle-même où elle va.
    private func genre(_ liste: INTaskList?, _ dits: [INSpeakableString]? = nil) -> String {
        let nom = (liste?.title.spokenPhrase ?? "").folding(options: [.diacriticInsensitive, .caseInsensitive], locale: Locale(identifier: "fr_FR"))
        let dit = { (mots: [String]) in mots.contains { nom.contains($0) } }
        if dit(["course"]) { return "course" }
        if dit(["wish", "cadeau", "noel", "envie", "anniversaire"]) { return "envie" }
        if dit(["agenda", "calendrier", "rendez", "evenement"]) { return "evenement" }
        if dit(["menu", "repas"]) { return "repas" }
        if dit(["resto", "sortie", "adresse"]) { return "lieu" }
        if dit(["tache", "faire", "todo"]) { return "tache" }
        guard nom.isEmpty, let premier = dits?.first?.spokenPhrase else { return "course" }
        return libre(Dit.demande(premier), nil).first?["genre"] as? String ?? "tache"
    }

    private func liste(_ g: String, _ taches: [INTask] = []) -> INTaskList {
        let noms = ["course": "Courses", "envie": "Wishlist", "evenement": "Agenda", "repas": "Menu", "lieu": "Restos et sorties", "tache": "À faire", "mot": "Fil de la famille"]
        return INTaskList(title: INSpeakableString(spokenPhrase: noms[g] ?? "Courses"), tasks: taches, groupName: nil, createdDateComponents: nil, modifiedDateComponents: nil, identifier: g)
    }

    func resolveTargetTaskList(for intent: INAddTasksIntent, with completion: @escaping (INAddTasksTargetTaskListResolutionResult) -> Void) {
        completion(INAddTasksTargetTaskListResolutionResult(taskListResolutionResult: .success(with: liste(genre(intent.targetTaskList, intent.taskTitles)))))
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
        return dits.map(Dit.demande).flatMap { dit -> [[String: Any]] in
            if let c = Cerveau.lire(g, dit, quand: quand, heure: g == "evenement" ? (quand ?? "toute la journée") : nil), c.manque == nil { return c.lignes }
            if let c = Cerveau.lire("tache", dit, quand: quand), c.manque == nil { return c.lignes }
            return []
        }
    }

    /// Une phrase qui ne dit pas où la ranger. Ici on ne peut pas redemander : sans heure, toute la journée ; sans jour, ou si on
    /// ne sait pas, une chose à faire. Rien ne se perd.
    private func libre(_ dit: String, _ quand: String?) -> [[String: Any]] {
        if let c = Cerveau.lire("auto", dit, quand: quand, heure: quand ?? "toute la journée"), c.manque == nil { return c.lignes }
        if let c = Cerveau.lire("tache", dit, quand: quand), c.manque == nil { return c.lignes }
        return []
    }

    // ───────── « Crée une note dans Nidoo : rendez-vous à la CPAM demain à 14 h » ─────────
    // Tout d'une traite (Elisa, 23 déc. : Siri avait ouvert Plans). Une note est le seul texte libre que Siri donne en entier à
    // une appli ; Nidoo la lit et la range : l'agenda, les courses, les tâches…

    func resolveTitle(for intent: INCreateNoteIntent, with completion: @escaping (INSpeakableStringResolutionResult) -> Void) {
        completion(intent.title.map { .success(with: $0) } ?? .notRequired())
    }

    func resolveContent(for intent: INCreateNoteIntent, with completion: @escaping (INNoteContentResolutionResult) -> Void) {
        if let c = intent.content { return completion(.success(with: c)) }
        completion(intent.title == nil ? .needsValue() : .notRequired())
    }

    func resolveGroupName(for intent: INCreateNoteIntent, with completion: @escaping (INSpeakableStringResolutionResult) -> Void) {
        completion(intent.groupName.map { .success(with: $0) } ?? .notRequired())
    }

    func handle(intent: INCreateNoteIntent, completion: @escaping (INCreateNoteIntentResponse) -> Void) {
        guard Partage.branche else { return completion(INCreateNoteIntentResponse(code: .failureRequiringAppLaunch, userActivity: nil)) }
        // Siri coupe parfois la phrase en un titre et un contenu
        let titre = intent.title?.spokenPhrase ?? "", contenu = (intent.content as? INTextNoteContent)?.text ?? ""
        let dit = contenu.isEmpty ? titre : titre.isEmpty || contenu.localizedCaseInsensitiveContains(titre) ? contenu : "\(titre) \(contenu)"
        let aEcrire = libre(dit, nil)
        guard !aEcrire.isEmpty else { return completion(INCreateNoteIntentResponse(code: .failure, userActivity: nil)) }
        let c = Cerveau.lire("auto", dit, heure: "toute la journée")
        Task {
            guard await SiriListe.noter(aEcrire) != nil else { return completion(INCreateNoteIntentResponse(code: .failure, userActivity: nil)) }
            let nom = c?.manque == nil ? c?.titre ?? "" : aEcrire.first?["titre"] as? String ?? ""
            let r = INCreateNoteIntentResponse(code: .success, userActivity: nil)
            r.createdNote = INNote(title: INSpeakableString(spokenPhrase: nom.isEmpty ? dit : nom), contents: [INTextNoteContent(text: c?.detail ?? "")],
                                   groupName: self.liste(aEcrire.first?["genre"] as? String ?? "tache").title, createdDateComponents: nil, modifiedDateComponents: nil, identifier: nil)
            WidgetCenter.shared.reloadAllTimelines()
            completion(r)
        }
    }

    func handle(intent: INAddTasksIntent, completion: @escaping (INAddTasksIntentResponse) -> Void) {
        guard Partage.branche else { return completion(INAddTasksIntentResponse(code: .failureRequiringAppLaunch, userActivity: nil)) }
        let g = genre(intent.targetTaskList, intent.taskTitles)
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
            WidgetCenter.shared.reloadAllTimelines()
            completion(reponse)
        }
    }
}

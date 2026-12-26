import Intents
import WidgetKit

/// « Dis Siri, ajoute une mangue à ma liste de courses dans Nidoo », « ajoute un casque à ma wishlist dans Nidoo » : la phrase
/// libre de Siri (SiriKit, listes et notes). C'est le seul chemin où la chose peut être n'importe quoi, sans liste apprise
/// d'avance. Apple conseille désormais les App Intents, mais son nouveau Siri n'est pas ouvert sur iPhone dans l'Union
/// européenne (déc. 2026) : ici, c'est celui-ci qui comprend. Le nom de la liste dit où ranger.
final class IntentHandler: INExtension, INAddTasksIntentHandling, INCreateNoteIntentHandling, INSendMessageIntentHandling {
    override func handler(for intent: INIntent) -> Any { self }

    /// « ma wishlist » → les envies, « mes tâches » → à faire, « l'agenda », « le menu », « mes restos ». Sans liste
    /// (« rappelle-moi d'aller à la CPAM demain dans Nidoo »), la phrase dit elle-même où elle va.
    private func genre(_ liste: INTaskList?, _ dits: [INSpeakableString]? = nil, _ quand: String? = nil) -> String {
        let nom = (liste?.title.spokenPhrase ?? "").folding(options: [.diacriticInsensitive, .caseInsensitive], locale: Locale(identifier: "fr_FR"))
        let dit = { (mots: [String]) in mots.contains { nom.contains($0) } }
        if dit(["course"]) { return "course" }
        if dit(["wish", "cadeau", "noel", "envie", "anniversaire"]) { return "envie" }
        if dit(["agenda", "calendrier", "rendez", "evenement", "planning"]) && !nom.contains("repas") { return "evenement" }
        if dit(["menu", "repas", "diner", "dejeuner"]) { return "repas" }
        if dit(["resto", "restaurant", "sortie", "adresse"]) { return "lieu" }
        if dit(["tache", "faire", "todo"]) { return "tache" }
        if dit(["famille"]) || nom == "fil" { return "mot" }
        // une autre liste, ou aucune : c'est la chose elle-même qui dit où elle va
        guard let premier = dits?.first?.spokenPhrase else { return "course" }
        if attention(premier) != nil { return "geste" }
        // (avec le moment : « rappelle-moi le dentiste demain à 14 h » est un rendez-vous, « … les poubelles demain » une tâche)
        let l = libre(Dit.demande(premier), quand).first
        if l?["genre"] as? String == "evenement", l?["kind"] as? String == "autre" { return "tache" }
        return l?["genre"] as? String ?? "tache"
    }

    /// (`jour` : dit avec le nom de la liste, « mes repas de dimanche soir ». Siri ne nous rend ensuite que la liste choisie, « Menu » :
    /// le jour voyage dans son identifiant. Essayé le 26 déc. : sans ça, le plat allait à ce soir.)
    private func liste(_ g: String, _ taches: [INTask] = [], jour: String? = nil) -> INTaskList {
        let noms = ["course": "Courses", "envie": "Wishlist", "evenement": "Agenda", "repas": "Menu", "lieu": "Restos et sorties", "tache": "À faire", "mot": "Fil de la famille", "geste": "Attentions"]
        return INTaskList(title: INSpeakableString(spokenPhrase: noms[g] ?? "Courses"), tasks: taches, groupName: nil, createdDateComponents: nil, modifiedDateComponents: nil, identifier: jour.map { "\(g)|\($0)" } ?? g)
    }

    /// « Rappelle-moi le dentiste le 5 janvier à 10 heures heure de Paris » : Siri ne garde que la fin, « Heure de Paris » (essayé sur
    /// iOS 26.2 le 26 déc.). Ce n'est pas la chose à noter : on la redemande, et « Heure de Paris » voyage avec la liste.
    private func endroitSeul(_ titres: [INSpeakableString]?) -> String? {
        guard let titres, titres.count == 1, let dit = titres.first?.spokenPhrase, Self.ditHeure(dit), Cerveau.lire("evenement", dit)?.manque == "quoi" else { return nil }
        return dit
    }

    private static func ditHeure(_ t: String) -> Bool { t.range(of: #"^(?:à\s+)?(?:l['’]\s*)?heure\s"#, options: [.regularExpression, .caseInsensitive]) != nil }

    /// Le moment dit, et l'endroit dont c'est l'heure.
    private func quand(_ intent: INAddTasksIntent) -> String? {
        let j = jourDeListe(intent.targetTaskList)
        guard let m = moment(intent) else { return j }
        return j.map(Self.ditHeure) == true ? "\(m) \(j!)" : m
    }

    func resolveTargetTaskList(for intent: INAddTasksIntent, with completion: @escaping (INAddTasksTargetTaskListResolutionResult) -> Void) {
        let endroit = endroitSeul(intent.taskTitles)
        completion(INAddTasksTargetTaskListResolutionResult(taskListResolutionResult: .success(with: liste(endroit == nil ? genre(intent.targetTaskList, intent.taskTitles, quand(intent)) : "evenement", jour: endroit ?? jourDeListe(intent.targetTaskList)))))
    }

    func resolveTaskTitles(for intent: INAddTasksIntent, with completion: @escaping ([INSpeakableStringResolutionResult]) -> Void) {
        guard let titres = intent.taskTitles, !titres.isEmpty, endroitSeul(titres) == nil else { return completion([.needsValue()]) }
        completion(titres.map { .success(with: $0) })
    }

    /// Le moment que Siri a compris lui-même (« … demain à 15 h ») : redit au cerveau, en français. « Samedi soir » est une
    /// plage pour lui (de 19 h à minuit), et « demain » tout court devient demain à 7 h pile : seul le jour compte alors, sinon la
    /// tâche s'appelait « Sortir les poubelles à 7h00 » (essayé sur iOS 26.2 le 26 déc.). L'heure se redit telle qu'elle a été dite :
    /// si Siri a compris lui-même « heure de Paris », on lui laisse son fuseau, écrit à la suite (src/lib/fuseauDit.ts).
    private func moment(_ intent: INAddTasksIntent) -> String? {
        guard let plage = intent.temporalEventTrigger?.dateComponentsRange, let c = plage.startDateComponents, let d = Calendar.current.date(from: c) else { return nil }
        let fin = plage.endDateComponents.flatMap { Calendar.current.date(from: $0) }
        let f = DateFormatter()
        f.locale = Locale(identifier: "fr_FR")
        let zone = c.timeZone ?? .current
        f.timeZone = zone
        let sansHeure = c.hour == nil || (c.hour == 7 && (c.minute ?? 0) == 0)
        f.dateFormat = sansHeure || fin.map { $0.timeIntervalSince(d) > 3_600 } == true ? "'le' d MMMM yyyy" : (c.minute ?? 0) == 0 ? "'le' d MMMM yyyy 'à' H' h'" : "'le' d MMMM yyyy 'à' H' h 'mm"
        let ailleurs = !sansHeure && zone.secondsFromGMT(for: d) != TimeZone.current.secondsFromGMT(for: d)
        // (« GMT+0100 » n'a pas de nom que le cerveau connaisse : Etc/GMT-1, le signe à l'envers, c'est la norme)
        let heures = zone.secondsFromGMT(for: d) / 3_600
        let nom = zone.identifier.contains("/") ? zone.identifier : heures == 0 ? "Etc/GMT" : "Etc/GMT\(heures > 0 ? "-" : "+")\(abs(heures))"
        return f.string(from: d) + (ailleurs ? " fuseau \(nom)" : "")
    }

    /// « … à mon menu de demain soir dans Nidoo » : Siri laisse le jour dans le nom de la liste.
    private func jourDeListe(_ liste: INTaskList?) -> String? {
        if let id = liste?.identifier, let i = id.firstIndex(of: "|") { return String(id[id.index(after: i)...]) }
        guard let nom = liste?.title.spokenPhrase,
              let r = nom.range(of: #"\b(?:ce soir|ce midi|aujourd|demain|après-demain|apres-demain|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|le \d)"#, options: [.regularExpression, .caseInsensitive]) else { return nil }
        return String(nom[r.lowerBound...])
    }

    /// Les lignes à écrire. Un rendez-vous sans jour devient une chose à faire : ici, on ne peut pas redemander.
    private func lignes(_ g: String, _ dits: [String], _ quand: String?) -> [[String: Any]] {
        if g == "course" {
            // le cerveau d'abord (« et aussi trois avocats », « il n'y a plus de lait ») ; sans lui, la lecture simple
            return dits.flatMap { dit -> [String] in
                let l = Cerveau.lire("course", dit)?.lignes.filter { $0["genre"] as? String == "course" }.compactMap { $0["titre"] as? String } ?? []
                return l.isEmpty ? Dit.articles(dit) : l
            }.map { ["genre": "course", "titre": $0] }
        }
        return dits.map(Dit.demande).flatMap { dit -> [[String: Any]] in
            // un plat sans jour : ici on ne peut pas redemander, c'est pour ce soir (et jamais une chose à faire)
            if g == "repas", let c = Cerveau.lire(g, dit, quand: quand), c.manque == "quand", let s = Cerveau.lire(g, dit, quand: "ce soir"), s.manque == nil { return s.lignes }
            if let c = Cerveau.lire(g, dit, quand: quand, heure: g == "evenement" ? "toute la journée" : nil), c.manque == nil { return c.lignes }
            if let c = Cerveau.lire("tache", dit, quand: quand), c.manque == nil { return c.lignes }
            return []
        }
    }

    private func avecLeJour(_ g: String, _ dits: [String], _ quand: String?) -> [String] {
        guard g == "repas" || g == "evenement" else { return [] }
        return dits.map(Dit.demande).compactMap { dit in
            let heure = g == "evenement" ? "toute la journée" : nil
            let lu = Cerveau.lire(g, dit, quand: quand, heure: heure)
            guard let c = g == "repas" && lu?.manque == "quand" ? Cerveau.lire(g, dit, quand: "ce soir") : lu, c.manque == nil, !c.titre.isEmpty else { return nil }
            return c.detail.isEmpty ? c.titre : "\(c.titre), \(c.detail.prefix(1).lowercased() + c.detail.dropFirst())".replacingOccurrences(of: " · ", with: ", ")
        }
    }

    /// Une phrase qui ne dit pas où la ranger. Ici on ne peut pas redemander : sans heure, toute la journée ; sans jour, ou si on
    /// ne sait pas, une chose à faire. Rien ne se perd.
    private func libre(_ dit: String, _ quand: String?) -> [[String: Any]] {
        if let c = Cerveau.lire("auto", dit, quand: quand, heure: "toute la journée"), c.manque == nil { return c.lignes }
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
        let gestes = (intent.taskTitles ?? []).compactMap { attention($0.spokenPhrase) }
        if !gestes.isEmpty {
            Task {
                var faits: [INTask] = []
                for (g, a) in gestes where await SiriListe.geste(g.cle, a) { faits.append(INTask(title: INSpeakableString(spokenPhrase: dire(g, a)), status: .completed, taskType: .completable, spatialEventTrigger: nil, temporalEventTrigger: nil, createdDateComponents: nil, modifiedDateComponents: nil, identifier: nil)) }
                let r = INAddTasksIntentResponse(code: faits.isEmpty ? .failure : .success, userActivity: nil)
                r.addedTasks = faits
                r.modifiedTaskList = self.liste("geste", faits)
                WidgetCenter.shared.reloadAllTimelines()
                completion(r)
            }
            return
        }
        let quand = self.quand(intent)
        let g = genre(intent.targetTaskList, intent.taskTitles, quand)
        let aEcrire = lignes(g, (intent.taskTitles ?? []).map(\.spokenPhrase), quand)
        Task {
            guard let r = await SiriListe.noter(aEcrire) else {
                return completion(INAddTasksIntentResponse(code: .failure, userActivity: nil))
            }
            // un repas, un rendez-vous : Siri redit aussi le jour (« Carbonara, demain soir »), pour qu'une erreur s'entende
            let dates = self.avecLeJour(g, (intent.taskTitles ?? []).map(\.spokenPhrase), quand)
            let taches = (dates.isEmpty ? r.ajoutes + r.deja : dates).map {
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

    // ───────── « Envoie un câlin à Papa dans Nidoo », « Dis à ma famille que je rentre tard dans Nidoo » ─────────
    // Pour Siri, « envoie… à quelqu'un » est toujours un message (essayé le 25 déc. : la phrase du câlin finissait en erreur).
    // Nidoo le reçoit donc comme un message, et en fait un geste, un mot dans le fil de la famille, ou un petit mot à une seule
    // personne.

    private func attention(_ dit: String) -> (GesteDit, [Proche])? {
        guard let g = GesteDit.lire(dit), let pour = g.pour else { return nil }
        let a = Proche.nommes(pour, Proche.tous(Cerveau.contexte))
        return a.isEmpty ? nil : (g, a)
    }

    private func dire(_ g: GesteDit, _ a: [Proche]) -> String {
        "\(GesteDit.noms[g.cle] ?? "Geste") à \(g.pour.map(Proche.famille) == true ? "toute la famille" : a.map(\.nom).joined(separator: " et "))"
    }

    private static let famille = "famille"

    /// Les noms que Siri a entendus, que ces personnes soient dans les contacts de l'iPhone ou non ; `famille` : à tout le monde.
    private func destinataires(_ intent: INSendMessageIntent) -> (proches: [Proche], famille: Bool) {
        let tous = Proche.tous(Cerveau.contexte)
        if let r = intent.recipients, !r.isEmpty {
            var l: [Proche] = []
            for p in r {
                if p.customIdentifier == Self.famille || Proche.famille(p.displayName) || p.relationship?.rawValue.lowercased().contains("family") == true { return (tous, true) }
                let ids = [p.customIdentifier, p.personHandle?.value].compactMap { $0 }
                let n = tous.filter { ids.contains($0.id) }
                let m = !n.isEmpty ? n : !p.displayName.isEmpty ? Proche.nommes(p.displayName, tous) : p.relationship.map { Proche.parents($0.rawValue, tous) } ?? []
                if m.isEmpty { return ([], false) }
                l += m.filter { !l.contains($0) }
            }
            return (l, false)
        }
        if let g = intent.speakableGroupName?.spokenPhrase { return (Proche.nommes(g, tous), Proche.famille(g)) }
        return ([], false)
    }

    private func personne(_ p: Proche) -> INPerson {
        INPerson(personHandle: INPersonHandle(value: p.id, type: .unknown), nameComponents: nil, displayName: p.nom, image: nil, contactIdentifier: nil, customIdentifier: p.id)
    }

    func resolveRecipients(for intent: INSendMessageIntent, with completion: @escaping ([INSendMessageRecipientResolutionResult]) -> Void) {
        let l = destinataires(intent)
        if l.famille, !l.proches.isEmpty { return completion([.success(with: personne(Proche(id: Self.famille, nom: "Toute la famille")))]) }
        if !l.proches.isEmpty { return completion(l.proches.map { .success(with: personne($0)) }) }
        // rien de dit : « À qui ? », parmi ses proches. Un nom qui n'est pas de la maison : jamais à quelqu'un d'autre sans le demander.
        let tous = Proche.tous(Cerveau.contexte), nomme = !(intent.recipients ?? []).isEmpty || intent.speakableGroupName != nil
        if tous.count > 1 { return completion([.disambiguation(with: tous.prefix(10).map(personne))]) }
        completion([nomme || tous.isEmpty ? .unsupported() : .success(with: personne(tous[0]))])
    }

    func resolveContent(for intent: INSendMessageIntent, with completion: @escaping (INStringResolutionResult) -> Void) {
        completion(intent.content.map { .success(with: $0) } ?? .needsValue())
    }

    func resolveSpeakableGroupName(for intent: INSendMessageIntent, with completion: @escaping (INSpeakableStringResolutionResult) -> Void) {
        completion(intent.speakableGroupName.map { .success(with: $0) } ?? .notRequired())
    }

    func confirm(intent: INSendMessageIntent, completion: @escaping (INSendMessageIntentResponse) -> Void) {
        completion(INSendMessageIntentResponse(code: Partage.branche ? .ready : .failureRequiringAppLaunch, userActivity: nil))
    }

    func handle(intent: INSendMessageIntent, completion: @escaping (INSendMessageIntentResponse) -> Void) {
        let fini = { (c: INSendMessageIntentResponseCode) in completion(INSendMessageIntentResponse(code: c, userActivity: nil)) }
        guard Partage.branche else { return fini(.failureRequiringAppLaunch) }
        let (a, famille) = destinataires(intent), dit = (intent.content ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
        guard !a.isEmpty, !dit.isEmpty else { return fini(.failure) }
        Task {
            if let g = GesteDit.lire(dit) {
                let ok = await SiriListe.geste(g.cle, a)
                WidgetCenter.shared.reloadAllTimelines()
                return fini(ok ? .success : .failure)
            }
            let mot = dit.prefix(1).uppercased() + dit.dropFirst()
            // à toute la famille : dans le fil. À une seule personne : c'est entre eux, jamais dans le fil ; l'appli l'envoie en s'ouvrant.
            if famille { return fini(await SiriListe.noter([["genre": "mot", "titre": mot]]) == nil ? .failure : .success) }
            SiriListe.petitMot(mot, a)
            fini(.failureRequiringAppLaunch)
        }
    }
}

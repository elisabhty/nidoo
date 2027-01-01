import Intents
import WidgetKit

/// « Dis Siri, ajoute une mangue à ma liste de courses dans Nidoo », « ajoute un casque à ma wishlist dans Nidoo » : la phrase
/// libre de Siri (SiriKit, listes et notes). C'est le seul chemin où la chose peut être n'importe quoi, sans liste apprise
/// d'avance. Apple conseille désormais les App Intents, mais son nouveau Siri n'est pas ouvert sur iPhone dans l'Union
/// européenne (déc. 2026) : ici, c'est celui-ci qui comprend. Le nom de la liste dit où ranger.
final class IntentHandler: INExtension, INAddTasksIntentHandling, INCreateNoteIntentHandling, INSendMessageIntentHandling,
    INSearchForNotebookItemsIntentHandling, INSetTaskAttributeIntentHandling, INDeleteTasksIntentHandling {
    override func handler(for intent: INIntent) -> Any { self }

    /// « ma wishlist » → les envies, « mes tâches » → à faire, « l'agenda », « le menu », « mes restos ». Sans liste
    /// (« rappelle-moi d'aller à la CPAM demain dans Nidoo »), la phrase dit elle-même où elle va.
    private func genre(_ liste: INTaskList?, _ dits: [INSpeakableString]? = nil, _ quand: String? = nil) -> String {
        let nom = (liste?.title.spokenPhrase ?? "").folding(options: [.diacriticInsensitive, .caseInsensitive], locale: Locale(identifier: "fr_FR"))
        let dit = { (mots: [String]) in mots.contains { nom.contains($0) } }
        if dit(["course", "grocer", "shopping", "compra", "mercado", "spesa", "einkauf"]) { return "course" }
        if dit(["wish", "cadeau", "noel", "envie", "anniversaire", "gift", "christmas", "birthday", "regalo", "deseo", "navidad", "cumplea", "presente", "desejo", "natal", "aniversario", "desideri", "compleanno", "wunsch", "geschenk", "weihnacht", "geburtstag"]) { return "envie" }
        if dit(["agenda", "calend", "rendez", "evenement", "planning", "appointment", "schedule", "event", "cita", "compromisso", "appuntament", "kalender", "termin"]) && !nom.contains("repas") { return "evenement" }
        if dit(["menu", "repas", "diner", "dejeuner", "meal", "dinner", "lunch", "comida", "cena", "cardapio", "refeic", "jantar", "past", "speiseplan", "essen"]) { return "repas" }
        if dit(["resto", "restaurant", "sortie", "adresse", "outing", "ristorant", "passeio", "uscite", "ausflug"]) { return "lieu" }
        if dit(["tache", "faire", "todo", "to-do", "to do", "task", "chore", "tarea", "tarefa", "compit", "da fare", "aufgabe", "erledig"]) { return "tache" }
        if dit(["famille", "family", "familia", "famiglia", "familie"]) || nom == "fil" { return "mot" }
        // une autre liste, ou aucune : c'est la chose elle-même qui dit où elle va
        guard let premier = dits?.first?.spokenPhrase else { return "course" }
        if attention(premier) != nil { return "geste" }
        // (avec le moment : « rappelle-moi le dentiste demain à 14 h » est un rendez-vous, « … les poubelles demain » une tâche)
        let l = libre(Dit.demande(premier), quand).lignes.first
        if l?["genre"] as? String == "evenement", l?["kind"] as? String == "autre" { return "tache" }
        return l?["genre"] as? String ?? "tache"
    }

    /// (`jour` : dit avec le nom de la liste, « mes repas de dimanche soir ». Siri ne nous rend ensuite que la liste choisie, « Menu » :
    /// le jour voyage dans son identifiant. Essayé le 26 déc. : sans ça, le plat allait à ce soir.)
    private func liste(_ g: String, _ taches: [INTask] = [], jour: String? = nil) -> INTaskList {
        let noms = ["course": "Courses", "envie": "Wishlist", "evenement": "Agenda", "repas": "Menu", "lieu": "Restos et sorties", "tache": "À faire", "mot": "Fil de la famille", "geste": "Attentions"]
        return INTaskList(title: INSpeakableString(spokenPhrase: Cerveau.dire(noms[g] ?? "Courses")), tasks: taches, groupName: nil, createdDateComponents: nil, modifiedDateComponents: nil, identifier: jour.map { "\(g)|\($0)" } ?? g)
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
        guard let plage = intent.temporalEventTrigger?.dateComponentsRange, let c = plage.startDateComponents, let d = (c.calendar ?? .nidoo).date(from: c) else { return nil }
        let fin = plage.endDateComponents.flatMap { ($0.calendar ?? .nidoo).date(from: $0) }
        let f = DateFormatter()
        f.locale = Locale(identifier: "fr_FR")
        f.calendar = .nidoo
        let zone = c.timeZone ?? .current
        f.timeZone = zone
        let sansHeure = c.hour == nil || (c.hour == 7 && (c.minute ?? 0) == 0)
        let plageLongue = fin.map { $0.timeIntervalSince(d) > 3_600 } == true
        f.dateFormat = sansHeure || plageLongue ? "'le' d MMMM yyyy" : (c.minute ?? 0) == 0 ? "'le' d MMMM yyyy 'à' H' h'" : "'le' d MMMM yyyy 'à' H' h 'mm"
        let ailleurs = !sansHeure && zone.secondsFromGMT(for: d) != TimeZone.current.secondsFromGMT(for: d)
        let nom = Self.nomDuFuseau(zone, d)
        // « ce soir », « demain matin » : le moment se redit (une tâche sonne alors à 19 h, à 9 h)
        let moment = !plageLongue ? "" : [(5 ..< 11, " au matin"), (11 ..< 14, " à midi"), (17 ..< 23, " au soir")].first { $0.0.contains(c.hour ?? 0) }?.1 ?? ""
        return f.string(from: d) + moment + (ailleurs && !plageLongue ? " fuseau \(nom)" : "")
    }

    /// « GMT+0100 » n'a pas de nom que le cerveau connaisse : Etc/GMT-1, le signe à l'envers, c'est la norme. Une demi-heure (l'Inde,
    /// GMT+0530) n'en a pas : une ville qui a la même heure ce jour-là (28 déc. : la demi-heure se perdait).
    private static func nomDuFuseau(_ zone: TimeZone, _ d: Date) -> String {
        if zone.identifier.contains("/") { return zone.identifier }
        let secondes = zone.secondsFromGMT(for: d), heures = secondes / 3_600
        if secondes % 3_600 != 0, let ville = TimeZone.knownTimeZoneIdentifiers.first(where: { $0.contains("/") && TimeZone(identifier: $0)?.secondsFromGMT(for: d) == secondes }) { return ville }
        return heures == 0 ? "Etc/GMT" : "Etc/GMT\(heures > 0 ? "-" : "+")\(abs(heures))"
    }

    /// « … à mon menu de demain soir dans Nidoo » : Siri laisse le jour dans le nom de la liste.
    private func jourDeListe(_ liste: INTaskList?) -> String? {
        if let id = liste?.identifier, let i = id.firstIndex(of: "|") { return String(id[id.index(after: i)...]) }
        guard let nom = liste?.title.spokenPhrase,
              let r = nom.range(of: #"\b(?:ce soir|ce midi|aujourd|demain|après-demain|apres-demain|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|le \d|tonight|today|tomorrow|(?:mon|tues|wednes|thurs|fri|satur|sun)day|esta noche|hoy|mañana|lunes|martes|miércoles|jueves|viernes|sábado|domingo|hoje|amanhã|segunda|terça|quarta|quinta|sexta|stasera|oggi|domani|lunedì|martedì|mercoledì|giovedì|venerdì|sabato|domenica|heute|morgen|übermorgen|(?:mon|diens|donners|frei|sams|sonn)tag|mittwoch)"#, options: [.regularExpression, .caseInsensitive]) else { return nil }
        return String(nom[r.lowerBound...])
    }

    /// Ce qu'il faut écrire, et ce qui sonne. Un rendez-vous sans jour devient une chose à faire : ici, on ne peut pas redemander.
    private func aNoter(_ g: String, _ dits: [String], _ quand: String?, sonne: Bool) -> Compris {
        if g == "course" {
            // le cerveau d'abord (« et aussi trois avocats », « du lait, mais pas de beurre ») ; sans lui, la lecture simple. Ce qui
            // n'est pas une course (« … et rappelle-moi d'appeler Paul ») va à sa place aussi (28 déc. : ça se perdait).
            var tout = Compris()
            for dit in dits {
                guard let c = Cerveau.lire("course", dit, sonne: sonne) else { tout.lignes += Dit.articles(dit).map { ["genre": "course", "titre": $0] }; continue }
                tout.rappels += c.rappels.map { ($0.ligne + tout.lignes.count, $0.le, $0.titre) }
                tout.lignes += c.lignes
            }
            return tout
        }
        var tout = Compris()
        for dit in dits.map(Dit.demande) {
            guard let c = lu(g, dit, quand, sonne) else { continue }
            tout.rappels += c.rappels.map { ($0.ligne + tout.lignes.count, $0.le, $0.titre) }
            tout.lignes += c.lignes
        }
        return tout
    }

    private func lu(_ g: String, _ dit: String, _ quand: String?, _ sonne: Bool) -> Compris? {
        // un plat sans jour : ici on ne peut pas redemander, c'est pour ce soir (et jamais une chose à faire)
        if g == "repas", let c = Cerveau.lire(g, dit, quand: quand), c.manque == "quand", let s = Cerveau.lire(g, dit, quand: "ce soir"), s.manque == nil { return s }
        if let c = Cerveau.lire(g, dit, quand: quand, heure: g == "evenement" ? "toute la journée" : nil, sonne: sonne), c.manque == nil { return c }
        return Cerveau.lire("tache", dit, quand: quand, sonne: sonne).flatMap { $0.manque == nil ? $0 : nil }
    }

    /// « Demain » et « demain à 7 heures » : Siri nous donne exactement la même chose (essayé sur iOS 26.2 le 28 déc., tout comparé :
    /// l'heure, la fin, le fuseau). On ne devine pas : pas d'heure, et Siri le dit, pour qu'une vraie 7 h ne se perde pas en silence.
    private func peutEtreSeptHeures(_ intent: INAddTasksIntent) -> Bool {
        guard let plage = intent.temporalEventTrigger?.dateComponentsRange, let c = plage.startDateComponents else { return false }
        return c.hour == 7 && (c.minute ?? 0) == 0 && plage.endDateComponents == nil
    }

    private func avecLeJour(_ g: String, _ dits: [String], _ quand: String?, sansHeure: Bool = false) -> [String] {
        guard ["repas", "evenement", "tache"].contains(g) else { return [] }
        return dits.map(Dit.demande).compactMap { dit in
            let heure = g == "evenement" ? "toute la journée" : nil
            let lu = Cerveau.lire(g, dit, quand: quand, heure: heure)
            guard let c = g == "repas" && lu?.manque == "quand" ? Cerveau.lire(g, dit, quand: "ce soir") : lu, c.manque == nil, !c.titre.isEmpty else { return nil }
            // une tâche : seulement si elle a un jour (« Sortir les poubelles, demain à 18 h »). (« Demain à 7 heures » : Siri nous donne la
            // même chose que « demain » ; sans l'heure dans sa réponse, ça s'entend.)
            if g == "tache", !(c.lignes.first?["echeance"] is String) { return c.lignes.first?["titre"] as? String }
            return c.detail.isEmpty ? c.titre : "\(c.titre), \(Langue.siri == "fr" ? c.detail.prefix(1).lowercased() + c.detail.dropFirst() : c.detail)".replacingOccurrences(of: " · ", with: ", ") + (sansHeure && g != "repas" ? ", \(Cerveau.dire("sans heure"))" : "")
        }
    }

    /// Une phrase qui ne dit pas où la ranger. Ici on ne peut pas redemander : sans heure, toute la journée ; sans jour, ou si on
    /// ne sait pas, une chose à faire. Rien ne se perd.
    private func libre(_ dit: String, _ quand: String?, sonne: Bool = false) -> Compris {
        if let c = Cerveau.lire("auto", dit, quand: quand, heure: "toute la journée", sonne: sonne), c.manque == nil { return c }
        if let c = Cerveau.lire("tache", dit, quand: quand, sonne: sonne), c.manque == nil { return c }
        return Compris()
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
        Task {
            // « un câlin à Papa et rendez-vous demain à 14 h » : le câlin part, le rendez-vous se note
            let (gestes, reste) = GesteDit.separer(dit, Proche.tous(Cerveau.contexte))
            let envoyes = await self.envoyer(gestes)
            let c = reste.isEmpty ? Compris() : self.libre(reste, nil, sonne: await RappelTache.autorise())
            let note = c.lignes.isEmpty ? nil : await SiriListe.noter(c)
            if note?.debranche == true { return completion(INCreateNoteIntentResponse(code: .failureRequiringAppLaunch, userActivity: nil)) }
            guard note != nil || !envoyes.isEmpty else { return completion(INCreateNoteIntentResponse(code: .failure, userActivity: nil)) }
            let nom = (envoyes + (note == nil ? [] : [c.titre])).joined(separator: ", ")
            let r = INCreateNoteIntentResponse(code: .success, userActivity: nil)
            r.createdNote = INNote(title: INSpeakableString(spokenPhrase: nom.isEmpty ? dit : nom), contents: [INTextNoteContent(text: c.detail)],
                                   groupName: self.liste(c.lignes.first?["genre"] as? String ?? "tache").title, createdDateComponents: nil, modifiedDateComponents: nil, identifier: nil)
            WidgetCenter.shared.reloadAllTimelines()
            completion(r)
        }
    }

    func handle(intent: INAddTasksIntent, completion: @escaping (INAddTasksIntentResponse) -> Void) {
        guard Partage.branche else { return completion(INAddTasksIntentResponse(code: .failureRequiringAppLaunch, userActivity: nil)) }
        // les gestes partent, et ce qui est dit avec eux se note aussi (28 déc. : « un câlin à Papa et du lait » oubliait le lait)
        let proches = Proche.tous(Cerveau.contexte), dits = (intent.taskTitles ?? []).map { GesteDit.separer($0.spokenPhrase, proches) }
        let gestes = dits.flatMap(\.gestes), titres = dits.map(\.reste).filter { !$0.isEmpty }
        let quand = self.quand(intent)
        let g = titres.isEmpty ? "geste" : genre(intent.targetTaskList, titres.map { INSpeakableString(spokenPhrase: $0) }, quand)
        Task {
            let faits = await self.envoyer(gestes).map { self.tache($0, nil, fait: true) }
            if titres.isEmpty {
                let r = INAddTasksIntentResponse(code: faits.isEmpty ? .failure : .success, userActivity: nil)
                r.addedTasks = faits
                r.modifiedTaskList = self.liste("geste", faits)
                WidgetCenter.shared.reloadAllTimelines()
                return completion(r)
            }
            let c = self.aNoter(g, titres, quand, sonne: await RappelTache.autorise())
            let note = await SiriListe.noter(c)
            // le serveur ne connaît plus ce téléphone : Siri ouvre l'appli au lieu de dire « c'est noté »
            if note?.debranche == true { return completion(INAddTasksIntentResponse(code: .failureRequiringAppLaunch, userActivity: nil)) }
            guard let r = note else {
                let r = INAddTasksIntentResponse(code: faits.isEmpty ? .failure : .success, userActivity: nil)
                r.addedTasks = faits
                return completion(r)
            }
            // un repas, un rendez-vous, une tâche datée : Siri redit aussi le jour (« Carbonara, demain soir »), pour qu'une erreur s'entende
            let dates = self.avecLeJour(g, titres, quand, sansHeure: self.peutEtreSeptHeures(intent))
            let taches = faits + (dates.isEmpty ? r.ajoutes + r.deja : dates).map {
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

    // ───────── « Montre ma liste de courses dans Nidoo », « coche le lait », « supprime le lait de mes courses dans Nidoo » ─────────
    // (Elisa, 26 déc.) Lire, cocher et supprimer par la phrase libre de Siri. C'est le même cerveau qui retrouve de quoi on parle, et
    // Siri demande toujours avant de supprimer. (Les questions sur l'agenda et le menu passent par « Demander à Nidoo ».)

    private func tache(_ titre: String, _ id: String?, fait: Bool = false) -> INTask {
        INTask(title: INSpeakableString(spokenPhrase: titre), status: fait ? .completed : .notCompleted, taskType: .completable, spatialEventTrigger: nil,
               temporalEventTrigger: nil, createdDateComponents: nil, modifiedDateComponents: nil, identifier: id)
    }

    /// « Lait » → la ligne de la liste ; son identifiant dit aussi où elle est (« course|… »). « Le lait et les œufs » : Siri n'en fait
    /// qu'une chose, qui porte les deux identifiants (essayé le 28 déc. : seul le lait partait). nil : introuvable, ou pas de réseau.
    private func retrouver(_ verbe: String, _ titre: String, _ liste: INTaskList?) async -> INTask? {
        let ou = liste.map { genre($0) == "course" ? " de la liste de courses" : genre($0) == "tache" ? " des tâches" : "" } ?? ""
        guard let etat = await SiriListe.etat(), let c = Cerveau.lire("auto", "\(verbe) \(titre)\(ou)", contexte: Cerveau.contexte(avec: etat), peut: true, frais: "oui", traduit: true),
              !c.changements.isEmpty else { return nil }
        let l = c.changements.compactMap { x -> String? in
            guard let id = x["id"] as? String, let sorte = x["sorte"] as? String, sorte == "course" || sorte == "tache" else { return nil }
            return "\(sorte)|\(id)"
        }
        guard l.count == c.changements.count else { return nil }
        return tache(c.changements.compactMap { $0["titre"] as? String }.joined(separator: ", "), l.joined(separator: ","))
    }

    /// Rend ce qui est vraiment fait : si une chose sur trois est refusée, Siri n'en annonce que deux (28 déc.).
    private func changer(_ action: String, _ l: [INTask]) async -> [INTask] {
        let ids = { (t: INTask) -> [[String]] in (t.identifier ?? "").split(separator: ",").map { $0.split(separator: "|").map(String.init) }.filter { $0.count == 2 } }
        let c = l.flatMap { t in ids(t).map { x -> [String: Any] in ["action": action, "sorte": x[0], "id": x[1], "titre": t.title.spokenPhrase] } }
        guard !c.isEmpty, let r = await SiriListe.changer(c) else { return [] }
        WidgetCenter.shared.reloadAllTimelines()
        return l.filter { t in !ids(t).isEmpty && ids(t).allSatisfy { r.faits.contains($0[1].lowercased()) } }
    }

    /// Envoie les gestes ; rend le nom de ceux qui sont partis, avec ceux qui l'ont vraiment reçu.
    private func envoyer(_ gestes: [(geste: GesteDit, a: [Proche])]) async -> [String] {
        var l: [String] = []
        for (g, a) in gestes {
            let recus = await SiriListe.geste(g.cle, a)
            if !recus.isEmpty { l.append(Cerveau.dire(GesteDit.nom(g, recus, complet: recus.count == a.count))) }
        }
        return l
    }

    func handle(intent: INSearchForNotebookItemsIntent, completion: @escaping (INSearchForNotebookItemsIntentResponse) -> Void) {
        guard Partage.branche else { return completion(INSearchForNotebookItemsIntentResponse(code: .failureRequiringAppLaunch, userActivity: nil)) }
        let nom = (intent.title?.spokenPhrase ?? intent.content ?? "").folding(options: [.diacriticInsensitive, .caseInsensitive], locale: Locale(identifier: "fr_FR"))
        Task {
            guard let etat = await SiriListe.etat() else { return completion(INSearchForNotebookItemsIntentResponse(code: .failure, userActivity: nil)) }
            // « coche le lait dans ma liste de courses » : Siri n'en fait qu'une recherche ; il montre le lait, à cocher. Ce qui n'y est
            // pas : rien, et Siri le dit (28 déc. : il montrait toute la liste)
            let mots = Dit.cherche(intent.content ?? "")
            let siennes = { (l: [[String: Any]]) -> [[String: Any]] in l.filter { Dit.porte($0["titre"] as? String ?? "", mots) } }
            let lignes = { (k: String) -> [INTask] in siennes(etat[k] as? [[String: Any]] ?? []).prefix(40).map { self.tache($0["titre"] as? String ?? "", "\(k == "courses" ? "course" : "tache")|\($0["id"] as? String ?? "")") } }
            let aFaire = ["tache", "faire", "task", "to do", "to-do", "tarea", "tarefa", "compit", "aufgabe"].contains { nom.contains($0) }, courses = ["course", "achat", "grocer", "shopping", "compra", "spesa", "einkauf"].contains { nom.contains($0) }
            let r = INSearchForNotebookItemsIntentResponse(code: .success, userActivity: nil)
            r.taskLists = (courses || !aFaire ? [self.liste("course", lignes("courses"))] : []) + (aFaire || !courses ? [self.liste("tache", lignes("taches"))] : [])
            r.sortType = .asIs
            completion(r)
        }
    }

    func resolveTargetTask(for intent: INSetTaskAttributeIntent, with completion: @escaping (INTaskResolutionResult) -> Void) {
        guard let t = intent.targetTask else { return completion(.needsValue()) }
        if t.identifier?.contains("|") == true { return completion(.success(with: t)) }
        Task { completion(await self.retrouver("coche", t.title.spokenPhrase, nil).map { .success(with: $0) } ?? .unsupported()) }
    }

    func handle(intent: INSetTaskAttributeIntent, completion: @escaping (INSetTaskAttributeIntentResponse) -> Void) {
        // (« décoche », « rappelle-le-moi demain » : dans l'appli)
        guard let t = intent.targetTask, intent.status == .completed else { return completion(INSetTaskAttributeIntentResponse(code: .failureRequiringAppLaunch, userActivity: nil)) }
        Task {
            let ok = !(await self.changer("cocher", [t])).isEmpty
            let r = INSetTaskAttributeIntentResponse(code: ok ? .success : .failure, userActivity: nil)
            r.modifiedTask = ok ? self.tache(t.title.spokenPhrase, t.identifier, fait: true) : nil
            completion(r)
        }
    }

    func resolveTasks(for intent: INDeleteTasksIntent, with completion: @escaping ([INDeleteTasksTaskResolutionResult]) -> Void) {
        guard intent.all != true, let l = intent.tasks, !l.isEmpty else { return completion([INDeleteTasksTaskResolutionResult(taskResolutionResult: .needsValue())]) }
        Task {
            var r: [INDeleteTasksTaskResolutionResult] = []
            for t in l {
                // déjà retrouvée : la personne vient de dire oui
                if t.identifier?.contains("|") == true { r.append(INDeleteTasksTaskResolutionResult(taskResolutionResult: .success(with: t))); continue }
                let x = await self.retrouver("supprime", t.title.spokenPhrase, intent.taskList)
                r.append(INDeleteTasksTaskResolutionResult(taskResolutionResult: x.map { .confirmationRequired(with: $0) } ?? .unsupported()))
            }
            completion(r)
        }
    }

    func handle(intent: INDeleteTasksIntent, completion: @escaping (INDeleteTasksIntentResponse) -> Void) {
        guard let l = intent.tasks, intent.all != true else { return completion(INDeleteTasksIntentResponse(code: .failure, userActivity: nil)) }
        Task {
            let faits = await self.changer("supprimer", l)
            let r = INDeleteTasksIntentResponse(code: faits.isEmpty ? .failure : .success, userActivity: nil)
            r.deletedTasks = faits.isEmpty ? nil : faits
            completion(r)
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
        if l.famille, !l.proches.isEmpty { return completion([.success(with: personne(Proche(id: Self.famille, nom: Cerveau.dire("Toute la famille"))))]) }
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
                // (ceux qui ne l'ont pas reçu l'auront à l'ouverture de l'appli : SiriListe.geste)
                let recus = await SiriListe.geste(g.cle, a)
                WidgetCenter.shared.reloadAllTimelines()
                return fini(recus.isEmpty ? .failure : .success)
            }
            let mot = dit.prefix(1).uppercased() + dit.dropFirst()
            // à toute la famille : dans le fil. À une seule personne : c'est entre eux, jamais dans le fil ; l'appli l'envoie en s'ouvrant.
            if famille {
                let r = await SiriListe.noter([["genre": "mot", "titre": mot]])
                return fini(r == nil ? .failure : r!.debranche ? .failureRequiringAppLaunch : .success)
            }
            fini(SiriListe.petitMot(mot, a) ? .failureRequiringAppLaunch : .failure)
        }
    }
}

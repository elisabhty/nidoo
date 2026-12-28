import AppIntents
import Intents
import SwiftUI
import UIKit
import WidgetKit

// « Dis Siri, ajoute une mangue dans Nidoo », « ajoute un rendez-vous dans Nidoo »… : les phrases que l'iPhone connaît dès
// l'installation, sans rien régler (App Shortcuts). Apple y exige le nom de l'appli, dix raccourcis au plus, et dans la phrase
// seulement des mots connus d'avance : pour le reste Siri demande (« Quel rendez-vous ? »), et la réponse est libre. Elle est
// lue par le cerveau de l'appli (Partage/Cerveau.swift) ; ce qui manque se redemande (« C'est quand ? »).

/// La petite carte que Siri montre : ce qui vient d'être noté.
@available(iOS 16.0, *)
struct CarteSiri: View {
    var emoji: String
    var titre: String
    var detail: String

    var body: some View {
        HStack(spacing: 14) {
            Text(emoji).font(.system(size: 34)).frame(width: 56, height: 56).background(Color(red: 0.93, green: 0.90, blue: 0.99), in: Circle())
            VStack(alignment: .leading, spacing: 3) {
                Text(titre).font(.headline).lineLimit(2)
                if !detail.isEmpty { Text(detail).font(.subheadline).foregroundStyle(.secondary).lineLimit(3) }
            }
            Spacer(minLength: 0)
        }
        .padding(16)
    }
}

@available(iOS 16.0, *)
extension CarteSiri {
    init(_ c: Compris) { self.init(emoji: c.emoji, titre: c.titre, detail: c.detail) }
    init(courses l: [[String: Any]]) { self.init(emoji: "🛒", titre: Cerveau.dire(l.compactMap { $0["titre"] as? String }.joined(separator: ", ")), detail: Cerveau.dire("Dans les courses")) }
}

/// « Supprimer « Dentiste », mardi à 14 h ? » : la question à laquelle on répond oui ou non ; elle échoue sur non. Le bouton de la carte :
/// « Continuer », ou « Ajouter » quand Siri propose quelque chose en plus.
@available(iOS 16.0, *)
typealias Confirmer = (IntentDialog, ConfirmationActionName) async throws -> Void

@available(iOS 16.0, *)
extension IntentDialog {
    /// Une phrase écrite ici en français, dite dans la langue de Siri. (Ce que rend le cerveau y est déjà.)
    static func dit(_ t: String) -> IntentDialog { IntentDialog(stringLiteral: Cerveau.dire(t)) }
}

@available(iOS 16.0, *)
enum SiriReponse {
    /// Comprendre ce qui est dit : une chose à noter, mais aussi une question (« qu'est-ce qu'on a demain ? ») ou une correction
    /// (« supprime le dentiste »). Pour ces deux-là, l'iPhone relit d'abord la maison sur le serveur, puis redemande au cerveau.
    static func comprendre(_ genre: String, _ texte: String, quand: String? = nil, heure: String? = nil, combien: String? = nil, demander: Bool = false, dialogue: Bool = true) async throws -> Compris {
        // « un câlin à Papa et du lait » (28 déc.) : le câlin à part, le reste se lit comme d'habitude (il finissait dans les courses)
        let s = GesteDit.separer(texte, ["auto", "course", "tache"].contains(genre) ? Proche.tous(Cerveau.contexte) : [])
        if !s.gestes.isEmpty {
            guard Partage.branche else { return Compris(emoji: "🏡", titre: "Nidoo", dit: maison, reponse: true) }
            var c = s.reste.isEmpty ? Compris(emoji: "🤗") : try await comprendre(genre, s.reste, quand: quand, heure: heure, combien: combien, demander: demander, dialogue: dialogue)
            if s.reste.isEmpty { c.titre = s.gestes.map { Cerveau.dire(GesteDit.nom($0.geste, $0.a)) }.joined(separator: ", ") }
            c.gestes = s.gestes
            return c
        }
        let sonne = await RappelTache.autorise()
        guard let c = Cerveau.lire(genre, texte, quand: quand, heure: heure, combien: combien, demander: demander, peut: true, sonne: sonne, dialogue: dialogue) else { throw Panne.cerveau }
        if !c.besoin {
            // Siri va proposer des courses : la liste d'abord relue, pour ne pas proposer ce que quelqu'un vient d'y mettre
            guard c.suite != nil, c.manque == nil, let etat = await SiriListe.etat() else { return c }
            return Cerveau.lire(genre, texte, quand: quand, heure: heure, combien: combien, demander: demander, contexte: Cerveau.contexte(avec: etat), peut: true, sonne: sonne, dialogue: dialogue) ?? c
        }
        guard Partage.branche else { return Compris(emoji: "🏡", titre: "Nidoo", dit: maison, reponse: true) }
        if c.prive, await verrouille { return Compris(emoji: "🔒", titre: Cerveau.dire("iPhone verrouillé"), dit: Cerveau.dire("Déverrouille ton iPhone, puis redemande-le-moi."), reponse: true) }
        var contexte = Cerveau.contexte, frais = "non"
        switch await SiriListe.relire(c.plus) {
        case let .oui(etat, plus): (contexte, frais) = (Cerveau.contexte(avec: etat, plus: plus), "oui")
        case .rien: break
        case .debranche:
            // retiré de la maison (28 déc.) : rien de ce que l'iPhone savait encore ne se dit
            return Compris(emoji: "🏡", titre: "Nidoo", dit: Cerveau.dire("Cet iPhone n’est plus relié à ta maison. Ouvre Nidoo pour la retrouver."), reponse: true)
        }
        guard let r = Cerveau.lire(genre, texte, quand: quand, heure: heure, combien: combien, demander: demander, contexte: contexte, peut: true, sonne: sonne, frais: frais, dialogue: dialogue) else { throw Panne.cerveau }
        return r
    }

    /// Ce qui manque se demande tout de suite, une chose à la fois : « C'est quand ? », « C'est lequel ? » (28 déc. : il fallait tout
    /// redire). `question` : la réponse libre à ce que Siri demande ; elle échoue sur le silence, et rien n'est écrit.
    static func completer(_ genre: String, _ texte: String, quand: String? = nil, demander: Bool = false, _ question: (IntentDialog) async throws -> String) async throws -> Compris {
        var dit = texte, quand = quand, heure: String?, combien: String?
        var c = try await comprendre(genre, dit, quand: quand, demander: demander)
        for _ in 0 ..< 4 {
            guard let manque = c.manque else { break }
            let r = try await question(IntentDialog(stringLiteral: c.question))
            switch manque {
            case "quand": quand = r
            case "heure": heure = r
            case "combien": combien = r
            default:
                // (« un rendez-vous demain à 7 h » → « Quel rendez-vous ? » → « Le dentiste » : demain à 7 h est gardé)
                if let garde = c.garde { quand = garde }
                dit = r
            }
            c = try await comprendre(genre, dit, quand: quand, heure: heure, combien: combien, demander: demander)
        }
        return c
    }

    @MainActor private static var verrouille: Bool { !UIApplication.shared.isProtectedDataAvailable }

    /// Va jusqu'au bout (tout y est) : répond, change après un oui si ça supprime, ou écrit. Ce que Siri dit, et la version courte sous la carte.
    /// `fait` : faux si rien n'a changé (on a répondu non, pas de réseau) ; la carte le dit aussi.
    /// `attend` : gardé dans l'iPhone, la famille le verra plus tard ; la carte ne dit pas que c'est fait.
    static func finir(_ c: Compris, _ confirmer: Confirmer) async -> (tout: String, court: String, fait: Bool, attend: Bool) {
        if !c.gestes.isEmpty {
            let g = await envoyer(c.gestes)
            var reste = c
            reste.gestes = []
            guard !reste.lignes.isEmpty || !reste.changements.isEmpty || !reste.dit.isEmpty else { return (g.dit, "", g.partis, false) }
            let r = await finir(reste, confirmer)
            return ("\(g.dit) \(r.tout)", "", g.partis || r.fait, r.attend)
        }
        // deux choses dites ensemble : l'une, puis l'autre (« Enlever « Lait » ? » vient après « C'est noté : pain »)
        if let suivante = c.puis.first {
            var un = c
            un.puis = []
            let a = await finir(un, confirmer)
            var deux = suivante
            deux.ensuite = true
            // (la question dit d'abord ce qui est déjà fait)
            if let q = deux.confirmer { deux.confirmer = "\(a.tout) \(q)" }
            let b = await finir(deux, confirmer)
            return (deux.confirmer == nil ? "\(a.tout) \(b.tout)" : b.tout, "", a.fait || b.fait, a.attend || b.attend)
        }
        // un biberon, une couche : dans les nuits du bébé
        if !c.appels.isEmpty {
            for a in c.appels {
                let args = a.args.mapValues { ($0 as? String) == "UUID" ? UUID().uuidString.lowercased() : $0 }
                guard await SiriListe.appeler(a.fonction, args) != nil else { return (Cerveau.dire("Je n’ai pas réussi, rien n’a changé. Réessaie dans un instant."), "", false, false) }
            }
            rafraichir()
            return (c.dit, c.court, true, false)
        }
        if !c.changements.isEmpty {
            if let question = c.confirmer {
                do { try await confirmer(IntentDialog(stringLiteral: question), .continue) } catch { return (Cerveau.dire(c.ensuite ? "D’accord, je n’y touche pas." : "D’accord, je n’ai rien changé."), "", false, false) }
            }
            guard let r = await SiriListe.changer(c.changements) else { return (Cerveau.dire("Je n’ai pas réussi, rien n’a changé. Réessaie dans un instant."), "", false, false) }
            rafraichir()
            if r.faits.isEmpty { return (Cerveau.dire("Je n’ai pas pu le faire. Regarde dans Nidoo."), "", false, false) }
            return (r.refus == 0 ? c.dit : Cerveau.dire("C’est fait, sauf \(r.refus). Regarde dans Nidoo."), "", true, false)
        }
        // une réponse, ou déjà dans l'agenda : rien à écrire, la phrase le dit
        guard !c.lignes.isEmpty else { return c.dit.isEmpty ? (Cerveau.dire("Je n’ai pas compris. Rien n’a changé."), "", false, false) : (c.dit, c.court, true, false) }
        // une allergie de la maison dans ce plat : un oui d'abord (Elisa, 27 déc.)
        if let question = c.confirmer {
            do { try await confirmer(IntentDialog(stringLiteral: question), .continue) } catch { return (Cerveau.dire("D’accord, je ne l’ai pas mis au menu."), "", false, false) }
        }
        guard let r = await SiriListe.noter(c) else { return (pasGarde, "", false, false) }
        if r.debranche { return (Cerveau.dire(SiriListe.debranche), "", false, false) }
        rafraichir()
        // tout ce qui y était déjà se dit, pas seulement le premier (28 déc.)
        let deja = r.deja.isEmpty ? "" : Cerveau.dire("\(r.deja.map { $0.components(separatedBy: " · ")[0] }.joined(separator: ", ")) : c’est déjà noté.")
        if r.ajoutes.isEmpty, !deja.isEmpty { return (deja, Cerveau.dire("C’est déjà noté."), true, false) }
        let plusTard = Cerveau.dire(SiriListe.plusTard)
        if let s = c.suite {
            // c'est écrit ; une seule proposition après (les courses du plat). Un non, ou le silence : rien d'autre ne change.
            do { try await confirmer(IntentDialog(stringLiteral: "\(c.dit) \(s.question)"), .add) } catch { return (Cerveau.dire("D’accord."), Cerveau.dire("D’accord."), true, r.attend) }
            guard let fait = await SiriListe.noter(s.lignes), !fait.debranche else { return ("\(c.dit) \(Cerveau.dire("Par contre, je n’ai pas pu ajouter le reste."))", "", true, r.attend) }
            rafraichir()
            return ("\(s.dit)\(fait.attend ? " \(plusTard)" : "")", s.dit, true, fait.attend)
        }
        let dit = [c.dit, deja].filter { !$0.isEmpty }.joined(separator: " ")
        return r.attend ? ("\(dit) \(plusTard)", "\(c.court) \(plusTard)", true, true) : (dit, deja.isEmpty ? c.court : "\(c.court) \(deja)", true, false)
    }

    /// « Câlin envoyé à Papa. » ; ceux qui ne l'ont pas reçu sont dits, et l'auront à l'ouverture de l'appli (SiriListe.geste).
    static func envoyer(_ l: [(geste: GesteDit, a: [Proche])]) async -> (dit: String, partis: Bool) {
        var dits: [String] = [], partis = false
        for (g, a) in l {
            let recus = await SiriListe.geste(g.cle, a), reste = a.filter { !recus.contains($0) }
            guard !recus.isEmpty else { dits.append(Cerveau.dire("Je n’ai pas pu l’envoyer. Réessaie dans un instant.")); continue }
            partis = true
            dits.append(Cerveau.dire("\(GesteDit.noms[g.cle] ?? "Câlin") envoyé à \(GesteDit.qui(g, recus, complet: reste.isEmpty))."))
            if !reste.isEmpty { dits.append(Cerveau.dire("Pour \(reste.map(\.nom).joined(separator: " et ")), il partira quand tu ouvriras Nidoo.")) }
        }
        if partis { rafraichir() }
        return (dits.joined(separator: " "), partis)
    }

    static func terminer(_ c: Compris, _ confirmer: Confirmer) async -> (dialogue: IntentDialog, carte: CarteSiri) {
        let r = await finir(c, confirmer)
        // (la carte ne dit « c'est fait » que si c'est fait)
        let detail = !r.fait ? Cerveau.dire("Rien n’a changé") : r.attend ? [c.detail, Cerveau.dire("En attente : ouvre Nidoo.")].filter { !$0.isEmpty }.joined(separator: " · ") : c.detail
        return (dire(r.tout, r.court), CarteSiri(emoji: c.emoji, titre: c.titre, detail: detail))
    }

    /// Des courses, puis « Et avec ça ? » jusqu'à « non » ou au silence. (Elisa, 26 déc. : « du fromage râpé », dit juste après
    /// l'avocat, était parti sur Google. Tant que la question est posée, la réponse vient à Nidoo.) Chaque article est écrit tout
    /// de suite : s'arrêter en route ne perd rien.
    /// `idee` : ce qu'on reprend d'habitude ces jours-ci, proposé une fois avec la première question (« Lait, comme d'habitude ? »).
    static func panier(_ premiers: [[String: Any]], idee: (question: String, lignes: [[String: Any]], dit: String)? = nil, demander: (IntentDialog) async throws -> String, confirmer: Confirmer) async -> IntentDialog {
        guard !premiers.isEmpty else { return .dit("Je n’ai pas compris quoi ajouter.") }
        guard let r = await SiriListe.noter(premiers) else { return IntentDialog(stringLiteral: pasGarde) }
        rafraichir()
        var fait = SiriListe.phrase(r)
        for tour in 0 ..< 15 {
            // pas de réponse (silence, ou Siri ne peut pas demander) : la dernière chose notée, sans rien perdre
            let propose = tour == 0 ? idee : nil
            guard var dit = try? await demander(IntentDialog(stringLiteral: "\(fait) \(Cerveau.dire("Et avec ça ?"))\(propose.map { " \($0.question)" } ?? "")")) else { return IntentDialog(stringLiteral: fait) }
            if let propose, let reste = Dit.oui(dit) {
                guard await SiriListe.noter(propose.lignes) != nil else { return sansMaison }
                fait = propose.dit
                rafraichir()
                // « oui, et du beurre »
                if reste.isEmpty { continue }
                dit = reste
            }
            if Dit.fini(dit) { return .dit("C’est tout bon.") }
            // autre chose que des courses (« dentiste demain à 14 h », « enlève le lait », « il reste quoi ? ») va à sa place ; ce qui
            // manque d'une information ne s'écrit pas
            if let c = try? await comprendre("course", dit, dialogue: false), c.manque == nil, c.reponse || !c.changements.isEmpty || !c.gestes.isEmpty || !c.puis.isEmpty || c.lignes.contains(where: { $0["genre"] as? String != "course" }) {
                fait = await finir(c, confirmer).tout
            } else {
                let l = articles(dit)
                guard !l.isEmpty else { fait = Cerveau.dire("Je n’ai pas compris."); continue }
                guard let s = await SiriListe.noter(l) else { fait = pasGarde; continue }
                fait = SiriListe.phrase(s)
                rafraichir()
            }
        }
        return IntentDialog(stringLiteral: fait)
    }

    /// Les articles dits, lus par le cerveau de l'appli ; sans lui, la lecture simple. (Une question n'en est pas un.)
    static func articles(_ dit: String) -> [[String: Any]] {
        guard let c = Cerveau.lire("course", dit, peut: true) else { return simples(dit) }
        // (« euh, attends » : le cerveau n'y voit pas d'article, il n'y en a pas)
        return c.besoin ? [] : c.lignes.filter { $0["genre"] as? String == "course" }
    }
    static func simples(_ dit: String) -> [[String: Any]] { Dit.articles(dit).map { ["genre": "course", "titre": $0] } }

    private static var maison: String { Cerveau.dire("Ouvre d’abord Nidoo une fois, et entre dans ta maison.") }
    /// Ni le serveur ni l'iPhone n'ont pu le garder ; si la maison manque, c'est elle qu'il faut ouvrir (28 déc. : on disait toujours « rejoins ta maison »).
    private static var pasGarde: String { Partage.branche && Partage.texte("famille") != nil ? Cerveau.dire("Je n’ai pas réussi à le garder. Déverrouille ton iPhone, puis redis-le-moi.") : maison }
    static var sansMaison: IntentDialog { IntentDialog(stringLiteral: maison) }

    static func rafraichir() {
        Partage.reglages.removeObject(forKey: "etat_le")
        WidgetCenter.shared.reloadAllTimelines()
    }

    /// Sans écran, Siri dit tout ; avec la carte sous les yeux, il ne la relit pas.
    private static func dire(_ tout: String, _ court: String) -> IntentDialog {
        court.isEmpty ? IntentDialog(stringLiteral: tout) : IntentDialog(full: LocalizedStringResource(stringLiteral: tout), supporting: LocalizedStringResource(stringLiteral: court))
    }

    /// Ce qu'on redemande là où une seule réponse remplace tout : le jour seul ne suffirait pas.
    static func encore(_ c: Compris) -> IntentDialog {
        IntentDialog(stringLiteral: c.manque == "quand" || c.manque == "heure" ? Cerveau.dire("Redis-le en entier, avec le jour et l’heure.") : c.question)
    }

    enum Panne: Error, CustomLocalizedStringResourceConvertible {
        case cerveau
        var localizedStringResource: LocalizedStringResource { "Je n’y arrive pas sur cet iPhone. Ajoute-le dans Nidoo." }
    }
}

// ───────── Les courses ─────────

/// « Dis Siri, courses Nidoo » → « Qu'est-ce qu'il faut acheter ? » → « Une mangue et du lait » ; ou « ajoute une mangue dans
/// Nidoo », l'article dans la phrase. (Un seul raccourci pour les deux : la place libérée sert à « Demande à Nidoo ».)
@available(iOS 16.0, *)
struct AjouterAuxCourses: AppIntent {
    static var title: LocalizedStringResource = "Ajouter aux courses"
    static var description = IntentDescription("Ajoute ce que tu dis à la liste de courses de la maison, sans ouvrir Nidoo.")
    static var openAppWhenRun = false

    @Parameter(title: "Articles", description: "Un ou plusieurs articles : « une mangue et du lait »", requestValueDialog: "Qu’est-ce qu’il faut acheter ?")
    var articles: String?
    @Parameter(title: "Article courant")
    var article: ArticleCourant?
    @Parameter(title: "Et avec ça")
    var suite: String?

    // (depuis iOS 18, Siri ne pose une question que pour ce qui est dans ce résumé ; essayé sur iOS 26.2 le 28 déc. : « C'est lequel ? »
    // ne s'affichait pas, et la demande s'arrêtait sans un mot. Donc tout ce qui se demande y est, dans chaque raccourci.)
    static var parameterSummary: some ParameterSummary { Summary("Ajouter \(\.$articles) aux courses") { \.$suite } }

    func perform() async throws -> some IntentResult & ProvidesDialog & ShowsSnippetView {
        let confirmer: Confirmer = { try await requestConfirmation(result: .result(dialog: $0), confirmationActionName: $1) }
        let demander: (IntentDialog) async throws -> String = { try await $suite.requestValue($0) }
        if articles == nil, let article {
            let l = SiriReponse.articles(article.id), idee = try? await SiriReponse.comprendre("course", article.id).suite
            return .result(dialog: await SiriReponse.panier(l, idee: idee, demander: demander, confirmer: confirmer), view: CarteSiri(courses: l))
        }
        guard let dit = articles else { throw $articles.needsValueError(.dit("Qu’est-ce qu’il faut acheter ?")) }
        // sans le cerveau, la lecture simple des courses suffit
        guard let lu = try? await SiriReponse.comprendre("course", dit) else {
            let l = SiriReponse.simples(dit)
            return .result(dialog: await SiriReponse.panier(l, demander: demander, confirmer: confirmer), view: CarteSiri(courses: l))
        }
        let c = lu.manque == nil ? lu : try await SiriReponse.completer("course", dit) { try await $suite.requestValue($0) }
        if c.manque != nil { throw $articles.needsValueError(SiriReponse.encore(c)) }
        let courses = c.lignes.filter { $0["genre"] as? String == "course" }
        // des courses seulement : Siri dit lesquelles y étaient déjà, et demande la suite ; le reste (« un rendez-vous… », « enlève le
        // lait ») va à sa place
        if courses.isEmpty || courses.count < c.lignes.count || !c.gestes.isEmpty || !c.puis.isEmpty {
            let fin = await SiriReponse.terminer(c, confirmer)
            return .result(dialog: fin.dialogue, view: fin.carte)
        }
        return .result(dialog: await SiriReponse.panier(courses, idee: c.suite, demander: demander, confirmer: confirmer), view: CarteSiri(c))
    }
}

/// « Ajoute une mangue dans Nidoo » : gardé pour ceux qui l'ont mis dans l'app Raccourcis ; la phrase passe par AjouterAuxCourses.
@available(iOS 16.0, *)
struct AjouterUnArticle: AppIntent {
    static var title: LocalizedStringResource = "Ajouter un article"
    static var description = IntentDescription("Ajoute un article courant à la liste de courses de la maison, sans ouvrir Nidoo.")
    static var openAppWhenRun = false

    @Parameter(title: "Article", requestValueDialog: "Quel article ?")
    var article: ArticleCourant
    @Parameter(title: "Et avec ça")
    var suite: String?

    static var parameterSummary: some ParameterSummary { Summary("Ajouter \(\.$article) aux courses") { \.$suite } }

    func perform() async throws -> some IntentResult & ProvidesDialog {
        .result(dialog: await SiriReponse.panier(SiriReponse.articles(article.id), demander: { try await $suite.requestValue($0) }, confirmer: { try await requestConfirmation(result: .result(dialog: $0), confirmationActionName: $1) }))
    }
}

// ───────── Demander ─────────

/// Ce qu'on demande tous les jours, tel qu'on le dit : la phrase entière tient dans « … dans Nidoo ».
@available(iOS 16.0, *)
struct QuestionCourante: AppEntity {
    static var typeDisplayRepresentation: TypeDisplayRepresentation = "Question"
    static var defaultQuery = QuestionsCourantes()

    /// « qu’est-ce qu’on a demain »
    var id: String

    var displayRepresentation: DisplayRepresentation { DisplayRepresentation(title: "\(id)") }

    static var tous: [String] { let l = Langue.liste("#questions"); return l.isEmpty ? enFrancais + garde : l }
    /// « Chez qui dort Tom ce soir » (28 déc.) : les enfants de la maison, que l'appli donne à Siri.
    private static var garde: [String] {
        struct Contexte: Decodable { var enfants: [String]? }
        let l = (try? JSONDecoder().decode(Contexte.self, from: Data(Cerveau.contexte.utf8)))?.enfants ?? []
        return l.prefix(4).map { "chez qui dort \($0) ce soir" }
    }
    private static let enFrancais: [String] = """
    qu’est-ce qu’on a aujourd’hui, qu’est-ce qu’on a demain, qu’est-ce qu’on a ce week-end, qu’est-ce qu’on a cette semaine, qu’est-ce qu’il y a demain, \
    qu’est-ce que j’ai aujourd’hui, qu’est-ce que j’ai demain, qu’est-ce qu’on fait ce week-end, c’est quoi le programme de demain, c’est quand mon prochain rendez-vous, \
    qu’est-ce qu’on mange, qu’est-ce qu’on mange ce soir, on mange quoi ce soir, qu’est-ce qu’on mange demain, c’est quoi le menu de la semaine, \
    qu’est-ce qu’il reste à acheter, qu’est-ce qu’il faut acheter, qu’est-ce qu’il y a sur la liste de courses, \
    qu’est-ce que je dois faire aujourd’hui, qu’est-ce qu’il reste à faire, quelles sont mes tâches, quelles sont mes tâches en retard, \
    qui veille cette nuit, c’est quand mon tour, c’est quand le prochain changement de maison, combien on a dépensé ce mois-ci, quels restos on a notés
    """.components(separatedBy: ",").map { $0.trimmingCharacters(in: .whitespacesAndNewlines) }

    /// « Supprime un rendez-vous dans Nidoo » → « Lequel ? » → « Le dentiste » : le verbe est rendu à la réponse.
    /// (Dans une autre langue : « move an appointment=move=Which appointment, and to when? », scripts/langues-swift.mjs.)
    static var gestes: [(dit: String, verbe: String, demande: String)] {
        let l = Langue.liste("#gestes").map { $0.components(separatedBy: "=") }.filter { $0.count == 3 }
        return l.isEmpty ? gestesFrancais : l.map { ($0[0], $0[1], $0[2]) }
    }
    private static let gestesFrancais: [(dit: String, verbe: String, demande: String)] = [
        ("supprime quelque chose", "supprime", "Qu’est-ce que je supprime ?"), ("supprime un rendez-vous", "supprime", "Quel rendez-vous ?"), ("annule un rendez-vous", "annule", "Quel rendez-vous ?"),
        ("déplace un rendez-vous", "déplace", "Quel rendez-vous, et pour quand ?"), ("coche quelque chose", "coche", "Qu’est-ce qui est fait ?"), ("coche une tâche", "coche", "Quelle tâche ?"),
    ]
}

@available(iOS 16.0, *)
struct QuestionsCourantes: EntityStringQuery {
    func entities(for identifiers: [String]) async throws -> [QuestionCourante] { identifiers.map { QuestionCourante(id: $0) } }

    func entities(matching string: String) async throws -> [QuestionCourante] {
        let t = string.trimmingCharacters(in: .whitespacesAndNewlines)
        let vus = QuestionCourante.tous.filter { $0.localizedStandardContains(t) }
        return (vus.isEmpty && !t.isEmpty ? [t] : vus).map { QuestionCourante(id: $0) }
    }

    func suggestedEntities() async throws -> [QuestionCourante] { (QuestionCourante.tous + QuestionCourante.gestes.map(\.dit)).map { QuestionCourante(id: $0) } }
}

/// « Dis Siri, qu'est-ce qu'on a demain dans Nidoo », ou « demande à Nidoo » → « Je t'écoute » → « C'est quand le dentiste ? »,
/// « supprime le dentiste », « j'ai acheté le lait ».
@available(iOS 16.0, *)
struct DemanderANidoo: AppIntent {
    static var title: LocalizedStringResource = "Demander à Nidoo"
    static var description = IntentDescription("Pose une question sur l’agenda, le menu, les courses ou les tâches. Nidoo peut aussi cocher, déplacer ou supprimer.")
    static var openAppWhenRun = false

    @Parameter(title: "Question", description: "« C’est quand le dentiste ? », « déplace le dentiste à jeudi »", requestValueDialog: "Je t’écoute.")
    var question: String?
    @Parameter(title: "Question courante")
    var courante: QuestionCourante?
    @Parameter(title: "Lequel")
    var quand: String?

    static var parameterSummary: some ParameterSummary { Summary("Demander \(\.$question) à Nidoo") { \.$quand } }

    func perform() async throws -> some IntentResult & ProvidesDialog & ShowsSnippetView {
        let geste = QuestionCourante.gestes.first { $0.dit == courante?.id }
        guard let demande = question ?? (geste == nil ? courante?.id : nil) else { throw $question.needsValueError(geste.map { IntentDialog(stringLiteral: $0.demande) } ?? .dit("Je t’écoute.")) }
        // « Le dentiste », répondu à « Quel rendez-vous ? » : « supprime le dentiste »
        let dit = geste.map { demande.lowercased().hasPrefix($0.verbe) ? demande : "\($0.verbe) \(demande)" } ?? demande
        // « C'est lequel ? », « À quelle heure ? » : la réponse seule suffit
        let c = try await SiriReponse.completer("auto", dit, quand: quand, demander: true) { try await $quand.requestValue($0) }
        if c.manque != nil { throw $question.needsValueError(SiriReponse.encore(c)) }
        let fin = await SiriReponse.terminer(c) { try await requestConfirmation(result: .result(dialog: $0), confirmationActionName: $1) }
        return .result(dialog: fin.dialogue, view: fin.carte)
    }
}

// ───────── Tout le reste ─────────

/// Où ranger une phrase qui ne le dit pas (« un casque »).
@available(iOS 16.0, *)
enum Ou: String, AppEnum {
    case course, evenement, tache, envie, repas, mot

    static var typeDisplayRepresentation: TypeDisplayRepresentation = "Endroit"
    static var caseDisplayRepresentations: [Ou: DisplayRepresentation] = [
        .course: "Les courses", .evenement: "L’agenda", .tache: "Les tâches", .envie: "La wishlist", .repas: "Le menu", .mot: "Le fil de la famille",
    ]
}

/// « Dis Siri, note dans Nidoo » → « Je t'écoute » → « Dentiste de Léa mardi à 15 heures » : la phrase dit elle-même où elle va.
@available(iOS 16.0, *)
struct NoterDansNidoo: AppIntent {
    static var title: LocalizedStringResource = "Noter dans Nidoo"
    static var description = IntentDescription("Dis ce que tu veux : une course, un rendez-vous, une tâche, une envie, un repas. Nidoo le range au bon endroit.")
    static var openAppWhenRun = false

    @Parameter(title: "Quoi", requestValueDialog: "Je t’écoute.")
    var quoi: String
    @Parameter(title: "Où")
    var ou: Ou?
    @Parameter(title: "Quand")
    var quand: String?
    @Parameter(title: "Heure")
    var heure: String?
    @Parameter(title: "Pour combien de personnes")
    var combien: String?

    static var parameterSummary: some ParameterSummary { Summary("Noter \(\.$quoi) dans Nidoo") { \.$ou; \.$quand; \.$heure; \.$combien } }

    func perform() async throws -> some IntentResult & ProvidesDialog & ShowsSnippetView {
        var c = try await SiriReponse.comprendre(ou?.rawValue ?? "auto", quoi, quand: quand, heure: heure, combien: combien, demander: true)
        if c.manque == "quoi", let garde = c.garde {
            let nom = try await $quoi.requestValue(IntentDialog(stringLiteral: c.question))
            c = try await SiriReponse.comprendre("evenement", nom, quand: quand ?? garde, heure: heure, combien: combien, demander: true)
        }
        let question = IntentDialog(stringLiteral: c.question)
        switch c.manque {
        case "genre": throw $ou.needsValueError(question)
        case "quand": throw $quand.needsValueError(question)
        case "combien": throw $combien.needsValueError(question)
        case "heure": throw $heure.needsValueError(question)
        case .some: throw $quoi.needsValueError(question)
        case nil:
            let fin = await SiriReponse.terminer(c) { try await requestConfirmation(result: .result(dialog: $0), confirmationActionName: $1) }
            return .result(dialog: fin.dialogue, view: fin.carte)
        }
    }
}

/// « Dis Siri, ajoute un rendez-vous dans Nidoo » → « Quel rendez-vous ? » → « Dentiste de Léa » → « C'est quand ? »…
@available(iOS 16.0, *)
struct AjouterUnRendezVous: AppIntent {
    static var title: LocalizedStringResource = "Ajouter à l’agenda"
    static var description = IntentDescription("Ajoute un rendez-vous, un événement ou un anniversaire à l’agenda de la famille.")
    static var openAppWhenRun = false

    @Parameter(title: "Quoi", description: "« Dentiste de Léa mardi à 15 heures », « l’anniversaire de Mamie le 3 mars »", requestValueDialog: "Quoi, et quand ?")
    var quoi: String?
    @Parameter(title: "Chez qui, ou où")
    var chez: RendezVousCourant?
    @Parameter(title: "Quand")
    var quand: String?
    @Parameter(title: "Heure")
    var heure: String?

    static var parameterSummary: some ParameterSummary { Summary("Ajouter \(\.$quoi) à l’agenda") { \.$quand; \.$heure } }

    func perform() async throws -> some IntentResult & ProvidesDialog & ShowsSnippetView {
        guard let dit = quoi ?? chez.map({ RendezVousCourant.phrase($0.id) }) else { throw $quoi.needsValueError(.dit("Quoi, et quand ?")) }
        var c = try await SiriReponse.comprendre("evenement", dit, quand: quand, heure: heure)
        // « un rendez-vous demain à 7 h » → « Quel rendez-vous ? » → « Le dentiste » : demain à 7 h est gardé (28 déc.)
        if c.manque == "quoi", let garde = c.garde {
            let nom = try await $quoi.requestValue(IntentDialog(stringLiteral: c.question))
            c = try await SiriReponse.comprendre("evenement", nom, quand: quand ?? garde, heure: heure)
        }
        let question = IntentDialog(stringLiteral: c.question)
        switch c.manque {
        case "quand": throw $quand.needsValueError(question)
        case "heure": throw $heure.needsValueError(question)
        case .some: throw $quoi.needsValueError(question)
        case nil:
            let fin = await SiriReponse.terminer(c) { try await requestConfirmation(result: .result(dialog: $0), confirmationActionName: $1) }
            return .result(dialog: fin.dialogue, view: fin.carte)
        }
    }
}

/// « Dis Siri, ajoute une tâche dans Nidoo ».
@available(iOS 16.0, *)
struct AjouterUneTache: AppIntent {
    static var title: LocalizedStringResource = "Ajouter une tâche"
    static var description = IntentDescription("Ajoute une chose à faire, pour la maison ou pour quelqu’un : « Léa doit vider le lave-vaisselle demain ».")
    static var openAppWhenRun = false

    @Parameter(title: "Quoi", requestValueDialog: "Qu’est-ce qu’il y a à faire ?")
    var quoi: String
    @Parameter(title: "Lequel")
    var suite: String?

    static var parameterSummary: some ParameterSummary { Summary("Ajouter \(\.$quoi) aux tâches") { \.$suite } }

    func perform() async throws -> some IntentResult & ProvidesDialog & ShowsSnippetView {
        let c = try await SiriReponse.completer("tache", quoi) { try await $suite.requestValue($0) }
        if c.manque != nil { throw $quoi.needsValueError(SiriReponse.encore(c)) }
        let fin = await SiriReponse.terminer(c) { try await requestConfirmation(result: .result(dialog: $0), confirmationActionName: $1) }
        return .result(dialog: fin.dialogue, view: fin.carte)
    }
}

/// « Dis Siri, ajoute à ma wishlist dans Nidoo ».
@available(iOS 16.0, *)
struct AjouterUneEnvie: AppIntent {
    static var title: LocalizedStringResource = "Ajouter à ma wishlist"
    static var description = IntentDescription("Ajoute une idée de cadeau à ta wishlist : « un casque pour Noël ».")
    static var openAppWhenRun = false

    @Parameter(title: "Quoi", requestValueDialog: "Qu’est-ce qui te ferait plaisir ?")
    var quoi: String

    static var parameterSummary: some ParameterSummary { Summary("Ajouter \(\.$quoi) à ma wishlist") }

    func perform() async throws -> some IntentResult & ProvidesDialog & ShowsSnippetView {
        let c = try await SiriReponse.comprendre("envie", quoi)
        if c.manque != nil { throw $quoi.needsValueError(SiriReponse.encore(c)) }
        let fin = await SiriReponse.terminer(c) { try await requestConfirmation(result: .result(dialog: $0), confirmationActionName: $1) }
        return .result(dialog: fin.dialogue, view: fin.carte)
    }
}

/// « Dis Siri, ajoute un resto dans Nidoo ».
@available(iOS 16.0, *)
struct AjouterUneSortie: AppIntent {
    static var title: LocalizedStringResource = "Ajouter un resto ou une sortie"
    static var description = IntentDescription("Garde une adresse à essayer en famille : « Chez Marcel à Lyon », « le musée des Confluences ».")
    static var openAppWhenRun = false

    @Parameter(title: "Quoi", requestValueDialog: "Quel resto, ou quelle sortie ?")
    var quoi: String

    static var parameterSummary: some ParameterSummary { Summary("Garder \(\.$quoi) dans nos envies") }

    func perform() async throws -> some IntentResult & ProvidesDialog & ShowsSnippetView {
        let c = try await SiriReponse.comprendre("lieu", quoi)
        if c.manque != nil { throw $quoi.needsValueError(SiriReponse.encore(c)) }
        let fin = await SiriReponse.terminer(c) { try await requestConfirmation(result: .result(dialog: $0), confirmationActionName: $1) }
        return .result(dialog: fin.dialogue, view: fin.carte)
    }
}

/// « Dis Siri, ajoute un repas dans Nidoo ».
@available(iOS 16.0, *)
struct AjouterUnRepas: AppIntent {
    static var title: LocalizedStringResource = "Ajouter un repas au menu"
    static var description = IntentDescription("Met un plat au menu de la semaine : « des lasagnes samedi soir ».")
    static var openAppWhenRun = false

    @Parameter(title: "Quoi", requestValueDialog: "Quel plat, et pour quand ?")
    var quoi: String
    /// (Elisa, 26 déc. : « demain soir » s'était perdu, et le plat était allé à ce soir.) Sans jour, on le demande.
    @Parameter(title: "Quand")
    var quand: String?
    /// (« Pourquoi tu poses pas pour combien de personnes ? », Elisa, 26 déc.) Sauf si c'est déjà dit.
    @Parameter(title: "Pour combien de personnes")
    var combien: String?

    static var parameterSummary: some ParameterSummary { Summary("Mettre \(\.$quoi) au menu") { \.$quand; \.$combien } }

    func perform() async throws -> some IntentResult & ProvidesDialog & ShowsSnippetView {
        let c = try await SiriReponse.comprendre("repas", quoi, quand: quand, combien: combien, demander: true)
        if c.manque == "quand" { throw $quand.needsValueError(IntentDialog(stringLiteral: c.question)) }
        if c.manque == "combien" { throw $combien.needsValueError(IntentDialog(stringLiteral: c.question)) }
        if c.manque != nil { throw $quoi.needsValueError(SiriReponse.encore(c)) }
        let fin = await SiriReponse.terminer(c) { try await requestConfirmation(result: .result(dialog: $0), confirmationActionName: $1) }
        return .result(dialog: fin.dialogue, view: fin.carte)
    }
}

/// « Dis Siri, écris à ma famille dans Nidoo ».
@available(iOS 16.0, *)
struct EcrireALaFamille: AppIntent {
    static var title: LocalizedStringResource = "Écrire à la famille"
    static var description = IntentDescription("Publie un mot dans le fil de la famille.")
    static var openAppWhenRun = false

    @Parameter(title: "Quoi", requestValueDialog: "Qu’est-ce que tu veux leur dire ?")
    var quoi: String

    static var parameterSummary: some ParameterSummary { Summary("Écrire \(\.$quoi) à la famille") }

    func perform() async throws -> some IntentResult & ProvidesDialog & ShowsSnippetView {
        let c = try await SiriReponse.comprendre("mot", quoi)
        if c.manque != nil { throw $quoi.needsValueError(SiriReponse.encore(c)) }
        let fin = await SiriReponse.terminer(c) { try await requestConfirmation(result: .result(dialog: $0), confirmationActionName: $1) }
        return .result(dialog: fin.dialogue, view: fin.carte)
    }
}

// ───────── Une attention ─────────

/// « Un câlin à Léa » : le geste et la personne ensemble (Apple n'accepte qu'un mot variable par phrase).
@available(iOS 16.0, *)
struct AttentionPour: AppEntity {
    static var typeDisplayRepresentation: TypeDisplayRepresentation = "Attention"
    static var defaultQuery = AttentionsPossibles()

    /// « calin:<id du proche> »
    var id: String
    var nom: String

    var displayRepresentation: DisplayRepresentation { DisplayRepresentation(title: "\(nom)") }

    static let gestes: [(cle: String, dit: String, fait: String, emoji: String)] = [
        ("calin", "un câlin à", "Câlin envoyé à", "🤗"), ("bisou", "un bisou à", "Bisou envoyé à", "😘"),
        ("coeur", "un cœur à", "Cœur envoyé à", "💜"), ("courage", "du courage à", "Courage envoyé à", "💪"),
    ]

    /// « un câlin à », « a hug to »
    static func dit(_ cle: String) -> String {
        let l = Langue.liste("#attentions"), i = gestes.firstIndex { $0.cle == cle } ?? 0
        return l.count == gestes.count ? l[i] : gestes[i].dit
    }

    /// Mes proches qui ont l'appli (Cerveau.contexte, donné par l'appli).
    static var toutes: [AttentionPour] {
        struct Contexte: Decodable { struct M: Decodable { var id: String; var nom: String; var compte: Bool? }; var moi: String; var membres: [M] }
        guard let c = try? JSONDecoder().decode(Contexte.self, from: Data(Cerveau.contexte.utf8)) else { return [] }
        return c.membres.filter { $0.id != c.moi && $0.compte == true }.prefix(25).flatMap { m in gestes.map { AttentionPour(id: "\($0.cle):\(m.id)", nom: "\(dit($0.cle)) \(m.nom)") } }
    }
}

@available(iOS 16.0, *)
struct AttentionsPossibles: EntityQuery {
    func entities(for identifiers: [String]) async throws -> [AttentionPour] { AttentionPour.toutes.filter { identifiers.contains($0.id) } }
    func suggestedEntities() async throws -> [AttentionPour] { AttentionPour.toutes }
}

/// « Dis Siri, envoie un câlin à Léa dans Nidoo ».
@available(iOS 16.0, *)
struct EnvoyerUneAttention: AppIntent {
    static var title: LocalizedStringResource = "Envoyer une attention"
    static var description = IntentDescription("Envoie un câlin, un bisou, un cœur ou du courage à un proche.")
    static var openAppWhenRun = false

    @Parameter(title: "Attention", requestValueDialog: "Quoi, et à qui ?")
    var attention: AttentionPour

    static var parameterSummary: some ParameterSummary { Summary("Envoyer \(\.$attention)") }

    func perform() async throws -> some IntentResult & ProvidesDialog & ShowsSnippetView {
        let m = attention.id.split(separator: ":", maxSplits: 1).map(String.init)
        let geste = AttentionPour.gestes.first { $0.cle == m.first }
        let prenom = geste.map { attention.nom.replacingOccurrences(of: AttentionPour.dit($0.cle) + " ", with: "") } ?? attention.nom
        guard Partage.branche, m.count == 2, let geste else { return .result(dialog: SiriReponse.sansMaison, view: CarteSiri(emoji: "🏡", titre: "Nidoo", detail: "")) }
        // deux personnes du même nom : Siri ne sait pas laquelle on a dite
        guard Proche.tous(Cerveau.contexte).filter({ $0.nom == prenom }).count < 2 else {
            return .result(dialog: .dit("Il y a plusieurs « \(prenom) » dans ta maison. Envoie-le depuis Nidoo, pour choisir le bon."), view: CarteSiri(emoji: geste.emoji, titre: attention.nom, detail: Cerveau.dire("Pas envoyé")))
        }
        let ok = await SiriListe.appeler("widget_agir", ["p_action": "attention", "p_args": ["a": m[1], "k": geste.cle]]) != nil
        if ok { SiriReponse.rafraichir() }
        return .result(dialog: .dit(ok ? "\(geste.fait) \(prenom)." : "Je n’ai pas pu l’envoyer. Réessaie dans un instant."),
                       view: CarteSiri(emoji: geste.emoji, titre: attention.nom.prefix(1).uppercased() + attention.nom.dropFirst(), detail: Cerveau.dire(ok ? "Envoyé" : "Pas envoyé")))
    }
}

/// « Ajoute un rendez-vous à la CPAM dans Nidoo » : là où on a rendez-vous d'habitude, dit dans la phrase ; Siri demande le reste
/// (« C'est quand ? »).
@available(iOS 16.0, *)
struct RendezVousCourant: AppEntity {
    static var typeDisplayRepresentation: TypeDisplayRepresentation = "Rendez-vous"
    static var defaultQuery = RendezVousCourants()

    /// « chez le médecin », « à la CPAM »
    var id: String

    var displayRepresentation: DisplayRepresentation { DisplayRepresentation(title: "\(id)") }

    static var tous: [String] { let l = Langue.liste("#rdv"); return l.isEmpty ? enFrancais : l }
    /// « rendez-vous chez le médecin », « appointment with the doctor »
    static func phrase(_ chez: String) -> String { (Langue.liste("#rdvDit").first ?? "rendez-vous {0}").replacingOccurrences(of: "{0}", with: chez) }
    private static let enFrancais: [String] = """
    chez le médecin, chez le docteur, chez le dentiste, chez l’orthodontiste, chez le pédiatre, chez le kiné, chez l’ostéo, chez l’orthophoniste, \
    chez l’ophtalmo, chez l’opticien, chez le dermato, chez le gynéco, chez la gynéco, chez la sage-femme, chez le cardiologue, chez le psy, \
    chez la psychologue, chez le podologue, chez l’allergologue, chez le radiologue, chez le vétérinaire, chez le coiffeur, chez la coiffeuse, \
    chez l’esthéticienne, chez le garagiste, chez le notaire, chez l’avocat, à l’hôpital, à la clinique, au laboratoire, à la PMI, \
    à la CPAM, à la CAF, à la mairie, à la préfecture, à la banque, à France Travail, aux impôts, à l’école, à la crèche, au collège, au lycée, \
    au garage, avec la maîtresse, avec le maître, avec le professeur
    """.components(separatedBy: ",").map { $0.trimmingCharacters(in: .whitespacesAndNewlines) }
}

@available(iOS 16.0, *)
struct RendezVousCourants: EntityStringQuery {
    func entities(for identifiers: [String]) async throws -> [RendezVousCourant] { identifiers.map { RendezVousCourant(id: $0) } }

    func entities(matching string: String) async throws -> [RendezVousCourant] {
        let t = string.trimmingCharacters(in: .whitespacesAndNewlines)
        let vus = RendezVousCourant.tous.filter { $0.localizedStandardContains(t) }
        return (vus.isEmpty && !t.isEmpty ? [t] : vus).map { RendezVousCourant(id: $0) }
    }

    func suggestedEntities() async throws -> [RendezVousCourant] { RendezVousCourant.tous.map { RendezVousCourant(id: $0) } }
}

/// Un article courant, tel qu'on le dit : « une mangue ».
@available(iOS 16.0, *)
struct ArticleCourant: AppEntity {
    static var typeDisplayRepresentation: TypeDisplayRepresentation = "Article"
    static var defaultQuery = ArticlesCourants()

    /// « une mangue », « du lait », « des œufs »
    var id: String

    var displayRepresentation: DisplayRepresentation { DisplayRepresentation(title: "\(id)") }

    static var tous: [String] { let l = Langue.liste("#articles"); return l.isEmpty ? enFrancais : l }
    private static let enFrancais: [String] = """
    une mangue, des bananes, des pommes, des poires, des oranges, des clémentines, des citrons, un citron, un ananas, des kiwis, du raisin, des fraises, \
    des framboises, des myrtilles, des cerises, des pêches, un melon, une pastèque, des litchis, des dattes, un avocat, des avocats, \
    des tomates, des tomates cerises, un concombre, une salade, des carottes, des courgettes, une aubergine, des poivrons, des champignons, \
    des oignons, des échalotes, de l’ail, du gingembre, des pommes de terre, des patates douces, des haricots verts, des petits pois, des épinards, \
    un brocoli, un chou-fleur, des poireaux, du maïs, du persil, de la coriandre, du basilic, de la menthe, \
    du pain, une baguette, du pain de mie, des croissants, de la brioche, \
    du lait, des œufs, du beurre, de la crème, de la crème fraîche, des yaourts, du fromage, du fromage râpé, de la mozzarella, du parmesan, \
    de la feta, du fromage blanc, du poulet, de la viande hachée, des steaks hachés, du bœuf, de la dinde, du jambon, du saumon, \
    du poisson, des crevettes, du thon, du tofu, \
    des pâtes, du riz, de la semoule, des lentilles, des pois chiches, de la sauce tomate, de la farine, du sucre, de la levure, de l’huile, \
    de l’huile d’olive, du vinaigre, de la moutarde, du ketchup, de la mayonnaise, du sel, du poivre, du paprika, du curry, du cumin, du thym, de la cannelle, \
    des céréales, de la confiture, du miel, du chocolat, de la pâte à tartiner, des biscuits, des gâteaux, des chips, des compotes, \
    des amandes, des noix, de l’eau, du jus d’orange, du jus de pomme, du café, du thé, du sirop, des glaces, des frites, une pizza, des pizzas, \
    du papier toilette, de l’essuie-tout, des mouchoirs, des couches, des lingettes, de la lessive, du liquide vaisselle, des éponges, \
    des sacs-poubelle, du savon, du gel douche, du shampoing, du dentifrice, du coton, des piles, des croquettes, de la litière
    """.components(separatedBy: ",").map { $0.trimmingCharacters(in: .whitespacesAndNewlines) }
}

@available(iOS 16.0, *)
struct ArticlesCourants: EntityStringQuery {
    func entities(for identifiers: [String]) async throws -> [ArticleCourant] { identifiers.map { ArticleCourant(id: $0) } }

    /// Dans Raccourcis on peut taper n'importe quoi : ce qui n'est pas dans la liste est un article aussi.
    func entities(matching string: String) async throws -> [ArticleCourant] {
        let t = string.trimmingCharacters(in: .whitespacesAndNewlines)
        let vus = ArticleCourant.tous.filter { $0.localizedStandardContains(t) }
        return (vus.isEmpty && !t.isEmpty ? [t] : vus).map { ArticleCourant(id: $0) }
    }

    func suggestedEntities() async throws -> [ArticleCourant] { ArticleCourant.tous.map { ArticleCourant(id: $0) } }
}

/// Les phrases que Siri, Spotlight et le bouton Action connaissent sans réglage, le plus utile d'abord. Dix raccourcis au plus,
/// et 1 000 phrases une fois les mots variables dépliés (quatre tournures × 136 articles, deux × 46 rendez-vous, deux × 27
/// questions, deux × les attentions, quatre par proche). L'iPhone met quelques minutes à apprendre celles à variable après une installation ; « … à ma
/// liste de courses dans Nidoo » (SiriKit, NidooSiri/IntentHandler.swift) marche tout de suite, pour n'importe quel article : c'est
/// celle que l'appli conseille. Sans « dans » (« ma liste de courses Nidoo »), Siri va toujours dans les Rappels d'Apple, quoi
/// qu'on écrive ici (essayé sur iOS 26.2 le 25 déc.). Le nom de l'appli est souvent mal entendu : « Niloo » est dans Info.plist,
/// avec « Nidou » et « Nido » (trois noms proches au plus).
@available(iOS 16.0, *)
struct NidooRaccourcis: AppShortcutsProvider {
    static var appShortcuts: [AppShortcut] {
        AppShortcut(
            intent: NoterDansNidoo(),
            phrases: [
                "Note dans \(.applicationName)",
                "Note quelque chose dans \(.applicationName)",
                "Ajoute dans \(.applicationName)",
                "Ajoute quelque chose dans \(.applicationName)",
                "Note \(.applicationName)",
                "Je veux noter quelque chose dans \(.applicationName)",
                "Tu peux noter quelque chose dans \(.applicationName)",
                "Est-ce que tu peux ajouter quelque chose dans \(.applicationName)",
            ],
            shortTitle: "Noter",
            systemImageName: "sparkles"
        )
        AppShortcut(
            intent: DemanderANidoo(),
            phrases: [
                "\(\.$courante) dans \(.applicationName)",
                "Demande à \(.applicationName) \(\.$courante)",
                "Demande à \(.applicationName)",
                "J’ai une question pour \(.applicationName)",
                "Pose une question à \(.applicationName)",
            ],
            shortTitle: "Demander à Nidoo",
            systemImageName: "questionmark.bubble"
        )
        AppShortcut(
            intent: AjouterAuxCourses(),
            phrases: [
                "Ajoute \(\.$article) dans \(.applicationName)",
                "Rajoute \(\.$article) dans \(.applicationName)",
                "Ajoute \(\.$article) aux courses dans \(.applicationName)",
                "Rajoute \(\.$article) dans les courses de \(.applicationName)",
                "Courses \(.applicationName)",
                "Mes courses dans \(.applicationName)",
                "Ajoute aux courses dans \(.applicationName)",
                "Ajoute à ma liste de courses dans \(.applicationName)",
                "Liste de courses \(.applicationName)",
                "Ma liste de courses \(.applicationName)",
                "Ajoute dans ma liste de courses \(.applicationName)",
                "Note dans ma liste de courses \(.applicationName)",
                "Est-ce que tu peux noter dans ma liste de courses \(.applicationName)",
                "Est-ce que tu peux ajouter dans ma liste de courses \(.applicationName)",
                "Il manque quelque chose dans \(.applicationName)",
                "Est-ce que tu peux ajouter des courses dans \(.applicationName)",
            ],
            shortTitle: "Ajouter aux courses",
            systemImageName: "basket"
        )
        AppShortcut(
            intent: AjouterUnRendezVous(),
            phrases: [
                "Ajoute un rendez-vous dans \(.applicationName)",
                "Nouveau rendez-vous dans \(.applicationName)",
                "Ajoute un événement dans \(.applicationName)",
                "Nouvel événement dans \(.applicationName)",
                "Ajoute un anniversaire dans \(.applicationName)",
                "Ajoute à l’agenda dans \(.applicationName)",
                "Agenda \(.applicationName)",
                "Ajoute un rendez-vous \(\.$chez) dans \(.applicationName)",
                "Note un rendez-vous \(\.$chez) dans \(.applicationName)",
                "Note un rendez-vous dans \(.applicationName)",
                "Ajoute-moi un rendez-vous dans \(.applicationName)",
                "Tu peux m’ajouter un rendez-vous dans \(.applicationName)",
                "Est-ce que tu peux m’ajouter un rendez-vous dans \(.applicationName)",
                "Est-ce que tu peux ajouter un rendez-vous dans \(.applicationName)",
            ],
            shortTitle: "Ajouter à l’agenda",
            systemImageName: "calendar.badge.plus"
        )
        AppShortcut(
            intent: AjouterUneTache(),
            phrases: [
                "Ajoute une tâche dans \(.applicationName)",
                "Nouvelle tâche dans \(.applicationName)",
                "J’ai quelque chose à faire dans \(.applicationName)",
                "Note une tâche dans \(.applicationName)",
                "Est-ce que tu peux m’ajouter une tâche dans \(.applicationName)",
            ],
            shortTitle: "Ajouter une tâche",
            systemImageName: "checkmark.circle"
        )
        AppShortcut(
            intent: AjouterUneEnvie(),
            phrases: [
                "Ajoute à ma wishlist dans \(.applicationName)",
                "Ajoute une envie dans \(.applicationName)",
                "Ajoute un cadeau dans \(.applicationName)",
                "Note un cadeau dans \(.applicationName)",
                "Est-ce que tu peux m’ajouter un cadeau dans \(.applicationName)",
                "Ma wishlist \(.applicationName)",
            ],
            shortTitle: "Ajouter à ma wishlist",
            systemImageName: "gift"
        )
        AppShortcut(
            intent: AjouterUneSortie(),
            phrases: [
                "Ajoute un resto dans \(.applicationName)",
                "Ajoute un restaurant dans \(.applicationName)",
                "Ajoute une sortie dans \(.applicationName)",
                "Note un resto dans \(.applicationName)",
            ],
            shortTitle: "Ajouter un resto ou une sortie",
            systemImageName: "mappin.and.ellipse"
        )
        AppShortcut(
            intent: AjouterUnRepas(),
            phrases: [
                "Ajoute un repas dans \(.applicationName)",
                "Ajoute un plat dans \(.applicationName)",
                "Ajoute au menu dans \(.applicationName)",
                "Note un repas dans \(.applicationName)",
            ],
            shortTitle: "Ajouter un repas",
            systemImageName: "fork.knife"
        )
        AppShortcut(
            intent: EcrireALaFamille(),
            phrases: [
                "Écris à ma famille dans \(.applicationName)",
                "Écris à la famille dans \(.applicationName)",
                "Publie dans \(.applicationName)",
            ],
            shortTitle: "Écrire à la famille",
            systemImageName: "bubble.left.and.bubble.right"
        )
        AppShortcut(
            intent: EnvoyerUneAttention(),
            phrases: [
                "Envoie \(\.$attention) dans \(.applicationName)",
                "Envoie \(\.$attention) avec \(.applicationName)",
            ],
            shortTitle: "Envoyer une attention",
            systemImageName: "heart"
        )
    }

    static var shortcutTileColor: ShortcutTileColor = .lightBlue
}

/// Ce que l'appli demande à Siri au lancement, et l'autorisation de la phrase libre.
enum Siri {
    /// Les articles et les phrases sont donnés à Siri (à chaque lancement, comme le veut Apple).
    static func presenter() {
        Coffre.deposer()
        if #available(iOS 16.0, *) { NidooRaccourcis.updateAppShortcutParameters() }
        if INPreferences.siriAuthorizationStatus() == .authorized { vocabulaire() }
    }

    /// « oui », « non » ou « demander » (jamais demandé).
    static var etat: String {
        switch INPreferences.siriAuthorizationStatus() {
        case .authorized: return "oui"
        case .notDetermined: return "demander"
        default: return "non"
        }
    }

    static func demander(_ fini: @escaping (String) -> Void) {
        INPreferences.requestSiriAuthorization { _ in
            DispatchQueue.main.async {
                presenter()
                fini(etat)
            }
        }
    }

    /// Le nom de nos listes, pour que Siri les reconnaisse.
    private static func vocabulaire() {
        let listes = ["Courses", "Liste de courses", "Liste des courses", "À faire", "Liste de tâches", "Agenda", "Wishlist", "Liste de cadeaux", "Menu", "Repas", "Liste de repas", "Planning des repas", "Restos", "Liste de restos"]
        INVocabulary.shared().setVocabularyStrings(NSOrderedSet(array: Langue.siri == "fr" ? listes : Langue.liste("#listes") + listes), of: .notebookItemGroupName)
        // « envoie un câlin à Léa », « … à toute la famille » : sans ça, Siri ne cherche que dans les contacts de l'iPhone
        let proches = Proche.tous(Cerveau.contexte)
        INVocabulary.shared().setVocabularyStrings(NSOrderedSet(array: proches.map(\.nom)), of: .contactName)
        INVocabulary.shared().setVocabularyStrings(NSOrderedSet(array: proches.isEmpty ? [] : Langue.liste("#famille") + ["toute la famille", "ma famille", "la famille", "tout le monde", "la maison"]), of: .contactGroupName)
    }
}

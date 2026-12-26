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
enum SiriReponse {
    /// Des courses, puis « Et avec ça ? » jusqu'à « non » ou au silence. (Elisa, 26 déc. : « du fromage râpé », dit juste après
    /// l'avocat, était parti sur Google. Tant que la question est posée, la réponse vient à Nidoo.) Chaque article est écrit tout
    /// de suite : s'arrêter en route ne perd rien.
    static func panier(_ premiers: [String], demander: (IntentDialog) async throws -> String) async -> IntentDialog {
        guard !premiers.isEmpty else { return "Je n’ai pas compris quoi ajouter." }
        guard let r = await SiriListe.courses(premiers) else { return sansMaison }
        rafraichir()
        var fait = SiriListe.phrase(r)
        for _ in 0 ..< 15 {
            // pas de réponse (silence, ou Siri ne peut pas demander) : la dernière chose notée, sans rien perdre
            guard let dit = try? await demander(IntentDialog(stringLiteral: "\(fait) Et avec ça ?")) else { return IntentDialog(stringLiteral: fait) }
            if Dit.fini(dit) { return "C’est tout bon." }
            // autre chose que des courses (« dentiste demain à 14 h ») va à sa place ; ce qui manque d'une information ne s'écrit pas
            if let c = Cerveau.lire("course", dit), c.manque == nil, c.lignes.contains(where: { $0["genre"] as? String != "course" }) {
                fait = await SiriListe.noter(c.lignes) == nil ? "Je n’ai pas réussi." : c.dit
            } else {
                let l = articles(dit)
                guard !l.isEmpty, let s = await SiriListe.courses(l) else { fait = "Je n’ai pas compris."; continue }
                fait = SiriListe.phrase(s)
            }
            rafraichir()
        }
        return IntentDialog(stringLiteral: fait)
    }

    /// Les articles dits, lus par le cerveau de l'appli ; sans lui, la lecture simple.
    static func articles(_ dit: String) -> [String] {
        let l = Cerveau.lire("course", dit)?.lignes.filter { $0["genre"] as? String == "course" }.compactMap { $0["titre"] as? String } ?? []
        return l.isEmpty ? Dit.articles(dit) : l
    }

    static let sansMaison: IntentDialog = "Ouvre d’abord Nidoo une fois, et entre dans ta maison."

    static func rafraichir() {
        Partage.reglages.removeObject(forKey: "etat_le")
        WidgetCenter.shared.reloadAllTimelines()
    }

    /// Écrit ce que le cerveau a compris (tout y est), et ce que Siri dit.
    static func noter(_ c: Compris) async -> IntentDialog {
        // déjà dans l'agenda : rien à écrire, la phrase le dit
        guard !c.lignes.isEmpty else { return dire(c.dit, c.court) }
        guard let r = await SiriListe.noter(c.lignes) else { return sansMaison }
        rafraichir()
        if r.ajoutes.isEmpty, let d = r.deja.first { return dire("\(d) : c’est déjà noté.", "C’est déjà noté.") }
        return r.attend ? dire("\(c.dit) \(SiriListe.plusTard)", "\(c.court) \(SiriListe.plusTard)") : dire(c.dit, c.court)
    }

    /// Sans écran, Siri dit tout ; avec la carte sous les yeux, il ne la relit pas.
    private static func dire(_ tout: String, _ court: String) -> IntentDialog {
        court.isEmpty ? IntentDialog(stringLiteral: tout) : IntentDialog(full: LocalizedStringResource(stringLiteral: tout), supporting: LocalizedStringResource(stringLiteral: court))
    }

    /// Ce qu'on redemande là où une seule réponse remplace tout : le jour seul ne suffirait pas.
    static func encore(_ c: Compris) -> IntentDialog {
        IntentDialog(stringLiteral: c.manque == "quand" || c.manque == "heure" ? "Redis-le en entier, avec le jour et l’heure." : c.question)
    }

    static func lire(_ genre: String, _ texte: String, quand: String? = nil, heure: String? = nil, combien: String? = nil, demander: Bool = false) throws -> Compris {
        guard let c = Cerveau.lire(genre, texte, quand: quand, heure: heure, combien: combien, demander: demander) else { throw Panne.cerveau }
        return c
    }

    enum Panne: Error, CustomLocalizedStringResourceConvertible {
        case cerveau
        var localizedStringResource: LocalizedStringResource { "Je n’y arrive pas sur cet iPhone. Ajoute-le dans Nidoo." }
    }
}

// ───────── Les courses ─────────

/// « Dis Siri, courses Nidoo » → « Qu'est-ce qu'il faut acheter ? » → « Une mangue et du lait ».
@available(iOS 16.0, *)
struct AjouterAuxCourses: AppIntent {
    static var title: LocalizedStringResource = "Ajouter aux courses"
    static var description = IntentDescription("Ajoute ce que tu dis à la liste de courses de la maison, sans ouvrir Nidoo.")
    static var openAppWhenRun = false

    @Parameter(title: "Articles", description: "Un ou plusieurs articles : « une mangue et du lait »", requestValueDialog: "Qu’est-ce qu’il faut acheter ?")
    var articles: String
    @Parameter(title: "Et avec ça")
    var suite: String?

    static var parameterSummary: some ParameterSummary { Summary("Ajouter \(\.$articles) aux courses") }

    func perform() async throws -> some IntentResult & ProvidesDialog & ShowsSnippetView {
        // sans le cerveau, la lecture simple des courses suffit
        guard let c = Cerveau.lire("course", articles) else {
            let l = Dit.articles(articles)
            return .result(dialog: await SiriReponse.panier(l) { try await $suite.requestValue($0) }, view: CarteSiri(emoji: "🛒", titre: l.joined(separator: ", "), detail: "Dans les courses"))
        }
        if c.manque != nil { throw $articles.needsValueError(SiriReponse.encore(c)) }
        let courses = c.lignes.filter { $0["genre"] as? String == "course" }.compactMap { $0["titre"] as? String }
        // des courses : Siri dit lesquelles y étaient déjà ; autre chose (« un rendez-vous… ») va à sa place
        let dialogue = courses.isEmpty ? await SiriReponse.noter(c) : await SiriReponse.panier(courses) { try await $suite.requestValue($0) }
        return .result(dialog: dialogue, view: CarteSiri(emoji: c.emoji, titre: c.titre, detail: c.detail))
    }
}

/// « Dis Siri, ajoute une mangue dans Nidoo » : l'article est dans la phrase.
@available(iOS 16.0, *)
struct AjouterUnArticle: AppIntent {
    static var title: LocalizedStringResource = "Ajouter un article"
    static var description = IntentDescription("Ajoute un article courant à la liste de courses de la maison, sans ouvrir Nidoo.")
    static var openAppWhenRun = false

    @Parameter(title: "Article", requestValueDialog: "Quel article ?")
    var article: ArticleCourant
    @Parameter(title: "Et avec ça")
    var suite: String?

    static var parameterSummary: some ParameterSummary { Summary("Ajouter \(\.$article) aux courses") }

    func perform() async throws -> some IntentResult & ProvidesDialog {
        .result(dialog: await SiriReponse.panier(Dit.articles(article.id)) { try await $suite.requestValue($0) })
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

    static var parameterSummary: some ParameterSummary { Summary("Noter \(\.$quoi) dans Nidoo") }

    func perform() async throws -> some IntentResult & ProvidesDialog & ShowsSnippetView {
        let c = try SiriReponse.lire(ou?.rawValue ?? "auto", quoi, quand: quand, heure: heure, combien: combien, demander: true)
        let question = IntentDialog(stringLiteral: c.question)
        switch c.manque {
        case "genre": throw $ou.needsValueError(question)
        case "quand": throw $quand.needsValueError(question)
        case "combien": throw $combien.needsValueError(question)
        case "heure": throw $heure.needsValueError(question)
        case .some: throw $quoi.needsValueError(question)
        case nil: return .result(dialog: await SiriReponse.noter(c), view: CarteSiri(emoji: c.emoji, titre: c.titre, detail: c.detail))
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

    static var parameterSummary: some ParameterSummary { Summary("Ajouter \(\.$quoi) à l’agenda") }

    func perform() async throws -> some IntentResult & ProvidesDialog & ShowsSnippetView {
        guard let dit = quoi ?? chez.map({ "rendez-vous \($0.id)" }) else { throw $quoi.needsValueError("Quoi, et quand ?") }
        let c = try SiriReponse.lire("evenement", dit, quand: quand, heure: heure)
        let question = IntentDialog(stringLiteral: c.question)
        switch c.manque {
        case "quand": throw $quand.needsValueError(question)
        case "heure": throw $heure.needsValueError(question)
        case .some: throw $quoi.needsValueError(question)
        case nil: return .result(dialog: await SiriReponse.noter(c), view: CarteSiri(emoji: c.emoji, titre: c.titre, detail: c.detail))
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

    static var parameterSummary: some ParameterSummary { Summary("Ajouter \(\.$quoi) aux tâches") }

    func perform() async throws -> some IntentResult & ProvidesDialog & ShowsSnippetView {
        let c = try SiriReponse.lire("tache", quoi)
        if c.manque != nil { throw $quoi.needsValueError(SiriReponse.encore(c)) }
        return .result(dialog: await SiriReponse.noter(c), view: CarteSiri(emoji: c.emoji, titre: c.titre, detail: c.detail))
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
        let c = try SiriReponse.lire("envie", quoi)
        if c.manque != nil { throw $quoi.needsValueError(SiriReponse.encore(c)) }
        return .result(dialog: await SiriReponse.noter(c), view: CarteSiri(emoji: c.emoji, titre: c.titre, detail: c.detail))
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
        let c = try SiriReponse.lire("lieu", quoi)
        if c.manque != nil { throw $quoi.needsValueError(SiriReponse.encore(c)) }
        return .result(dialog: await SiriReponse.noter(c), view: CarteSiri(emoji: c.emoji, titre: c.titre, detail: c.detail))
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

    static var parameterSummary: some ParameterSummary { Summary("Mettre \(\.$quoi) au menu") }

    func perform() async throws -> some IntentResult & ProvidesDialog & ShowsSnippetView {
        let c = try SiriReponse.lire("repas", quoi, quand: quand, combien: combien, demander: true)
        if c.manque == "quand" { throw $quand.needsValueError(IntentDialog(stringLiteral: c.question)) }
        if c.manque == "combien" { throw $combien.needsValueError(IntentDialog(stringLiteral: c.question)) }
        if c.manque != nil { throw $quoi.needsValueError(SiriReponse.encore(c)) }
        return .result(dialog: await SiriReponse.noter(c), view: CarteSiri(emoji: c.emoji, titre: c.titre, detail: c.detail))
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
        let c = try SiriReponse.lire("mot", quoi)
        if c.manque != nil { throw $quoi.needsValueError(SiriReponse.encore(c)) }
        return .result(dialog: await SiriReponse.noter(c), view: CarteSiri(emoji: c.emoji, titre: c.titre, detail: c.detail))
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

    /// Mes proches qui ont l'appli (Cerveau.contexte, donné par l'appli).
    static var toutes: [AttentionPour] {
        struct Contexte: Decodable { struct M: Decodable { var id: String; var nom: String; var compte: Bool? }; var moi: String; var membres: [M] }
        guard let c = try? JSONDecoder().decode(Contexte.self, from: Data(Cerveau.contexte.utf8)) else { return [] }
        return c.membres.filter { $0.id != c.moi && $0.compte == true }.prefix(25).flatMap { m in gestes.map { AttentionPour(id: "\($0.cle):\(m.id)", nom: "\($0.dit) \(m.nom)") } }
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
        let prenom = geste.map { attention.nom.replacingOccurrences(of: $0.dit + " ", with: "") } ?? attention.nom
        guard Partage.branche, m.count == 2, let geste else { return .result(dialog: SiriReponse.sansMaison, view: CarteSiri(emoji: "🏡", titre: "Nidoo", detail: "")) }
        let ok = await SiriListe.appeler("widget_agir", ["p_action": "attention", "p_args": ["a": m[1], "k": geste.cle]]) != nil
        if ok { SiriReponse.rafraichir() }
        return .result(dialog: IntentDialog(stringLiteral: ok ? "\(geste.fait) \(prenom)." : "Je n’ai pas pu l’envoyer. Réessaie dans un instant."),
                       view: CarteSiri(emoji: geste.emoji, titre: attention.nom.prefix(1).uppercased() + attention.nom.dropFirst(), detail: ok ? "Envoyé" : "Pas envoyé"))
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

    static let tous: [String] = """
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

    static let tous: [String] = """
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
/// et 1 000 phrases une fois les mots variables dépliés (quatre tournures × 136 articles, deux × 46 rendez-vous, deux × les
/// attentions, quatre par proche). L'iPhone met quelques minutes à apprendre celles à variable après une installation ; « … à ma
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
            intent: AjouterUnArticle(),
            phrases: [
                "Ajoute \(\.$article) dans \(.applicationName)",
                "Rajoute \(\.$article) dans \(.applicationName)",
                "Ajoute \(\.$article) aux courses dans \(.applicationName)",
                "Rajoute \(\.$article) dans les courses de \(.applicationName)",
            ],
            shortTitle: "Ajouter un article",
            systemImageName: "cart.badge.plus"
        )
        AppShortcut(
            intent: AjouterAuxCourses(),
            phrases: [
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
        INVocabulary.shared().setVocabularyStrings(NSOrderedSet(array: ["Courses", "Liste de courses", "Liste des courses", "À faire", "Liste de tâches", "Agenda", "Wishlist", "Liste de cadeaux", "Menu", "Repas", "Liste de repas", "Planning des repas", "Restos", "Liste de restos"]), of: .notebookItemGroupName)
        // « envoie un câlin à Léa », « … à toute la famille » : sans ça, Siri ne cherche que dans les contacts de l'iPhone
        let proches = Proche.tous(Cerveau.contexte)
        INVocabulary.shared().setVocabularyStrings(NSOrderedSet(array: proches.map(\.nom)), of: .contactName)
        INVocabulary.shared().setVocabularyStrings(NSOrderedSet(array: proches.isEmpty ? [] : ["toute la famille", "ma famille", "la famille", "tout le monde", "la maison"]), of: .contactGroupName)
    }
}

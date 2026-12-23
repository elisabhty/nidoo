import AppIntents
import Intents
import UIKit
import WidgetKit

// « Dis Siri, ajoute une mangue dans NIDOO » : les phrases que l'iPhone connaît dès l'installation, sans rien régler (App
// Shortcuts). Apple y exige le nom de l'appli, et seulement des mots connus d'avance : les articles courants sont ci-dessous.
// Tout le reste passe par « Dis Siri, mes courses dans NIDOO » (Siri demande quoi acheter, la réponse est libre) ou par la
// phrase libre de l'extension NidooSiri.

@available(iOS 16.0, *)
enum SiriReponse {
    /// Ajoute, prévient les widgets, et dit ce qui s'est passé.
    static func ajouter(_ titres: [String]) async -> IntentDialog {
        guard !titres.isEmpty else { return "Je n’ai pas compris quoi ajouter." }
        guard let r = await SiriListe.ajouter(titres) else { return "Ouvre d’abord NIDOO une fois, et entre dans ta maison." }
        Partage.reglages.removeObject(forKey: "etat_le")
        WidgetCenter.shared.reloadAllTimelines()
        return IntentDialog(stringLiteral: SiriListe.phrase(r))
    }
}

/// « Dis Siri, mes courses dans NIDOO » → « Qu'est-ce qu'il faut acheter ? » → « Une mangue et du lait ».
@available(iOS 16.0, *)
struct AjouterAuxCourses: AppIntent {
    static var title: LocalizedStringResource = "Ajouter aux courses"
    static var description = IntentDescription("Ajoute ce que tu dis à la liste de courses de la maison, sans ouvrir NIDOO.")
    static var openAppWhenRun = false

    @Parameter(title: "Articles", description: "Un ou plusieurs articles : « une mangue et du lait »", requestValueDialog: "Qu’est-ce qu’il faut acheter ?")
    var articles: String

    static var parameterSummary: some ParameterSummary { Summary("Ajouter \(\.$articles) aux courses") }

    func perform() async throws -> some IntentResult & ProvidesDialog {
        .result(dialog: await SiriReponse.ajouter(Dit.articles(articles)))
    }
}

/// « Dis Siri, ajoute une mangue dans NIDOO » : l'article est dans la phrase.
@available(iOS 16.0, *)
struct AjouterUnArticle: AppIntent {
    static var title: LocalizedStringResource = "Ajouter un article"
    static var description = IntentDescription("Ajoute un article courant à la liste de courses de la maison, sans ouvrir NIDOO.")
    static var openAppWhenRun = false

    @Parameter(title: "Article", requestValueDialog: "Quel article ?")
    var article: ArticleCourant

    static var parameterSummary: some ParameterSummary { Summary("Ajouter \(\.$article) aux courses") }

    func perform() async throws -> some IntentResult & ProvidesDialog {
        .result(dialog: await SiriReponse.ajouter(Dit.articles(article.id)))
    }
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

/// Les phrases que Siri, Spotlight et le bouton Action connaissent sans réglage. (1 000 phrases au plus une fois les articles
/// dépliés : quatre tournures × 136 articles.)
@available(iOS 16.0, *)
struct NidooRaccourcis: AppShortcutsProvider {
    static var appShortcuts: [AppShortcut] {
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
                "Mes courses dans \(.applicationName)",
                "Courses \(.applicationName)",
                "Ajoute aux courses dans \(.applicationName)",
                "Ajoute un article dans \(.applicationName)",
                "Ajoute à ma liste de courses dans \(.applicationName)",
                "Il manque quelque chose dans \(.applicationName)",
            ],
            shortTitle: "Ajouter aux courses",
            systemImageName: "basket"
        )
    }

    static var shortcutTileColor: ShortcutTileColor = .lightBlue
}

/// Ce que l'appli demande à Siri au lancement, et l'autorisation de la phrase libre.
enum Siri {
    /// Les articles et les phrases sont donnés à Siri (à chaque lancement, comme le veut Apple).
    static func presenter() {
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

    /// Le nom de nos deux listes, pour que Siri les reconnaisse.
    private static func vocabulaire() {
        INVocabulary.shared().setVocabularyStrings(NSOrderedSet(array: ["Courses", "Liste de courses", "Liste des courses", "À faire", "Liste de tâches"]), of: .notebookItemGroupName)
    }
}

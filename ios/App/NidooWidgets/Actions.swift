import AppIntents
import Foundation
import WidgetKit

// Les boutons des widgets. Chacun agit sans ouvrir l'appli : il appelle le serveur avec la clé widget,
// garde l'état reçu en retour, puis les widgets se redessinent.

enum Action {
    /// Fait l'action sur le serveur ; `reussi` note ce qu'il faut montrer ensuite (« envoyé »…).
    static func faire(_ action: String, _ arguments: [String: Any] = [:], reussi: ((inout Local) -> Void)? = nil) async {
        await envoyer("widget_agir", ["p_action": action, "p_args": arguments], reussi: reussi)
    }

    static func envoyer(_ fonction: String, _ corps: [String: Any], reussi: ((inout Local) -> Void)? = nil) async {
        var local = Memoire.local
        local.validation = nil
        do {
            let etat = try await API.appeler(fonction, corps)
            Memoire.garder(etat)
            local.erreur = nil
            local.erreurLe = nil
            reussi?(&local)
        } catch {
            local.erreur = Mots.erreur(error)
            local.erreurLe = Date().timeIntervalSince1970
            // le serveur a dit non (la tâche est déjà faite, le sondage a changé…) : le widget redemande l'état au lieu de
            // garder la ligne périmée
            if let refus = error as? API.Erreur, case .serveur = refus { Partage.reglages.removeObject(forKey: "etat_le") }
        }
        Memoire.local = local
        Fraicheur.redessiner()
    }
}

// ───────── Choisir, dans les réglages d'un widget ─────────

enum QuelleListe: String, AppEnum {
    case taches
    case courses
    case tout

    static var typeDisplayRepresentation: TypeDisplayRepresentation = "Liste"
    static var caseDisplayRepresentations: [QuelleListe: DisplayRepresentation] = [
        .taches: "Les tâches",
        .courses: "Les courses",
        .tout: "Tout",
    ]
}

enum NuanceListe: String, AppEnum {
    case aurore, menthe, lavande, miel
    static var typeDisplayRepresentation: TypeDisplayRepresentation = "Fond"
    static var caseDisplayRepresentations: [NuanceListe: DisplayRepresentation] = [
        .menthe: "Menthe", .lavande: "Lavande", .aurore: "Aurore", .miel: "Miel"
    ]
}

struct ChoixListe: WidgetConfigurationIntent {
    static var title: LocalizedStringResource = "Choisir la liste"
    static var description = IntentDescription("Ce que ce widget montre : les tâches, les courses, ou tout.")

    @Parameter(title: "Liste", default: .taches)
    var liste: QuelleListe

    @Parameter(title: "Fond", default: .aurore)
    var nuance: NuanceListe?

    @Parameter(title: "Mode discret", default: false)
    var discret: Bool

    @Parameter(title: "Maison")
    var maison: MaisonChoisie?

    // Aurore par défaut dans les trois modes ; une couleur choisie explicitement est conservée.
    var fondListe: NuanceListe { nuance ?? .aurore }
}

/// Quelle maison ce widget montre (Elisa, 28 déc.) : la dernière ouverte, comme avant, ou toujours la même.
struct MaisonChoisie: AppEntity {
    static let derniere = "derniere"

    var id: String
    var nom: String
    var image: String?

    static var typeDisplayRepresentation: TypeDisplayRepresentation = "Maison"
    static var defaultQuery = QuellesMaisons()

    var displayRepresentation: DisplayRepresentation {
        DisplayRepresentation(title: "\(nom)", image: image.map { .init(named: $0, isTemplate: false) } ?? .init(systemName: "clock.arrow.circlepath"))
    }

    /// (les réglages d'un widget suivent la langue de l'iPhone, sauf ces mots-ci, écrits par nous)
    static var laDerniere: MaisonChoisie { MaisonChoisie(id: derniere, nom: Langue.tr("La dernière ouverte")) }
    /// Rien : la dernière ouverte.
    var choisie: String? { id == Self.derniere ? nil : id }
}

struct QuellesMaisons: EntityQuery {
    private var toutes: [MaisonChoisie] {
        [.laDerniere] + (Maison.toutes.count > 1 ? Maison.toutes.map { MaisonChoisie(id: $0.id, nom: $0.n, image: $0.image) } : [])
    }

    // (une maison quittée depuis n'y est plus : le widget repasse à la dernière ouverte)
    func entities(for identifiers: [String]) async throws -> [MaisonChoisie] { toutes.filter { identifiers.contains($0.id) } }
    func suggestedEntities() async throws -> [MaisonChoisie] { toutes }
    func defaultResult() async -> MaisonChoisie? { .laDerniere }
}

struct ChoixMaison: WidgetConfigurationIntent {
    static var title: LocalizedStringResource = "Choisir la maison"
    static var description = IntentDescription("La maison que ce widget montre : la dernière ouverte, ou toujours la même.")

    @Parameter(title: "Maison")
    var maison: MaisonChoisie?
}

// ───────── Les attentions ─────────

struct EnvoyerAttention: AppIntent, IntentChez {
    static var title: LocalizedStringResource = "Envoyer une attention"
    static var isDiscoverable: Bool = false
    @Parameter(title: "Maison", default: "") var maison: String

    @Parameter(title: "À")
    var a: String
    @Parameter(title: "Geste")
    var k: String

    init() {}
    init(a: String, k: String) {
        self.a = a
        self.k = k
    }

    func perform() async throws -> some IntentResult {
        await agir { await faire() }
        return .result()
    }

    private func faire() async {
        let a = self.a, k = self.k
        let envoi = "attention/\(Maison.ici)/\(a)/\(k)"
        guard EnRoute.commencer(envoi) else { return }
        defer { EnRoute.finir(envoi) }
        await Action.faire("attention", ["a": a, "k": k]) { local in
            local.envoi = Local.Envoi(a: a, k: k, le: Date().timeIntervalSince1970, s: Scenes.derniere(a: a, k: k))
        }
    }
}

/// Le bouton du Centre de contrôle : un bisou au dernier proche à avoir pensé à moi.
struct BisouAuProche: AppIntent {
    static var title: LocalizedStringResource = "Envoyer un bisou"
    static var description = IntentDescription("Envoie un bisou au dernier proche qui a pensé à toi.")

    func perform() async throws -> some IntentResult {
        await Maison.dans(nil) { await envoyer() }
        return .result()
    }

    private func envoyer() async {
        guard let etat = await Source.etat(), let proche = etat.proche(nil, avecTelephone: true) else { return }
        await Action.faire("attention", ["a": proche.id, "k": "bisou"]) { local in
            local.envoi = Local.Envoi(a: proche.id, k: "bisou", le: Date().timeIntervalSince1970, s: Scenes.derniere(a: proche.id, k: "bisou"))
        }
    }
}

struct ChoisirHumeur: AppIntent, IntentChez {
    static var title: LocalizedStringResource = "Dire mon humeur"
    static var isDiscoverable: Bool = false
    @Parameter(title: "Maison", default: "") var maison: String

    @Parameter(title: "Humeur")
    var h: String

    init() {}
    init(h: String) { self.h = h }

    func perform() async throws -> some IntentResult {
        await agir { await faire() }
        return .result()
    }

    private func faire() async {
        // (tous les formats reviennent à la page de l'humeur choisie)
        await Action.faire("humeur", ["h": h]) { local in local.pageHumeur = nil }
    }
}

/// « À faire » et « Sondage » : les cases ou les choix suivants, sans ouvrir Nidoo ni attendre le réseau (Elisa, 28 déc.).
struct TournerPage: AppIntent, IntentChez {
    static var title: LocalizedStringResource = "Tourner la page"
    static var isDiscoverable: Bool = false
    @Parameter(title: "Maison", default: "") var maison: String

    @Parameter(title: "Liste")
    var cle: String
    @Parameter(title: "Page")
    var page: Int

    init() {}
    init(cle: String, page: Int) {
        self.cle = cle
        self.page = page
    }

    func perform() async throws -> some IntentResult {
        await agir { faire() }
        return .result()
    }

    private func faire() {
        var local = Memoire.local
        local.tourner(cle, vers: page, Date())
        Memoire.local = local
        WidgetCenter.shared.reloadTimelines(ofKind: cle.hasPrefix("sondage") ? "NidooSondage" : "NidooAFaire")
    }
}

/// « Mon humeur » en petit : les autres humeurs (Elisa, 20 déc. : « pouvoir voir tous les états »). Un widget ne défile
/// pas : deux flèches changent de page, sans réseau.
struct PageHumeur: AppIntent, IntentChez {
    static var title: LocalizedStringResource = "Autres humeurs"
    static var isDiscoverable: Bool = false
    @Parameter(title: "Maison", default: "") var maison: String

    @Parameter(title: "Page")
    var page: Int

    init() {}
    init(page: Int) { self.page = page }

    func perform() async throws -> some IntentResult {
        await agir { faire() }
        return .result()
    }

    private func faire() {
        var local = Memoire.local
        local.pageHumeur = page
        Memoire.local = local
        WidgetCenter.shared.reloadTimelines(ofKind: "NidooHumeur")
    }
}

// ───────── Organiser ─────────

/// Demander un état précis permet de rejouer le même toucher sans inverser le cœur.
struct CoeurPhoto: AppIntent, IntentChez {
    static var title: LocalizedStringResource = "Réagir à la photo"
    static var isDiscoverable: Bool = false
    @Parameter(title: "Maison", default: "") var maison: String

    @Parameter(title: "Photo") var photo: String
    @Parameter(title: "J’aime") var aimer: Bool

    init() {}
    init(photo: String, aimer: Bool) {
        self.photo = photo
        self.aimer = aimer
    }

    func perform() async throws -> some IntentResult {
        await agir { await faire() }
        return .result()
    }

    private func faire() async {
        await Action.envoyer("widget_photo_coeur", ["p_photo": photo, "p_aimer": aimer])
    }
}

struct CocherTache: AppIntent, IntentChez {
    static var title: LocalizedStringResource = "Cocher"
    static var isDiscoverable: Bool = false
    @Parameter(title: "Maison", default: "") var maison: String

    @Parameter(title: "Tâche")
    var id: String

    init() {}
    init(id: String) { self.id = id }

    func perform() async throws -> some IntentResult {
        await agir { await faire() }
        return .result()
    }

    private func faire() async {
        let id = self.id
        // faite : elle ne sonne plus à son heure
        let type = Memoire.etat()?.liste.first { $0.id == id }?.k
        await Action.faire("tache", ["id": id, "fait": true]) { local in
            if let type { local.validation = .init(liste: type == "course" ? "courses" : "taches", le: Date().timeIntervalSince1970) }
            RappelTache.retirer([id], maison: Maison.ici)
        }
    }
}

struct Voter: AppIntent, IntentChez {
    static var title: LocalizedStringResource = "Voter"
    static var isDiscoverable: Bool = false
    @Parameter(title: "Maison", default: "") var maison: String

    @Parameter(title: "Sondage")
    var id: String
    @Parameter(title: "Choix")
    var c: Int
    /// « Qui veut quoi ? » : cocher ou décocher cette réponse (un sondage ordinaire n'en garde qu'une)
    @Parameter(title: "Choisi", default: true)
    var v: Bool

    init() {}
    init(id: String, c: Int, v: Bool = true) {
        self.id = id
        self.c = c
        self.v = v
    }

    func perform() async throws -> some IntentResult {
        await agir { await faire() }
        return .result()
    }

    private func faire() async {
        await Action.faire("vote", ["id": id, "c": c, "v": v])
    }
}

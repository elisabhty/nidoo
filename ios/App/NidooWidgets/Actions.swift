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
    case menthe, lavande, aurore, miel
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

    @Parameter(title: "Fond", default: .menthe)
    var nuance: NuanceListe

    @Parameter(title: "Mode discret", default: false)
    var discret: Bool
}

// ───────── Les attentions ─────────

struct EnvoyerAttention: AppIntent {
    static var title: LocalizedStringResource = "Envoyer une attention"
    static var isDiscoverable: Bool = false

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
        let a = self.a, k = self.k
        await Action.faire("attention", ["a": a, "k": k]) { local in
            local.envoi = Local.Envoi(a: a, k: k, le: Date().timeIntervalSince1970, s: Scenes.derniere(a: a, k: k))
        }
        return .result()
    }
}

/// Le bouton du Centre de contrôle : un bisou au dernier proche à avoir pensé à moi.
struct BisouAuProche: AppIntent {
    static var title: LocalizedStringResource = "Envoyer un bisou"
    static var description = IntentDescription("Envoie un bisou au dernier proche qui a pensé à toi.")

    func perform() async throws -> some IntentResult {
        guard let etat = await Source.etat(), let proche = etat.proche(nil, avecTelephone: true) else { return .result() }
        await Action.faire("attention", ["a": proche.id, "k": "bisou"]) { local in
            local.envoi = Local.Envoi(a: proche.id, k: "bisou", le: Date().timeIntervalSince1970, s: Scenes.derniere(a: proche.id, k: "bisou"))
        }
        return .result()
    }
}

struct ChoisirHumeur: AppIntent {
    static var title: LocalizedStringResource = "Dire mon humeur"
    static var isDiscoverable: Bool = false

    @Parameter(title: "Humeur")
    var h: String

    init() {}
    init(h: String) { self.h = h }

    func perform() async throws -> some IntentResult {
        await Action.faire("humeur", ["h": h]) { local in
            // Tous les formats reviennent à la page de l’humeur confirmée.
            local.pageHumeur = nil
        }
        return .result()
    }
}

/// « Mon humeur » en petit : les autres humeurs (Elisa, 20 déc. : « pouvoir voir tous les états »). Un widget ne défile
/// pas : deux flèches changent de page, sans réseau.
struct PageHumeur: AppIntent {
    static var title: LocalizedStringResource = "Autres humeurs"
    static var isDiscoverable: Bool = false

    @Parameter(title: "Page")
    var page: Int

    init() {}
    init(page: Int) { self.page = page }

    func perform() async throws -> some IntentResult {
        var local = Memoire.local
        local.pageHumeur = page
        Memoire.local = local
        WidgetCenter.shared.reloadTimelines(ofKind: "NidooHumeur")
        return .result()
    }
}

// ───────── Organiser ─────────

/// Demander un état précis permet de rejouer le même toucher sans inverser le cœur.
struct CoeurPhoto: AppIntent {
    static var title: LocalizedStringResource = "Réagir à la photo"
    static var isDiscoverable: Bool = false

    @Parameter(title: "Photo") var photo: String
    @Parameter(title: "J’aime") var aimer: Bool

    init() {}
    init(photo: String, aimer: Bool) {
        self.photo = photo
        self.aimer = aimer
    }

    func perform() async throws -> some IntentResult {
        await Action.envoyer("widget_photo_coeur", ["p_photo": photo, "p_aimer": aimer])
        return .result()
    }
}

struct CocherTache: AppIntent {
    static var title: LocalizedStringResource = "Cocher"
    static var isDiscoverable: Bool = false

    @Parameter(title: "Tâche")
    var id: String

    init() {}
    init(id: String) { self.id = id }

    func perform() async throws -> some IntentResult {
        let id = self.id
        // faite : elle ne sonne plus à son heure
        let type = Memoire.etat()?.liste.first { $0.id == id }?.k
        await Action.faire("tache", ["id": id, "fait": true]) { local in
            if let type {
                local.validation = .init(liste: type == "course" ? "courses" : "taches", le: Date().timeIntervalSince1970)
            }
            RappelTache.retirer([id], maison: Partage.texte("famille") ?? "")
        }
        return .result()
    }
}

struct Voter: AppIntent {
    static var title: LocalizedStringResource = "Voter"
    static var isDiscoverable: Bool = false

    @Parameter(title: "Sondage")
    var id: String
    @Parameter(title: "Choix")
    var c: Int

    init() {}
    init(id: String, c: Int) {
        self.id = id
        self.c = c
    }

    func perform() async throws -> some IntentResult {
        await Action.faire("vote", ["id": id, "c": c])
        return .result()
    }
}

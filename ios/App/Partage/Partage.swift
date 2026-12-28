import ActivityKit
import Foundation

/// Ce que l'appli et ses widgets se partagent, dans le groupe d'apps : la clé widget que l'appli a reçue du serveur,
/// le dernier état connu de la maison, et les images des personnages (dessinées par l'appli).
enum Partage {
    static let groupe = "group.com.getupworkspace.nidoo"
    /// nidoo://ouvrir/organiser : un widget ouvre l'appli au bon endroit
    static let schema = "nidoo"

    /// Le groupe d'apps lui-même : ce qui vaut pour tout le téléphone. Ce qui appartient à une maison passe par `reglages`.
    static var commun: UserDefaults { UserDefaults(suiteName: groupe) ?? .standard }

    /// Les réglages, vus de la maison où l'on est (Maison.ici) : chacune a son tiroir, elles ne se mélangent jamais.
    static var reglages: Tiroir {
        _ = Tiroir.pret
        return Tiroir(maison: Maison.ici)
    }

    static var dossier: URL {
        FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: groupe) ?? FileManager.default.temporaryDirectory
    }

    static var dossierPersos: URL {
        let u = dossier.appendingPathComponent("persos", isDirectory: true)
        try? FileManager.default.createDirectory(at: u, withIntermediateDirectories: true)
        return u
    }

    /// Le buste d'un proche (PNG, fond transparent).
    static func fichierPerso(_ id: String) -> URL {
        let propre = id.replacingOccurrences(of: "/", with: "_").replacingOccurrences(of: "..", with: "_")
        return dossierPersos.appendingPathComponent(propre + ".png")
    }

    /// Un réglage : dans le groupe d'apps (l'appli, les widgets), ou dans le trousseau partagé (l'extension Siri : Coffre.swift).
    static func texte(_ k: String) -> String? {
        #if NIDOO_SIRI
        return Coffre.reglages[k]
        #else
        return reglages.string(forKey: k)
        #endif
    }

    static var url: String? { texte("url") }
    static var apikey: String? { texte("apikey") }
    static var cle: String? { texte("cle") }
    /// L'appli a-t-elle déjà donné sa clé aux widgets ?
    static var branche: Bool { !(cle ?? "").isEmpty && !(url ?? "").isEmpty && !(apikey ?? "").isEmpty }

    /// `chez` : la maison du widget qu'on touche ; l'appli l'ouvre d'abord (App.tsx, « chez/<maison>/… »).
    static func lien(_ ou: String, chez maison: String? = nil) -> URL {
        let avant = maison.map { "chez/\($0)/" } ?? ""
        return URL(string: "\(schema)://ouvrir/\(avant)\(ou)")!
    }
}

/// L'activité en direct « prochain rendez-vous » (Elisa, 25 novembre : « l'île dynamique, l'activité de l'écran ») :
/// l'écran verrouillé et l'île dynamique comptent le temps qu'il reste, sans serveur — c'est iOS qui fait défiler
/// le compte à rebours. L'appli la lance (NidooPlugin), l'extension des widgets la dessine (VuesOrganisation).
@available(iOS 16.2, *)
struct RendezVous: ActivityAttributes {
    struct ContentState: Codable, Hashable {
        var titre: String
        var debut: Date
        /// « Cabinet du Dr Martin, Annecy », « Avec Léa » : facultatifs
        var lieu: String?
        var avec: String?
        /// L'heure venue, ce que l'île propose d'un toucher à la place de « C'est l'heure » (Elisa, 19 déc.) :
        /// "billet" (la pièce jointe), "visio" (rejoindre), "route" (l'itinéraire) ; nil : « C'est l'heure ».
        var apres: String? = nil
        /// Sa pièce jointe : "billet", "image", "pdf", "fichier" ou "fichiers" (Elisa, 26 déc. : tout s'appelait « Billet »).
        var piece: String? = nil
        /// Ceux qui viennent (leurs identifiants, trois au plus : on voit leurs têtes), et depuis quand on compte : la
        /// barre qui avance de la maison au rendez-vous (Elisa, 25 déc. : « améliore le design de l'île dynamique »).
        var gens: [String]? = nil
        var depuis: Date? = nil
    }

    /// l'événement de l'agenda, et son genre (evenement, rdv, anniversaire) pour l'illustration
    var id: String
    var genre: String
    /// sa maison, quand on en a plusieurs (28 déc.)
    var maison: String? = nil
}

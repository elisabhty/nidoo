import Foundation

// « Ses deux maisons » (Elisa, 25 déc.) : ce que ce téléphone garde du planning, et comment il le relit. Le planning est privé :
// il ne quitte pas les réglages de l'appli, dans le tiroir de sa maison (Maisons.swift) : il s'efface quand on la quitte, qu'on change de compte, et dès que le serveur dit qu'il
// n'est plus partagé. Les règles sont dans DeuxRegles.swift, le dessin dans NidooWidgets/VuesDeux.swift.

enum DeuxMemoire {
    static let genre = "NidooDeux"
    private static var d: Tiroir { Partage.reglages }

    static func oublier() { for k in ["deux", "deux_le"] { d.removeObject(forKey: k) } }

    static var etat: DeuxEtat? { d.data(forKey: "deux").flatMap { try? JSONDecoder().decode(DeuxEtat.self, from: $0) } }

    /// Il y a combien de secondes on l'a lu.
    static var age: Double { Date().timeIntervalSince1970 - d.double(forKey: "deux_le") }

    /// Relit le planning ; sans réseau, celui d'avant reste bon (le widget sait calculer les jours suivants tout seul).
    static func actualiser() async -> DeuxEtat? {
        let cle = Partage.cle
        if let data = await NuitsServeur.demander("widget_deux").data, let e = try? JSONDecoder().decode(DeuxEtat.self, from: data),
           // (une autre maison pendant la question : cette réponse n'est plus pour elle)
           Partage.cle == cle, let propre = try? JSONEncoder().encode(e) {
            d.set(propre, forKey: "deux")
            d.set(Date().timeIntervalSince1970, forKey: "deux_le")
        }
        return etat
    }
}

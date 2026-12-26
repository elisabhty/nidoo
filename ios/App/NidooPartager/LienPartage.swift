import Foundation

/// Le lien, dans ce qu'une autre appli partage (Elisa, 26 déc. : « Partager › NIDOO » depuis TikTok, Instagram ou Safari) :
/// les mêmes règles que la page (src/lib/lienImport.ts, `lienPartage`). Vérifié par ci/partager/essais.swift.
enum LienPartage {
    /// Une vraie adresse de site : ni « mailto: », ni un nom et un mot de passe glissés dedans, ni une adresse sans fin.
    static func bon(_ u: URL) -> Bool {
        guard let s = u.scheme?.lowercased(), s == "https" || s == "http", let h = u.host, h.contains("."), u.user == nil, u.password == nil else { return false }
        return u.absoluteString.count <= 2_000
    }

    /// Le premier lien d'un texte : « Regarde ça https://vm.tiktok.com/xyz/ ».
    static func dans(_ texte: String) -> URL? {
        guard texte.count <= 20_000, let d = try? NSDataDetector(types: NSTextCheckingResult.CheckingType.link.rawValue) else { return nil }
        return d.matches(in: texte, range: NSRange(texte.startIndex..., in: texte)).compactMap(\.url).first(where: bon)
    }

    /// « partage/aHR0cHM6Ly9… » : le chemin que l'appli reçoit (base64 des adresses : ni « / », ni « + », ni « = »).
    static func chemin(_ u: URL) -> String {
        "partage/" + Data(u.absoluteString.utf8).base64EncodedString()
            .replacingOccurrences(of: "+", with: "-").replacingOccurrences(of: "/", with: "_").replacingOccurrences(of: "=", with: "")
    }
}

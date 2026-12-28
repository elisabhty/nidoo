import Foundation
import Security

/// Ce que l'appli prête à l'extension Siri (NidooSiri), dans le trousseau partagé de l'iPhone : où joindre le serveur, la clé
/// widget, ce que Siri sait de la maison ; et, dans l'autre sens, ce qui a été dit sans réseau. Les widgets, eux, passent par le
/// groupe d'apps ; pour l'extension Siri, la clé d'envoi TestFlight ne peut pas créer ce lien chez Apple, alors que le
/// trousseau partagé n'en demande pas. « ThisDeviceOnly » : rien ne part dans iCloud ni dans une sauvegarde.
enum Coffre {
    /// « RN77C85JG4. » : le préfixe de l'équipe, écrit dans Info.plist à la compilation.
    private static let groupe = (Bundle.main.object(forInfoDictionaryKey: "NidooPrefixe") as? String ?? "") + "com.getupworkspace.nidoo.partage"

    private static func base(_ nom: String) -> [String: Any] {
        [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: "com.getupworkspace.nidoo.partage", kSecAttrAccount as String: nom, kSecAttrAccessGroup as String: groupe]
    }

    static func lire(_ nom: String) -> Data? {
        var q = base(nom)
        q[kSecReturnData as String] = true
        q[kSecMatchLimit as String] = kSecMatchLimitOne
        var r: CFTypeRef?
        return SecItemCopyMatching(q as CFDictionary, &r) == errSecSuccess ? r as? Data : nil
    }

    @discardableResult
    static func ecrire(_ nom: String, _ d: Data?) -> Bool {
        guard let d else { return SecItemDelete(base(nom) as CFDictionary) == errSecSuccess }
        if SecItemUpdate(base(nom) as CFDictionary, [kSecValueData as String: d] as CFDictionary) == errSecSuccess { return true }
        var q = base(nom)
        q[kSecValueData as String] = d
        q[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
        return SecItemAdd(q as CFDictionary, nil) == errSecSuccess
    }

    /// Tout ce dont le nom commence par `debut`, par son nom entier. (Une demande de Siri = une entrée : l'appli et l'extension écrivent
    /// et effacent chacune la leur, sans jamais relire puis réécrire celles de l'autre.)
    static func tous(_ debut: String) -> [String: Data] {
        let q: [String: Any] = [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: "com.getupworkspace.nidoo.partage", kSecAttrAccessGroup as String: groupe,
                                kSecMatchLimit as String: kSecMatchLimitAll, kSecReturnAttributes as String: true, kSecReturnData as String: true]
        var r: CFTypeRef?
        guard SecItemCopyMatching(q as CFDictionary, &r) == errSecSuccess, let l = r as? [[String: Any]] else { return [:] }
        var o: [String: Data] = [:]
        for x in l { if let nom = x[kSecAttrAccount as String] as? String, nom.hasPrefix(debut), let d = x[kSecValueData as String] as? Data { o[nom] = d } }
        return o
    }

    /// Les réglages prêtés, lus une fois par demande.
    static var reglages: [String: String] { lire("reglages").flatMap { try? JSONDecoder().decode([String: String].self, from: $0) } ?? [:] }

    /// L'appli y dépose ce qu'elle a (à chaque changement, et au lancement) ; plus de maison : elle l'efface.
    static func deposer() {
        var r: [String: String] = [:]
        for k in ["url", "apikey", "cle", "famille", "moi", "siri_contexte", "langue"] { r[k] = Partage.reglages.string(forKey: k) }
        ecrire("reglages", r["cle"] == nil ? nil : try? JSONEncoder().encode(r))
    }
}

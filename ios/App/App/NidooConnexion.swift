import AuthenticationServices
import Capacitor
import CryptoKit
import UIKit

// « Continuer avec Apple », « Continuer avec Google » (Elisa, 22 déc.). Le strict minimum est ici : la feuille d'Apple, et une
// page web de connexion (celle de Google) dans la fenêtre sûre d'iOS. Tout le reste (quel identifiant, quelles adresses, quoi
// faire du jeton) est dans la page (src/lib/connexion.ts) et se corrige à distance, sans nouveau build.
extension NidooPlugin {
    /// { nonce } → { jeton, code } (le jeton d'identité signé par Apple), ou { annule: true } si la feuille est refermée.
    /// Apple reçoit l'empreinte du nonce ; le serveur reçoit le nonce lui-même et compare.
    @objc func connexionApple(_ call: CAPPluginCall) {
        DispatchQueue.main.async { Connexion.partagee.apple(call, fenetre: self.bridge?.viewController?.view.window) }
    }

    /// { url, schema } → { url } : l'adresse de retour (schema:/…), ou { annule: true }.
    @objc func connexionWeb(_ call: CAPPluginCall) {
        DispatchQueue.main.async { Connexion.partagee.web(call, fenetre: self.bridge?.viewController?.view.window) }
    }
}

final class Connexion: NSObject {
    static let partagee = Connexion()
    private var appelApple: CAPPluginCall?
    private var feuille: ASAuthorizationController?
    private var seance: ASWebAuthenticationSession?
    private weak var fenetre: UIWindow?

    func apple(_ call: CAPPluginCall, fenetre: UIWindow?) {
        // deux touchers : la première feuille reste la bonne
        guard appelApple == nil else { return call.resolve(["annule": true]) }
        self.fenetre = fenetre
        appelApple = call
        let demande = ASAuthorizationAppleIDProvider().createRequest()
        demande.requestedScopes = [.email]
        if let nonce = call.getString("nonce"), !nonce.isEmpty {
            demande.nonce = SHA256.hash(data: Data(nonce.utf8)).map { String(format: "%02x", $0) }.joined()
        }
        let feuille = ASAuthorizationController(authorizationRequests: [demande])
        feuille.delegate = self
        feuille.presentationContextProvider = self
        self.feuille = feuille
        feuille.performRequests()
    }

    private func finApple(_ rendre: (CAPPluginCall) -> Void) {
        if let appel = appelApple { rendre(appel) }
        appelApple = nil
        feuille = nil
    }

    func web(_ call: CAPPluginCall, fenetre: UIWindow?) {
        guard let texte = call.getString("url"), let url = URL(string: texte), url.scheme == "https",
              let schema = call.getString("schema"), !schema.isEmpty else { return call.reject("adresse illisible", "ADRESSE") }
        self.fenetre = fenetre
        seance?.cancel()
        let seance = ASWebAuthenticationSession(url: url, callbackURLScheme: schema) { [weak self] retour, erreur in
            DispatchQueue.main.async {
                self?.seance = nil
                if let retour { return call.resolve(["url": retour.absoluteString]) }
                if let e = erreur as? ASWebAuthenticationSessionError, e.code == .canceledLogin { return call.resolve(["annule": true]) }
                call.reject(erreur?.localizedDescription ?? "connexion impossible", "ECHEC")
            }
        }
        seance.presentationContextProvider = self
        self.seance = seance
        if !seance.start() {
            self.seance = nil
            call.reject("connexion impossible", "ECHEC")
        }
    }
}

extension Connexion: ASAuthorizationControllerDelegate {
    func authorizationController(controller: ASAuthorizationController, didCompleteWithAuthorization authorization: ASAuthorization) {
        guard let identite = authorization.credential as? ASAuthorizationAppleIDCredential,
              let donnees = identite.identityToken, let jeton = String(data: donnees, encoding: .utf8) else {
            return finApple { $0.reject("jeton absent", "ECHEC") }
        }
        // le code sert au serveur pour couper le lien avec Apple quand on supprime son compte
        let code = identite.authorizationCode.flatMap { String(data: $0, encoding: .utf8) }
        finApple { $0.resolve(["jeton": jeton, "code": code ?? ""]) }
    }

    func authorizationController(controller: ASAuthorizationController, didCompleteWithError error: Error) {
        if let e = error as? ASAuthorizationError, e.code == .canceled { return finApple { $0.resolve(["annule": true]) } }
        finApple { $0.reject(error.localizedDescription, "ECHEC") }
    }
}

extension Connexion: ASAuthorizationControllerPresentationContextProviding, ASWebAuthenticationPresentationContextProviding {
    func presentationAnchor(for controller: ASAuthorizationController) -> ASPresentationAnchor { fenetre ?? ASPresentationAnchor() }
    func presentationAnchor(for session: ASWebAuthenticationSession) -> ASPresentationAnchor { fenetre ?? ASPresentationAnchor() }
}

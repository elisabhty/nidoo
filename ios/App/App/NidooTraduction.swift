import Capacitor
import SwiftUI
import Translation
import UIKit

/// Les étapes d'une recette étrangère, dites dans la langue du téléphone (Elisa, 27 déc. : « corrige ») : la traduction d'Apple,
/// dans l'iPhone, gratuite, sans rien envoyer (iOS 18 et plus). La page ne la demande que pour ce que l'appli ne sait pas dire
/// elle-même (src/lib/traduction.ts). Sur l'iPhone simulé, elle n'existe pas : le texte reste dans ses mots.
extension NidooPlugin {
    /// « prete » : les deux langues sont dans l'iPhone ; « a-telecharger » : il les demandera une fois ; « non » : pas ici.
    @objc func traductionEtat(_ call: CAPPluginCall) {
        guard #available(iOS 18.0, *), let de = call.getString("de"), let vers = call.getString("vers") else { return call.resolve(["etat": "non"]) }
        Task {
            let e = await LanguageAvailability().status(from: Locale.Language(identifier: de), to: Locale.Language(identifier: vers))
            call.resolve(["etat": e == .installed ? "prete" : e == .supported ? "a-telecharger" : "non"])
        }
    }

    /// Traduit des textes, dans l'ordre. Les langues manquent : l'iPhone propose de les télécharger ; un refus rend une erreur.
    @objc func traduire(_ call: CAPPluginCall) {
        guard #available(iOS 18.0, *), let de = call.getString("de"), let vers = call.getString("vers"), let textes = call.getArray("textes", String.self), !textes.isEmpty else { return call.reject("Pas de traduction ici", "indisponible") }
        DispatchQueue.main.async {
            guard let page = self.bridge?.viewController else { return call.reject("Pas de vue", "indisponible") }
            // Apple ne donne sa traduction qu'à une vue SwiftUI à l'écran : un point invisible, retiré dès que c'est fini
            var hote: UIViewController?
            let vue = VueTraduction(textes: textes, langues: .init(source: Locale.Language(identifier: de), target: Locale.Language(identifier: vers))) { resultat in
                DispatchQueue.main.async {
                    guard let h = hote else { return }
                    hote = nil
                    h.willMove(toParent: nil)
                    h.view.removeFromSuperview()
                    h.removeFromParent()
                    switch resultat {
                    case .success(let t): call.resolve(["textes": t])
                    case .failure(let e): call.reject(e.localizedDescription, "echec")
                    }
                }
            }
            let h = UIHostingController(rootView: vue)
            hote = h
            h.view.frame = CGRect(x: 0, y: 0, width: 1, height: 1)
            h.view.backgroundColor = .clear
            h.view.isUserInteractionEnabled = false
            h.view.accessibilityElementsHidden = true
            page.addChild(h)
            page.view.addSubview(h.view)
            h.didMove(toParent: page)
        }
    }
}

@available(iOS 18.0, *)
private struct VueTraduction: View {
    let textes: [String]
    let langues: TranslationSession.Configuration
    let fini: (Result<[String], Error>) -> Void

    var body: some View {
        Color.clear.translationTask(langues) { session in
            do {
                let reponses = try await session.translations(from: textes.enumerated().map { TranslationSession.Request(sourceText: $0.element, clientIdentifier: String($0.offset)) })
                var dits = textes
                for r in reponses { if let i = r.clientIdentifier.flatMap(Int.init), dits.indices.contains(i) { dits[i] = r.targetText } }
                fini(.success(dits))
            } catch {
                fini(.failure(error))
            }
        }
    }
}

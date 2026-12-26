import Foundation
import UIKit
import Capacitor
import AVFoundation
import AVKit

// Dans son propre fichier (comme NidooPhotos.swift) : AVKit n'a rien à faire avec WidgetKit, importé par
// NidooPlugin.swift. La méthode reste déclarée dans la liste de NidooPlugin.swift (pluginMethods).

/// Le diaporama sur la télé, dans le lecteur vidéo d'Apple (celui des applis vidéo) : son bouton AirPlay envoie la
/// vidéo à la télé (Apple TV ou télé compatible AirPlay).
/// Elisa, 19 déc. : avec le lecteur de la page web, la télé Samsung n'a jamais reçu la vidéo (WebKit la charge lui-même
/// et ne lui donne pas l'adresse). Ensuite, avec la vidéo téléchargée dans le téléphone, la télé restait à 0:00 : les
/// télés AirPlay lisent ce que lisent Netflix ou YouTube, une adresse en ligne qu'elles vont chercher elles-mêmes, en flux
/// HLS. Le lecteur joue donc directement l'adresse reçue (la liste principale du flux HLS préparé par la page, ou la
/// vidéo MP4 si le découpage a échoué).
/// → { etat: 'ouvert' } dès que le lecteur est à l'écran.
extension NidooPlugin {
    /// La clé du gardien posé sur le lecteur (voir GardienTele).
    private static var cleGardienTele: UInt8 = 0

    @objc func lireSurTele(_ call: CAPPluginCall) {
        guard let adresse = call.getString("url"), let source = URL(string: adresse), source.scheme == "https" else {
            call.reject("Adresse de la vidéo manquante")
            return
        }
        let titre = call.getString("titre") ?? "Diaporama"
        DispatchQueue.main.async {
            self.montrerLecteurTele(source, titre: titre, call: call)
        }
    }

    private func montrerLecteurTele(_ source: URL, titre: String, call: CAPPluginCall) {
        guard let vue = bridge?.viewController else {
            call.reject("Pas de vue")
            return
        }
        // le son « vidéo » d'iOS : c'est lui qui ouvre AirPlay à la vidéo (et pas seulement au son) ; on remet celui
        // d'avant quand le lecteur se ferme
        let session = AVAudioSession.sharedInstance()
        let avant = (categorie: session.category, mode: session.mode, options: session.categoryOptions)
        do {
            try session.setCategory(.playback, mode: .moviePlayback, policy: .longFormVideo)
        } catch {
            try? session.setCategory(.playback, mode: .moviePlayback)
        }
        try? session.setActive(true)

        let element = AVPlayerItem(url: source)
        let nom = AVMutableMetadataItem()
        nom.identifier = .commonIdentifierTitle
        nom.value = titre as NSString
        nom.extendedLanguageTag = "und"
        element.externalMetadata = [nom]
        let lecteur = AVPlayer(playerItem: element)
        lecteur.allowsExternalPlayback = true
        lecteur.usesExternalPlaybackWhileExternalScreenIsActive = true

        let ecran = AVPlayerViewController()
        ecran.player = lecteur
        ecran.modalPresentationStyle = .fullScreen
        objc_setAssociatedObject(ecran, &NidooPlugin.cleGardienTele, GardienTele {
            try? AVAudioSession.sharedInstance().setCategory(avant.categorie, mode: avant.mode, options: avant.options)
        }, .OBJC_ASSOCIATION_RETAIN_NONATOMIC)

        var dessus = vue
        while let p = dessus.presentedViewController { dessus = p }
        dessus.present(ecran, animated: true) { lecteur.play() }
        call.resolve(["etat": "ouvert"])
    }
}

/// Posé sur le lecteur : quand il est fermé (et libéré), remet le son de l'appli comme avant.
private final class GardienTele: NSObject {
    private let fin: () -> Void
    init(_ fin: @escaping () -> Void) { self.fin = fin }
    deinit { fin() }
}

/// L'écran est-il couché en ce moment ? Lu par AppDelegate : le réglage de l'appli (Info.plist) reste « debout ».
enum EcranCouche {
    static var oui = false
}

/// Le diaporama en plein écran (Elisa, 26 déc. : « si on recopie l'écran sur la télé, l'image reste petite »). L'iPhone
/// bloqué debout envoyait à la télé un écran debout : le film n'en occupait qu'un quart. Ici, l'appli elle-même se couche, la
/// recopie avec, et le film remplit la télé. `allume` : l'écran ne s'éteint pas tant que le film joue (recopié, la télé
/// s'éteignait avec lui).
/// → { couche } : ce qui est demandé maintenant.
extension NidooPlugin {
    @objc func ecran(_ call: CAPPluginCall) {
        let couche = call.getBool("couche") ?? false
        let allume = call.getBool("allume") ?? false
        DispatchQueue.main.async {
            UIApplication.shared.isIdleTimerDisabled = allume
            guard EcranCouche.oui != couche else { return call.resolve(["couche": couche]) }
            EcranCouche.oui = couche
            let vue = self.bridge?.viewController
            (vue as? CAPBridgeViewController)?.supportedOrientations = couche
                ? [UIInterfaceOrientation.landscapeRight.rawValue, UIInterfaceOrientation.landscapeLeft.rawValue]
                : [UIInterfaceOrientation.portrait.rawValue]
            if #available(iOS 16.0, *) {
                vue?.setNeedsUpdateOfSupportedInterfaceOrientations()
                vue?.view.window?.windowScene?.requestGeometryUpdate(.iOS(interfaceOrientations: couche ? .landscapeRight : .portrait)) { erreur in
                    CAPLog.print("Nidoo : l'écran n'a pas tourné, \(erreur.localizedDescription)")
                }
            } else {
                UIDevice.current.setValue((couche ? UIInterfaceOrientation.landscapeRight : .portrait).rawValue, forKey: "orientation")
                UIViewController.attemptRotationToDeviceOrientation()
            }
            call.resolve(["couche": couche])
        }
    }
}

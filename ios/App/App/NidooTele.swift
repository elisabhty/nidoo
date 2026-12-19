import Foundation
import UIKit
import Capacitor
import AVFoundation
import AVKit

// Dans son propre fichier (comme NidooPhotos.swift) : AVKit n'a rien à faire avec WidgetKit, importé par
// NidooPlugin.swift. La méthode reste déclarée dans la liste de NidooPlugin.swift (pluginMethods).

/// Le diaporama sur la télé (Elisa, 19 déc. : « le AirPlay ne fonctionne pas pour le diaporama », une télé Samsung
/// choisie dans le lecteur plein écran). Le lecteur de la page web (WebKit) charge la vidéo lui-même : il ne donnait pas
/// son adresse à la télé, qui ne l'a jamais demandée (journal du stockage : seul l'iPhone l'a lue). Ici, c'est le lecteur
/// d'Apple qui joue la vidéo, celui des applis vidéo : son bouton AirPlay envoie l'image et le son à la télé (Apple TV ou
/// télé compatible AirPlay).
/// La vidéo mise en ligne pour la télé est d'abord téléchargée, puis réécrite telle quelle (sans la recompresser) en MP4
/// classique, avec sa durée au début : celle de l'enregistreur de la page est découpée en morceaux, que certaines télés
/// lisent mal. Si la réécriture échoue, on joue la vidéo d'origine.
/// → { etat: 'ouvert' } dès que le lecteur est à l'écran.
extension NidooPlugin {
    private static var dossierTele: URL {
        FileManager.default.temporaryDirectory.appendingPathComponent("tele", isDirectory: true)
    }

    /// La clé du gardien posé sur le lecteur (voir GardienTele).
    private static var cleGardienTele: UInt8 = 0

    @objc func lecteurTele(_ call: CAPPluginCall) {
        guard let adresse = call.getString("url"), let source = URL(string: adresse), source.scheme == "https" else {
            call.reject("Adresse de la vidéo manquante")
            return
        }
        let titre = call.getString("titre") ?? "Diaporama"
        let dossier = NidooPlugin.dossierTele
        URLSession.shared.downloadTask(with: source) { telecharge, reponse, erreur in
            let statut = (reponse as? HTTPURLResponse)?.statusCode ?? 200
            guard erreur == nil, let telecharge = telecharge, (200..<300).contains(statut) else {
                call.reject("Vidéo introuvable")
                return
            }
            // le fichier téléchargé disparaît à la fin de ce bloc : on le range tout de suite
            let fichiers = FileManager.default
            try? fichiers.removeItem(at: dossier)
            let brut = dossier.appendingPathComponent("source.mp4")
            do {
                try fichiers.createDirectory(at: dossier, withIntermediateDirectories: true)
                try fichiers.moveItem(at: telecharge, to: brut)
            } catch {
                call.reject("Vidéo illisible")
                return
            }
            let propre = dossier.appendingPathComponent("diaporama.mp4")
            NidooPlugin.remettreAuPropre(brut, vers: propre) { ok in
                // (le pont vit autant que l'appli : on peut le garder ici)
                DispatchQueue.main.async {
                    self.montrerLecteurTele(ok ? propre : brut, titre: titre, call: call)
                }
            }
        }.resume()
    }

    /// Réécrit la vidéo sans la recompresser (« passthrough ») en MP4 classique, prêt à être lu en continu.
    private static func remettreAuPropre(_ source: URL, vers cible: URL, fini: @escaping (Bool) -> Void) {
        guard let export = AVAssetExportSession(asset: AVURLAsset(url: source), presetName: AVAssetExportPresetPassthrough) else {
            fini(false)
            return
        }
        export.outputURL = cible
        export.outputFileType = .mp4
        export.shouldOptimizeForNetworkUse = true
        export.exportAsynchronously {
            fini(export.status == .completed)
        }
    }

    private func montrerLecteurTele(_ fichier: URL, titre: String, call: CAPPluginCall) {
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

        let element = AVPlayerItem(url: fichier)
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

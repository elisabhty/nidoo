import Foundation
import UIKit
import Capacitor
import PhotosUI
import ImageIO
import UniformTypeIdentifiers

// Dans son propre fichier, et sans « import WidgetKit » : avec Xcode 26, un fichier qui importe à la fois WidgetKit et
// PhotosUI ne voit plus PHPickerViewController (« cannot find type in scope »), et NidooPlugin.swift a besoin de
// WidgetKit. La méthode reste déclarée dans la liste de NidooPlugin.swift (pluginMethods).

/// « Choisir dans la photothèque », directement (Elisa, 14 déc. : « ça fait bizarre qu'il y ait "choisir la
/// photothèque" en plein milieu, sans panneau, sans rien »). Un champ de fichier de la page web ne peut qu'ouvrir le petit
/// menu d'iOS (Photothèque / Prendre une photo / Choisir le fichier) ; ici, la photothèque d'Apple s'ouvre tout de suite,
/// par-dessus l'appli. Elle tourne hors de l'appli : aucune autorisation à demander, NIDOO ne voit que les photos
/// choisies. Chaque photo est rendue en JPEG, droite, 4096 points au plus (un HEIC de 48 mégapixels ne passe pas tel
/// quel dans la page), dans le dossier temporaire de l'appli, vidé au choix suivant.
/// → { annule, fichiers: [{ chemin, nom, type }] }, dans l'ordre où elles ont été touchées.
extension NidooPlugin: PHPickerViewControllerDelegate {
    /// Les photos préparées, une case par photo choisie (les préparations finissent dans le désordre).
    private final class Recolte: @unchecked Sendable {
        private let verrou = NSLock()
        private var cases: [[String: String]?]
        init(_ n: Int) { cases = Array(repeating: nil, count: n) }
        func poser(_ i: Int, _ fichier: [String: String]) {
            verrou.lock()
            cases[i] = fichier
            verrou.unlock()
        }
        var fichiers: [[String: String]] {
            verrou.lock()
            defer { verrou.unlock() }
            return cases.compactMap { $0 }
        }
    }

    private static var dossierPhotos: URL {
        FileManager.default.temporaryDirectory.appendingPathComponent("phototheque", isDirectory: true)
    }

    @objc func choisirPhotos(_ call: CAPPluginCall) {
        let combien = Swift.max(1, call.getInt("max") ?? 1)
        DispatchQueue.main.async { [weak self] in
            guard let self, let vue = self.bridge?.viewController else {
                call.reject("Pas de vue")
                return
            }
            var reglages = PHPickerConfiguration()
            reglages.filter = .images
            reglages.selectionLimit = combien
            reglages.preferredAssetRepresentationMode = .current
            let fiche = PHPickerViewController(configuration: reglages)
            fiche.delegate = self
            self.appelPhotos?.resolve(["annule": true, "fichiers": [[String: String]]()])
            self.appelPhotos = call
            var dessus = vue
            while let p = dessus.presentedViewController { dessus = p }
            dessus.present(fiche, animated: true)
        }
    }

    public func picker(_ picker: PHPickerViewController, didFinishPicking results: [PHPickerResult]) {
        picker.dismiss(animated: true)
        guard let call = appelPhotos else { return }
        appelPhotos = nil
        if results.isEmpty {
            call.resolve(["annule": true, "fichiers": [[String: String]]()])
            return
        }
        let dossier = NidooPlugin.dossierPhotos
        try? FileManager.default.removeItem(at: dossier)
        try? FileManager.default.createDirectory(at: dossier, withIntermediateDirectories: true)
        let recolte = Recolte(results.count)
        let groupe = DispatchGroup()
        let image = UTType.image.identifier
        for (i, choix) in results.enumerated() where choix.itemProvider.hasItemConformingToTypeIdentifier(image) {
            groupe.enter()
            // le fichier prêté par la photothèque disparaît à la sortie de ce bloc : on en tire le JPEG tout de suite
            choix.itemProvider.loadFileRepresentation(forTypeIdentifier: image) { url, _ in
                defer { groupe.leave() }
                guard let url, let cible = NidooPlugin.enJpeg(url, vers: dossier.appendingPathComponent("photo-\(i).jpg")) else { return }
                let nom = url.deletingPathExtension().lastPathComponent
                recolte.poser(i, ["chemin": cible.path, "nom": (nom.isEmpty ? "photo-\(i)" : nom) + ".jpg", "type": "image/jpeg"])
            }
        }
        groupe.notify(queue: .main) {
            call.resolve(["annule": false, "fichiers": recolte.fichiers])
        }
    }

    /// Une image (HEIC, JPEG, PNG…) → un JPEG droit de 4096 points au plus ; nil si elle ne se lit pas.
    private static func enJpeg(_ source: URL, vers cible: URL) -> URL? {
        guard let lecture = CGImageSourceCreateWithURL(source as CFURL, nil) else { return nil }
        let reglages: [CFString: Any] = [
            kCGImageSourceCreateThumbnailFromImageAlways: true,
            kCGImageSourceCreateThumbnailWithTransform: true,
            kCGImageSourceThumbnailMaxPixelSize: 4096,
            kCGImageSourceShouldCacheImmediately: true,
        ]
        guard let image = CGImageSourceCreateThumbnailAtIndex(lecture, 0, reglages as CFDictionary),
              let ecriture = CGImageDestinationCreateWithURL(cible as CFURL, UTType.jpeg.identifier as CFString, 1, nil) else { return nil }
        CGImageDestinationAddImage(ecriture, image, [kCGImageDestinationLossyCompressionQuality: 0.9] as CFDictionary)
        return CGImageDestinationFinalize(ecriture) ? cible : nil
    }
}

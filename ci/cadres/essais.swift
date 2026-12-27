import CoreGraphics
import Foundation
import ImageIO

// Le cadre d'une photo que le widget coupe : ses restes s'en vont, et une photo sans cadre ne bouge pas (CadrePhoto.swift).
// swiftc ios/App/NidooWidgets/CadrePhoto.swift ci/cadres/essais.swift -parse-as-library -o cadres && ./cadres
@main struct Essais {
    static func lire(_ chemin: String) -> CGImage {
        let s = CGImageSourceCreateWithURL(URL(fileURLWithPath: chemin) as CFURL, nil)!
        return CGImageSourceCreateImageAtIndex(s, 0, nil)!
    }

    static func main() {
        let galerie = "ci/galerie/Galerie.xcassets", widgets = "ios/App/NidooWidgets/Assets.xcassets"
        // la photo, la forme du widget, et ce qu'il reste de sa largeur (de tant à tant ; rien : on n'y touche pas)
        let cas: [(String, CGFloat, ClosedRange<CGFloat>?)] = [
            ("\(galerie)/photo-pellicule.imageset/photo-pellicule.jpg", 1, 0.90...0.95),
            ("\(galerie)/photo-pellicule.imageset/photo-pellicule.jpg", 234.0 / 184, 0.90...0.95),
            ("\(galerie)/photo-polaroid.imageset/photo-polaroid.jpg", 1, 0.85...0.895),
            ("\(galerie)/photo-polaroid.imageset/photo-polaroid.jpg", 0.75, nil),
            ("\(widgets)/photo-exemple-1.imageset/photo-exemple-1.jpg", 0.6, nil),
            ("\(widgets)/photo-exemple-3.imageset/photo-exemple-3.jpg", 2, nil),
        ]
        var rates = 0
        for (chemin, forme, attendu) in cas {
            let cg = lire(chemin), r = CadrePhoto.dedans(cg, forme: forme), part = r.map { $0.width / CGFloat(cg.width) }
            let bon = attendu.map { a in part.map { a.contains($0) } ?? false } ?? (r == nil)
            print(bon ? "bien " : "RATÉ ", chemin.split(separator: "/").last!, "\(cg.width)×\(cg.height)", forme, "→", r.map { "\($0)" } ?? "rien", part ?? 1)
            if !bon { rates += 1 }
        }
        exit(rates == 0 ? 0 : 1)
    }
}

import CoreGraphics
import Foundation
import Vision

/// Lire un ticket de caisse sur l'iPhone (Elisa, 26 déc. : le budget) : les mots et leur place, par le lecteur de texte d'Apple.
/// Rien ne part ailleurs, et rien n'est gardé. Ce que disent ces mots (le magasin, le jour, le total) se retrouve dans
/// src/lib/ticket.ts. Sans UIKit : essayé aussi sur un Mac, avec de vraies images.
enum LireTicket {
    /// { t, x, y (le milieu), w, h, a (la pente), page }, en points de l'image, depuis le coin en haut à gauche.
    static func mots(_ image: CGImage, sens: CGImagePropertyOrientation = .up, page: Int = 0) -> [[String: Any]] {
        let demande = VNRecognizeTextRequest()
        demande.recognitionLevel = .accurate
        demande.recognitionLanguages = ["fr-FR", "en-US"]
        // (« TOM GRAPPE » n'est pas une faute à corriger)
        demande.usesLanguageCorrection = false
        do { try VNImageRequestHandler(cgImage: image, orientation: sens).perform([demande]) } catch { return [] }
        let couche = [.left, .right, .leftMirrored, .rightMirrored].contains(sens)
        let large = Double(couche ? image.height : image.width), haut = Double(couche ? image.width : image.height)
        return (demande.results ?? []).compactMap { r in
            guard let mot = r.topCandidates(1).first, mot.confidence > 0.25 else { return nil }
            let dx = Double(r.topRight.x - r.topLeft.x) * large, dy = Double(r.topLeft.y - r.topRight.y) * haut
            let b = r.boundingBox
            // la hauteur des lettres, pas celle du cadre droit qui les entoure quand la photo penche
            let h = Double(hypot((r.topLeft.x - r.bottomLeft.x) * large, (r.topLeft.y - r.bottomLeft.y) * haut))
            return ["t": mot.string, "x": Double(b.minX) * large, "y": (1 - Double(b.midY)) * haut, "w": Double(b.width) * large, "h": h, "a": abs(dx) > 1 ? dy / dx : 0, "page": page]
        }
    }

    /// Les pages d'un PDF (un ticket reçu par e-mail), dessinées pour être lues ; cinq au plus.
    static func pages(pdf: Data) -> [CGImage] {
        guard let source = CGDataProvider(data: pdf as CFData), let doc = CGPDFDocument(source), !doc.isEncrypted || doc.unlockWithPassword("") else { return [] }
        return (1...max(1, min(5, doc.numberOfPages))).compactMap { n in
            guard let page = doc.page(at: n) else { return nil }
            let cadre = page.getBoxRect(.cropBox), e = min(3, 2400 / max(cadre.width, cadre.height, 1))
            guard cadre.width > 1, cadre.height > 1,
                  let g = CGContext(data: nil, width: Int(cadre.width * e), height: Int(cadre.height * e), bitsPerComponent: 8, bytesPerRow: 0, space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue) else { return nil }
            g.setFillColor(CGColor(red: 1, green: 1, blue: 1, alpha: 1))
            g.fill(CGRect(x: 0, y: 0, width: g.width, height: g.height))
            g.scaleBy(x: e, y: e)
            g.translateBy(x: -cadre.minX, y: -cadre.minY)
            g.drawPDFPage(page)
            return g.makeImage()
        }
    }
}

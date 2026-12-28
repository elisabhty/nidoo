import CoreGraphics
import CoreImage
import Foundation
import Vision

/// Lire un ticket de caisse sur l'iPhone (Elisa, 26 déc. : le budget) : les mots et leur place, par le lecteur de texte d'Apple.
/// Rien ne part ailleurs, et rien n'est gardé. Ce que disent ces mots (le magasin, le jour, le total) se retrouve dans
/// src/lib/ticket.ts. Sans UIKit : essayé aussi sur un Mac, avec de vraies images.
enum LireTicket {
    private static let dessin = CIContext()
    private static func image(_ i: CIImage) -> CGImage? { dessin.createCGImage(i, from: i.extent.integral) }

    /// Les mots, et l'image telle qu'on l'a lue : droite. Une photo prise de travers est redressée et relue (le scanner d'Apple
    /// l'a déjà fait), une photo couchée est tournée.
    static func lire(_ original: CGImage, sens: CGImagePropertyOrientation = .up, page: Int = 0) -> (mots: [[String: Any]], image: CGImage) {
        var vue = sens == .up ? original : image(CIImage(cgImage: original).oriented(sens)) ?? original
        var lu = mots(vue, page: page)
        if abs(lu.angle) > 45, let droite = image(CIImage(cgImage: vue).oriented(abs(lu.angle) > 135 ? .down : lu.angle < 0 ? .left : .right)) {
            vue = droite
            lu = mots(vue, page: page)
        }
        if abs(lu.angle) > 1.5, let droite = redressee(vue) {
            let relu = mots(droite, page: page)
            // (le papier mal trouvé couperait le ticket : on garde alors la première lecture)
            if relu.lettres * 10 >= lu.lettres * 9, abs(relu.angle) < abs(lu.angle) { (vue, lu) = (droite, relu) }
        }
        return (lu.mots, vue)
    }

    /// Les bords du papier, ramenés à un rectangle.
    private static func redressee(_ vue: CGImage) -> CGImage? {
        let demande = VNDetectDocumentSegmentationRequest()
        try? VNImageRequestHandler(cgImage: vue).perform([demande])
        guard let r = demande.results?.first, r.confidence > 0.6 else { return nil }
        let l = CGFloat(vue.width), h = CGFloat(vue.height)
        func coin(_ p: CGPoint) -> CIVector { CIVector(x: p.x * l, y: p.y * h) }
        return image(CIImage(cgImage: vue).applyingFilter("CIPerspectiveCorrection", parameters: [
            "inputTopLeft": coin(r.topLeft), "inputTopRight": coin(r.topRight), "inputBottomLeft": coin(r.bottomLeft), "inputBottomRight": coin(r.bottomRight),
        ]))
    }

    /// { t, x, y (le milieu), w, h, a (la pente), page }, en points de l'image, depuis le coin en haut à gauche ; et de combien
    /// l'écriture penche, en degrés (0 : droite ; négatif : elle descend).
    private static func mots(_ image: CGImage, page: Int) -> (mots: [[String: Any]], angle: Double, lettres: Int) {
        let demande = VNRecognizeTextRequest()
        demande.recognitionLevel = .accurate
        // (la langue de l'appli d'abord : un ticket de caisse est dans la sienne)
        let ici = ["en": "en-US", "es": "es-ES", "pt": "pt-BR", "it": "it-IT", "de": "de-DE"][Langue.code]
        demande.recognitionLanguages = (ici.map { [$0] } ?? []) + ["fr-FR", "en-US"].filter { $0 != ici }
        // (« TOM GRAPPE » n'est pas une faute à corriger)
        demande.usesLanguageCorrection = false
        do { try VNImageRequestHandler(cgImage: image).perform([demande]) } catch { return ([], 0, 0) }
        let large = Double(image.width), haut = Double(image.height)
        var angles: [Double] = [], lettres = 0
        let mots: [[String: Any]] = (demande.results ?? []).compactMap { r in
            guard let mot = r.topCandidates(1).first, mot.confidence > 0.25 else { return nil }
            let dx = Double(r.topRight.x - r.topLeft.x) * large, dy = Double(r.topLeft.y - r.topRight.y) * haut
            let b = r.boundingBox
            // la hauteur des lettres, pas celle du cadre droit qui les entoure quand la photo penche
            let h = Double(hypot((r.topLeft.x - r.bottomLeft.x) * large, (r.topLeft.y - r.bottomLeft.y) * haut))
            lettres += mot.string.count
            if mot.string.count > 5 { angles.append(atan2(-dy, dx) * 180 / .pi) }
            return ["t": mot.string, "x": Double(b.minX) * large, "y": (1 - Double(b.midY)) * haut, "w": Double(b.width) * large, "h": h, "a": abs(dx) > 1 ? dy / dx : 0, "page": page]
        }
        angles.sort()
        return (mots, angles.isEmpty ? 0 : angles[angles.count / 2], lettres)
    }

    /// Les pages d'un PDF (un ticket reçu par e-mail), dessinées pour être lues : les quatre premières, et les deux dernières, où est le
    /// total d'une longue facture (la même règle que src/lib/lecture/lecteur.ts, `pagesALire`).
    static func pages(pdf: Data) -> [CGImage] {
        guard let source = CGDataProvider(data: pdf as CFData), let doc = CGPDFDocument(source), !doc.isEncrypted || doc.unlockWithPassword("") else { return [] }
        let toutes = Array(1...max(1, doc.numberOfPages))
        return toutes.filter { $0 <= 4 || $0 > doc.numberOfPages - 2 }.compactMap { n in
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

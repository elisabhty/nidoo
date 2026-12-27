import CoreGraphics
import Foundation

/// Une photo décorée d'un cadre (« Pellicule », « Polaroid »…) qui n'a pas la forme du widget : il en coupe deux côtés, et des deux
/// autres il restait deux fines bandes (Elisa, 27 déc. : « les bords, ils sont pas remplis »). On les retire aussi : la photo va d'un
/// bord à l'autre. Une bande : des lignes d'une seule couleur, la même des deux côtés, 22 % au plus. (Essayé tout seul, sur un Mac :
/// ci/cadres/essais.swift.)
enum CadrePhoto {
    /// Sur combien de points on regarde, d'un bord à l'autre. (En travers, ce que donne la photo sans la déformer : écrasée, l'iPhone la
    /// floute dans les deux sens, et le cadre se mélangeait à l'image.)
    private static let long = 240

    /// Ce qu'il faut garder de la photo ; rien s'il n'y a rien à retirer. `forme` : la largeur du widget sur sa hauteur.
    static func dedans(_ cg: CGImage, forme: CGFloat) -> CGRect? {
        guard cg.width > 40, cg.height > 40 else { return nil }
        let l = CGFloat(cg.width), h = CGFloat(cg.height)
        // (déjà à la bonne forme : le cadre se voit en entier, il reste)
        guard abs(l / h / forme - 1) > 0.05 else { return nil }
        let cotes = l / h < forme
        let large = min(720, Int((CGFloat(long) * (cotes ? h / l : l / h)).rounded()))
        guard let px = petite(cg, cotes ? long : large, cotes ? large : long),
              let (a, une) = bande(px, large, cotes: cotes, debut: true), let (b, autre) = bande(px, large, cotes: cotes, debut: false),
              zip(une, autre).allSatisfy({ abs($0 - $1) < 14 })
        else { return nil }
        // (un peu plus : le bord du cadre est adouci)
        let pas = (cotes ? l : h) / CGFloat(long), d = (CGFloat(a) + 1.6) * pas, f = (CGFloat(b) + 1.6) * pas
        return (cotes ? CGRect(x: d, y: 0, width: l - d - f, height: h) : CGRect(x: 0, y: d, width: l, height: h - d - f)).integral
    }

    /// La photo en tout petit, ses points un par un (rouge, vert, bleu, rien). La première rangée est celle du haut.
    private static func petite(_ cg: CGImage, _ n: Int, _ m: Int) -> [UInt8]? {
        var px = [UInt8](repeating: 0, count: n * m * 4)
        // (dessinée et relue pendant que cette mémoire est à nous : ailleurs, l'iPhone peut l'avoir déjà reprise)
        let faite = px.withUnsafeMutableBytes { place -> Bool in
            guard let c = CGContext(data: place.baseAddress, width: n, height: m, bitsPerComponent: 8, bytesPerRow: n * 4, space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue) else { return false }
            c.interpolationQuality = .medium
            c.draw(cg, in: CGRect(x: 0, y: 0, width: n, height: m))
            c.flush()
            return true
        }
        return faite ? px : nil
    }

    /// Combien de lignes d'une seule couleur en partant d'un bord, et laquelle ; rien si ça ne ressemble pas à un cadre.
    private static func bande(_ px: [UInt8], _ large: Int, cotes: Bool, debut: Bool) -> (Int, [Double])? {
        // la couleur moyenne d'une ligne, et combien elle varie ; les bouts ne comptent pas (les autres côtés du cadre, ses coins). Une
        // moyenne, pas le pire point : une photo compressée a toujours quelques points qui s'écartent, même dans un cadre uni
        func ligne(_ i: Int) -> (c: [Double], varie: Double) {
            let k = debut ? i : long - 1 - i, de = large / 5, a = large - large / 5, combien = Double(a - de)
            var s = [0.0, 0.0, 0.0], s2 = [0.0, 0.0, 0.0]
            for j in de..<a {
                let o = (cotes ? j * long + k : k * large + j) * 4
                for v in 0..<3 { let x = Double(px[o + v]); s[v] += x; s2[v] += x * x }
            }
            let c = s.map { $0 / combien }
            return (c, (0..<3).map { max(0, s2[$0] / combien - c[$0] * c[$0]).squareRoot() }.max() ?? 255)
        }
        let bord = ligne(0), fin = long * 22 / 100
        guard bord.varie < 8 else { return nil }
        var i = 1
        while i < fin {
            let x = ligne(i)
            guard x.varie < 8, (0..<3).allSatisfy({ abs(x.c[$0] - bord.c[$0]) < 12 }) else { break }
            i += 1
        }
        // (tout le bord est uni jusqu'au bout : un ciel, un mur, pas un cadre)
        return i < fin ? (i, bord.c) : nil
    }
}

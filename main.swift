import Foundation
import ImageIO
import CoreGraphics
// Comme NidooPlugin.ticketLire : les pages d'un PDF dessinées, ou l'image (3000 px au plus), puis LireTicket.lire
var tout: [String: Any] = [:]
let dossier = CommandLine.arguments[1]
for nom in try! FileManager.default.contentsOfDirectory(atPath: dossier).sorted() {
    let url = URL(fileURLWithPath: dossier).appendingPathComponent(nom)
    let l = String(nom.prefix(2)); Langue.code = ["en", "es", "pt", "it", "de"].contains(l) ? l : "fr"
    guard let d = try? Data(contentsOf: url) else { continue }
    var images: [CGImage] = []
    if nom.hasSuffix(".pdf") { images = LireTicket.pages(pdf: d) }
    else if let s = CGImageSourceCreateWithData(d as CFData, nil), let i = CGImageSourceCreateImageAtIndex(s, 0, nil) { images = [i] }
    var mots: [[String: Any]] = []
    let t = Date()
    for (n, i) in images.enumerated() { mots += LireTicket.lire(i, page: n).mots }
    tout[nom] = ["mots": mots, "s": Date().timeIntervalSince(t)]
    print(nom, images.count, mots.count)
}
try! JSONSerialization.data(withJSONObject: tout).write(to: URL(fileURLWithPath: "lus.json"))

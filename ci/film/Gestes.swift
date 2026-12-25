import XCTest

/// Les vrais gestes, sur l'iPhone simulé : ajouter un widget Nidoo à l'écran d'accueil, puis à l'écran verrouillé.
final class Gestes: XCTestCase {
    let sb = XCUIApplication(bundleIdentifier: "com.apple.springboard")
    static let dossier: URL = {
        let base = ProcessInfo.processInfo.environment["SIMULATOR_HOST_HOME"] ?? "/tmp"
        let u = URL(fileURLWithPath: base).appendingPathComponent("film")
        try? FileManager.default.createDirectory(at: u, withIntermediateDirectories: true)
        return u
    }()
    var n = 0
    override func setUp() { continueAfterFailure = true }

    func note(_ t: String) {
        let l = "\(Date().timeIntervalSince1970) \(t)\n"
        print("NOTE", l)
        let u = Self.dossier.appendingPathComponent("marques.txt")
        if let h = try? FileHandle(forWritingTo: u) { h.seekToEndOfFile(); h.write(l.data(using: .utf8)!); try? h.close() } else { try? l.write(to: u, atomically: true, encoding: .utf8) }
    }
    func photo(_ nom: String, arbre: Bool = true) {
        n += 1
        let f = String(format: "%02d-%@", n, nom)
        try? XCUIScreen.main.screenshot().pngRepresentation.write(to: Self.dossier.appendingPathComponent(f + ".png"))
        if arbre { try? sb.debugDescription.write(to: Self.dossier.appendingPathComponent(f + ".txt"), atomically: true, encoding: .utf8) }
        note("photo \(f)")
    }
    func attendre(_ s: Double) { Thread.sleep(forTimeInterval: s) }
    func point(_ x: Double, _ y: Double) -> XCUICoordinate { sb.coordinate(withNormalizedOffset: CGVector(dx: x, dy: y)) }
    /// Le premier élément touchable dont le nom contient un de ces mots.
    @discardableResult func toucher(_ noms: [String], _ quoi: String, types: [XCUIElement.ElementType] = [.button, .menuItem, .cell, .staticText, .icon, .other], attente: Double = 4) -> Bool {
        let fin = Date().addingTimeInterval(attente)
        repeat {
            for t in types { for nom in noms {
                let e = sb.descendants(matching: t).matching(NSPredicate(format: "label ==[c] %@ OR identifier ==[c] %@", nom, nom)).firstMatch
                if e.exists, e.frame.width > 4 { note("touche \(quoi) \(e.frame) \(t.rawValue) \(e.label)"); if e.isHittable { e.tap() } else { e.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap() }; return true }
            } }
            for t in types { for nom in noms {
                let e = sb.descendants(matching: t).matching(NSPredicate(format: "label CONTAINS[c] %@", nom)).firstMatch
                if e.exists, e.frame.width > 4, e.isHittable { note("touche~ \(quoi) \(e.frame) \(t.rawValue) \(e.label)"); e.tap(); return true }
            } }
            attendre(0.3)
        } while Date() < fin
        note("RATÉ \(quoi)")
        return false
    }

    func testAccueil() {
        XCUIDevice.shared.press(.home); attendre(1.5); XCUIDevice.shared.press(.home); attendre(1.5)
        photo("accueil")
        note("appui 0.5 0.62"); point(0.5, 0.62).press(forDuration: 1.8); attendre(1.2)
        photo("tremble")
        toucher(["Modifier", "Edit"], "modifier"); attendre(1)
        photo("menu")
        toucher(["Ajouter un widget", "Add Widget"], "ajouter"); attendre(2.5)
        photo("galerie")
        let c = sb.searchFields.firstMatch
        if c.waitForExistence(timeout: 3) { note("champ \(c.frame)"); c.tap(); attendre(1); c.typeText("Nidoo") } else { note("RATÉ champ") }
        attendre(1.5); photo("recherche")
        toucher(["Nidoo"], "nidoo", types: [.cell, .staticText, .button, .other]); attendre(2.5)
        photo("choix")
        for i in 1...3 { sb.swipeLeft(); attendre(1.4); photo("choix-\(i)", arbre: i == 1) }
        toucher(["Ajouter le widget", "Add Widget"], "poser", types: [.button, .staticText]); attendre(2.5)
        photo("pose")
        toucher(["OK", "Terminé", "Done"], "ok", types: [.button]); attendre(2)
        photo("fini")
        attendre(4); photo("fini-2")
    }

    func testVerrou() {
        XCUIDevice.shared.press(.home); attendre(1)
        XCUIDevice.shared.perform(NSSelectorFromString("pressLockButton")); attendre(2)
        XCUIDevice.shared.press(.home); attendre(1.5)
        photo("verrou")
        note("appui 0.5 0.55"); point(0.5, 0.55).press(forDuration: 1.8); attendre(2)
        photo("verrou-appui")
        let pb = XCUIApplication(bundleIdentifier: "com.apple.PosterBoard")
        try? pb.debugDescription.write(to: Self.dossier.appendingPathComponent("posterboard.txt"), atomically: true, encoding: .utf8)
        toucher(["Personnaliser", "Customize"], "personnaliser"); attendre(2.5)
        photo("verrou-perso")
        try? pb.debugDescription.write(to: Self.dossier.appendingPathComponent("posterboard-2.txt"), atomically: true, encoding: .utf8)
    }
}

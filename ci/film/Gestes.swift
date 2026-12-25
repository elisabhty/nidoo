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

    /// Comme `toucher`, dans une autre appli.
    @discardableResult func dans(_ a: XCUIApplication, _ noms: [String], _ quoi: String, attente: Double = 5, contient: Bool = true) -> Bool {
        let fin = Date().addingTimeInterval(attente)
        let types: [XCUIElement.ElementType] = [.button, .cell, .staticText, .textField, .searchField, .icon, .other]
        repeat {
            for exact in (contient ? [true, false] : [true]) { for t in types { for nom in noms {
                let e = a.descendants(matching: t).matching(NSPredicate(format: exact ? "label ==[c] %@ OR identifier ==[c] %@" : "label CONTAINS[c] %@ OR identifier CONTAINS[c] %@", nom, nom)).firstMatch
                if e.exists, e.frame.width > 4, e.frame.minY >= 0, e.frame.minY < 874 { note("touche \(quoi) \(e.frame) \(t.rawValue) \(e.label)"); if e.isHittable { e.tap() } else { e.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap() }; return true }
            } } }
            attendre(0.4)
        } while Date() < fin
        note("RATÉ \(quoi)")
        return false
    }
    func arbre(_ a: XCUIApplication, _ nom: String) { try? a.debugDescription.write(to: Self.dossier.appendingPathComponent(nom + ".txt"), atomically: true, encoding: .utf8) }

    func testVerrou() {
        XCUIDevice.shared.press(.home); attendre(1)
        XCUIDevice.shared.perform(NSSelectorFromString("pressLockButton")); attendre(2)
        XCUIDevice.shared.press(.home); attendre(1.5)
        photo("verrou")
        note("appui 0.5 0.55"); point(0.5, 0.55).press(forDuration: 1.8); attendre(2)
        photo("verrou-appui")
        let pb = XCUIApplication(bundleIdentifier: "com.apple.PosterBoard")
        toucher(["Personnaliser", "Customize"], "personnaliser"); attendre(4)
        photo("verrou-perso", arbre: false); arbre(pb, "pb-perso"); arbre(sb, "sb-perso")
        // selon la version d'iOS : d'abord « Écran verrouillé » ou « Écran d'accueil », puis l'éditeur
        if dans(pb, ["Écran verrouillé", "Personnaliser l’écran verrouillé", "Lock Screen"], "ecran-verrouille", attente: 3) { attendre(3); photo("verrou-editeur", arbre: false); arbre(pb, "pb-editeur") }
        if !dans(pb, ["Ajouter des widgets", "Ajouter un widget", "Add Widgets", "widget"], "zone-widgets", attente: 4) { note("à la main 0.5 0.33"); point(0.5, 0.33).tap() }
        attendre(3); photo("verrou-galerie", arbre: false); arbre(pb, "pb-galerie"); arbre(sb, "sb-galerie")
        if !dans(pb, ["Nidoo"], "nidoo", attente: 3) { pb.swipeUp(); attendre(1.5); photo("verrou-galerie-bas", arbre: false); arbre(pb, "pb-galerie-bas"); dans(pb, ["Nidoo"], "nidoo-2", attente: 3) }
        attendre(3); photo("verrou-choix", arbre: false); arbre(pb, "pb-choix")
        for (i, nom) in ["Ma famille", "Urgences", "Mon humeur"].enumerated() where dans(pb, [nom], "widget-\(i)", attente: 2) { attendre(2); photo("verrou-pose-\(i)", arbre: false); break }
        arbre(pb, "pb-pose")
        dans(pb, ["Fermer", "Close", "xmark"], "fermer", attente: 2); attendre(1.5); photo("verrou-ferme", arbre: false); arbre(pb, "pb-ferme")
        if !dans(pb, ["Fermer", "Close"], "fermer-2", attente: 1) {} else { attendre(1.5); photo("verrou-ferme-2", arbre: false) }
        dans(pb, ["OK", "Terminé", "Done"], "ok", attente: 3, contient: false); attendre(3); photo("verrou-ok", arbre: false); arbre(pb, "pb-ok"); arbre(sb, "sb-ok")
        point(0.5, 0.4).tap(); attendre(2.5); photo("verrou-fini", arbre: false)
        XCUIDevice.shared.perform(NSSelectorFromString("pressLockButton")); attendre(2); XCUIDevice.shared.press(.home); attendre(2); photo("verrou-fini-2", arbre: false)
    }

    /// S'abonner aux relais dans Calendrier.
    func testAgenda() {
        let cal = XCUIApplication(bundleIdentifier: "com.apple.mobilecal")
        cal.launch(); attendre(3); photo("agenda-0", arbre: false); arbre(cal, "cal-0")
        for b in ["Continuer", "Continue", "Plus tard", "Ne pas autoriser"] { if dans(cal, [b], "agenda-\(b)", attente: 1.5, contient: false) { attendre(1.5) } }
        XCUIDevice.shared.system.open(URL(string: "webcal://raw.githubusercontent.com/elisabhty/nidoo/film-gestes/ci/film/noe.ics")!)
        attendre(5); photo("agenda-1"); arbre(cal, "cal-1")
        if !dans(cal, ["S’abonner", "S'abonner", "Subscribe"], "abonner", attente: 4) { toucher(["S’abonner", "S'abonner", "OK", "Ouvrir"], "abonner-sb", attente: 3) }
        attendre(5); photo("agenda-2"); arbre(cal, "cal-2")
        dans(cal, ["Ajouter", "OK", "Terminé", "Add", "Done"], "ajouter", attente: 4, contient: false); attendre(4); photo("agenda-3", arbre: false); arbre(cal, "cal-3")
        XCUIDevice.shared.system.open(URL(string: "calshow:\(Int(Date(timeIntervalSince1970: 1802509200).timeIntervalSinceReferenceDate))")!)
        attendre(4); photo("agenda-4", arbre: false); arbre(cal, "cal-4")
    }

    /// Un raccourci à soi, dans Raccourcis : « Note maison ».
    func testRaccourci() {
        let r = XCUIApplication(bundleIdentifier: "com.apple.shortcuts")
        r.launch(); attendre(5); photo("racc-0"); arbre(r, "racc-0")
        for b in ["Continuer", "Continue"] { if dans(r, [b], "racc-continuer", attente: 2, contient: false) { attendre(2.5); photo("racc-1", arbre: false) } }
        if !dans(r, ["Nouveau raccourci", "Créer un raccourci", "New Shortcut", "Create Shortcut"], "plus", attente: 5) { note("à la main 0.9 0.09"); r.coordinate(withNormalizedOffset: CGVector(dx: 0.91, dy: 0.09)).tap() }
        attendre(3); photo("racc-2", arbre: false); arbre(r, "racc-2")
        let c = r.searchFields.firstMatch
        if c.waitForExistence(timeout: 4) { note("champ \(c.frame)"); c.tap(); attendre(1); c.typeText("Nidoo"); attendre(2.5) } else { note("RATÉ champ") }
        photo("racc-3", arbre: false); arbre(r, "racc-3")
        dans(r, ["Noter dans Nidoo"], "noter", attente: 4); attendre(3); photo("racc-4", arbre: false); arbre(r, "racc-4")
        dans(r, ["Terminé", "OK", "Done"], "termine", attente: 4, contient: false); attendre(3); photo("racc-5", arbre: false); arbre(r, "racc-5")
    }
}

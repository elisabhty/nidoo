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

    /// Le clavier explique une fois comment glisser : on le lui laisse dire hors champ.
    func rodage() {
        XCUIDevice.shared.press(.home); attendre(1.5); XCUIDevice.shared.press(.home); attendre(1)
        point(0.5, 0.45).press(forDuration: 0.05, thenDragTo: point(0.5, 0.8)); attendre(3)
        let c = sb.searchFields.firstMatch
        if c.waitForExistence(timeout: 3) { c.tap(); attendre(1.5); c.typeText("a"); attendre(1.5) }
        for a in [sb, XCUIApplication(bundleIdentifier: "com.apple.Spotlight")] { let b = a.buttons["Continuer"].firstMatch; if b.exists { b.tap(); note("rodage continuer"); attendre(1.5) } }
        XCUIDevice.shared.press(.home); attendre(1.5); XCUIDevice.shared.press(.home); attendre(2)
    }

    func testAccueil() {
        rodage()
        photo("accueil")
        note("appui 0.5 0.62"); point(0.5, 0.62).press(forDuration: 1.8); attendre(2.5)
        photo("tremble")
        toucher(["Modifier", "Edit"], "modifier"); attendre(3)
        let cc = sb.buttons["Continuer"].firstMatch; if cc.exists { cc.tap(); note("continuer"); attendre(2) }
        photo("menu")
        toucher(["Ajouter un widget", "Add Widget"], "ajouter"); attendre(9)
        photo("galerie")
        let c = sb.searchFields.firstMatch
        if c.waitForExistence(timeout: 3) {
            note("champ \(c.frame)"); c.tap(); attendre(2)
            let k = sb.buttons["Continuer"].firstMatch; if k.exists { k.tap(); attendre(1.5) }
            photo("champ", arbre: false); c.typeText("Nidoo")
        } else { note("RATÉ champ") }
        attendre(5); photo("recherche")
        toucher(["Nidoo"], "nidoo", types: [.cell, .staticText, .button, .other]); attendre(8)
        photo("choix-0")
        sb.swipeLeft(); attendre(3); sb.swipeLeft(); attendre(3); photo("choix-2"); sb.swipeRight(); attendre(2); photo("choix-1b", arbre: false); sb.swipeRight(); attendre(2.5); photo("choix-0b", arbre: false); sb.swipeLeft(); attendre(2); sb.swipeLeft(); attendre(3); photo("choix-2b")
        toucher(["Ajouter le widget", "Add Widget"], "poser", types: [.button, .staticText]); attendre(4)
        photo("pose")
        toucher(["OK", "Terminé", "Done"], "ok", types: [.button]); attendre(3)
        photo("fini")
        // et il marche : un cœur pour Mamie
        let m = sb.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS[c] 'Mamie'")).firstMatch
        if m.exists { note("touche mamie \(m.frame) \(m.label)"); m.tap() } else { note("RATÉ mamie") }
        for i in 0..<5 { attendre(0.8); photo("coeur-\(i)", arbre: false) }
    }

    /// Le widget posé, on ouvre l'appli et on la quitte : il ne doit rien se passer à l'écran.
    func testClignote() {
        rodage()
        point(0.5, 0.62).press(forDuration: 1.8); attendre(2.5)
        toucher(["Modifier", "Edit"], "modifier"); attendre(3)
        let cc = sb.buttons["Continuer"].firstMatch; if cc.exists { cc.tap(); attendre(2) }
        toucher(["Ajouter un widget", "Add Widget"], "ajouter"); attendre(9)
        let c = sb.searchFields.firstMatch
        if c.waitForExistence(timeout: 3) { c.tap(); attendre(2); let k = sb.buttons["Continuer"].firstMatch; if k.exists { k.tap(); attendre(1.5) }; c.typeText("Nidoo") }
        attendre(5)
        toucher(["Nidoo"], "nidoo", types: [.cell, .staticText, .button, .other]); attendre(8)
        toucher(["Ajouter le widget", "Add Widget"], "poser", types: [.button, .staticText]); attendre(4)
        toucher(["OK", "Terminé", "Done"], "ok", types: [.button]); attendre(8)
        photo("pose", arbre: false)
        for (i, fois) in [3].enumerated() {
            let a = XCUIApplication(bundleIdentifier: "com.getupworkspace.nidoo.film")
            a.launchArguments = ["-fois", String(fois)]
            a.launch(); attendre(3)
            note("quitte \(i) fois=\(fois)")
            // (on revient d'abord sur la page de l'icône ; un deuxième appui ramène à la première page, celle du widget)
            XCUIDevice.shared.press(.home); attendre(2.5)
            XCUIDevice.shared.press(.home); attendre(1)
            note("revenu \(i)")
            attendre(17)
            note("fin \(i)")
        }
        photo("apres", arbre: false)
        // et les gestes voulus restent animés : la photo glisse sous la pile, le cœur se remplit
        for (nom, x, y) in [("tourne", 0.5, 0.24), ("tourne2", 0.5, 0.24), ("coeur", 0.728, 0.36)] {
            note("touche \(nom)")
            point(x, y).tap(); attendre(5)
            photo(nom, arbre: false)
        }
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
        XCUIDevice.shared.press(.home); attendre(2.5)
        // une annonce d'iOS peut attendre là : on l'efface
        let ann = sb.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS[c] 'Apple Intelligence'")).firstMatch
        if ann.exists { note("annonce \(ann.frame)"); ann.swipeLeft(); attendre(1.5); toucher(["Effacer", "Tout effacer", "Clear"], "effacer", attente: 3); attendre(2) }
        photo("verrou")
        note("appui 0.5 0.55"); point(0.5, 0.55).press(forDuration: 1.8); attendre(6)
        photo("verrou-appui")
        let pb = XCUIApplication(bundleIdentifier: "com.apple.PosterBoard")
        toucher(["Personnaliser", "Customize"], "personnaliser"); attendre(8)
        photo("verrou-perso", arbre: false); arbre(pb, "pb-perso"); arbre(sb, "sb-perso")
        if !dans(pb, ["Ajouter le widget", "Ajouter des widgets"], "zone-widgets", attente: 4) { note("à la main 0.5 0.79"); point(0.5, 0.79).tap() }
        attendre(6); photo("verrou-galerie", arbre: false); arbre(pb, "pb-galerie")
        dans(pb, ["Nidoo"], "nidoo", attente: 4); attendre(6); photo("verrou-choix", arbre: false)
        dans(pb, ["Nidoo, Ma famille"], "widget", attente: 4); attendre(4); photo("verrou-pose", arbre: false)
        // la croix de la fiche, puis on baisse la feuille
        dans(pb, ["Fermer", "Close"], "fermer", attente: 2); attendre(3); photo("verrou-ferme", arbre: false)
        for (i, y) in [0.45, 0.45, 0.4].enumerated() {
            pb.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: y)).press(forDuration: 0.05, thenDragTo: pb.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.97))); attendre(3)
            photo("verrou-baisse-\(i)", arbre: false); arbre(pb, "pb-baisse-\(i)"); arbre(sb, "sb-baisse-\(i)")
            if !pb.buttons["Poignée de feuille"].exists { break }
        }
        if !dans(pb, ["OK", "Terminé", "Done", "Ajouter", "Valider"], "ok", attente: 2, contient: false), !toucher(["OK", "Terminé", "Done"], "ok-sb", types: [.button], attente: 2) { note("à la main 0.905 0.075"); point(0.905, 0.075).tap() }
        attendre(5); photo("verrou-ok", arbre: false); arbre(pb, "pb-ok"); arbre(sb, "sb-ok")
        toucher(["duo de fonds"], "duo", types: [.button], attente: 2); attendre(3)
        point(0.5, 0.45).tap(); attendre(4); photo("verrou-fini", arbre: false)
        XCUIDevice.shared.perform(NSSelectorFromString("pressLockButton")); attendre(2); XCUIDevice.shared.press(.home); attendre(3); photo("verrou-fini-2", arbre: false)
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
        dans(r, ["Noter dans Nidoo, Menu d’actions", "Menu d’actions"], "titre", attente: 4); attendre(2.5); photo("racc-5", arbre: false); arbre(r, "racc-5")
        dans(r, ["Renommer", "Rename"], "renommer", attente: 4); attendre(2.5); photo("racc-6", arbre: false); arbre(r, "racc-6")
        r.typeText("Note maison"); attendre(1.5); photo("racc-7", arbre: false); arbre(r, "racc-7")
        if !dans(r, ["OK", "Terminé", "Done"], "termine", attente: 2, contient: false) { r.typeText("\n") }
        attendre(2.5); photo("racc-8", arbre: false)
        dans(r, ["BackButton", "Précédent"], "retour", attente: 3, contient: false); attendre(3); photo("racc-9", arbre: false); arbre(r, "racc-9")
    }
}

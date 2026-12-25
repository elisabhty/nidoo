import XCTest

/// Les vrais widgets, sur l'écran d'accueil d'un iPhone simulé : posés, touchés ; et la vraie île dynamique.
final class Essais: XCTestCase {
    let sb = XCUIApplication(bundleIdentifier: "com.apple.springboard")
    static let dossier: URL = {
        let base = ProcessInfo.processInfo.environment["SIMULATOR_HOST_HOME"] ?? "/tmp"
        let u = URL(fileURLWithPath: base).appendingPathComponent("essai")
        try? FileManager.default.createDirectory(at: u, withIntermediateDirectories: true)
        return u
    }()
    static var n = 0
    override func setUp() { continueAfterFailure = true }

    func note(_ t: String) {
        let l = String(format: "%.2f %@\n", Date().timeIntervalSince1970, t)
        print("NOTE", l)
        let u = Self.dossier.appendingPathComponent("marques.txt")
        if let h = try? FileHandle(forWritingTo: u) { h.seekToEndOfFile(); h.write(l.data(using: .utf8)!); try? h.close() } else { try? l.write(to: u, atomically: true, encoding: .utf8) }
    }
    func photo(_ nom: String, arbre: Bool = false) {
        Self.n += 1
        let f = String(format: "%02d-%@", Self.n, nom)
        try? XCUIScreen.main.screenshot().pngRepresentation.write(to: Self.dossier.appendingPathComponent(f + ".png"))
        if arbre { try? sb.debugDescription.write(to: Self.dossier.appendingPathComponent(f + ".txt"), atomically: true, encoding: .utf8) }
        note("photo \(f)")
    }
    func attendre(_ s: Double) { Thread.sleep(forTimeInterval: s) }
    func point(_ x: Double, _ y: Double) -> XCUICoordinate { sb.coordinate(withNormalizedOffset: CGVector(dx: x, dy: y)) }

    @discardableResult func toucher(_ noms: [String], _ quoi: String, types: [XCUIElement.ElementType] = [.button, .menuItem, .cell, .staticText, .other], attente: Double = 5) -> Bool {
        let fin = Date().addingTimeInterval(attente)
        repeat {
            for exact in [true, false] {
                for t in types { for nom in noms {
                    let p = exact ? NSPredicate(format: "label ==[c] %@ OR identifier ==[c] %@", nom, nom) : NSPredicate(format: "label CONTAINS[c] %@", nom)
                    let e = sb.descendants(matching: t).matching(p).firstMatch
                    guard e.exists, e.frame.width > 4 else { continue }
                    note("touche \(quoi) \(e.frame) \(t.rawValue) « \(e.label) »")
                    if e.isHittable { e.tap() } else { e.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap() }
                    return true
                } }
            }
            attendre(0.3)
        } while Date() < fin
        note("RATÉ \(quoi)")
        return false
    }

    func ouvrir(_ args: [String]) {
        let app = XCUIApplication()
        app.launchArguments = args
        app.launch()
        attendre(3)
    }
    func accueil() { XCUIDevice.shared.press(.home); attendre(1.6) }
    func continuer() { for n in ["Continuer", "Continue", "OK"] { let b = sb.buttons[n].firstMatch; if b.exists, b.isHittable { b.tap(); note("continuer"); attendre(1.5); return } } }

    /// Le clavier explique une fois comment glisser : on le lui laisse dire hors champ.
    func rodage() {
        accueil(); accueil()
        point(0.5, 0.45).press(forDuration: 0.05, thenDragTo: point(0.5, 0.8)); attendre(3)
        let c = sb.searchFields.firstMatch
        if c.waitForExistence(timeout: 4) { c.tap(); attendre(1.5); c.typeText("a"); attendre(1.5) }
        for a in [sb, XCUIApplication(bundleIdentifier: "com.apple.Spotlight")] { let b = a.buttons["Continuer"].firstMatch; if b.exists { b.tap(); attendre(1.5) } }
        accueil(); accueil()
    }

    /// Poser des widgets : les pages voulues de la fiche de Nidoo (0 : la première), l'une après l'autre.
    func poser(_ pages: [Int], _ nom: String) {
        note("── poser \(nom)")
        point(0.5, 0.62).press(forDuration: 1.8); attendre(2.5)
        for (i, page) in pages.enumerated() {
            toucher(["Modifier", "Edit"], "modifier", types: [.button], attente: 5); attendre(2.5); continuer()
            if !toucher(["Ajouter un widget", "Add Widget"], "ajouter", types: [.button, .menuItem, .cell, .staticText], attente: 6) { photo("\(nom)-pas-ajouter", arbre: true) }
            let c = sb.searchFields.firstMatch
            if c.waitForExistence(timeout: 14) { attendre(1); c.tap(); attendre(2); continuer(); c.typeText("Nidoo"); attendre(3) } else { note("RATÉ champ"); photo("\(nom)-pas-champ", arbre: true) }
            if !toucher(["Nidoo"], "nidoo", types: [.cell, .staticText, .button, .other]) { photo("\(nom)-pas-nidoo", arbre: true) }
            attendre(5)
            if i == 0 { photo("\(nom)-fiche", arbre: true) }
            for _ in 0..<page { sb.swipeLeft(); attendre(1.6) }
            attendre(1.5); photo("\(nom)-page-\(page)")
            if !toucher(["Ajouter le widget", "Add Widget"], "poser", types: [.button, .staticText]) { photo("\(nom)-pas-poser", arbre: true) }
            attendre(3)
        }
        toucher(["OK", "Terminé", "Done"], "ok", types: [.button], attente: 4); attendre(2)
        accueil(); attendre(4)
        photo("\(nom)-pose", arbre: true)
    }

    func test1Gestes() {
        ouvrir(["-neuf"]); rodage()
        poser([1], "gestes")
        note("FILM rendre 20"); attendre(3)
        if toucher(["Rendre le câlin"], "rendre", types: [.button, .staticText, .other]) {
            for i in 1...6 { attendre(0.7); photo("rendu-\(i)") }
            attendre(8); photo("rendu-apres", arbre: true)
        } else { photo("pas-rendre", arbre: true) }
        for i in 0..<3 { attendre(20); photo("plus-tard-\(i)") }
    }

    func test2Photo() {
        ouvrir(["-neuf"]); rodage()
        poser([3, 0, 2], "photo")
        note("FILM feuilleter 24"); attendre(3)
        if toucher(["Voir la suivante"], "feuilleter", types: [.button, .other, .image]) { attendre(1); photo("feuillete-1"); attendre(2); photo("feuillete-2") } else { photo("pas-feuilleter", arbre: true) }
        if toucher(["Envoyer un cœur", "Retirer mon cœur", "Lui envoyer un cœur"], "coeur", types: [.button, .other]) { attendre(2); photo("coeur") }
        attendre(4); photo("photo-fin", arbre: true)
    }

    func test3Ile() {
        // d'abord un tour à blanc : le processus des widgets met longtemps à démarrer sur un iPhone simulé
        ouvrir(["-neuf", "-geste", "coeur"]); accueil(); attendre(30); photo("chauffe")
        point(0.5, 0.032).press(forDuration: 1.4); attendre(2.5); photo("ile-coeur-ouverte"); accueil(); attendre(2)
        for (n, k) in ["calin", "bisou"].enumerated() {
            ouvrir(["-geste", k]); attendre(6)
            note("FILM ile-\(k) 48")
            accueil(); attendre(3.5)
            photo("ile-\(k)-reduite")
            point(0.5, 0.032).press(forDuration: 1.4); attendre(2.5)
            photo("ile-\(k)-ouverte", arbre: n == 0)
            if toucher(["Rendre le"], "rendre dans l'île", types: [.button, .staticText, .other]) { for i in 1...16 { photo("ile-\(k)-rendue-\(i)"); attendre(0.5) } }
            attendre(6); accueil(); attendre(2)
        }
        ouvrir(["-geste", "mot"]); attendre(5); accueil(); attendre(3)
        point(0.5, 0.032).press(forDuration: 1.4); attendre(2.5); photo("ile-mot-ouverte")
    }

    func test4Verrou() {
        ouvrir(["-neuf", "-geste", "calin"]); accueil(); verrouiller(); photo("verrou-geste", arbre: true)
        if toucher(["Rendre le câlin"], "rendre, verrouillé", types: [.button, .staticText, .other]) { attendre(1.2); photo("verrou-rendu") }
        attendre(6); accueil(); accueil()
        ouvrir(["-geste", "mot"]); accueil(); verrouiller(); photo("verrou-mot"); accueil(); accueil()
        ouvrir(["-rdv"]); accueil(); verrouiller(); photo("verrou-rdv"); accueil()
    }

    func verrouiller() {
        XCUIDevice.shared.perform(NSSelectorFromString("pressLockButton")); attendre(2.5)
        XCUIDevice.shared.press(.home); attendre(3)
        let ann = sb.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS[c] 'Apple Intelligence'")).firstMatch
        if ann.exists { note("annonce"); ann.swipeLeft(); attendre(1.5); toucher(["Effacer", "Tout effacer"], "effacer", attente: 3); attendre(2) }
    }
}

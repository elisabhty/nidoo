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
    /// La langue de l'iPhone filmé (« fr », « en »…), donnée par film.yml.
    static let langue = ProcessInfo.processInfo.environment["LANGUE"] ?? "fr"
    /// Les mots d'iOS (et de Nidoo) à toucher : français, anglais, espagnol, portugais, italien, allemand. Ceux d'une autre langue ne se trouvent pas : on les cherche tous.
    static let mots: [String: [String]] = [
        "modifier": ["Modifier", "Edit", "Editar", "Modifica", "Bearbeiten"],
        "ajouter": ["Ajouter un widget", "Add Widget", "Añadir widget", "Adicionar Widget", "Aggiungi widget", "Widget hinzufügen"],
        "poser": ["Ajouter le widget", "Add Widget", "Añadir widget", "Adicionar Widget", "Aggiungi widget", "Widget hinzufügen"],
        "continuer": ["Continuer", "Continue", "Continuar", "Continua", "Fortfahren", "Weiter"],
        "ok": ["OK", "Terminé", "Done", "Listo", "Concluir", "Concluído", "Fine", "Fertig"],
        "effacer": ["Effacer", "Tout effacer", "Clear", "Borrar", "Limpar", "Cancella", "Löschen", "Entfernen"],
        "personnaliser": ["Personnaliser", "Customize", "Customise", "Personalizar", "Personalizza", "Anpassen"],
        "zone": ["Ajouter le widget", "Ajouter des widgets", "Add Widgets", "Add Widget", "Añadir widgets", "Añadir widget", "Adicionar Widgets", "Adicionar Widget", "Aggiungi widget", "Widgets hinzufügen", "Widget hinzufügen"],
        "famille": ["Nidoo, Ma famille", "Nidoo, My family", "Nidoo, Mi familia", "Nidoo, Minha família", "Nidoo, La mia famiglia", "Nidoo, Meine Familie"],
        "fermer": ["Fermer", "Close", "Cerrar", "Fechar", "Chiudi", "Schließen"],
        "raccourci": ["Nouveau raccourci", "Créer un raccourci", "New Shortcut", "Create Shortcut", "Nuevo atajo", "Crear atajo", "Novo Atalho", "Criar Atalho", "Nuovo comando", "Crea comando rapido", "Neuer Kurzbefehl", "Kurzbefehl erstellen"],
        "noter": ["Noter dans Nidoo", "Add in Nidoo", "Apuntar en Nidoo", "Anotar no Nidoo", "Segna in Nidoo", "In Nidoo notieren"],
        "renommer": ["Renommer", "Rename", "Renombrar", "Cambiar nombre", "Renomear", "Rinomina", "Umbenennen"],
        "retour": ["BackButton", "Précédent", "Back", "Atrás", "Voltar", "Indietro", "Zurück"],
    ]
    func m(_ k: String) -> [String] { Self.mots[k]! }
    static let familles = ["Ma famille", "My family", "Mi familia", "Minha família", "La mia famiglia", "Meine Familie"]
    static let mamies = "label CONTAINS[c] 'Mamie' OR label CONTAINS[c] 'Grandma' OR label CONTAINS[c] 'Abuela' OR label CONTAINS[c] 'Vovó' OR label CONTAINS[c] 'Nonna' OR label ==[c] 'Oma'"
    static let nomDuRaccourci = ["fr": "Note maison", "en": "Home note", "es": "Nota de casa", "pt": "Nota da casa", "it": "Nota casa", "de": "Hausnotiz"][langue] ?? "Note maison"
    /// La feuille est-elle encore levée ? (sa poignée, sous son nom dans chaque langue)
    func levee(_ a: XCUIApplication) -> Bool { a.buttons.matching(NSPredicate(format: "label CONTAINS[c] 'Poignée' OR label CONTAINS[c] 'grabber' OR label CONTAINS[c] 'tirador' OR label CONTAINS[c] 'alça' OR label CONTAINS[c] 'maniglia' OR label CONTAINS[c] 'greifer' OR label CONTAINS[c] 'griff' OR label CONTAINS[c] 'folha' OR label CONTAINS[c] 'hoja' OR label CONTAINS[c] 'foglio'")).firstMatch.exists }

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
        for a in [sb, XCUIApplication(bundleIdentifier: "com.apple.Spotlight")] { for t in m("continuer") { let b = a.buttons[t].firstMatch; if b.exists { b.tap(); note("rodage continuer"); attendre(1.5); break } } }
        XCUIDevice.shared.press(.home); attendre(1.5); XCUIDevice.shared.press(.home); attendre(2)
    }

    func testRetour() {
        rodage()
        photo("accueil")
        note("appui 0.5 0.62"); point(0.5, 0.62).press(forDuration: 1.8); attendre(2.5)
        // (un appui passé trop vite : l'écran ne tremble pas, on recommence)
        for _ in 0..<3 where !sb.buttons.matching(NSPredicate(format: "label IN %@", m("modifier"))).firstMatch.exists { note("on rappuie"); XCUIDevice.shared.press(.home); attendre(2); point(0.5, 0.62).press(forDuration: 2.4); attendre(3) }
        photo("tremble")
        toucher(m("modifier"), "modifier"); attendre(3)
        for t in m("continuer") { let cc = sb.buttons[t].firstMatch; if cc.exists { cc.tap(); note("continuer"); attendre(2); break } }
        photo("menu")
        toucher(m("ajouter"), "ajouter"); attendre(9)
        photo("galerie")
        let c = sb.searchFields.firstMatch
        if c.waitForExistence(timeout: 3) {
            note("champ \(c.frame)"); c.tap(); attendre(2)
            for t in m("continuer") { let k = sb.buttons[t].firstMatch; if k.exists { k.tap(); attendre(1.5); break } }
            photo("champ", arbre: false); c.typeText("Nidoo")
        } else { note("RATÉ champ") }
        attendre(5); photo("recherche")
        toucher(["Nidoo"], "nidoo", types: [.cell, .staticText, .button, .other]); attendre(8)
        photo("choix-0")
        // on balaye jusqu'à « Ma famille »
        for k in 1...12 {
            sb.swipeLeft(); attendre(2.5)
            let t = sb.staticTexts.matching(NSPredicate(format: "label IN %@", Self.familles)).allElementsBoundByIndex.first { $0.frame.midX > 60 && $0.frame.midX < 342 }
            if let t { note("famille après \(k) \(t.frame)"); break }
        }
        attendre(1.5); photo("choix-2b")
        toucher(m("poser"), "poser", types: [.button, .staticText]); attendre(12)
        // (l'écran tremble encore une trentaine de secondes : pas plus longtemps)
        _ = sb.descendants(matching: .any).matching(NSPredicate(format: Self.mamies)).firstMatch.waitForExistence(timeout: 14); attendre(1.5)
        photo("pose")
        toucher(m("ok"), "ok", types: [.button]); attendre(3)
        // (sur un iPhone lent, le widget reste gris un moment : on attend la famille. Pas avant « OK » : l'écran cesserait de trembler)
        let grand = sb.descendants(matching: .any).matching(NSPredicate(format: Self.mamies)).firstMatch
        note(grand.waitForExistence(timeout: 60) ? "le widget est là" : "RATÉ widget gris"); attendre(4)
        photo("fini")
        let vrai = XCUIApplication(bundleIdentifier: "com.getupworkspace.nidoo")
        // (la première ouverture est lente ici : on la laisse finir, comme sur un vrai iPhone)
        vrai.launch(); attendre(40); photo("depart", arbre: false); XCUIDevice.shared.press(.home); attendre(3)
        var ou: [String: CGPoint] = [:]
        for q in ["Papa", "Mamie", "Tom", "Moi"] { let t = sb.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH[c] %@", q)).firstMatch; if t.exists { ou[q] = CGPoint(x: t.frame.midX, y: t.frame.midY) } }
        note("places \(ou)")
        let zero = sb.coordinate(withNormalizedOffset: .zero)
        // ce qu'iOS fait quand la mémoire manque : la page arrêtée (tuer « page »), le réseau de la page (« reseau »), ou l'appli
        func tuer(_ quoi: String) { try? quoi.write(to: Self.dossier.appendingPathComponent("tuer"), atomically: true, encoding: .utf8); note("tue \(quoi)"); attendre(1.2) }
        func touche(_ q: String) { guard let p = ou[q] else { note("RATE \(q)"); return }; note("touche \(q)"); zero.withOffset(CGVector(dx: p.x, dy: p.y)).tap() }
        func voir(_ nom: String, _ temps: [Double]) { var t = 0.0; for x in temps { attendre(x - t); t = x; photo("\(nom)-\(Int(x))s", arbre: false) } }
        func rentrer(_ s: Double = 2) { XCUIDevice.shared.press(.home); attendre(s) }
        touche("Papa"); voir("0-premier", [6]); rentrer()
        touche("Mamie"); voir("1-temoin", [3, 6]); rentrer()
        tuer("page"); touche("Papa"); voir("2-page-morte-dehors", [3, 8, 14]); rentrer()
        tuer("page"); attendre(12); touche("Mamie"); voir("3-page-morte-dehors-longtemps", [3, 8, 14]); rentrer()
        touche("Papa"); attendre(1); tuer("page"); voir("4-page-morte-apres-toucher", [3, 8, 14]); rentrer()
        touche("Mamie"); attendre(1); tuer("tout"); voir("5-page-et-reseau-morts-apres-toucher", [3, 8, 14]); rentrer()
        tuer("tout"); touche("Papa"); voir("6-page-et-reseau-morts-dehors", [3, 8, 14]); rentrer()
        vrai.terminate(); attendre(2); touche("Mamie"); voir("7-appli-fermee", [4, 10, 18]); rentrer()
        vrai.terminate(); attendre(2); touche("Papa"); attendre(4); tuer("page"); voir("8-appli-fermee-puis-page-morte", [4, 10, 18]); rentrer()
        attendre(75); touche("Mamie"); voir("9-longue-pause", [3, 8]); rentrer()
        touche("Mamie"); voir("10-la-meme", [3, 8]); rentrer(0.5)
        touche("Mamie"); voir("11-encore-la-meme", [3, 8])
    }
}

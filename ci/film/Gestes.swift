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

    func testAccueil() {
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
        // et il marche : un cœur pour Mamie
        let mamie = sb.descendants(matching: .any).matching(NSPredicate(format: Self.mamies)).firstMatch
        if mamie.exists { note("touche mamie \(mamie.frame) \(mamie.label)"); mamie.tap() } else { note("RATÉ mamie") }
        // le cœur arrive quand l'iPhone a fini de le ranger (jusqu'à trente secondes ici), et reste six secondes
        let parti = sb.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS[c] 'Envoyé à' OR label CONTAINS[c] 'Sent to' OR label CONTAINS[c] 'Enviado a' OR label CONTAINS[c] 'Inviato a' OR label CONTAINS[c] 'gesendet'")).firstMatch
        // (sur un iPhone lent, le premier appui se perd parfois : on retouche)
        for k in 0..<4 {
            if parti.waitForExistence(timeout: 40) { note("le cœur est parti (\(k))"); attendre(1); photo("coeur", arbre: false); return }
            note("on retouche mamie"); if mamie.exists { mamie.tap() }
        }
        note("RATÉ cœur"); for i in 0..<14 { attendre(1.8); photo("coeur-\(i)", arbre: false) }
    }

    /// Le compagnon en petit sur l'écran d'accueil (Elisa, 27 déc.) : on touche chaque bouton, et on le regarde réagir.
    func testMochi() {
        rodage()
        point(0.5, 0.62).press(forDuration: 1.8); attendre(2.5)
        for _ in 0..<3 where !sb.buttons.matching(NSPredicate(format: "label IN %@", m("modifier"))).firstMatch.exists { XCUIDevice.shared.press(.home); attendre(2); point(0.5, 0.62).press(forDuration: 2.4); attendre(3) }
        toucher(m("modifier"), "modifier"); attendre(3)
        for t in m("continuer") { let cc = sb.buttons[t].firstMatch; if cc.exists { cc.tap(); attendre(2); break } }
        toucher(m("ajouter"), "ajouter"); attendre(9)
        let c = sb.searchFields.firstMatch
        if c.waitForExistence(timeout: 3) { c.tap(); attendre(2); for t in m("continuer") { let k = sb.buttons[t].firstMatch; if k.exists { k.tap(); attendre(1.5); break } }; c.typeText("Nidoo") } else { note("RATÉ champ") }
        attendre(5); toucher(["Nidoo"], "nidoo", types: [.cell, .staticText, .button, .other]); attendre(8)
        for k in 1...40 {
            let t = sb.staticTexts.matching(NSPredicate(format: "label ==[c] 'Notre compagnon'")).allElementsBoundByIndex.first { $0.frame.midX > 60 && $0.frame.midX < 342 }
            if let t { note("compagnon après \(k) \(t.frame)"); break }
            sb.swipeLeft(); attendre(1.6)
        }
        attendre(2); photo("choix")
        toucher(m("poser"), "poser", types: [.button, .staticText]); attendre(12)
        toucher(m("ok"), "ok", types: [.button]); attendre(3)
        let bouton = { (n: String) in self.sb.buttons.matching(NSPredicate(format: "label ==[c] %@", n)).firstMatch }
        note(bouton("Caresser").waitForExistence(timeout: 60) ? "le widget est là" : "RATÉ widget gris"); attendre(5)
        photo("pose")
        for g in ["Nourrir", "Caresser", "Jouer", "Brosser", "Friandise"] {
            let b = bouton(g)
            guard b.waitForExistence(timeout: 10) else { note("RATÉ \(g)"); photo("rate-\(g)"); continue }
            note("touche \(g) \(b.frame)"); b.tap()
            for i in 0..<16 { photo("\(g)-\(String(format: "%02d", i))", arbre: false); attendre(0.25) }
            attendre(9)
        }
        photo("fin")
    }

    // ───── « Budget » (27 déc.) : le vrai widget, ses flèches, dans les trois tailles ─────

    /// Pose « Budget » : `taille` 0, 1 ou 2 (petit, moyen, grand).
    private func poserBudget(_ taille: Int) { poser(["Budget", "Budgets"], taille) }
    private func poser(_ noms: [String], _ taille: Int) {
        XCUIDevice.shared.press(.home); attendre(1.5); XCUIDevice.shared.press(.home); attendre(1.5)
        point(0.5, 0.72).press(forDuration: 1.8); attendre(2.5)
        for _ in 0..<3 where !sb.buttons.matching(NSPredicate(format: "label IN %@", m("modifier"))).firstMatch.exists { note("on rappuie"); XCUIDevice.shared.press(.home); attendre(2); point(0.5, 0.74).press(forDuration: 2.4); attendre(3) }
        toucher(m("modifier"), "modifier"); attendre(3)
        for t in m("continuer") { let cc = sb.buttons[t].firstMatch; if cc.exists { cc.tap(); attendre(2); break } }
        toucher(m("ajouter"), "ajouter"); attendre(8)
        let c = sb.searchFields.firstMatch
        if c.waitForExistence(timeout: 4) { c.tap(); attendre(2); for t in m("continuer") { let k = sb.buttons[t].firstMatch; if k.exists { k.tap(); attendre(1.5); break } }; c.typeText("Nidoo") } else { note("RATÉ champ") }
        attendre(5); toucher(["Nidoo"], "nidoo", types: [.cell, .staticText, .button, .other]); attendre(7)
        for k in 1...34 {
            if let t = sb.staticTexts.matching(NSPredicate(format: "label IN %@", noms)).allElementsBoundByIndex.first(where: { $0.frame.midX > 60 && $0.frame.midX < 342 }) { note("budget après \(k) \(t.frame)"); break }
            sb.swipeLeft(); attendre(1.4)
        }
        for _ in 0..<taille { sb.swipeLeft(); attendre(2) }
        attendre(2); photo("budget-galerie-\(taille)", arbre: false)
        toucher(m("poser"), "poser", types: [.button, .staticText]); attendre(9)
        toucher(m("ok"), "ok", types: [.button]); attendre(3)
    }
    private func voirBudget(_ nom: String, _ touche: String, _ fois: Int, bas: CGFloat = 2000) {
        let b = sb.descendants(matching: .any).matching(NSPredicate(format: touche))
        note(b.firstMatch.waitForExistence(timeout: 60) ? "\(nom) est là" : "RATÉ \(nom)"); attendre(5); photo("\(nom)-0")
        for k in 1...fois {
            guard b.firstMatch.exists else { note("RATÉ touche \(nom)"); return }
            // (le plus bas ou le plus à droite : la flèche « d'après »)
            let l = b.allElementsBoundByIndex.filter { $0.frame.width > 4 && $0.frame.minY < bas }, e = l.max { $0.frame.midX + $0.frame.midY < $1.frame.midX + $1.frame.midY } ?? b.firstMatch
            note("touche \(nom) \(k) \(e.frame) \(e.label)"); e.tap()
            attendre(12); photo("\(nom)-\(k)-fin", arbre: k == 1)
        }
    }
    func testBudgetPetit() { rodage(); poserBudget(0); voirBudget("petit", "label BEGINSWITH 'Voir le budget'", 3) }
    func testBudgetMoyen() { poserBudget(1); voirBudget("moyen", "label BEGINSWITH 'Voir les budgets d'", 2) }
    func testBudgetGrand() { poserBudget(2); voirBudget("grand", "label BEGINSWITH 'Vacances au ski' OR label BEGINSWITH 'Noël' OR label BEGINSWITH 'Travaux'", 2, bas: 420) }

    // ───── 28 déc. : les flèches de « À faire » et de « Sondage », le budget de Mochi, la déco de « Notre maison » ─────

    /// Touche ce bouton du widget, et regarde.
    private func presser(_ nom: String, _ photoDe: String) {
        let b = sb.descendants(matching: .any).matching(NSPredicate(format: "label ==[c] %@", nom)).firstMatch
        guard b.waitForExistence(timeout: 40) else { note("RATÉ \(nom)"); photo("rate-\(photoDe)"); return }
        note("touche \(nom) \(b.frame)")
        b.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap()
        for i in 0..<4 { photo("\(photoDe)-\(i)", arbre: false); attendre(0.2) }
        attendre(6); photo("\(photoDe)-fin")
    }
    func testPages() {
        rodage(); poser(["À faire"], 0); attendre(6); photo("afaire")
        presser("Page suivante", "afaire-page2"); presser("Réserver le train", "afaire-coche"); presser("Page suivante", "afaire-page3")
        presser("Page précédente", "afaire-retour")
    }
    func testSondage() {
        poser(["Sondage"], 0); attendre(6); photo("sondage")
        presser("Page suivante", "sondage-page2")
        let b = sb.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Cinéma'")).firstMatch
        if b.waitForExistence(timeout: 10) { b.tap(); attendre(7); photo("sondage-vote") } else { note("RATÉ vote") }
    }
    func testMochiBudget() {
        rodage(); poser(["Mochi et le budget"], 0); attendre(8); photo("mochi")
        let w = sb.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS 'Tout va bien'")).firstMatch
        note(w.waitForExistence(timeout: 30) ? "Mochi est là \(w.frame)" : "RATÉ Mochi")
        let ou = w.exists ? w.frame : CGRect(x: 40, y: 100, width: 150, height: 150)
        sb.coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: ou.midX, dy: ou.midY)).press(forDuration: 1.6); attendre(2.5); photo("mochi-menu")
        toucher(["Modifier le widget", "Edit Widget"], "modifier le widget"); attendre(5); photo("mochi-reglages")
        // (la valeur, à droite de « Budget » : « La maison »)
        let v = sb.buttons.matching(NSPredicate(format: "label IN %@", ["La maison", "Budget", "Choisir"])).allElementsBoundByIndex.last { $0.frame.minX > 180 && $0.frame.width > 4 }
        note(v.map { "valeur \($0.label) \($0.frame)" } ?? "RATÉ valeur"); v?.tap(); attendre(6); photo("mochi-budgets")
        toucher(["Vacances au ski"], "ski", types: [.button, .staticText, .cell, .other]); attendre(4); photo("mochi-choisi")
        XCUIDevice.shared.press(.home); attendre(10); photo("mochi-ski")
    }
    func testDeco() {
        poser(["Notre maison"], 1); attendre(18); photo("deco")
    }

    /// « Notre maison » posée sur l'écran d'accueil : la famille fait coucou, puis ne bouge plus (27 déc.). C'est le premier widget de Nidoo
    /// dans la galerie d'Apple. Les photos se suivent de près : on y voit les bras aller et venir.
    func testCoucou() {
        rodage()
        point(0.5, 0.62).press(forDuration: 1.8); attendre(2.5)
        for _ in 0..<3 where !sb.buttons.matching(NSPredicate(format: "label IN %@", m("modifier"))).firstMatch.exists { XCUIDevice.shared.press(.home); attendre(2); point(0.5, 0.62).press(forDuration: 2.4); attendre(3) }
        toucher(m("modifier"), "modifier"); attendre(3)
        for t in m("continuer") { let cc = sb.buttons[t].firstMatch; if cc.exists { cc.tap(); attendre(2); break } }
        toucher(m("ajouter"), "ajouter"); attendre(9)
        let c = sb.searchFields.firstMatch
        if c.waitForExistence(timeout: 3) {
            c.tap(); attendre(2)
            for t in m("continuer") { let k = sb.buttons[t].firstMatch; if k.exists { k.tap(); attendre(1.5); break } }
            c.typeText("Nidoo")
        } else { note("RATÉ champ") }
        attendre(5)
        toucher(["Nidoo"], "nidoo", types: [.cell, .staticText, .button, .other]); attendre(8)
        photo("maison-galerie")
        toucher(m("poser"), "poser", types: [.button, .staticText]); attendre(8)
        toucher(m("ok"), "ok", types: [.button]); attendre(20)
        photo("maison-posee", arbre: false)
        // on ouvre Nidoo (elle demande aux widgets de se redessiner), et on revient
        for tour in 0..<3 {
            let nidoo = XCUIApplication(bundleIdentifier: "com.getupworkspace.nidoo.film")
            nidoo.launch(); attendre(1.2)
            // (la première fois, on revient sur la page où est l'icône de Nidoo ; la deuxième, sur la première)
            XCUIDevice.shared.press(.home); attendre(0.9); XCUIDevice.shared.press(.home)
            // (des photos le premier tour ; rien que la vidéo le deuxième : les photos ralentissent l'iPhone simulé)
            if tour == 0 { for i in 0..<26 { photo("coucou-\(tour)-\(i)", arbre: false) } } else { attendre(9) }
            attendre(3); photo("repos-\(tour)", arbre: false)
            nidoo.terminate()
        }
    }

    /// Pourquoi ce widget est-il blanc ? (29 déc.) On le pose, et on le regarde.
    func testBlanc() {
        let nom = ProcessInfo.processInfo.environment["WIDGET"] ?? "À faire", taille = Int(ProcessInfo.processInfo.environment["TAILLE"] ?? "0") ?? 0
        poser([nom], taille); attendre(14); photo("blanc \(nom) \(taille)")
    }

    /// Plusieurs widgets à la fois, comme chez Elisa (29 déc.).
    func testPlusieurs() {
        for (nom, t) in [("Notre maison", 1), ("Sondage", 0), ("Repas de la semaine", 1), ("Repas de la semaine", 0)] { poser([nom], t); attendre(5) }
        XCUIDevice.shared.press(.home); attendre(12); photo("plusieurs")
        sb.swipeLeft(); attendre(3); photo("plusieurs-2")
    }

    /// « Modifier le widget » : la maison que ce widget montre (Elisa, 28 déc.).
    func testMaison() {
        rodage()
        point(0.5, 0.62).press(forDuration: 1.8); attendre(2.5)
        for _ in 0..<3 where !sb.buttons.matching(NSPredicate(format: "label IN %@", m("modifier"))).firstMatch.exists { XCUIDevice.shared.press(.home); attendre(2); point(0.5, 0.62).press(forDuration: 1.8); attendre(2.5) }
        toucher(m("modifier"), "modifier"); attendre(3)
        for t in m("continuer") { let cc = sb.buttons[t].firstMatch; if cc.exists { cc.tap(); attendre(2); break } }
        toucher(m("ajouter"), "ajouter"); attendre(9)
        let c = sb.searchFields.firstMatch
        if c.waitForExistence(timeout: 3) { c.tap(); attendre(2); for t in m("continuer") { let k = sb.buttons[t].firstMatch; if k.exists { k.tap(); attendre(1.5); break } }; c.typeText("Nidoo") } else { note("RATÉ champ") }
        attendre(5); toucher(["Nidoo"], "nidoo", types: [.cell, .staticText, .button, .other]); attendre(8)
        for k in 1...40 {
            if let t = sb.staticTexts.matching(NSPredicate(format: "label ==[c] 'À faire'")).allElementsBoundByIndex.first(where: { $0.frame.midX > 60 && $0.frame.midX < 342 && $0.frame.minY < 300 }) { note("à faire après \(k) \(t.frame)"); break }
            sb.swipeLeft(); attendre(1.6)
        }
        attendre(2); photo("maison-choix", arbre: false)
        toucher(m("poser"), "poser", types: [.button, .staticText]); attendre(10)
        toucher(m("ok"), "ok", types: [.button]); attendre(3)
        let w = sb.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS[c] 'Sortir les poubelles'")).firstMatch
        note(w.waitForExistence(timeout: 60) ? "le widget est là" : "RATÉ widget gris"); attendre(4); photo("maison-posee")
        // (le titre du widget : ni une case à cocher, ni un lien)
        let ou = w.exists ? sb.coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: 300, dy: w.frame.midY)) : point(0.7, 0.2)
        ou.press(forDuration: 1.6); attendre(2.5); photo("maison-appui")
        toucher(["Modifier le widget", "Edit Widget"], "reglage", types: [.button, .menuItem, .cell, .staticText]); attendre(5); photo("maison-reglage")
        toucher(["La dernière ouverte"], "valeur", types: [.button, .staticText, .cell, .other]); attendre(4); photo("maison-liste")
        toucher(["Chez Mamie"], "mamie", types: [.button, .menuItem, .cell, .staticText, .other]); attendre(3); photo("maison-choisie")
        // (on touche à côté, comme on le fait : iOS garde le réglage et redemande le widget)
        point(0.5, 0.86).tap(); attendre(3); photo("maison-fin-3s"); attendre(9); photo("maison-fin-12s")
        let chez = sb.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS[c] 'Chez Mamie'")).firstMatch
        note(chez.waitForExistence(timeout: 60) ? "le widget montre Chez Mamie" : "RATÉ : toujours l'autre maison"); attendre(2); photo("maison-fin")
        ou.press(forDuration: 1.6); attendre(2.5)
        toucher(["Modifier le widget", "Edit Widget"], "reglage-2", types: [.button, .menuItem, .cell, .staticText]); attendre(5); photo("maison-reglage-2")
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
        if ann.exists { note("annonce \(ann.frame)"); ann.swipeLeft(); attendre(1.5); toucher(m("effacer"), "effacer", attente: 3); attendre(2) }
        photo("verrou")
        note("appui 0.5 0.55"); point(0.5, 0.55).press(forDuration: 1.8); attendre(6)
        let pb = XCUIApplication(bundleIdentifier: "com.apple.PosterBoard")
        // (l'écran se rapetisse et « Personnaliser » arrive dessous : on attend qu'il y soit)
        for _ in 0..<12 where !sb.buttons.matching(NSPredicate(format: "label IN %@", m("personnaliser"))).firstMatch.isHittable { attendre(1) }
        attendre(2.5); photo("verrou-appui")
        toucher(m("personnaliser"), "personnaliser"); attendre(8)
        for _ in 0..<15 where !pb.buttons.matching(NSPredicate(format: "label IN %@", m("zone"))).firstMatch.exists { attendre(1) }
        attendre(3)
        photo("verrou-perso", arbre: false); arbre(pb, "pb-perso"); arbre(sb, "sb-perso")
        if !dans(pb, m("zone"), "zone-widgets", attente: 4) { note("à la main 0.5 0.79"); point(0.5, 0.79).tap() }
        attendre(6)
        // la liste est dans l'ordre de l'alphabet : on descend jusqu'à Nidoo
        for _ in 0..<6 {
            let e = pb.descendants(matching: .any).matching(NSPredicate(format: "label ==[c] 'Nidoo'")).firstMatch
            if e.exists, e.frame.height > 10, e.frame.maxY < 850 { note("dans la liste \(e.frame)"); break }
            pb.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.88)).press(forDuration: 0.05, thenDragTo: pb.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.68))); attendre(2)
        }
        photo("verrou-galerie", arbre: false); arbre(pb, "pb-galerie")
        dans(pb, ["Nidoo"], "nidoo", attente: 4); attendre(6)
        // le grand widget de la première page (« Câlins et bisous ») ; on lui laisse le temps de se dessiner
        attendre(14); photo("verrou-choix", arbre: false); arbre(pb, "pb-choix")
        note("touche widget (170.0, 598.0, 156.0, 68.0) à la main"); pb.coordinate(withNormalizedOffset: CGVector(dx: 0.617, dy: 0.723)).tap(); attendre(6); photo("verrou-pose", arbre: false)
        // la croix de la fiche, puis on baisse la feuille
        dans(pb, m("fermer"), "fermer", attente: 2); attendre(3); photo("verrou-ferme", arbre: false)
        for (i, y) in [0.45, 0.45, 0.4].enumerated() {
            pb.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: y)).press(forDuration: 0.05, thenDragTo: pb.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.97))); attendre(3)
            photo("verrou-baisse-\(i)", arbre: false); arbre(pb, "pb-baisse-\(i)"); arbre(sb, "sb-baisse-\(i)")
            if !levee(pb) { break }
        }
        if !dans(pb, m("ok") + ["Ajouter", "Valider"], "ok", attente: 2, contient: false), !toucher(m("ok"), "ok-sb", types: [.button], attente: 2) { note("à la main 0.905 0.075"); point(0.905, 0.075).tap() }
        attendre(5); photo("verrou-ok", arbre: false); arbre(pb, "pb-ok"); arbre(sb, "sb-ok")
        toucher(["duo de fonds", "Wallpaper Pair", "Wallpaper", "par de fondos", "Par de Imagens", "Coppia sfondi", "Hintergrundbildpaar"], "duo", types: [.button], attente: 2); attendre(3)
        point(0.5, 0.45).tap(); attendre(4); photo("verrou-fini", arbre: false)
        XCUIDevice.shared.perform(NSSelectorFromString("pressLockButton")); attendre(2); XCUIDevice.shared.press(.home); attendre(3); photo("verrou-fini-2", arbre: false)
    }

    /// Un raccourci à soi, dans Raccourcis : « Note maison ».
    func testRaccourci() {
        let r = XCUIApplication(bundleIdentifier: "com.apple.shortcuts")
        r.launch(); attendre(5); photo("racc-0"); arbre(r, "racc-0")
        for b in m("continuer") { if dans(r, [b], "racc-continuer", attente: b == "Continuer" || b == "Continue" ? 2 : 0.4, contient: false) { attendre(2.5); photo("racc-1", arbre: false); break } }
        if !dans(r, m("raccourci"), "plus", attente: 5) { note("à la main 0.9 0.09"); r.coordinate(withNormalizedOffset: CGVector(dx: 0.91, dy: 0.09)).tap() }
        attendre(3); photo("racc-2", arbre: false); arbre(r, "racc-2")
        let c = r.searchFields.firstMatch
        if c.waitForExistence(timeout: 4) { note("champ \(c.frame)"); c.tap(); attendre(1); c.typeText("Nidoo"); attendre(2.5) } else { note("RATÉ champ") }
        for k in 0..<10 {
            if r.descendants(matching: .any).matching(NSPredicate(format: "label IN %@", m("noter"))).firstMatch.exists { break }
            note("les actions n'y sont pas encore (\(k))"); attendre(12)
            c.typeText(XCUIKeyboardKey.delete.rawValue); attendre(1); c.typeText("o"); attendre(3)
        }
        photo("racc-3", arbre: false); arbre(r, "racc-3")
        dans(r, m("noter"), "noter", attente: 4); attendre(3); photo("racc-4", arbre: false); arbre(r, "racc-4")
        if Self.langue != "fr" || !dans(r, ["Noter dans Nidoo, Menu d’actions", "Menu d’actions"], "titre", attente: 4) { note("touche titre {{120.0, 64.0}, {162.0, 40.0}} à la main"); r.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.096)).tap() }; attendre(2.5); photo("racc-5", arbre: false); arbre(r, "racc-5")
        dans(r, m("renommer"), "renommer", attente: 4); attendre(2.5); photo("racc-6", arbre: false); arbre(r, "racc-6")
        r.typeText(Self.nomDuRaccourci); attendre(1.5); photo("racc-7", arbre: false); arbre(r, "racc-7")
        if !dans(r, m("ok"), "termine", attente: 2, contient: false) { r.typeText("\n") }
        attendre(2.5); photo("racc-8", arbre: false)
        dans(r, m("retour"), "retour", attente: 3, contient: false); attendre(3); photo("racc-9", arbre: false); arbre(r, "racc-9")
    }
}

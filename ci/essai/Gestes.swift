import XCTest
final class Gestes: XCTestCase {
    static let dossier = URL(fileURLWithPath: ProcessInfo.processInfo.environment["SIMULATOR_HOST_HOME"] ?? NSTemporaryDirectory()).appendingPathComponent("essai")
    let sb = XCUIApplication(bundleIdentifier: "com.apple.springboard")
    override func setUp() { continueAfterFailure = true; try? FileManager.default.createDirectory(at: Self.dossier, withIntermediateDirectories: true) }
    func attendre(_ s: Double) { RunLoop.current.run(until: Date().addingTimeInterval(s)) }
    func note(_ s: String) { print("ESSAI", s) }
    func photo(_ nom: String) { try? XCUIScreen.main.screenshot().pngRepresentation.write(to: Self.dossier.appendingPathComponent(nom + ".png")) }
    func accepter() {
        for a in [sb, XCUIApplication(bundleIdentifier: "com.apple.siri"), XCUIApplication(bundleIdentifier: "com.apple.SiriNCService")] {
            for n in ["OK", "Autoriser", "Activer", "Continuer", "Activer Siri", "Allow", "Enable"] {
                let b = a.buttons[n].firstMatch
                if b.exists { note("bouton \(n)"); b.tap(); attendre(2) }
            }
        }
    }
    var attendreAppli = 20.0
    func dire(_ phrases: [String]) {
        let app = XCUIApplication(); app.launch(); attendre(8)
        for n in ["Autoriser", "OK"] { let b = sb.buttons[n].firstMatch; if b.exists { note("bouton \(n)"); b.tap(); attendre(2) } }
        attendre(6); photo("00-appli")
        XCUIDevice.shared.press(.home); attendre(attendreAppli)
        for (i, p) in phrases.enumerated() {
            note("DIT \(i + 1) : \(p)")
            XCUIDevice.shared.siriService.activate(voiceRecognitionText: p)
            for k in 0..<7 { attendre(2); photo(String(format: "%02d-%d", i + 1, k)) }
            XCUIDevice.shared.press(.home); attendre(3); XCUIDevice.shared.press(.home); attendre(4)
        }
    }
    static let journal = "/tmp/essai-nidoo.log"
    func ecrire(_ t: String) { if let h = FileHandle(forWritingAtPath: Self.journal) { h.seekToEndOfFile(); h.write(Data((t + "\n").utf8)); try? h.close() } }
    var lignes: Int { ((try? String(contentsOfFile: Self.journal, encoding: .utf8)) ?? "").components(separatedBy: "\n").filter { $0.hasPrefix("ESSAI-") }.count }
    /// Dit, attend que Nidoo ait reçu quelque chose (douze secondes au plus), prend des photos, ferme Siri.
    /// Touche « Envoyer » sur la carte d'un message (au jugé, comme « Activer ») et attend que ce soit écrit.
    func envoyer(_ nom: String) {
        let avant = lignes
        ecrire("TOUCHE ENVOYER")
        sb.coordinate(withNormalizedOffset: CGVector(dx: 0.75, dy: 0.279)).tap()
        for _ in 0..<5 { attendre(2); if lignes > avant { break } }
        photo("\(nom)-envoye")
    }
    @discardableResult func dire1(_ nom: String, _ p: String, toucher: Bool = false) -> Bool {
        let avant = lignes
        ecrire("DIT \(nom) : \(p)"); note("DIT \(nom) : \(p)")
        XCUIDevice.shared.siriService.activate(voiceRecognitionText: p)
        for k in 0..<4 { attendre(3); photo("\(nom)-\(k)"); if lignes > avant, k > 0 { attendre(1.5); photo("\(nom)-z"); break } }
        if toucher, lignes > avant { attendre(2); envoyer(nom) }
        XCUIDevice.shared.press(.home); attendre(3); XCUIDevice.shared.press(.home); attendre(3)
        return lignes > avant
    }
    /// Siri met un moment à recevoir la liste des applis de l'iPhone : tant qu'il ne connaît pas « Nidoo », rien ne prouve rien.
    func tout(_ phrases: [String]) {
        let app = XCUIApplication(); app.launch(); attendre(8)
        for n in ["Autoriser", "OK"] { let b = sb.buttons[n].firstMatch; if b.exists { note("bouton \(n)"); b.tap(); attendre(2) } }
        attendre(6); XCUIDevice.shared.press(.home); attendre(90)
        var pret = false
        for i in 0..<12 where !pret { pret = dire1("temoin\(i)", "Ajoute une mangue à ma liste de courses dans Nidoo"); if !pret { attendre(30) } }
        ecrire(pret ? "PRET" : "JAMAIS PRET")
        for (i, p) in phrases.enumerated() { dire1(String(format: "%02d", i + 1), p) }
        dire1("temoin-fin", "Ajoute une mangue à ma liste de courses dans Nidoo")
    }
    /// Une phrase sans effet ne prouve rien tant que Siri a perdu l'appli : on vérifie avec la phrase témoin, puis on la redit.
    func sur(_ phrases: [String]) {
        let app = XCUIApplication(); app.launch(); attendre(8)
        for n in ["Autoriser", "OK"] { let b = sb.buttons[n].firstMatch; if b.exists { note("bouton \(n)"); b.tap(); attendre(2) } }
        attendre(6); XCUIDevice.shared.press(.home); attendre(60)
        let temoin = "Ajoute une mangue à ma liste de courses dans Nidoo"
        var fois = 0
        func pret() -> Bool { for _ in 0..<8 { fois += 1; if dire1("temoin\(fois)", temoin) { return true }; attendre(25) }; return false }
        ecrire(pret() ? "PRET" : "JAMAIS PRET")
        for (i, p) in phrases.enumerated() {
            let nom = String(format: "%02d", i + 1)
            let toucher = p.hasPrefix("Envoie") || p.hasPrefix("Écris")
            if dire1(nom, p, toucher: toucher) { continue }
            guard dire1("temoin-\(nom)", temoin) || pret() else { ecrire("PERDU"); continue }
            ecrire(dire1(nom + "b", p) ? "OK A LA DEUXIEME" : "VRAIMENT RIEN : \(p)")
        }
    }
    // 26 déc. au soir : un rappel à une heure sonne ; Siri lit, coche, supprime, répond
    // 28 déc., l'audit : « demain » et « demain à 7 heures » arrivent-ils différemment ?
    func testJ1() {
        try? "1".write(toFile: "/tmp/essai-intents", atomically: true, encoding: .utf8)
        let app = XCUIApplication(); app.launch(); attendre(8)
        for n in ["Autoriser", "OK"] { let b = sb.buttons[n].firstMatch; if b.exists { b.tap(); attendre(2) } }
        attendre(60); app.activate(); attendre(10)
    }
    func testJ2() {
        pretSansTemoin(); activer3()
        parle("k0", ["Demande à Nidoo", "Chez qui dort Tom ce soir"], 8)
        parle("k00", ["Demande à Nidoo", "Supprime mon rendez-vous", "Le dentiste", "Oui"], 9)
        parle("k1", ["Note dans Nidoo", "Dentiste demain à 14 heures non à 16 heures"], 6)
        parle("k2", ["Courses Nidoo", "Du lait mais pas de beurre", "Euh attends", "Encore deux pommes", "C’est tout"], 6)
        parle("k3", ["Ajoute un rendez-vous dans Nidoo", "Un rendez-vous demain à 7 heures", "Le coiffeur"], 7)
        parle("k4", ["Note dans Nidoo", "Note un biberon"], 6)
        parle("k5", ["Note dans Nidoo", "Dis à Papa que je rentre à 19 heures"], 6)
        parle("k6", ["Note dans Nidoo", "Note une dépense de 35 euros pour les courses"], 6)
        XCUIApplication().activate(); attendre(6)
    }
    /// « Demander à Nidoo » lancé dans l'app Raccourcis : les vraies questions d'Apple, l'une après l'autre.
    func testJ4() {
        let app = XCUIApplication(); app.launch(); attendre(8)
        for n in ["Autoriser", "OK"] { let b = sb.buttons[n].firstMatch; if b.exists { b.tap(); attendre(2) } }
        attendre(6); XCUIDevice.shared.press(.home); attendre(60)
        r.launch(); attendre(8)
        for _ in 0..<3 { if touche(["Continuer", "Continue", "Plus tard", "OK"]) { attendre(3) } }
        for (k, tuile, textes, oui) in [("a", "Demander à N", ["Supprime mon rendez-vous", "Le dentiste"], true), ("e", "Ajouter aux courses", ["Du lait", "Du beurre", "Non"], false), ("d", "Demander à N", ["Un rendez-vous demain à 7 heures", "Le garagiste"], false), ("f", "Ajouter à l", ["Un rendez-vous demain à 7 heures", "Le garagiste"], false)] {
            r.activate(); attendre(2)
            let q = NSPredicate(format: "label CONTAINS[c] %@", tuile)
            var t = r.descendants(matching: .any).matching(q).firstMatch
            for _ in 0..<5 where !t.exists || !t.isHittable { r.swipeUp(); attendre(1); t = r.descendants(matching: .any).matching(q).firstMatch }
            guard t.exists else { ecrire("PAS DE TUILE"); arbre("rac-\(k)-rien"); return }
            ecrire("LANCE \(textes.joined(separator: " puis "))"); t.tap(); attendre(5)
            for (n, x) in textes.enumerated() { _ = ecritDedans(x); arbre("rac-\(k)-\(n)a"); _ = touche(["Done", "Terminé", "Valider", "Envoyer"]); attendre(7); arbre("rac-\(k)-\(n)b") }
            if oui { _ = touche(["Continue", "Confirmer", "Continuer", "Supprimer", "OK", "Oui", "Terminé"]); attendre(6); arbre("rac-\(k)-oui") }
            _ = touche(["Done", "Terminé", "OK"]); attendre(3)
        }
    }
    func testJ3() {
        sur(["Chez qui dort Tom ce soir dans Nidoo", "Qui veille cette nuit dans Nidoo", "Combien on a dépensé ce mois-ci dans Nidoo", "C’est quand le prochain changement de maison dans Nidoo", "Quelles sont mes tâches en retard dans Nidoo",
             "Ajoute encore deux pommes à ma liste de courses dans Nidoo", "Rappelle-moi le dentiste demain dans Nidoo", "Ajoute deux bouteilles de lait et 500 grammes de farine à ma liste de courses dans Nidoo"])
    }
    func testH1() {
        sur(["Rappelle-moi demain de sortir le linge dans Nidoo", "Rappelle-moi demain à 7 heures de sortir le linge dans Nidoo", "Rappelle-moi demain à 7 heures du matin de sortir le linge dans Nidoo", "Rappelle-moi demain matin de sortir le linge dans Nidoo", "Rappelle-moi le dentiste demain à 7 heures dans Nidoo", "Rappelle-moi le dentiste demain dans Nidoo", "Rappelle-moi demain à 8 heures de sortir le linge dans Nidoo", "Rappelle-moi ce soir à 7 heures de sortir le linge dans Nidoo"])
    }
    func testH2() {
        sur(["Ajoute un câlin à Papa et du lait dans Nidoo", "Ajoute du lait et un câlin à Papa à ma liste de courses dans Nidoo", "Est-ce qu’il y a du chocolat sur ma liste de courses dans Nidoo", "Cherche du chocolat dans ma liste de courses dans Nidoo", "Montre ma liste de courses dans Nidoo", "Coche le chocolat dans ma liste de courses dans Nidoo", "Supprime le lait et les œufs de ma liste de courses dans Nidoo", "Supprime le chocolat de ma liste de courses dans Nidoo"])
    }
    func testH3() {
        pretSansTemoin(); activer3()
        parle("h1", ["Note dans Nidoo", "Un câlin à Papa et du lait"], 6)
        parle("h2", ["Courses Nidoo", "Du beurre et un bisou à toute la famille"], 6)
        parle("h3", ["Note dans Nidoo", "Dentiste demain à 16 heures"], 6)
        parle("h4", ["Note dans Nidoo", "Un câlin à Papa et Léa"], 6)
        parle("h5", ["Demande à Nidoo", "Supprime les œufs des courses", "Oui"], 6)
        XCUIApplication().activate(); attendre(6)
    }
    func testG1() {
        sur(["Rappelle-moi demain à 18 heures de sortir les poubelles dans Nidoo", "Rappelle-moi dans 20 minutes d’éteindre le four dans Nidoo", "Rappelle-moi demain soir d’appeler Mamie dans Nidoo", "Rappelle-moi demain à 7 heures de sortir le linge dans Nidoo", "Rappelle-moi demain de payer la cantine dans Nidoo", "Rappelle-moi de prendre le pain à 19 heures 30 dans Nidoo"])
        XCUIApplication().activate(); attendre(6)
    }
    func testG2() {
        sur(["Montre ma liste de courses dans Nidoo", "Supprime le lait de ma liste de courses dans Nidoo", "Coche le lait dans ma liste de courses dans Nidoo", "Marque le lait comme terminé dans Nidoo", "Qu’est-ce qu’il y a sur ma liste de courses dans Nidoo", "Qu’est-ce que j’ai à faire dans Nidoo", "Lis ma liste de tâches dans Nidoo"])
        suite("sup", ["Supprime le lait de ma liste de courses dans Nidoo", "Oui"])
    }
    /// Une conversation : la réponse vient vite, comme quand on parle.
    func parle(_ nom: String, _ phrases: [String], _ pause: Double = 4) {
        for (i, p) in phrases.enumerated() {
            ecrire("DIT \(nom)-\(i + 1) : \(p)"); note("DIT \(nom)-\(i + 1) : \(p)")
            XCUIDevice.shared.siriService.activate(voiceRecognitionText: p)
            attendre(pause); photo("\(nom)-\(i + 1)-0")
            if i == phrases.count - 1 { attendre(4); photo("\(nom)-\(i + 1)-1"); attendre(4); photo("\(nom)-\(i + 1)-2") }
        }
        fermer()
    }
    func testG3() {
        pretSansTemoin(); activer3()
        parle("q2", ["Demande à Nidoo", "C’est quand le dentiste"])
        parle("q5", ["Demande à Nidoo", "Supprime le dentiste", "Oui"])
        parle("q6", ["Demande à Nidoo", "J’ai acheté le lait"], 6)
        parle("q7", ["Demande à Nidoo", "Supprime le dentiste", "Non"], 6)
        parle("q8", ["Note dans Nidoo", "Rappelle-moi demain à 18 heures de sortir les poubelles"], 6)
        parle("q9", ["Supprime un rendez-vous dans Nidoo", "Le dentiste", "Oui"], 5)
        parle("q10", ["On mange quoi ce soir dans Nidoo"])
        parle("q11", ["Demande à Nidoo", "Déplace le dentiste à jeudi"], 5)
        XCUIApplication().activate(); attendre(6)
    }
    func testG5() {
        try? "1".write(toFile: "/tmp/essai-intents", atomically: true, encoding: .utf8)
        let app = XCUIApplication(); app.launch(); attendre(8)
        for n in ["Autoriser", "OK"] { let b = sb.buttons[n].firstMatch; if b.exists { b.tap(); attendre(2) } }
        attendre(25); app.activate(); attendre(5)
    }
    /// « Demander à Nidoo » lancé dans l'app Raccourcis : la vraie question d'Apple avant de supprimer.
    let r = XCUIApplication(bundleIdentifier: "com.apple.shortcuts")
    lazy var ecrans = [r, sb, XCUIApplication(bundleIdentifier: "com.apple.siri"), XCUIApplication(bundleIdentifier: "com.apple.SiriViewService"), XCUIApplication(bundleIdentifier: "com.apple.shortcuts.runtime")]
    func arbre(_ nom: String) {
        photo(nom)
        for (i, a) in [r, sb].enumerated() { try? a.debugDescription.write(to: Self.dossier.appendingPathComponent("\(nom)-\(i).txt"), atomically: true, encoding: .utf8) }
    }
    func touche(_ noms: [String]) -> Bool {
        for a in [r, sb] { for n in noms {
            let b = a.buttons.matching(NSPredicate(format: "label ==[c] %@", n)).firstMatch
            if b.exists, b.isHittable { ecrire("TOUCHE \(n)"); b.tap(); return true }
        } }
        return false
    }
    func ecritDedans(_ t: String) -> Bool {
        for a in [r, sb] { for q in [a.textViews, a.textFields] where q.firstMatch.exists {
            let c = q.firstMatch; c.tap(); attendre(1); c.typeText(t); attendre(1); ecrire("ECRIT \(t)"); return true
        } }
        return false
    }
    func testG6() {
        let app = XCUIApplication(); app.launch(); attendre(8)
        for n in ["Autoriser", "OK"] { let b = sb.buttons[n].firstMatch; if b.exists { b.tap(); attendre(2) } }
        attendre(6); XCUIDevice.shared.press(.home); attendre(60)
        r.launch(); attendre(8); arbre("rac0")
        for _ in 0..<3 { if touche(["Continuer", "Continue", "Plus tard", "OK"]) { attendre(3) } }
        arbre("rac1")
        for (k, texte, oui) in [("a", "Supprime le dentiste", false), ("b", "Supprime le dentiste", true), ("c", "Enlève les œufs des courses", true)] {
            r.activate(); attendre(2)
            var t = r.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS[c] %@", "Demander à N")).firstMatch
            for _ in 0..<5 where !t.exists || !t.isHittable { r.swipeUp(); attendre(1); t = r.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS[c] %@", "Demander à N")).firstMatch }
            guard t.exists else { ecrire("PAS DE TUILE"); arbre("rac-\(k)-rien"); return }
            ecrire("LANCE \(texte) [\(oui ? "oui" : "non")]"); t.tap(); attendre(5); arbre("rac-\(k)-1")
            _ = ecritDedans(texte); arbre("rac-\(k)-2")
            _ = touche(["Done", "Terminé", "Valider", "Envoyer"]); attendre(6); arbre("rac-\(k)-3")
            _ = touche(oui ? ["Continue", "Confirmer", "Continuer", "Supprimer", "OK", "Oui", "Terminé"] : ["Annuler", "Non", "Cancel"]); attendre(6); arbre("rac-\(k)-4")
            _ = touche(["Done", "Terminé", "OK"]); attendre(3)
        }
    }
    func testG4() {
        pretSansTemoin(); activer3()
        parle("r1", ["On mange quoi ce soir dans Nidoo"])
        parle("r2", ["Qu’est-ce qu’on a demain dans Niloo"])
        parle("r3", ["Qu’est-ce qu’on a ce week-end dans Nidoo"])
        parle("r4", ["Qu’est-ce que je dois faire aujourd’hui dans Nidoo"])
        parle("r5", ["C’est quoi le programme de demain dans Nidoo"])
        parle("r6", ["Ajoute une mangue dans Nidoo", "Du fromage râpé", "Non merci"])
        parle("r7", ["Ajoute un rendez-vous chez le dentiste dans Nidoo", "Mardi", "Quinze heures"])
        parle("r8", ["Ajoute un resto dans Nidoo", "Chez Marcel"])
        parle("r9", ["C’est quand le dentiste dans Nidoo"])
        parle("r10", ["Demande à Nidoo quand est le dentiste"])
    }
    // 26 déc. : l'iPhone est à l'heure de Bangkok, la maison à Paris
    func testF1() { sur(["Rappelle-moi le dentiste heure de Paris le 5 janvier à 10 heures dans Nidoo", "Rappelle-moi le coiffeur à l’heure de Paris le 5 janvier à 10 heures dans Nidoo", "Rappelle-moi le 5 janvier à 10 heures le pédiatre heure de Paris dans Nidoo", "Rappelle-moi le kiné heure de la maison le 5 janvier à 10 heures dans Nidoo", "Rappelle-moi l’orthodontiste en France le 5 janvier à 10 heures dans Nidoo", "Rappelle-moi que j’ai dentiste heure de Paris le 5 janvier à 10 heures dans Nidoo"]) }
    func testF2() {
        pretPourDeBon(60)
        suite("a1", ["Rappelle-moi le dentiste le 5 janvier à 10 heures heure de Paris dans Nidoo", "Dentiste"])
        suite("a2", ["Rappelle-moi le coiffeur le 6 janvier à 11 heures heure de la maison dans Nidoo", "Coiffeur"])
        suite("a3", ["Rappelle-moi que j’ai pédiatre le 7 janvier à 9 heures heure de Paris dans Nidoo", "Le pédiatre"])
    }
    func testF3() {
        pretPourDeBon(240); activer2()
        suite("n1", ["Note dans Nidoo", "Dentiste le 5 janvier à 10 heures heure de Paris"])
        suite("n2", ["Ajoute un rendez-vous dans Nidoo", "Coiffeur le 6 janvier à 11 heures heure de Paris"])
        suite("n3", ["Note dans Nidoo", "Restaurant demain à 20 heures"])
    }
    func testV() { sur(["Envoie un câlin à Papa dans Nidoo", "Envoie un câlin à Léa dans Nidoo", "Envoie un câlin à toute la famille dans Nidoo", "Ajoute un bisou à Léa dans Nidoo", "Ajoute un câlin à toute la famille dans Nidoo", "Ajoute un cœur pour Papa et Léa dans Nidoo", "Dis à Léa que je rentre tard dans Nidoo", "Dis à Papa que je rentre tard dans Nidoo"]) }
    func testW() { sur(["Rappelle-moi le dentiste demain à 14 heures dans Nidoo", "Rappelle-moi que j’ai dentiste demain à 14 heures dans Nidoo", "Rappelle-moi de sortir les poubelles demain dans Nidoo", "Rappelle-moi lasagnes samedi soir dans Nidoo", "Note pour la famille je rentre tard dans Nidoo", "Ajoute je rentre tard à la liste famille dans Nidoo", "Dis à ma famille que je rentre tard dans Nidoo", "Envoie un message à ma famille dans Nidoo je rentre tard"]) }
    func testX() { sur(["Ajoute un avocat à ma liste de courses dans Niloo", "Ajoute un avocat à ma liste de courses dans Nilou", "Ajoute un avocat à ma liste de courses dans Nidoux", "Nidoo ajoute un avocat à ma liste de courses", "Dans Nidoo envoie un câlin à Papa", "Ajoute lasagnes dans Nidoo", "Achète du lait dans Nidoo", "Ajoute un resto Chez Marcel dans Nidoo"]) }
    func testY() { sur(["Ajoute un rendez-vous dans Nidoo", "Ajoute une tâche dans Nidoo", "Ajoute un cadeau dans Nidoo", "Écris à ma famille dans Nidoo", "Ajoute une mangue dans Nidoo", "Envoie un câlin à Papa dans Nidoo"]) }
    /// Sans dire « dans Nidoo » : ce qui arrive dans les Rappels, relu en rouvrant l'appli.
    func rappels(_ listes: String) {
        try? listes.write(toFile: "/tmp/essai-listes.txt", atomically: true, encoding: .utf8)
        let app = XCUIApplication(); app.launch(); attendre(8)
        for n in ["Autoriser", "OK"] { let b = sb.buttons[n].firstMatch; if b.exists { note("bouton \(n)"); b.tap(); attendre(3) } }
        attendre(6); XCUIDevice.shared.press(.home); attendre(60)
        for (i, p) in ["Ajoute un avocat à ma liste de courses", "Ajoute du lait à ma liste de courses Nidoo", "Est-ce que tu peux noter dans ma liste de courses Niloo un citron", "Ajoute une mangue dans ma liste de courses Nidoo", "Note dans ma liste de courses Nidoo du beurre", "Ajoute du sel à ma liste Nidoo", "Ajoute du poivre à ma liste de courses Niloo", "Est-ce que tu peux ajouter une pomme à ma liste de courses Nidoo"].enumerated() {
            dire1(String(format: "%02d", i + 1), p)
            app.activate(); attendre(4); XCUIDevice.shared.press(.home); attendre(2)
        }
    }
    func testB1() {
        try? "Courses Nidoo".write(toFile: "/tmp/essai-listes.txt", atomically: true, encoding: .utf8)
        let app = XCUIApplication(); app.launch(); attendre(8)
        for n in ["Autoriser", "OK"] { let b = sb.buttons[n].firstMatch; if b.exists { note("bouton \(n)"); b.tap(); attendre(3) } }
        attendre(6); XCUIDevice.shared.press(.home); attendre(60)
        for (i, p) in ["Quelle heure est-il", "Ajoute un avocat à ma liste de courses", "Ajoute du pain à la liste de courses", "Ajoute du miel à ma liste de courses", "Ajoute du thé à ma liste de courses Nidoo", "Mets du sel sur ma liste de courses"].enumerated() {
            dire1(String(format: "%02d", i + 1), p)
            app.activate(); attendre(4); XCUIDevice.shared.press(.home); attendre(2)
        }
    }
    func testB2() { sur(["Envoie un câlin à toute la famille dans Nidoo", "Envoie un message à ma famille dans Nidoo je rentre tard", "Envoie un câlin à Papa dans Nidoo", "Ajoute un câlin à ma famille dans Nidoo", "Ajoute un câlin à toute la famille dans Nidoo", "Écris à ma famille dans Nidoo"]) }
    // 26 déc. : « Ajoute un plat de pâtes carbonara demain soir dans Nidoo » était allé à ce soir ; et des pages Google entre deux demandes.
    /// Plusieurs phrases sans refermer Siri : une question de Siri, ou une suite dite tout de suite après.
    func suite(_ nom: String, _ phrases: [String]) {
        for (i, p) in phrases.enumerated() {
            ecrire("DIT \(nom)-\(i + 1) : \(p)"); note("DIT \(nom)-\(i + 1) : \(p)")
            XCUIDevice.shared.siriService.activate(voiceRecognitionText: p)
            for k in 0..<4 { attendre(3); photo("\(nom)-\(i + 1)-\(k)") }
        }
        XCUIDevice.shared.press(.home); attendre(3); XCUIDevice.shared.press(.home); attendre(3)
    }
    /// Siri connaît Nidoo, et il a eu le temps d'apprendre les phrases de l'appli.
    func pretPourDeBon(_ s: Double) {
        let app = XCUIApplication(); app.launch(); attendre(8)
        for n in ["Autoriser", "OK"] { let b = sb.buttons[n].firstMatch; if b.exists { note("bouton \(n)"); b.tap(); attendre(2) } }
        attendre(6); XCUIDevice.shared.press(.home); attendre(s)
        var pret = false
        for i in 0..<10 where !pret { pret = dire1("temoin\(i)", "Ajoute une mangue à ma liste de courses dans Nidoo"); if !pret { attendre(25) } }
        ecrire(pret ? "PRET" : "JAMAIS PRET")
    }
    func testR1() {
        pretPourDeBon(240)
        for (i, p) in ["Ajoute un plat de pâtes carbonara demain soir dans Nidoo", "Ajoute des pâtes carbonara demain soir dans Nidoo", "Ajoute un plat de pâtes carbonara pour demain soir dans Nidoo", "Ajoute pour demain soir un plat de pâtes carbonara dans Nidoo", "Ajoute un plat de pâtes carbonara dans Nidoo demain soir"].enumerated() { suite("a\(i + 1)", [p]) }
    }
    func testR2() {
        pretPourDeBon(240)
        suite("b1", ["Ajoute un plat dans Nidoo", "Plat de pâtes carbonara", "Demain soir"])
        suite("b2", ["Ajoute un plat dans Nidoo", "Un plat de pâtes carbonara demain soir"])
        suite("b3", ["Ajoute un avocat dans Nidoo", "Du fromage râpé"])
        suite("b4", ["Ajoute un avocat dans Nidoo", "Ajoute du fromage râpé"])
        suite("b5", ["Ajoute du fromage râpé dans ma liste de courses Nidou", "Pâtes carbonara"])
    }
    func testR3() {
        pretPourDeBon(240)
        for (i, p) in ["Ajoute un plat de pâtes carbonara demain soir à ma liste de repas dans Nidoo", "Ajoute des pâtes carbonara à mon menu de demain soir dans Nidoo", "Ajoute un plat de pâtes carbonara dans mes repas de demain soir dans Nidoo", "Ajoute des pâtes carbonara à ma liste de repas dans Nidoo", "Ajoute un plat de pâtes carbonara demain soir dans mes repas Nidoo"].enumerated() { suite("c\(i + 1)", [p]) }
    }
    // 26 déc., la suite : les raccourcis une fois activés, et de vraies conversations (questions, réponses, « Et avec ça ? »).
    func activer() {
        for i in 0..<6 {
            ecrire("ACTIVE \(i)")
            XCUIDevice.shared.siriService.activate(voiceRecognitionText: "Courses Nidoo")
            attendre(6); photo("active\(i)-a")
            sb.coordinate(withNormalizedOffset: CGVector(dx: 0.735, dy: 0.283)).tap(); attendre(5); photo("active\(i)-b")
            let avant = lignes
            XCUIDevice.shared.siriService.activate(voiceRecognitionText: "Du sel")
            for _ in 0..<4 { attendre(3); if lignes > avant { break } }
            photo("active\(i)-c")
            let ok = lignes > avant
            XCUIDevice.shared.press(.home); attendre(3); XCUIDevice.shared.press(.home); attendre(4)
            if ok { ecrire("ACTIF"); return }
            attendre(30)
        }
        ecrire("PAS ACTIF")
    }
    func testS1() {
        pretPourDeBon(120); activer()
        suite("s1", ["Courses Nidoo", "Un avocat", "Et du fromage râpé", "Trois mangues et du lait", "Non c’est tout"])
        suite("s2", ["Ajoute un avocat dans Nidoo", "Du fromage râpé", "Non merci"])
        suite("s3", ["Ajoute du fromage râpé dans Nidoo", "Rien"])
        suite("s4", ["Mes courses dans Nidoo", "Du beurre", "Dentiste demain à 14 heures", "Non"])
    }
    func testS2() {
        pretPourDeBon(120); activer()
        suite("t1", ["Ajoute un plat dans Nidoo", "Plat de pâtes carbonara", "Demain soir"])
        suite("t2", ["Ajoute un plat dans Nidoo", "Un plat de pâtes carbonara demain soir"])
        suite("t3", ["Ajoute un plat de pâtes carbonara demain soir dans Nidoo", "Pâtes carbonara demain soir"])
        suite("t4", ["Ajoute un repas dans Nidoo", "Lasagnes", "Samedi soir"])
        suite("t5", ["Ajoute au menu dans Nidoo", "Tartiflette", "Euh je sais pas", "Dimanche"])
    }
    func testS3() {
        pretPourDeBon(120); activer()
        suite("u1", ["Ajoute un rendez-vous dans Nidoo", "Dentiste de Léa", "Mardi", "Quinze heures"])
        suite("u2", ["Note dans Nidoo", "Rappelle-moi que j’ai coiffeur demain à dix-sept heures trente"])
        suite("u3", ["Note dans Nidoo", "Un casque", "La wishlist"])
        suite("u4", ["Ajoute une tâche dans Nidoo", "Demain il faut sortir les poubelles"])
        suite("u5", ["Écris à ma famille dans Nidoo", "Je rentre tard"])
    }
    func testS4() {
        pretPourDeBon(60)
        for (i, p) in ["Ajoute des pâtes carbonara demain soir à ma liste de repas dans Nidoo", "Ajoute un plat de pâtes carbonara dimanche midi à ma liste de repas dans Nidoo", "Ajoute de la tartiflette samedi soir à ma liste de repas dans Niloo", "Ajoute trois avocats à ma liste de courses dans Nidoo", "Ajoute du lait et des œufs à ma liste de courses dans Nidoo", "Rappelle-moi le dentiste demain à 14 heures 30 dans Nidoo", "Rappelle-moi de sortir les poubelles lundi dans Nidoo", "Ajoute un casque à ma wishlist dans Nidoo", "Ajoute Chez Marcel à ma liste de restos dans Nidoo", "Ajoute lasagnes à mon planning de dimanche soir dans Nidoo", "Ajoute lasagnes à ma liste de repas de dimanche soir dans Nidoo"].enumerated() { dire1(String(format: "v%02d", i + 1), p) }
    }
    /// « Note dans Nidoo », on touche « Activer » (la feuille est plus ou moins haute), on répond, et on regarde si Nidoo a reçu.
    func activer2() {
        for i in 0..<9 {
            ecrire("ACTIVE \(i)")
            XCUIDevice.shared.siriService.activate(voiceRecognitionText: "Note dans Nidoo")
            attendre(7); photo("active\(i)-a")
            sb.coordinate(withNormalizedOffset: CGVector(dx: 0.735, dy: i % 3 == 2 ? 0.283 : 0.347)).tap(); attendre(6); photo("active\(i)-b")
            let avant = lignes
            XCUIDevice.shared.siriService.activate(voiceRecognitionText: "Du sel et du poivre")
            for _ in 0..<4 { attendre(3); if lignes > avant { break } }
            photo("active\(i)-c")
            let ok = lignes > avant
            XCUIDevice.shared.press(.home); attendre(3); XCUIDevice.shared.press(.home); attendre(4)
            if ok { ecrire("ACTIF"); return }
            attendre(40)
        }
        ecrire("PAS ACTIF")
    }
    func testT1() {
        pretPourDeBon(240); activer2()
        suite("s1", ["Courses Nidoo", "Un avocat", "Et du fromage râpé", "Trois mangues et du lait", "Non c’est tout"])
        suite("s2", ["Ajoute un avocat dans Nidoo", "Du fromage râpé", "Non merci"])
        suite("s4", ["Mes courses dans Nidoo", "Du beurre", "Dentiste demain à 14 heures", "Non"])
        suite("s5", ["Courses Nidoo", "Du pain", "Rien"])
    }
    func testT2() {
        pretPourDeBon(240); activer2()
        suite("t1", ["Ajoute un plat dans Nidoo", "Plat de pâtes carbonara", "Demain soir"])
        suite("t2", ["Ajoute un repas dans Nidoo", "Un plat de pâtes carbonara demain soir"])
        suite("t3", ["Ajoute un plat de pâtes carbonara demain soir dans Nidoo", "Pâtes carbonara demain soir"])
        suite("t5", ["Ajoute au menu dans Nidoo", "Tartiflette", "Euh je sais pas", "Dimanche"])
    }
    func testT3() {
        pretPourDeBon(240); activer2()
        suite("u2", ["Note dans Nidoo", "Rappelle-moi que j’ai coiffeur demain à dix-sept heures trente"])
        suite("u1", ["Ajoute un rendez-vous dans Nidoo", "Dentiste de Léa", "Mardi", "Quinze heures"])
        suite("u3", ["Note dans Nidoo", "Un casque", "La wishlist"])
        suite("u4", ["Ajoute une tâche dans Nidoo", "Demain il faut sortir les poubelles"])
        suite("u5", ["Écris à ma famille dans Nidoo", "Je rentre tard"])
    }
    func testT4() { sur(["Ajoute lasagnes à ma liste de repas de dimanche soir dans Nidoo", "Ajoute un plat de pâtes carbonara dimanche midi à ma liste de repas dans Nidoo", "Ajoute une tartiflette samedi soir à ma liste de repas dans Niloo", "Ajoute trois avocats à ma liste de courses dans Nidoo", "Ajoute du lait et des œufs à ma liste de courses dans Nidoo", "Ajoute des pâtes carbonara demain soir dans mes repas dans Nidoo"]) }
    /// Le bouton bleu « Activer », cherché sur l'image (interroger l'écran de Siri bloque l'essai) ; nil : pas de feuille.
    func boutonBleu() -> CGFloat? {
        guard let c = XCUIScreen.main.screenshot().image.cgImage, let d = c.dataProvider?.data, let p = CFDataGetBytePtr(d) else { return nil }
        let x = Int(Double(c.width) * 0.62), bpp = c.bitsPerPixel / 8, large = c.bitsPerComponent > 8
        guard !large else { return nil }
        for pc in stride(from: 22, to: 46, by: 1) {
            let o = Int(Double(c.height) * Double(pc) / 100) * c.bytesPerRow + x * bpp
            let v = [Int(p[o]), Int(p[o + 1]), Int(p[o + 2])]
            // bleu iOS (0, 136, 255), dans un ordre ou dans l'autre
            if v[1] > 100, v[1] < 165, (v[0] < 40 && v[2] > 225) || (v[2] < 40 && v[0] > 225) { return CGFloat(pc + 1) / 100 }
        }
        return nil
    }
    func activer3() {
        for i in 0..<12 {
            ecrire("ACTIVE \(i)")
            XCUIDevice.shared.siriService.activate(voiceRecognitionText: "Note dans Nidoo")
            var y: CGFloat?
            for _ in 0..<5 { attendre(2); y = boutonBleu(); if y != nil { break } }
            photo("active\(i)-a")
            if let y {
                ecrire("FEUILLE \(y)")
                sb.coordinate(withNormalizedOffset: CGVector(dx: 0.735, dy: y)).tap(); attendre(6); photo("active\(i)-b")
                let avant = lignes
                XCUIDevice.shared.siriService.activate(voiceRecognitionText: "Du sel et du poivre")
                for _ in 0..<5 { attendre(3); if lignes > avant { break } }
                photo("active\(i)-c")
                if lignes > avant { ecrire("ACTIF"); fermer(); return }
            }
            fermer(); attendre(35)
        }
        ecrire("PAS ACTIF")
    }
    func fermer() { XCUIDevice.shared.press(.home); attendre(3); XCUIDevice.shared.press(.home); attendre(4) }
    func pretSansTemoin() {
        let app = XCUIApplication(); app.launch(); attendre(8)
        for n in ["Autoriser", "OK"] { let b = sb.buttons[n].firstMatch; if b.exists { note("bouton \(n)"); b.tap(); attendre(2) } }
        attendre(6); XCUIDevice.shared.press(.home); attendre(200)
    }
    func testU1() {
        pretSansTemoin(); activer3()
        suite("s1", ["Courses Nidoo", "Un avocat", "Et du fromage râpé", "Trois mangues et du lait", "Non c’est tout"])
        suite("s4", ["Mes courses dans Nidoo", "Du beurre", "Dentiste demain à 14 heures", "Non"])
        suite("s2", ["Ajoute un avocat dans Nidoo", "Du fromage râpé", "Non merci"])
    }
    func testU2() {
        pretSansTemoin(); activer3()
        suite("t1", ["Ajoute un plat dans Nidoo", "Plat de pâtes carbonara", "Demain soir"])
        suite("t2", ["Ajoute un repas dans Nidoo", "Un plat de pâtes carbonara demain soir"])
        suite("t5", ["Ajoute au menu dans Nidoo", "Tartiflette", "Euh je sais pas", "Dimanche"])
        suite("t3", ["Ajoute un plat de pâtes carbonara demain soir dans Nidoo", "Pâtes carbonara demain soir"])
    }
    func testU3() {
        pretSansTemoin(); activer3()
        suite("u2", ["Note dans Nidoo", "Rappelle-moi que j’ai coiffeur demain à dix-sept heures trente"])
        suite("u3", ["Note dans Nidoo", "Un casque", "La wishlist"])
        suite("u1", ["Ajoute un rendez-vous dans Nidoo", "Dentiste de Léa", "Mardi", "Quinze heures"])
        suite("u4", ["Ajoute une tâche dans Nidoo", "Demain il faut sortir les poubelles"])
    }
}
// 28 déc. : après la correction du résumé

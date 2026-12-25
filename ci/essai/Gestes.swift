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
    @discardableResult func dire1(_ nom: String, _ p: String) -> Bool {
        let avant = lignes
        ecrire("DIT \(nom) : \(p)"); note("DIT \(nom) : \(p)")
        XCUIDevice.shared.siriService.activate(voiceRecognitionText: p)
        for k in 0..<4 { attendre(3); photo("\(nom)-\(k)"); if lignes > avant, k > 0 { attendre(1.5); photo("\(nom)-z"); break } }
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
    func testP() { tout(["Envoie un câlin à Papa dans Nidoo", "Ajoute un câlin à Papa dans Nidoo", "Fais un câlin à Papa dans Nidoo", "Câlin à Papa dans Nidoo", "Un câlin pour Papa dans Nidoo", "Envoie plein de bisous à Léa dans Nidoo", "Ajoute un bisou à Léa dans Nidoo", "Envoie un cœur à toute la famille dans Nidoo", "Ajoute un câlin à toute la famille dans Nidoo", "Ajoute un bisou pour Papa et Léa dans Nidoo", "Note un câlin à Papa dans Nidoo", "Envoie un câlin à Papa avec Nidoo"]) }
    func testQ() { tout(["Dis à ma famille que je rentre tard dans Nidoo", "Dis à toute la famille que je rentre tard dans Nidoo", "Envoie un message à ma famille dans Nidoo je rentre tard", "Envoie je rentre tard à la famille dans Nidoo", "Écris à ma famille que je rentre tard dans Nidoo", "Dis à Papa que je rentre tard dans Nidoo", "Note dire à la famille que je rentre tard dans Nidoo", "Ajoute je rentre tard au fil de la famille dans Nidoo", "Note pour la famille je rentre tard dans Nidoo", "Crée une note dans Nidoo dis à la famille que je rentre tard", "Ajoute je rentre tard à ma liste famille dans Nidoo", "Rappelle à la famille que je rentre tard dans Nidoo"]) }
    func testR() { tout(["Rappelle-moi dentiste demain à 14 heures dans Nidoo", "Rappelle-moi le dentiste demain à 14 heures dans Nidoo", "Rappelle-moi le rendez-vous chez le dentiste demain à 14 heures dans Nidoo", "Rappelle-moi que j’ai dentiste demain à 14 heures dans Nidoo", "Note dentiste demain à 14 heures dans Nidoo", "Note que j’ai dentiste demain à 14 heures dans Nidoo", "Crée une note dans Nidoo dentiste demain à 14 heures", "Ajoute dentiste demain à 14 heures à ma liste dans Nidoo", "Ajoute dentiste demain à 14 heures à ma liste de rendez-vous dans Nidoo", "Ajoute un rappel dentiste demain à 14 heures dans Nidoo", "Rappelle-moi la réunion de l’école mardi à 18 heures dans Nidoo", "Rappelle-moi de sortir les poubelles demain dans Nidoo", "Rappelle-moi de sortir les poubelles demain à 7 heures dans Nidoo"]) }
    func testS() { tout(["Ajoute des lasagnes à ma liste de repas dans Nidoo", "Ajoute des lasagnes à mes repas dans Nidoo", "Ajoute des lasagnes samedi soir à ma liste de repas dans Nidoo", "Note lasagnes samedi soir dans Nidoo", "Rappelle-moi lasagnes samedi soir dans Nidoo", "Ajoute des lasagnes à ma liste menu dans Nidoo", "Ajoute lasagnes dans Nidoo", "Ajoute du papier cadeau dans Nidoo", "Rajoute du lait et des œufs à ma liste de courses dans Nidoo", "Mets du lait dans ma liste de courses dans Nidoo", "Note du lait dans Nidoo", "Achète du lait dans Nidoo", "Ajoute un resto Chez Marcel dans Nidoo"]) }
    func testT() { tout(["Ajoute un avocat à ma liste de courses Nidoo", "Nidoo ajoute un avocat à ma liste de courses", "Avec Nidoo ajoute un avocat à ma liste de courses", "Dans Nidoo ajoute un avocat à ma liste de courses", "Dans Nidoo rappelle-moi le dentiste demain à 14 heures", "Ajoute un avocat à ma liste de courses dans Nidou", "Ajoute un avocat à ma liste de courses dans Nido", "Ajoute un avocat à ma liste de courses dans Niloo", "Ajoute un avocat à ma liste de courses dans Nilou", "Ajoute un avocat à ma liste de courses dans Nidoux", "Utilise Nidoo pour ajouter un avocat à ma liste de courses", "Demande à Nidoo d’ajouter un avocat à ma liste de courses", "Ajoute une mangue dans Nidoo"]) }
    /// Sans dire « dans Nidoo » : ce qui arrive dans les Rappels, relu en rouvrant l'appli.
    func testU() {
        let app = XCUIApplication(); app.launch(); attendre(8)
        for n in ["Autoriser", "OK", "Autoriser l’accès complet"] { let b = sb.buttons[n].firstMatch; if b.exists { note("bouton \(n)"); b.tap(); attendre(3) } }
        photo("00-appli"); attendre(6); XCUIDevice.shared.press(.home); attendre(60)
        for (i, p) in ["Ajoute un avocat à ma liste de courses", "Ajoute du lait à ma liste de courses Nidoo", "Est-ce que tu peux noter dans ma liste de courses Niloo un citron", "Ajoute une mangue dans ma liste de courses Nidoo", "Note dans ma liste de courses Nidoo du beurre", "Rajoute des œufs dans la liste Courses", "Ajoute du pain aux courses", "Mets du sel sur ma liste de courses"].enumerated() {
            dire1(String(format: "%02d", i + 1), p)
            app.activate(); attendre(4); XCUIDevice.shared.press(.home); attendre(2)
        }
    }
}

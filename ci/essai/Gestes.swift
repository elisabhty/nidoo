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
    /// Tous les types de phrases. « > » : la réponse à la question de Siri. La première : « Note dans Nidoo », puis on touche
    /// « Activer » (au jugé : interroger l'écran de Siri bloque l'essai).
    func parler(_ phrases: [String]) {
        let app = XCUIApplication(); app.launch(); attendre(8)
        for n in ["Autoriser", "OK"] { let b = sb.buttons[n].firstMatch; if b.exists { note("bouton \(n)"); b.tap(); attendre(2) } }
        attendre(6); photo("00-appli")
        XCUIDevice.shared.press(.home); attendre(300)
        note("ACTIVER")
        XCUIDevice.shared.siriService.activate(voiceRecognitionText: "Note dans Nidoo"); attendre(7); photo("00-a")
        sb.coordinate(withNormalizedOffset: CGVector(dx: 0.735, dy: 0.283)).tap(); attendre(4); photo("00-b")
        XCUIDevice.shared.press(.home); attendre(3); XCUIDevice.shared.press(.home); attendre(4)
        for (i, tout) in phrases.enumerated() {
            for (j, p) in tout.components(separatedBy: " > ").enumerated() {
                note("DIT \(i + 1).\(j) : \(p)")
                XCUIDevice.shared.siriService.activate(voiceRecognitionText: p)
                for k in 0..<4 { attendre(2.5); photo(String(format: "%02d-%d-%d", i + 1, j, k)) }
            }
            XCUIDevice.shared.press(.home); attendre(3); XCUIDevice.shared.press(.home); attendre(4)
        }
    }
    func testK() { parler(["Ajoute un rendez-vous dans Nidoo > Dentiste demain à 14 heures", "Ajoute un rendez-vous chez le dentiste demain à 14 heures dans Nidoo", "Ajoute dentiste demain à 14 heures dans Nidoo", "Nouveau rendez-vous dans Nidoo > Coiffeur samedi à 10 heures", "Ajoute dentiste demain à 14 heures à mon agenda dans Nidoo", "Est-ce que tu peux m’ajouter un rendez-vous dans Nidoo > Pédiatre lundi à 9 heures"]) }
    func testL() { parler(["Ajoute une tâche dans Nidoo > Sortir les poubelles demain", "Rappelle-moi de sortir les poubelles demain dans Nidoo", "Ajoute sortir les poubelles à ma liste de tâches dans Nidoo", "Ajoute sortir les poubelles dans Nidoo", "Nouvelle tâche dans Nidoo > Appeler le plombier", "Rappelle-moi d’appeler le plombier dans Nidoo"]) }
    func testM() { parler(["Ajoute un cadeau dans Nidoo > Un casque", "Ajoute un casque à ma wishlist dans Nidoo", "Ajoute un casque à ma liste de cadeaux dans Nidoo", "Ajoute un resto dans Nidoo > Chez Marcel à Lyon", "Ajoute Chez Marcel à ma liste de restos dans Nidoo", "Ajoute un casque à mes courses dans Nidoo"]) }
    func testN() { parler(["Ajoute un repas dans Nidoo > Des lasagnes samedi soir", "Ajoute des lasagnes au menu dans Nidoo", "Écris à ma famille dans Nidoo > Je rentre un peu plus tard", "Envoie un câlin à Papa dans Nidoo", "Dis à ma famille que je rentre tard dans Nidoo", "Envoie un bisou à Léa avec Nidoo"]) }
    func testO() { parler(["Note dans Nidoo > Dentiste demain à 14 heures", "Note dans Nidoo > Est-ce que tu peux m’ajouter du lait et des œufs", "Crée une note dans Nidoo rendez-vous à la CPAM demain à 14 heures", "Ajoute une mangue dans Nidoo", "Ajoute une mangue à ma liste de courses dans Nidoo", "Ajoute du lait et des œufs à ma liste de courses dans Nidoo", "Courses Nidoo > Du beurre et trois citrons"]) }
}

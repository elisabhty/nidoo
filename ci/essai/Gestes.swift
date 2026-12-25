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
    // iOS range les phrases à variable après coup : on lui laisse cinq minutes. Une feuille « Activer » avale la phrase suivante :
    // on glisse l'heure entre deux.
    func testG() { attendreAppli = 300; dire(["Ajoute une mangue dans ma liste de courses Nidoo", "Quelle heure est-il", "Est-ce que tu peux noter dans ma liste de courses Nidoo un avocat"]) }
    func testH() { attendreAppli = 300; dire(["Est-ce que tu peux noter dans ma liste de courses Niloo un avocat", "Quelle heure est-il", "Ajoute une mangue dans ma liste de courses Niloo"]) }
    func testI() { attendreAppli = 300; dire(["Ajoute un avocat dans Niloo", "Quelle heure est-il", "Note dans ma liste de courses Nidoo un avocat"]) }
    func testJ() { attendreAppli = 60; dire(["Quelle heure est-il", "Ajoute une mangue à mes courses dans Nidoo", "Ajoute une mangue aux courses dans Niloo", "Ajoute une mangue à ma liste dans Nidoo"]) }
}

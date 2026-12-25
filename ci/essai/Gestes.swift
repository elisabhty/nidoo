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
    func dire(_ phrases: [String]) {
        let app = XCUIApplication(); app.launch(); attendre(8)
        for n in ["Autoriser", "OK"] { let b = sb.buttons[n].firstMatch; if b.exists { note("bouton \(n)"); b.tap(); attendre(2) } }
        attendre(6); photo("00-appli")
        XCUIDevice.shared.press(.home); attendre(20)
        for (i, p) in phrases.enumerated() {
            note("DIT \(i + 1) : \(p)")
            XCUIDevice.shared.siriService.activate(voiceRecognitionText: p)
            for k in 0..<7 { attendre(2); photo(String(format: "%02d-%d", i + 1, k)) }
            XCUIDevice.shared.press(.home); attendre(3); XCUIDevice.shared.press(.home); attendre(4)
        }
    }
    func testA() { dire(["Quelle heure est-il", "Est-ce que tu peux noter dans ma liste de courses Niloo un avocat", "Ajoute une mangue dans Niloo", "Est-ce que tu peux noter dans ma liste de courses Niloo un avocat"]) }
    func testB() { dire(["Quelle heure est-il", "Ajoute une mangue dans Nidoo", "Ajoute une mangue dans ma liste de courses Nidoo", "Est-ce que tu peux noter dans ma liste de courses Nidoo un avocat"]) }
    func testC() { dire(["Quelle heure est-il", "Ajoute un avocat à ma liste de courses dans Nidoo", "Courses Niloo", "Ajoute du papier cadeau dans ma liste de courses Nidoo"]) }
}

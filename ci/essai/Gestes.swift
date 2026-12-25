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
    func textes() -> String {
        var tout: [String] = []
        for id in ["com.apple.siri", "com.apple.SiriNCService", "com.apple.springboard"] {
            let a = XCUIApplication(bundleIdentifier: id)
            guard a.exists else { continue }
            for e in a.staticTexts.allElementsBoundByIndex.prefix(40) where e.exists && e.label.count > 3 { tout.append(e.label) }
            tout.append("|" + id)
        }
        return tout.joined(separator: " // ")
    }
    func testSiri() {
        let app = XCUIApplication(); app.launch(); attendre(6); accepter(); attendre(3); photo("00-appli")
        XCUIDevice.shared.press(.home); attendre(12)
        let phrases = [
            "Quelle heure est-il",
            "Ajoute une mangue dans Nidoo",
            "Ajoute une mangue dans Niloo",
            "Est-ce que tu peux noter dans ma liste de courses Niloo un avocat",
            "Est-ce que tu peux noter dans ma liste de courses Nidoo un avocat",
            "Ajoute une mangue dans ma liste de courses Nidoo",
            "Ajoute un avocat à ma liste de courses dans Nidoo",
            "Courses Niloo",
            "Ajoute du papier cadeau dans ma liste de courses Nidoo",
        ]
        for (i, p) in phrases.enumerated() {
            note("DIT \(i + 1) : \(p)")
            XCUIDevice.shared.siriService.activate(voiceRecognitionText: p)
            attendre(1.5); photo(String(format: "%02da", i + 1)); attendre(2); photo(String(format: "%02db", i + 1)); accepter(); attendre(2.5)
            photo(String(format: "%02dc", i + 1))
            note("LU \(i + 1) : \(textes())")
            if i == 0 { try? XCUIDevice.shared.siriService.debugDescription.write(to: Self.dossier.appendingPathComponent("siri.txt"), atomically: true, encoding: .utf8) }
            XCUIDevice.shared.press(.home); attendre(2); XCUIDevice.shared.press(.home); attendre(3)
        }
    }
}

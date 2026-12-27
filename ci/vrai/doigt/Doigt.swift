import XCTest
final class Doigt: XCTestCase {
    func photo(_ n: String) { let a = XCTAttachment(screenshot: XCUIScreen.main.screenshot()); a.name = n; a.lifetime = .keepAlways; add(a) }
    func testAutoriser() {
        let app = XCUIApplication(bundleIdentifier: ProcessInfo.processInfo.environment["NIDOO"] ?? "com.getupworkspace.nidoo")
        app.launch()
        let bureau = XCUIApplication(bundleIdentifier: "com.apple.springboard")
        for _ in 0..<60 {
            for t in ["Autoriser l’accès complet", "Autoriser l’accès total", "Allow Full Access", "Autoriser l'accès complet"] where bureau.buttons[t].exists { photo("question-posee"); sleep(1); bureau.buttons[t].tap(); print("ESSAI DOIGT touche", t); usleep(150_000); photo("juste-apres"); sleep(3); photo("trois-secondes-apres"); sleep(35); photo("fin"); return }
            for t in ["Ne pas autoriser", "Don’t Allow"] where bureau.buttons[t].exists && !bureau.alerts.buttons.allElementsBoundByIndex.contains(where: { $0.label.contains("omplet") || $0.label.contains("Full") }) { print("ESSAI DOIGT autre question", bureau.alerts.buttons.allElementsBoundByIndex.map { $0.label }); bureau.buttons[t].tap() }
            sleep(1)
        }
        print("ESSAI DOIGT pas de question", bureau.alerts.allElementsBoundByIndex.map { $0.label }); photo("rien")
    }
}

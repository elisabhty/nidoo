import XCTest
final class Essai: XCTestCase {
    let nidoo = XCUIApplication(bundleIdentifier: "com.getupworkspace.nidoo")
    let app = XCUIApplication()
    func photo(_ n: String) {
        let d = XCUIScreen.main.screenshot().pngRepresentation
        try? FileManager.default.createDirectory(atPath: "/tmp/essaip", withIntermediateDirectories: true)
        try? d.write(to: URL(fileURLWithPath: "/tmp/essaip/\(n).png"))
        let a = XCTAttachment(data: d, uniformTypeIdentifier: "public.png"); a.name = n; a.lifetime = .keepAlways; add(a)
    }
    func note(_ s: String) { print("ESSAI \(s)") }
    /// ouvre le menu Partager, touche NIDOO (dans la rangée, ou derrière « Plus »)
    func partager(_ quoi: String) -> Bool {
        app.activate(); sleep(1)
        app.buttons[quoi].tap(); sleep(4); photo("\(quoi)-1-menu")
        func cherche() -> XCUIElement? {
            for q in [app.cells["NIDOO"], app.buttons["NIDOO"], app.otherElements["NIDOO"], app.staticTexts["NIDOO"]] where q.firstMatch.exists && q.firstMatch.isHittable { return q.firstMatch }
            return nil
        }
        var e = cherche()
        let rangee = app.collectionViews.firstMatch
        for _ in 0..<4 where e == nil { app.coordinate(withNormalizedOffset: CGVector(dx: 0.8, dy: 0.72)).press(forDuration: 0.05, thenDragTo: app.coordinate(withNormalizedOffset: CGVector(dx: 0.2, dy: 0.72))); sleep(1); e = cherche() }
        photo("\(quoi)-2-rangee")
        if e == nil { note("\(quoi) NIDOO introuvable"); print(app.debugDescription.prefix(9000)); _ = rangee; return false }
        e!.tap(); return true
    }
    func test1_plusTard() {
        nidoo.launch(); sleep(14); XCUIDevice.shared.press(.home); sleep(1); nidoo.terminate()
        app.launch(); sleep(2); XCTAssertTrue(partager("plus-tard"))
        photo("plustard-3a"); let ok = app.buttons["D’accord"].firstMatch.waitForExistence(timeout: 20); note("bouton \(ok)"); sleep(2); photo("plustard-3b")
        app.buttons["D’accord"].firstMatch.tap(); sleep(1); note("devant après d'accord : \(app.state.rawValue)")
        nidoo.launch(); sleep(18); photo("plustard-4-nidoo")
    }
    func test2_rien() {
        app.launch(); sleep(1); guard partager("rien") else { return }
        _ = app.buttons["D’accord"].firstMatch.waitForExistence(timeout: 20); sleep(2); photo("rien-3"); app.buttons["D’accord"].firstMatch.tap(); sleep(2); photo("rien-4-apres")
    }
    func test3_lien() {
        app.launch(); sleep(2); XCTAssertTrue(partager("recette")); photo("recette-3")
        note("recette nidoo devant : \(nidoo.wait(for: .runningForeground, timeout: 12))"); sleep(8); photo("recette-4")
    }
}

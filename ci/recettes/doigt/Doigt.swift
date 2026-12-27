import XCTest
final class Doigt: XCTestCase {
    let app = XCUIApplication(bundleIdentifier: "com.getupworkspace.nidoo")
    func testValider() {
        app.activate()
        let champs = app.webViews.textViews
        XCTAssertTrue(champs.firstMatch.waitForExistence(timeout: 150)); sleep(3)
        print("ESSAI CHAMPS", champs.allElementsBoundByIndex.map { $0.label })
        // un ingrédient, puis une étape : on touche, on écrit, on valide avec la touche du clavier
        for (n, i) in [("ingredient", 3), ("ingredient-bas", 5), ("etape", 8)] {
            let l = champs.allElementsBoundByIndex
            guard l.count > i else { print("ESSAI TROP PEU", l.count); continue }
            let c = l[i]
            for _ in 0..<4 where !c.isHittable || c.frame.maxY > 640 { app.swipeUp(velocity: 300); sleep(1) }
            c.tap()
            guard app.keyboards.firstMatch.waitForExistence(timeout: 8) else { print("ESSAI PAS DE CLAVIER", n); continue }
            sleep(2); photo("\(n)-clavier")
            app.typeText(" x"); sleep(1)
            let touches = app.keyboards.buttons.allElementsBoundByIndex.map { $0.label }
            print("ESSAI TOUCHES", touches)
            let fin = ["OK", "Terminé", "done", "Done", "terminé", "Return", "retour"].first { app.keyboards.buttons[$0].exists }
            if let fin { app.keyboards.buttons[fin].tap() } else { app.typeText("\n") }
            print("ESSAI VALIDE", n, fin ?? "retour")
            sleep(3); photo("\(n)-valide")
        }
    }
    func photo(_ n: String) { let a = XCTAttachment(screenshot: XCUIScreen.main.screenshot()); a.name = n; a.lifetime = .keepAlways; add(a) }
}

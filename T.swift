import XCTest
final class T: XCTestCase {
    let sb = XCUIApplication(bundleIdentifier: "com.apple.springboard")
    let d = URL(fileURLWithPath: ProcessInfo.processInfo.environment["SIMULATOR_HOST_HOME"] ?? "/tmp").appendingPathComponent("film")
    override func setUp() { continueAfterFailure = true; try? FileManager.default.createDirectory(at: d, withIntermediateDirectories: true) }
    func p(_ n: String) { try? XCUIScreen.main.screenshot().pngRepresentation.write(to: d.appendingPathComponent(n + ".png")); try? sb.debugDescription.write(to: d.appendingPathComponent(n + ".txt"), atomically: true, encoding: .utf8) }
    func w(_ s: Double) { Thread.sleep(forTimeInterval: s) }
    func pt(_ x: Double, _ y: Double) -> XCUICoordinate { sb.coordinate(withNormalizedOffset: CGVector(dx: x, dy: y)) }
    @discardableResult func t(_ l: [String], _ s: Double = 5) -> Bool {
        let f = Date().addingTimeInterval(s)
        repeat { for n in l { for e in [sb.cells[n].firstMatch, sb.buttons[n].firstMatch, sb.staticTexts[n].firstMatch, sb.otherElements[n].firstMatch] where e.exists && e.frame.width > 4 { print("TOUCHE", n, e.frame); if e.isHittable { e.tap() } else { e.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap() }; return true } }; w(0.3) } while Date() < f
        print("RATÉ", l); return false
    }
    func test1Poser() {
        XCUIDevice.shared.press(.home); w(1.5); XCUIDevice.shared.press(.home); w(1)
        for _ in 0..<4 where !sb.buttons["Edit"].exists { pt(0.5, 0.62).press(forDuration: 1.8); w(2.5) }
        t(["Edit"]); w(3); t(["Continue"], 1); p("a1-menu"); t(["Add Widget"]); w(8)
        let c = sb.searchFields.firstMatch
        if c.waitForExistence(timeout: 5) { c.tap(); w(2); t(["Continue"], 1); w(1); c.typeText("Zebulon") }
        w(5)
        for k in 0..<8 where !sb.cells["Zebulon"].exists && !sb.staticTexts["Zebulon"].exists { print("PAS ENCORE", k); c.typeText(XCUIKeyboardKey.delete.rawValue); w(6); c.typeText("n"); w(4) }
        p("a2-cherche"); t(["Zebulon"]); w(6); p("a3-choix"); 
        ajouter()
        w(6); t(["Done"]); w(6); p("a4-pose")
        poserBeta()
    }
    /// le grand bouton bleu, en bas de la fiche du widget
    func ajouter() {
        for b in sb.buttons.matching(NSPredicate(format: "label CONTAINS 'Add Widget'")).allElementsBoundByIndex { print("BOUTON", b.label, b.frame, b.isHittable) }
        let b = sb.buttons.matching(NSPredicate(format: "label CONTAINS 'Add Widget'")).allElementsBoundByIndex.last { $0.frame.width > 250 }
        (b?.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)) ?? pt(0.5, 0.905)).tap()
        w(5); p("x-\(Int(Date().timeIntervalSince1970))")
    }
    func widget(_ n: String) -> XCUICoordinate? {
        sb.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS %@", n)).allElementsBoundByIndex.first { $0.frame.width > 40 && $0.frame.minY > 40 && $0.frame.maxY < 800 }?.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5))
    }
    func poserBeta() {
        for _ in 0..<4 where !sb.buttons["Edit"].exists { pt(0.5, 0.62).press(forDuration: 1.8); w(2.5) }
        t(["Edit"]); w(3); t(["Add Widget"]); w(8)
        let c = sb.searchFields.firstMatch
        if c.waitForExistence(timeout: 5) { c.tap(); w(2); if c.value as? String != "Zebulon" { c.typeText("Zebulon") } }
        w(6); t(["Zebulon"]); w(6); sb.swipeLeft(); w(3); p("a5-beta")
        ajouter()
        w(6); t(["Done"]); w(8); p("a6-pose")
        widget("beta")?.press(forDuration: 1.6); w(2.5); t(["Edit Widget"]); w(5); p("a7-reglage")
        t(["Les taches"]); w(3); t(["Les courses"]); w(3); p("a8-courses"); pt(0.5, 0.9).tap(); w(12); p("a9-avant")
    }
    func test2Apres() {
        XCUIDevice.shared.press(.home); w(3); p("b1-apres")
        w(25); p("b2-30s")
        let z = XCUIApplication(bundleIdentifier: "com.essai.zebulon"); z.launch(); w(5); XCUIDevice.shared.press(.home); w(6); p("b3-ouverte")
        w(40); p("b4-1min")
        (widget("alpha") ?? pt(0.25, 0.18)).press(forDuration: 1.6); w(2.5); p("b5-appui")
        t(["Edit Widget"]); w(5); p("b6-reglage"); t(["Maison", "La dernière ouverte", "Choose"]); w(4); p("b7-liste"); t(["Chez Mamie"]); w(3); p("b8-choisi"); pt(0.5, 0.9).tap(); w(12); p("b9-fin")
    }
}

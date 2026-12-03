import XCTest

final class ReviewFlow: XCTestCase {
    let bundle = "com.thenostalgiapro.shelf"
    var app: XCUIApplication!

    func log(_ s: String) { print("STEP \(Int(Date().timeIntervalSince1970)) \(s)") }
    func at(_ x: Double, _ y: Double) -> XCUICoordinate {
        app.coordinate(withNormalizedOffset: CGVector(dx: x, dy: y))
    }
    func tap(_ x: Double, _ y: Double) { at(x, y).tap() }
    func swipe(_ x: Double, _ y1: Double, _ y2: Double) {
        at(x, y1).press(forDuration: 0.1, thenDragTo: at(x, y2))
    }
    func tab(_ name: String) {
        log("tab \(name)")
        let b = app.tabBars.buttons[name]
        if b.waitForExistence(timeout: 10) { b.tap() } else {
            let idx = ["Arcade": 0.2, "Shelf": 0.4, "Lists": 0.62, "Demo": 0.84][name]!
            tap(idx, 0.945)
        }
    }
    func tapLabel(_ pred: String) -> Bool {
        let q = NSPredicate(format: pred)
        for set in [app.webViews.links, app.webViews.buttons, app.webViews.staticTexts] {
            let e = set.matching(q).firstMatch
            if e.waitForExistence(timeout: 3) && e.isHittable { e.tap(); return true }
        }
        return false
    }

    func testFlow() {
        continueAfterFailure = true
        app = XCUIApplication(bundleIdentifier: bundle)
        log("launch")
        app.launch()
        sleep(6)                                   // splash + arcade loads

        // ARCADE: browse, open a game, play briefly
        log("arcade browse")
        swipe(0.5, 0.75, 0.45); sleep(2)
        swipe(0.5, 0.45, 0.75); sleep(2)
        log("arcade open game")
        if !tapLabel("label CONTAINS[c] 'PLAY NOW'") { tap(0.5, 0.57) }
        sleep(7)
        print("DUMP arcade-game \(app.debugDescription.prefix(6000))")
        log("arcade play")
        for _ in 0..<4 {
            swipe(0.5, 0.80, 0.45); sleep(2)
            tap(0.5, 0.6); sleep(1)
        }
        sleep(4)

        // SHELF: scroll, search, open an item
        tab("Shelf"); sleep(5)
        log("shelf scroll")
        swipe(0.5, 0.75, 0.35); sleep(2)
        swipe(0.5, 0.75, 0.35); sleep(2)
        swipe(0.5, 0.35, 0.80); sleep(2)
        swipe(0.5, 0.35, 0.80); sleep(2)
        log("shelf search")
        let field = app.webViews.textFields.firstMatch
        if field.waitForExistence(timeout: 5) { field.tap() } else { tap(0.5, 0.545) }
        sleep(1)
        app.typeText("Zelda"); sleep(4)
        print("DUMP shelf-search \(app.debugDescription.prefix(6000))")
        log("shelf open item")
        if app.keyboards.count > 0, app.keyboards.buttons["Search"].exists { app.keyboards.buttons["Search"].tap() }
        else if app.keyboards.count > 0, app.keyboards.buttons["return"].exists { app.keyboards.buttons["return"].tap() }
        sleep(3)
        if !tapLabel("label CONTAINS[c] 'Zelda'") { tap(0.5, 0.68) }
        sleep(6)
        swipe(0.5, 0.75, 0.35); sleep(2)
        swipe(0.5, 0.75, 0.35); sleep(3)
        swipe(0.5, 0.35, 0.80); sleep(3)

        // LISTS: open one list
        tab("Lists"); sleep(5)
        log("lists open")
        swipe(0.5, 0.75, 0.50); sleep(2)
        swipe(0.5, 0.50, 0.75); sleep(2)
        if !tapLabel("label ==[c] 'Rankings' OR label ==[c] 'Ranking Games' OR label CONTAINS[c] 'Which came first'") { tap(0.80, 0.52) }
        sleep(6)
        print("DUMP lists \(app.debugDescription.prefix(4000))")
        swipe(0.5, 0.75, 0.35); sleep(3)
        swipe(0.5, 0.75, 0.35); sleep(3)

        // DEMO: tap to start, play a few seconds
        tab("Demo"); sleep(5)
        log("demo start")
        tap(0.5, 0.52); sleep(4)
        for _ in 0..<5 { tap(0.5, 0.55); sleep(2); tap(0.5, 0.7); sleep(2) }
        print("DUMP demo \(app.debugDescription.prefix(3000))")
        log("done")
        sleep(3)
    }
}

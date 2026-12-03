import XCTest

final class ReviewFlow: XCTestCase {
    let bundle = "com.thenostalgiapro.shelf"
    var app: XCUIApplication!
    var shotN = 0

    func log(_ s: String) { print("STEP \(Int(Date().timeIntervalSince1970)) \(s)") }
    func at(_ x: Double, _ y: Double) -> XCUICoordinate {
        app.coordinate(withNormalizedOffset: CGVector(dx: x, dy: y))
    }
    func tap(_ x: Double, _ y: Double) { at(x, y).tap() }
    // slow drag with a hold before release so the page does not fling
    func scroll(_ y1: Double, _ y2: Double) {
        at(0.5, y1).press(forDuration: 0.1, thenDragTo: at(0.5, y2), withVelocity: .slow, thenHoldForDuration: 0.5)
    }
    // quick flick, used for game gestures
    func flick(_ x1: Double, _ y1: Double, _ x2: Double, _ y2: Double) {
        at(x1, y1).press(forDuration: 0.05, thenDragTo: at(x2, y2), withVelocity: .fast, thenHoldForDuration: 0)
    }
    func shot(_ name: String) {
        shotN += 1
        try? FileManager.default.createDirectory(atPath: "/tmp/np_shots", withIntermediateDirectories: true)
        let data = app.screenshot().pngRepresentation
        try? data.write(to: URL(fileURLWithPath: "/tmp/np_shots/\(String(format: "%02d", shotN))-\(name).png"))
    }
    func tab(_ name: String) {
        log("tab \(name)")
        let b = app.tabBars.buttons[name]
        if b.waitForExistence(timeout: 10) { b.tap() } else {
            tap(["Arcade": 0.2, "Shelf": 0.4, "Lists": 0.62, "Demo": 0.84][name]!, 0.945)
        }
    }
    func back() {
        let b = app.buttons["Back"]
        if b.exists && b.isHittable { log("back"); b.tap() }
    }

    func testFlow() {
        continueAfterFailure = true
        app = XCUIApplication(bundleIdentifier: bundle)
        log("launch")
        app.launch()
        sleep(6)                                   // splash, then the arcade hub
        shot("arcade-hub")

        // ARCADE: open a game and play briefly
        log("arcade open game")
        tap(0.5, 0.57)                             // PLAY NOW on the featured game
        sleep(7)
        shot("arcade-game")
        log("arcade play")
        for _ in 0..<3 {
            tap(0.5, 0.6); sleep(1)
            flick(0.5, 0.78, 0.5, 0.45); sleep(2)
        }
        shot("arcade-played")
        back(); sleep(3)

        // SHELF: scroll, search, open an item
        tab("Shelf"); sleep(4)
        log("shelf scroll")
        scroll(0.75, 0.55); sleep(2)
        scroll(0.55, 0.75); sleep(2)
        log("shelf search")
        tap(0.5, 0.545); sleep(1)                  // search box
        app.typeText("Zelda"); sleep(3)
        shot("shelf-typed")
        app.typeText("\n"); sleep(4)
        shot("shelf-results")
        tab("Shelf"); sleep(4)
        shot("shelf-again")
        log("shelf open item")
        tap(0.5, 0.683); sleep(7)                  // RANDOM GAME opens an item page
        shot("shelf-item")
        scroll(0.75, 0.50); sleep(2)
        scroll(0.75, 0.50); sleep(2)
        scroll(0.50, 0.75); sleep(2)

        // LISTS: open one list
        tab("Lists"); sleep(4)
        log("lists open")
        shot("lists")
        scroll(0.75, 0.60); sleep(2)
        scroll(0.60, 0.75); sleep(2)
        tap(0.826, 0.579); sleep(7)                // RANKINGS
        shot("lists-opened")
        scroll(0.75, 0.50); sleep(2)
        scroll(0.75, 0.50); sleep(3)

        // DEMO: tap to start, play a few seconds
        tab("Demo"); sleep(4)
        log("demo start")
        shot("demo")
        tap(0.5, 0.615); sleep(5)
        shot("demo-started")
        for _ in 0..<4 { tap(0.5, 0.55); sleep(2) }
        shot("demo-played")
        log("done")
        sleep(3)
    }
}

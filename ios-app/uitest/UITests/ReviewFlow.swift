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
    func scroll(_ y1: Double, _ y2: Double) {
        at(0.5, y1).press(forDuration: 0.1, thenDragTo: at(0.5, y2), withVelocity: .slow, thenHoldForDuration: 0.5)
    }
    func wait(_ seconds: UInt32) { sleep(seconds) }
    func shot(_ name: String) {
        shotN += 1
        try? FileManager.default.createDirectory(atPath: "/tmp/np_shots", withIntermediateDirectories: true)
        let data = app.screenshot().pngRepresentation
        try? data.write(to: URL(fileURLWithPath: "/tmp/np_shots/\(String(format: "%02d", shotN))-\(name).png"))
    }

    /// Wait until the rendered screen really changes from the splash (a CI display can lag).
    func waitForRendered(_ label: String, maxSeconds: Int = 120) {
        let splashSize = 178294
        var n = 0
        while n < maxSeconds {
            let size = app.screenshot().pngRepresentation.count
            if abs(size - splashSize) > 20000 { log("rendered \(label) after \(n)s size \(size)"); return }
            wait(1); n += 1
        }
        log("render wait timed out \(label)")
    }

    func dismissKeyboard() {
        let kb = app.keyboards.element
        guard kb.exists else { return }
        log("dismiss keyboard")
        let names = ["Return", "return", "Search", "search", "Done", "done", "Go", "go", "Continue"]
        for name in names {
            let key = app.keyboards.buttons[name]
            if key.exists && key.isHittable {
                key.tap()
                wait(1)
                if !app.keyboards.element.exists { return }
            }
        }
        // Tap the nav / title area, then swipe down if it is still up.
        tap(0.5, 0.12)
        wait(1)
        if app.keyboards.element.exists { app.swipeDown(); wait(1) }
        if app.keyboards.element.exists { tap(0.5, 0.20); wait(1) }
    }

    func tab(_ name: String) {
        log("tab \(name)")
        dismissKeyboard()
        let b = app.tabBars.buttons[name]
        if b.waitForExistence(timeout: 5) && b.isHittable {
            b.tap()
        } else {
            log("tab \(name) coordinate fallback")
            let x = ["Arcade": 0.20, "Shelf": 0.40, "Lists": 0.62, "Demo": 0.84][name]!
            tap(x, 0.945)
        }
        wait(3)
        waitForRendered(name, maxSeconds: 30)
    }

    func back() {
        dismissKeyboard()
        let b = app.buttons["Back"]
        if b.exists && b.isHittable {
            log("back")
            b.tap()
            wait(2)
        } else if b.exists {
            log("back coordinate")
            tap(0.07, 0.08)
            wait(2)
        }
    }

    func tapFirstHittable(_ labels: [String]) -> Bool {
        for label in labels {
            for el in [app.buttons[label], app.links[label], app.staticTexts[label]] {
                if el.exists && el.isHittable {
                    el.tap()
                    return true
                }
            }
        }
        return false
    }

    func testFlow() {
        continueAfterFailure = true
        app = XCUIApplication(bundleIdentifier: bundle)
        // Terminate any leftover instance, then wait until CI has started
        // recording so the first captured frames are this launch.
        log("terminate")
        app.terminate()
        let readyFlag = "/tmp/np_ready_to_launch"
        let recFlag = "/tmp/np_recording"
        try? FileManager.default.removeItem(atPath: recFlag)
        FileManager.default.createFile(atPath: readyFlag, contents: nil)
        var waited = 0
        while !FileManager.default.fileExists(atPath: recFlag) && waited < 90 {
            wait(1)
            waited += 1
        }
        if !FileManager.default.fileExists(atPath: recFlag) {
            log("recording flag missing, launching anyway")
        }
        log("launch")
        app.launch()
        _ = app.tabBars.buttons["Arcade"].waitForExistence(timeout: 20)
        waitForRendered("arcade")
        wait(3)
        shot("arcade-hub")

        // ARCADE: open the stable Trophy Shelf / TROPHIES control. Never tap the rotating banner.
        log("arcade open trophies")
        if !tapFirstHittable(["TROPHIES", "THE TROPHY SHELF", "TROPHY SHELF", "Click Here To Look"]) {
            log("arcade trophies coordinate")
            tap(0.25, 0.80)
        }
        wait(4)
        shot("arcade-trophies")
        back()
        shot("arcade-hub-again")

        // SHELF: show the collection. Skip search so the keyboard stays down.
        tab("Shelf")
        log("shelf scroll")
        scroll(0.70, 0.50)
        wait(2)
        shot("shelf")

        // LISTS
        tab("Lists")
        log("lists")
        shot("lists")
        if tapFirstHittable(["Rankings", "RANKINGS"]) {
            wait(4)
        } else {
            scroll(0.70, 0.55)
            wait(2)
        }
        shot("lists-opened")

        // DEMO: about 20 seconds of the game, then stop.
        tab("Demo")
        log("demo start")
        shot("demo")
        tap(0.5, 0.58)
        wait(4)
        shot("demo-started")
        tap(0.5, 0.55)
        wait(16)
        shot("demo-played")
        log("done")
    }
}

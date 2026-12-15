import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { desktopPanelBox, isEditableTarget, shouldApplyResponse, syncDesktopPanel, viewForQuery } from "./search-ui.ts"
import { placeholderOutcome } from "../components/search/search-ui-placeholder.ts"

describe("search shortcut guard", () => {
  it("treats inputs and editable text as busy", () => {
    assert.equal(isEditableTarget({ tagName: "input" }), true)
    assert.equal(isEditableTarget({ tagName: "TEXTAREA" }), true)
    assert.equal(isEditableTarget({ tagName: "select" }), true)
    assert.equal(isEditableTarget({ tagName: "div", isContentEditable: true }), true)
    assert.equal(isEditableTarget({ tagName: "button" }), false)
    assert.equal(isEditableTarget(null), false)
  })
})

describe("search view", () => {
  it("keeps an empty query on the initial state", () => {
    assert.equal(viewForQuery("   ", null, false), "idle")
  })

  it("stays in typing for a short query and during composition", () => {
    assert.equal(viewForQuery("ก", null, false), "typing")
    assert.equal(viewForQuery("พิซซ่า", null, true), "typing")
  })

  it("shows loading until a current response arrives", () => {
    assert.equal(viewForQuery("พิซซ่า", null, false), "loading")
    assert.equal(viewForQuery("พิซซ่า", "results", false), "results")
  })

  it("ignores a stale response", () => {
    assert.equal(shouldApplyResponse(1, 2), false)
    assert.equal(shouldApplyResponse(2, 2), true)
  })
})

describe("desktop panel placement", () => {
  const anchor = { top: 10, right: 1346, bottom: 48, left: 1306 }

  it("aligns the panel to the trigger and keeps it on screen", () => {
    const box = desktopPanelBox({ top: 10, right: 1200, bottom: 48, left: 1160 }, 1280)
    assert.equal(box.width, 680)
    assert.equal(box.left, 520)
    assert.equal(box.top, 56)
  })

  it("keeps the same trigger inside the viewport after resizing from 1440 to 1024", () => {
    const wide = desktopPanelBox(anchor, 1440)
    const narrow = desktopPanelBox(anchor, 1024)
    assert.equal(wide.width, 680)
    assert.equal(wide.left, 666)
    assert.equal(narrow.width, 680)
    assert.ok(narrow.left >= 16)
    assert.ok(narrow.left + narrow.width <= 1024 - 16)
  })
})

describe("desktop panel watch", () => {
  it("places once while open on desktop and stops after cleanup", () => {
    let updates = 0
    let notify = () => {}
    let subscribed = 0
    const stop = syncDesktopPanel({
      open: true,
      desktop: true,
      place: () => {
        updates += 1
      },
      subscribe: (onChange) => {
        subscribed += 1
        notify = onChange
        return () => {
          notify = () => {}
        }
      },
    })
    assert.equal(updates, 1)
    assert.equal(subscribed, 1)
    notify()
    assert.equal(updates, 2)
    stop()
    notify()
    assert.equal(updates, 2)
  })

  it("does not watch a closed panel or the mobile layout", () => {
    let subscribed = 0
    const subscribe = () => {
      subscribed += 1
      return () => {}
    }
    syncDesktopPanel({ open: false, desktop: true, place: () => {}, subscribe })
    syncDesktopPanel({ open: true, desktop: false, place: () => {}, subscribe })
    assert.equal(subscribed, 0)
  })

  it("starts watching again when the viewport returns to desktop", () => {
    let placements = 0
    const place = () => {
      placements += 1
    }
    const mobile = syncDesktopPanel({ open: true, desktop: false, place, subscribe: () => () => {} })
    mobile()
    syncDesktopPanel({
      open: true,
      desktop: true,
      place,
      subscribe: () => () => {},
    })
    assert.equal(placements, 1)
  })
})

describe("search placeholder", () => {
  it("chooses empty and error views without calling an API", () => {
    assert.equal(placeholderOutcome("ไม่พบร้าน"), "empty")
    assert.equal(placeholderOutcome("ผิดพลาด"), "error")
    assert.equal(placeholderOutcome("พิซซ่า"), "results")
  })
})

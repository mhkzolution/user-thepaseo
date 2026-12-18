import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"
import { describe, it } from "node:test"
import { fileURLToPath } from "node:url"
import {
  DEMO_COPY,
  canDismissDemo,
  isDemoModalOpen,
  reduceDemoPhase,
  type DemoEvent,
  type DemoPhase,
} from "./account-deletion-demo.ts"

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const read = (rel: string) => fs.readFileSync(path.join(SRC, rel), "utf8")

const run = (events: DemoEvent[], start: DemoPhase = "closed") =>
  events.reduce(reduceDemoPhase, start)

describe("account deletion demo state machine (UI-only)", () => {
  it("happy path: open → confirm → processed → acknowledge", () => {
    assert.equal(run(["open"]), "confirm")
    assert.equal(run(["open", "confirm"]), "processing")
    assert.equal(run(["open", "confirm", "processed"]), "success")
    assert.equal(run(["open", "confirm", "processed", "acknowledge"]), "finishing")
  })

  it("cancel and close return to closed before confirming", () => {
    assert.equal(run(["open", "cancel"]), "closed")
    assert.equal(run(["open", "close"]), "closed")
  })

  it("cannot be cancelled/closed while processing; duplicate confirm is ignored", () => {
    assert.equal(run(["open", "confirm", "cancel"]), "processing")
    assert.equal(run(["open", "confirm", "close"]), "processing")
    assert.equal(run(["open", "confirm", "confirm", "confirm"]), "processing")
  })

  it("success cannot be cancelled and acknowledging twice stays finishing", () => {
    assert.equal(run(["open", "confirm", "processed", "cancel"]), "success")
    assert.equal(run(["open", "confirm", "processed", "acknowledge", "acknowledge"]), "finishing")
  })

  it("ignores out-of-order events", () => {
    assert.equal(run(["confirm"]), "closed")
    assert.equal(run(["processed"]), "closed")
    assert.equal(run(["acknowledge"]), "closed")
    assert.equal(run(["open", "acknowledge"]), "confirm")
  })

  it("only allows dismissing before confirmation", () => {
    assert.equal(canDismissDemo("closed"), true)
    assert.equal(canDismissDemo("confirm"), true)
    assert.equal(canDismissDemo("processing"), false)
    assert.equal(canDismissDemo("success"), false)
    assert.equal(canDismissDemo("finishing"), false)
    assert.equal(isDemoModalOpen("closed"), false)
    assert.equal(isDemoModalOpen("processing"), true)
  })

  it("uses the exact required Thai copy and five conditions", () => {
    assert.equal(DEMO_COPY.modalTitle, "ยืนยันการลบบัญชี")
    assert.equal(DEMO_COPY.successTitle, "ดำเนินการสำเร็จ")
    assert.equal(DEMO_COPY.successMessage, "ระบบได้จำลองขั้นตอนการดำเนินการเรียบร้อยแล้ว")
    assert.equal(DEMO_COPY.successButton, "สำเร็จ")
    assert.equal(DEMO_COPY.processing, "กำลังดำเนินการ...")
    assert.equal(DEMO_COPY.conditions.length, 5)
  })
})

describe("account deletion demo isolation (source checks)", () => {
  const comp = read("components/DeleteAccountDemo/page.tsx")
  const lib = read("lib/account-deletion-demo.ts")

  it("makes no network request and does not use the real deletion client", () => {
    for (const src of [comp, lib]) {
      assert.doesNotMatch(src, /fetchWithAuth|\bfetch\(|axios|submitDeletionRequest|XMLHttpRequest/)
      assert.doesNotMatch(src, /account-deletion-request/)
    }
  })

  it("reuses the existing logout mechanism and redirects to the existing login page", () => {
    assert.match(comp, /clearMemberSession\(localStorage\)/)
    assert.match(comp, /refreshUser/)
    assert.match(comp, /router\.push\("\/auth\/login"\)/)
    assert.doesNotMatch(comp, /localStorage\.(setItem|getItem)|document\.cookie/)
  })

  it("is no longer mounted on the profile page (red delete card removed; menu link remains)", () => {
    const profile = read("app/profile/profile-client.tsx")
    assert.doesNotMatch(profile, /DeleteAccountDemo/)
    assert.match(profile, /href="\/delete-account"/)
    assert.match(profile, /<LogoutButton/)
  })
})

import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"
import { describe, it } from "node:test"
import { fileURLToPath } from "node:url"
import { DELETION_LABELS } from "./account-deletion-request.ts"

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const read = (rel: string) => fs.readFileSync(path.join(SRC, rel), "utf8")

describe("member account deletion wiring (source checks)", () => {
  it("Profile exposes a discoverable Delete Account entry linking to /delete-account", () => {
    const src = read("app/profile/profile-client.tsx")
    assert.match(src, /href="\/delete-account"/)
    assert.match(src, /DELETION_LABELS\.menuTitle/)
  })

  it("Profile menu, button and success copy are bilingual (Thai + English)", () => {
    assert.equal(DELETION_LABELS.menuTitle, "ลบบัญชี / Delete account")
    assert.equal(DELETION_LABELS.requestButton, "ขอลบบัญชีของฉัน / Request Account Deletion")
    const comp = read("components/DeleteAccountRequest/page.tsx")
    assert.match(comp, /DELETION_LABELS\.requestButton/)
    assert.match(comp, /confirmedMessageEn\(phase\.status\)/)
    assert.match(read("app/delete-account/page.tsx"), /Request Account Deletion/)
  })

  it("/delete-account renders the in-app request component and stays a public legal path", () => {
    assert.match(read("app/delete-account/page.tsx"), /<DeleteAccountRequest\s*\/>/)
    assert.match(read("app/layout-client.tsx"), /PUBLIC_LEGAL_PATHS = \[[^\]]*"\/delete-account"/)
  })

  it("component goes through the Admin API (fetchWithAuth), not the database or a worker", () => {
    const src = read("components/DeleteAccountRequest/page.tsx")
    assert.match(src, /submitDeletionRequest/)
    assert.match(src, /fetchWithAuth/)
    assert.equal(/@\/lib\/prisma|PrismaClient|prisma\./.test(src), false)
    assert.equal(/\buserId\b/.test(src), false)
  })

  it("session is cleared only after a confirmed outcome", () => {
    const src = read("components/DeleteAccountRequest/page.tsx")
    const confirmedAt = src.indexOf('outcome.kind === "confirmed"')
    const clearAt = src.indexOf("clearMemberSession(localStorage)")
    assert.ok(confirmedAt > -1 && clearAt > confirmedAt)
  })

  it("lib module never sends a request body or userId", () => {
    const src = read("lib/account-deletion-request.ts")
    assert.match(src, /\{\s*method:\s*"POST",?\s*\}/)
    assert.equal(/JSON\.stringify/.test(src), false)
    assert.equal(/JSON\.stringify\(\s*\{\s*userId/.test(src), false)
  })
})

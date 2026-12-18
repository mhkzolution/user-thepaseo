import assert from "node:assert/strict"
import { describe, it } from "node:test"
import {
  DELETION_COPY,
  DELETION_LABELS,
  DELETION_SUCCESS_EN,
  confirmedMessageEn,
  failureMessageEn,
  confirmedMessage,
  deletionRequestUrl,
  failureMessage,
  parseConfirmedDeletion,
  submitDeletionRequest,
  type DeletionFetcher,
} from "./account-deletion-request.ts"

function respond(status: number, body: unknown, jsonThrows = false) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => {
      if (jsonThrows) throw new Error("bad json")
      return body
    },
  }
}

function fetcherReturning(res: ReturnType<typeof respond>) {
  const calls: Array<{ url: string; init: RequestInit }> = []
  const fetcher: DeletionFetcher = async (url, init) => {
    calls.push({ url, init })
    return res
  }
  return { fetcher, calls }
}

describe("deletionRequestUrl", () => {
  it("targets the approved endpoint through the configured API base", () => {
    assert.equal(
      deletionRequestUrl("https://admin.example.test/api"),
      "https://admin.example.test/api/account/deletion-requests"
    )
    assert.equal(
      deletionRequestUrl("https://admin.example.test/api///"),
      "https://admin.example.test/api/account/deletion-requests"
    )
  })

  it("falls back to the same default base used by AuthContext", () => {
    assert.equal(
      deletionRequestUrl(undefined),
      "https://admin.thepaseo.co.th/api/account/deletion-requests"
    )
  })
})

describe("submitDeletionRequest", () => {
  it("POSTs with no body (userId is never sent)", async () => {
    const { fetcher, calls } = fetcherReturning(
      respond(200, { success: true, data: { status: "PENDING" } })
    )
    await submitDeletionRequest({ apiBase: "https://a.test/api", fetcher })
    assert.equal(calls.length, 1)
    assert.equal(calls[0].init.method, "POST")
    assert.equal(calls[0].init.body, undefined)
  })

  it("confirms PENDING / PROCESSING / FAILED (idempotent read path included)", async () => {
    for (const status of ["PENDING", "PROCESSING", "FAILED"] as const) {
      const { fetcher } = fetcherReturning(
        respond(200, {
          success: true,
          mode: "idempotent_existing",
          data: {
            status,
            scheduledDeletionAt: "2027-01-15T00:00:00.000Z",
            requestId: "internal-id",
          },
        })
      )
      const out = await submitDeletionRequest({ fetcher })
      assert.deepEqual(out, {
        kind: "confirmed",
        status,
        scheduledDeletionAt: "2027-01-15T00:00:00.000Z",
      })
    }
  })

  it("does not leak the internal request id into the outcome", async () => {
    const { fetcher } = fetcherReturning(
      respond(200, {
        data: { status: "PENDING", requestId: "secret-req", processingClaimToken: "tok" },
      })
    )
    const out = await submitDeletionRequest({ fetcher })
    assert.equal(JSON.stringify(out).includes("secret-req"), false)
    assert.equal(JSON.stringify(out).includes("tok"), false)
  })

  it("treats 401 as re-authentication required (not confirmed)", async () => {
    const { fetcher } = fetcherReturning(
      respond(401, { error: "Unauthorized", reason: "missing_tv" })
    )
    assert.deepEqual(await submitDeletionRequest({ fetcher }), {
      kind: "reauth_required",
    })
  })

  it("treats 503 / 500 / 404 as NOT confirmed", async () => {
    for (const status of [503, 500, 404, 409]) {
      const { fetcher } = fetcherReturning(respond(status, { error: "x" }))
      assert.deepEqual(await submitDeletionRequest({ fetcher }), {
        kind: "unavailable",
        httpStatus: status,
      })
    }
  })

  it("treats a thrown fetch as a network error (not confirmed)", async () => {
    const fetcher: DeletionFetcher = async () => {
      throw new Error("offline")
    }
    assert.deepEqual(await submitDeletionRequest({ fetcher }), {
      kind: "network_error",
    })
  })

  it("does not claim success for 2xx without a recognised status", async () => {
    for (const body of [
      {},
      { success: true },
      { data: { status: "COMPLETED" } },
      { data: { status: "CANCELLED" } },
      { data: { status: "DELETED" } },
      null,
      "ok",
    ]) {
      const { fetcher } = fetcherReturning(respond(200, body))
      assert.deepEqual(await submitDeletionRequest({ fetcher }), {
        kind: "unconfirmed",
      })
    }
  })

  it("treats unparseable 2xx JSON as unconfirmed", async () => {
    const { fetcher } = fetcherReturning(respond(200, null, true))
    assert.deepEqual(await submitDeletionRequest({ fetcher }), {
      kind: "unconfirmed",
    })
  })
})

describe("parseConfirmedDeletion", () => {
  it("accepts a top-level status for the create response", () => {
    assert.deepEqual(
      parseConfirmedDeletion({ status: "PENDING", scheduledDeletionAt: "2027-01-15T00:00:00Z" }),
      { status: "PENDING", scheduledDeletionAt: "2027-01-15T00:00:00Z" }
    )
  })

  it("nulls an invalid scheduledDeletionAt but still confirms", () => {
    assert.deepEqual(
      parseConfirmedDeletion({ data: { status: "FAILED", scheduledDeletionAt: "nope" } }),
      { status: "FAILED", scheduledDeletionAt: null }
    )
  })

  it("rejects lowercase / unknown statuses", () => {
    assert.equal(parseConfirmedDeletion({ data: { status: "pending" } }), null)
  })
})

describe("copy", () => {
  it("never claims deletion is complete", () => {
    const all = Object.values(DELETION_COPY).join(" ")
    assert.equal(/ลบบัญชีเสร็จสิ้น|ลบบัญชีสำเร็จ|deleted successfully/.test(all), false)
  })

  it("uses the approved 30-calendar-day wording for PENDING", () => {
    assert.match(confirmedMessage("PENDING"), /30 วันปฏิทิน/)
  })

  it("PENDING success includes the exact English sentence alongside the Thai text", () => {
    assert.equal(
      DELETION_SUCCESS_EN,
      "Your request was received. Your account will be deleted within 30 days."
    )
    assert.equal(confirmedMessageEn("PENDING"), DELETION_SUCCESS_EN)
    assert.match(confirmedMessage("PENDING"), /30 วันปฏิทิน/)
  })

  it("English copy never claims deletion is complete and exists for every outcome", () => {
    for (const st of ["PENDING", "PROCESSING", "FAILED"] as const) {
      assert.ok(confirmedMessageEn(st).length > 20)
    }
    const en = Object.entries(DELETION_COPY)
      .filter(([k]) => k.endsWith("En"))
      .map(([, v]) => v)
      .join(" ")
    assert.equal(/has been deleted|deleted successfully|deletion (is )?complete/i.test(en), false)
    for (const outcome of [
      { kind: "reauth_required" as const },
      { kind: "unavailable" as const, httpStatus: 503 },
      { kind: "network_error" as const },
      { kind: "unconfirmed" as const },
    ]) {
      assert.ok(failureMessageEn(outcome).length > 20)
    }
    assert.match(failureMessageEn({ kind: "unavailable", httpStatus: 503 }), /Nothing was submitted/)
  })

  it("labels are bilingual", () => {
    assert.equal(DELETION_LABELS.menuTitle, "ลบบัญชี / Delete account")
    assert.equal(DELETION_LABELS.requestButton, "ขอลบบัญชีของฉัน / Request Account Deletion")
  })

  it("maps every failure kind to a Thai message that says nothing was submitted or asks to retry", () => {
    for (const outcome of [
      { kind: "reauth_required" as const },
      { kind: "unavailable" as const, httpStatus: 503 },
      { kind: "network_error" as const },
      { kind: "unconfirmed" as const },
    ]) {
      assert.ok(failureMessage(outcome).length > 10)
    }
    assert.match(failureMessage({ kind: "unavailable", httpStatus: 503 }), /ยังไม่ถูกส่ง/)
  })
})

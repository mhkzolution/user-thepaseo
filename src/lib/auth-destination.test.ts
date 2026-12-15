import assert from "node:assert/strict"
import { describe, it } from "node:test"
import {
  AUTH_DESTINATION_KEY,
  LIFF_LOGIN_ATTEMPT_KEY,
  beginLiffLogin,
  buildLiffLoginRedirectUri,
  clearMemberSession,
  loginUrlForPath,
  resolveAuthDestination,
  sanitizeInternalPath,
  sessionResumeAction,
  loginPageShouldInitLiff,
  type KeyValueStore,
} from "./auth-destination.ts"

function memoryStore(initial: Record<string, string> = {}): KeyValueStore & {
  dump(): Record<string, string>
} {
  const data = { ...initial }
  return {
    getItem(key) {
      return Object.prototype.hasOwnProperty.call(data, key) ? data[key] : null
    },
    setItem(key, value) {
      data[key] = value
    },
    removeItem(key) {
      delete data[key]
    },
    dump() {
      return { ...data }
    },
  }
}

describe("sanitizeInternalPath", () => {
  it("keeps internal paths and query strings", () => {
    assert.equal(sanitizeInternalPath("/upload"), "/upload")
    assert.equal(sanitizeInternalPath("/privilege"), "/privilege")
    assert.equal(sanitizeInternalPath("/help"), "/help")
    assert.equal(sanitizeInternalPath("/profile/point"), "/profile/point")
    assert.equal(
      sanitizeInternalPath("/directory?branchId=abc-123"),
      "/directory?branchId=abc-123"
    )
    assert.equal(
      sanitizeInternalPath("%2Fdirectory%3FbranchId%3Dabc-123"),
      "/directory?branchId=abc-123"
    )
  })

  it("rejects open redirects and auth-loop targets", () => {
    assert.equal(sanitizeInternalPath("https://evil.example/upload"), null)
    assert.equal(sanitizeInternalPath("//evil.example/upload"), null)
    assert.equal(sanitizeInternalPath("/\\evil.example"), null)
    assert.equal(sanitizeInternalPath("/%2F%2Fevil.example"), null)
    assert.equal(sanitizeInternalPath("/auth/login"), null)
    assert.equal(sanitizeInternalPath("/auth/line"), null)
    assert.equal(sanitizeInternalPath("/auth/line-callback?token=1"), null)
    assert.equal(sanitizeInternalPath("/auth/liff-entry"), null)
    assert.equal(sanitizeInternalPath("/upload/../auth/login"), null)
    assert.equal(sanitizeInternalPath(""), null)
    assert.equal(sanitizeInternalPath(null), null)
  })
})

describe("resolveAuthDestination", () => {
  it("reads redirect after a decoded liff.state", () => {
    const storage = memoryStore()
    const dest = resolveAuthDestination({
      search: "?liff.state=" + encodeURIComponent("?redirect=/upload"),
      pathname: "/",
      storage,
      liffReady: true,
    })
    assert.equal(dest, "/upload")
    assert.equal(storage.getItem(AUTH_DESTINATION_KEY), "/upload")
  })

  it("restores each rich-menu path and directory query from liff.state", () => {
    const cases: Array<[string, string]> = [
      ["/privilege", "/privilege"],
      ["/help", "/help"],
      ["/profile/point", "/profile/point"],
      ["/directory?branchId=branch-1", "/directory?branchId=branch-1"],
    ]
    for (const [path, expected] of cases) {
      const dest = resolveAuthDestination({
        search: "?liff.state=" + encodeURIComponent(path),
        pathname: "/auth/line",
        storage: memoryStore(),
        liffReady: true,
      })
      assert.equal(dest, expected)
    }
  })

  it("decodes a double-encoded redirect inside liff.state", () => {
    const once = encodeURIComponent("?redirect=" + encodeURIComponent("/privilege"))
    const dest = resolveAuthDestination({
      search: "?liff.state=" + encodeURIComponent(once),
      pathname: "/",
      storage: memoryStore(),
      liffReady: true,
    })
    assert.equal(dest, "/privilege")
  })

  it("ignores liff.state until LIFF init has succeeded", () => {
    const dest = resolveAuthDestination({
      search:
        "?redirect=/help&liff.state=" + encodeURIComponent("?redirect=/upload"),
      pathname: "/",
      storage: memoryStore(),
      liffReady: false,
    })
    assert.equal(dest, "/help")
  })

  it("uses an explicit redirect or next query", () => {
    assert.equal(
      resolveAuthDestination({
        search: "?redirect=" + encodeURIComponent("/profile/point"),
        pathname: "/",
        storage: memoryStore(),
        liffReady: true,
      }),
      "/profile/point"
    )
    assert.equal(
      resolveAuthDestination({
        search: "?next=" + encodeURIComponent("/directory?branchId=xyz"),
        pathname: "/auth/login",
        storage: memoryStore(),
        liffReady: true,
      }),
      "/directory?branchId=xyz"
    )
  })

  it("defaults to home when the LIFF url has no destination", () => {
    const storage = memoryStore({ [AUTH_DESTINATION_KEY]: "/upload" })
    const dest = resolveAuthDestination({
      search: "",
      pathname: "/",
      storage,
      liffReady: true,
    })
    assert.equal(dest, "/")
  })

  it("uses the stored destination only while a LINE login return is in progress", () => {
    const storage = memoryStore({
      [AUTH_DESTINATION_KEY]: "/help",
      [LIFF_LOGIN_ATTEMPT_KEY]: "1",
    })
    assert.equal(
      resolveAuthDestination({
        search: "",
        pathname: "/auth/line",
        storage,
        liffReady: true,
      }),
      "/help"
    )
    assert.equal(
      resolveAuthDestination({
        search: "?liff.state=",
        pathname: "/",
        storage: memoryStore({ [AUTH_DESTINATION_KEY]: "/privilege" }),
        liffReady: true,
      }),
      "/privilege"
    )
  })

  it("drops external destinations hidden in liff.state", () => {
    const dest = resolveAuthDestination({
      search:
        "?liff.state=" +
        encodeURIComponent("?redirect=https://evil.example/phish"),
      pathname: "/",
      storage: memoryStore(),
      liffReady: true,
    })
    assert.equal(dest, "/")
  })
})

describe("LIFF login callback url", () => {
  it("keeps the current endpoint and carries the internal destination", () => {
    const uri = buildLiffLoginRedirectUri(
      "https://user.thepaseo.co.th/auth/line?code=old&liff.state=stale",
      "/directory?branchId=abc"
    )
    const url = new URL(uri)
    assert.equal(url.origin, "https://user.thepaseo.co.th")
    assert.equal(url.pathname, "/auth/line")
    assert.equal(url.searchParams.get("code"), null)
    assert.equal(url.searchParams.get("liff.state"), null)
    assert.equal(url.searchParams.get("redirect"), "/directory?branchId=abc")
  })

  it("does not attach a redirect when the destination is home", () => {
    const uri = buildLiffLoginRedirectUri(
      "https://user.thepaseo.co.th/?redirect=/upload",
      "/"
    )
    const url = new URL(uri)
    assert.equal(url.searchParams.get("redirect"), null)
  })
})

describe("logout session cleanup", () => {
  it("removes the member session and login attempt without deleting the next destination", () => {
    const storage = memoryStore({
      token: "jwt",
      user: "{\"id\":1}",
      [AUTH_DESTINATION_KEY]: "/upload",
      [LIFF_LOGIN_ATTEMPT_KEY]: "1",
    })
    clearMemberSession(storage)
    assert.equal(storage.getItem("token"), null)
    assert.equal(storage.getItem("user"), null)
    assert.equal(storage.getItem(LIFF_LOGIN_ATTEMPT_KEY), null)
    assert.equal(storage.getItem(AUTH_DESTINATION_KEY), "/upload")
  })
})

describe("session resume after a LIFF link", () => {
  it("resumes the destination only when the stored token is accepted", () => {
    assert.equal(
      sessionResumeAction({ hasToken: true, meStatus: 200 }),
      "resume"
    )
  })

  it("clears a rejected token instead of sending the user back to the destination", () => {
    assert.equal(
      sessionResumeAction({ hasToken: true, meStatus: 401 }),
      "clear"
    )
  })

  it("stays put when the token was not checked or the server failed", () => {
    assert.equal(
      sessionResumeAction({ hasToken: true, meStatus: null }),
      "stay"
    )
    assert.equal(
      sessionResumeAction({ hasToken: true, meStatus: 500 }),
      "stay"
    )
    assert.equal(
      sessionResumeAction({ hasToken: false, meStatus: 200 }),
      "stay"
    )
  })
})

describe("login page LIFF init", () => {
  it("does not initialize LIFF after the app has already sent the user to the login buttons", () => {
    assert.equal(loginPageShouldInitLiff(""), false)
    assert.equal(loginPageShouldInitLiff("?next=%2Fprivilege"), false)
    assert.equal(
      loginPageShouldInitLiff("?next=" + encodeURIComponent("/directory?branchId=abc")),
      false
    )
  })

  it("initializes LIFF only while this page is the LINE handshake", () => {
    assert.equal(loginPageShouldInitLiff("?liff.state=%2Fupload"), true)
    assert.equal(loginPageShouldInitLiff("?code=abc&state=line_login"), true)
    assert.equal(loginPageShouldInitLiff("?liffClientId=2008306637"), true)
  })
})

describe("login handoff", () => {
  it("builds an internal login url and remembers the destination before LIFF login", () => {
    assert.equal(loginUrlForPath("/upload"), "/auth/login?next=%2Fupload")
    assert.equal(
      loginUrlForPath("/directory?branchId=abc"),
      "/auth/login?next=" + encodeURIComponent("/directory?branchId=abc")
    )
    assert.equal(loginUrlForPath("/"), "/auth/login")
    assert.equal(loginUrlForPath("https://evil.example"), "/auth/login")

    const storage = memoryStore()
    beginLiffLogin(storage, "/profile/point")
    assert.equal(storage.getItem(AUTH_DESTINATION_KEY), "/profile/point")
    assert.equal(storage.getItem(LIFF_LOGIN_ATTEMPT_KEY), "1")
  })
})

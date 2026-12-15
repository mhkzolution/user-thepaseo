export const AUTH_DESTINATION_KEY = "paseo.authDestination"
export const LIFF_LOGIN_ATTEMPT_KEY = "paseo.liffLoginAttempt"

export type KeyValueStore = {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

const DECODE_PASSES = 2

let liffKickoffStarted = false

function decodeRepeated(value: string): string {
  let current = value
  for (let i = 0; i < DECODE_PASSES; i++) {
    try {
      const next = decodeURIComponent(current)
      if (next === current) break
      current = next
    } catch {
      break
    }
  }
  return current
}

function queryDestination(query: string): string | null {
  const params = new URLSearchParams(query)
  return (
    sanitizeInternalPath(params.get("redirect")) ||
    sanitizeInternalPath(params.get("next"))
  )
}

export function sanitizeInternalPath(raw: string | null | undefined): string | null {
  if (raw == null) return null
  let value = decodeRepeated(raw.trim()).trim()
  if (!value) return null

  const hashAt = value.indexOf("#")
  if (hashAt >= 0) value = value.slice(0, hashAt)
  if (!value.startsWith("/")) return null
  if (value.startsWith("//") || value.startsWith("/\\")) return null
  if (value.includes("\\") || value.includes("://")) return null
  if (/[\u0000-\u001F\u007F]/.test(value)) return null

  const queryAt = value.indexOf("?")
  const pathname = queryAt >= 0 ? value.slice(0, queryAt) : value
  const search = queryAt >= 0 ? value.slice(queryAt) : ""

  if (!pathname.startsWith("/") || pathname.startsWith("//")) return null
  if (pathname.split("/").some((segment) => segment === "." || segment === "..")) {
    return null
  }
  if (pathname === "/auth" || pathname.startsWith("/auth/")) return null

  if (pathname === "/" && search) {
    const nested = queryDestination(search.slice(1))
    if (nested) return nested
  }

  return pathname + search
}

function destinationFromLiffState(liffState: string | null): string | null {
  if (!liffState) return null
  const decoded = decodeRepeated(liffState.trim())
  if (!decoded) return null
  if (decoded.startsWith("?")) return queryDestination(decoded.slice(1))
  if (decoded.startsWith("/")) return sanitizeInternalPath(decoded)
  if (decoded.includes("=")) return queryDestination(decoded)
  return null
}

function rememberDestination(storage: KeyValueStore | null | undefined, destination: string) {
  if (!storage) return
  if (destination === "/") {
    storage.removeItem(AUTH_DESTINATION_KEY)
    return
  }
  storage.setItem(AUTH_DESTINATION_KEY, destination)
}

export function resolveAuthDestination(input: {
  search: string
  pathname?: string
  storage?: KeyValueStore | null
  liffReady?: boolean
}): string {
  const search = input.search || ""
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search)
  let urlDestination: string | null = null

  if (input.liffReady && params.has("liff.state")) {
    urlDestination = destinationFromLiffState(params.get("liff.state"))
  }

  if (!urlDestination) {
    urlDestination =
      sanitizeInternalPath(params.get("redirect")) ||
      sanitizeInternalPath(params.get("next"))
  }

  if (urlDestination) {
    rememberDestination(input.storage, urlDestination)
    return urlDestination
  }

  const lineReturned =
    input.liffReady === true &&
    (params.has("liff.state") || params.has("code") || params.has("liffClientId"))
  const pending = input.storage?.getItem(LIFF_LOGIN_ATTEMPT_KEY) === "1"

  if ((lineReturned || pending) && input.storage) {
    return sanitizeInternalPath(input.storage.getItem(AUTH_DESTINATION_KEY)) || "/"
  }

  return "/"
}

export function buildLiffLoginRedirectUri(currentHref: string, destination: string): string {
  const url = new URL(currentHref)
  url.searchParams.delete("code")
  url.searchParams.delete("state")
  url.searchParams.delete("liff.state")
  url.searchParams.delete("liffClientId")
  url.searchParams.delete("liffRedirectUri")

  const safe = sanitizeInternalPath(destination)
  if (safe && safe !== "/") {
    url.searchParams.set("redirect", safe)
  } else {
    url.searchParams.delete("redirect")
    url.searchParams.delete("next")
  }

  return url.toString()
}

export function clearMemberSession(storage: KeyValueStore) {
  storage.removeItem("token")
  storage.removeItem("user")
  storage.removeItem(LIFF_LOGIN_ATTEMPT_KEY)
}

export function loginUrlForPath(pathWithQuery: string): string {
  const safe = sanitizeInternalPath(pathWithQuery)
  if (!safe || safe === "/") return "/auth/login"
  return `/auth/login?next=${encodeURIComponent(safe)}`
}

/** หน้าปุ่มล็อกอินที่ถูกส่งมาจากแอปไม่มีพารามิเตอร์ LIFF — ห้าม init ซ้ำ เพราะใน LINE จะเด้งกลับหน้า endpoint แล้ววนกับหน้าโหลด */
export function loginPageShouldInitLiff(search: string): boolean {
  const raw = search.startsWith("?") ? search.slice(1) : search
  const params = new URLSearchParams(raw)
  return (
    params.has("liff.state") ||
    params.has("code") ||
    params.has("liffClientId")
  )
}

/** โทเคนที่เก็บไว้ไม่ใช่เซสชันที่ใช้ได้ — หน้าปลายทางที่ตอบ 401 จะส่งกลับหน้าล็อกอิน ถ้าหน้าล็อกอินเชื่อโทเคนนั้นต่อจะวนไม่จบ */
export function sessionResumeAction(input: {
  hasToken: boolean
  meStatus: number | null
}): "resume" | "clear" | "stay" {
  if (!input.hasToken) return "stay"
  if (input.meStatus === 200) return "resume"
  if (input.meStatus === 401) return "clear"
  return "stay"
}

export async function probeMemberSession(
  apiUrl: string,
  token: string
): Promise<number | null> {
  const base = apiUrl.replace(/\/$/, "")
  try {
    const res = await fetch(`${base}/me`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    })
    return res.status
  } catch {
    return null
  }
}

export function beginLiffLogin(storage: KeyValueStore, destination: string) {
  const safe = sanitizeInternalPath(destination)
  if (safe && safe !== "/") storage.setItem(AUTH_DESTINATION_KEY, safe)
  else storage.removeItem(AUTH_DESTINATION_KEY)
  storage.setItem(LIFF_LOGIN_ATTEMPT_KEY, "1")
}

export function consumeAuthDestination(storage: KeyValueStore) {
  storage.removeItem(AUTH_DESTINATION_KEY)
  storage.removeItem(LIFF_LOGIN_ATTEMPT_KEY)
}

export function liffLoginGate(storage: KeyValueStore): "start" | "wait" | "stop" {
  if (liffKickoffStarted) return "wait"
  if (storage.getItem(LIFF_LOGIN_ATTEMPT_KEY) === "1") return "stop"
  liffKickoffStarted = true
  return "start"
}

/**
 * Member-side client for POST /api/account/deletion-requests
 * (Account Deletion Design Final §5.1 / §7.2; B5 auth exception §4.1.1).
 *
 * - The Member App never touches the database; it only calls the Admin API.
 * - The request carries NO body: userId is derived from the JWT by the backend.
 * - Success is reported ONLY when the backend confirms a request in one of the
 *   unresolved states (PENDING / PROCESSING / FAILED). Anything else is a
 *   failure and must not clear the session or show success UI.
 * - Internal fields (request id, claim tokens, processing details) are never
 *   returned to the UI.
 */

export const DELETION_REQUEST_PATH = "/account/deletion-requests"

export const DEFAULT_API_BASE = "https://admin.thepaseo.co.th/api"

export type ConfirmedDeletionStatus = "PENDING" | "PROCESSING" | "FAILED"

export type DeletionRequestOutcome =
  | {
      kind: "confirmed"
      status: ConfirmedDeletionStatus
      /** ISO string from the backend, or null when absent/invalid */
      scheduledDeletionAt: string | null
    }
  /** 401 — expired/invalid token, or stale JWT (no/old `tv`): member must sign in again */
  | { kind: "reauth_required" }
  /** Non-401 HTTP failure (e.g. 4xx/5xx/503): request NOT confirmed */
  | { kind: "unavailable"; httpStatus: number }
  /** Network failure before any response: request NOT confirmed */
  | { kind: "network_error" }
  /** 2xx response whose body does not confirm a deletion request: NOT confirmed */
  | { kind: "unconfirmed" }

type JsonRecord = Record<string, unknown>

const CONFIRMED_STATUSES: ReadonlySet<string> = new Set([
  "PENDING",
  "PROCESSING",
  "FAILED",
])

function asRecord(value: unknown): JsonRecord | null {
  return value && typeof value === "object" ? (value as JsonRecord) : null
}

export function deletionRequestUrl(apiBase?: string | null): string {
  const base = (apiBase || "").trim().replace(/\/+$/, "") || DEFAULT_API_BASE
  return `${base}${DELETION_REQUEST_PATH}`
}

function validIsoOrNull(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim()) return null
  return Number.isNaN(Date.parse(value)) ? null : value
}

/**
 * Reads the confirmed request status from a 2xx body. The backend returns
 * `{ success, data: { status, scheduledDeletionAt, ... } }`; a top-level
 * `status` is tolerated for the create path ("existing API conventions").
 * Unknown / missing status => null (NOT confirmed).
 */
export function parseConfirmedDeletion(
  body: unknown
): { status: ConfirmedDeletionStatus; scheduledDeletionAt: string | null } | null {
  const root = asRecord(body)
  if (!root) return null
  const data = asRecord(root.data)
  const source = data && "status" in data ? data : root
  const status = source.status
  if (typeof status !== "string" || !CONFIRMED_STATUSES.has(status)) return null
  return {
    status: status as ConfirmedDeletionStatus,
    scheduledDeletionAt: validIsoOrNull(source.scheduledDeletionAt),
  }
}

export type DeletionFetcher = (
  url: string,
  init: RequestInit
) => Promise<Pick<Response, "ok" | "status" | "json">>

/**
 * Submit the deletion request. Never throws. Never sends a body/userId.
 */
export async function submitDeletionRequest(input: {
  apiBase?: string | null
  fetcher: DeletionFetcher
}): Promise<DeletionRequestOutcome> {
  let res: Pick<Response, "ok" | "status" | "json">
  try {
    res = await input.fetcher(deletionRequestUrl(input.apiBase), {
      method: "POST",
    })
  } catch {
    return { kind: "network_error" }
  }

  if (res.status === 401) return { kind: "reauth_required" }

  if (!res.ok) return { kind: "unavailable", httpStatus: res.status }

  let body: unknown = null
  try {
    body = await res.json()
  } catch {
    return { kind: "unconfirmed" }
  }

  const confirmed = parseConfirmedDeletion(body)
  if (!confirmed) return { kind: "unconfirmed" }
  return { kind: "confirmed", ...confirmed }
}

/**
 * Bilingual (Thai + English) labels for the deletion entry points. English is shown
 * together with Thai; there is no language switch (no i18n framework).
 */
export const DELETION_LABELS = {
  menuTitle: "ลบบัญชี / Delete account",
  menuSubtitle: "ขอลบบัญชีและข้อมูลส่วนบุคคลของคุณ / Request deletion of your account and personal data",
  requestButton: "ขอลบบัญชีของฉัน / Request Account Deletion",
  submitting: "กำลังส่งคำขอ... / Submitting request...",
  confirmTitle: "ยืนยันการขอลบบัญชี / Confirm account deletion request",
  confirmButton: "ยืนยันขอลบบัญชี / Confirm request",
  cancelButton: "ยกเลิก / Cancel",
  confirmDescriptionEn:
    "Your account will be suspended immediately and our staff will delete your data within 30 days. You will not be able to sign in or use rewards in the meantime. Once data deletion starts it cannot be undone.",
  toLogin: "ไปหน้าเข้าสู่ระบบ / Go to Login",
} as const

/** Exact approved English success sentence (Apple review). */
export const DELETION_SUCCESS_EN =
  "Your request was received. Your account will be deleted within 30 days."

/** Thai + English UI copy (Design Final §7.2 approved success copy for PENDING). */
export const DELETION_COPY = {
  successTitle: "ส่งคำขอลบบัญชีเรียบร้อยแล้ว / Account deletion request submitted",
  successPending:
    "บัญชีของคุณถูกระงับการใช้งานแล้ว และจะเข้าสู่กระบวนการลบข้อมูลภายใน 30 วันปฏิทิน",
  successPendingEn: DELETION_SUCCESS_EN,
  successPendingDetailEn:
    "Your account is now suspended and you have been signed out. Staff will complete the deletion manually. To cancel, contact staff before data deletion begins.",
  successPendingDetail:
    "ระหว่างนี้คุณจะไม่สามารถเข้าสู่ระบบหรือใช้สิทธิประโยชน์ต่าง ๆ ได้ หากต้องการยกเลิกคำขอ กรุณาติดต่อเจ้าหน้าที่ก่อนเริ่มกระบวนการลบข้อมูลที่ไม่สามารถย้อนกลับได้",
  successProcessing:
    "กระบวนการลบบัญชีของคุณเริ่มดำเนินการแล้ว บัญชีไม่สามารถเข้าใช้งานได้ และไม่สามารถกู้คืนบัญชีด้วยตนเองได้",
  successProcessingEn:
    "Your deletion request is being processed. The account can no longer be used and cannot be restored by yourself.",
  successFailed:
    "มีคำขอลบบัญชีของคุณอยู่แล้ว และต้องให้เจ้าหน้าที่ตรวจสอบดำเนินการต่อ คุณไม่สามารถส่งคำขอซ้ำหรือกู้คืนบัญชีด้วยตนเองได้ หากมีข้อสงสัยกรุณาติดต่อเจ้าหน้าที่",
  successFailedEn:
    "A deletion request already exists for your account and needs staff review. You cannot submit it again or restore the account yourself. Please contact staff if you have questions.",
  thanks: "ขอบคุณที่เคยเป็นส่วนหนึ่งของ PaseoLife",
  errorReauth:
    "ไม่สามารถยืนยันตัวตนได้ กรุณาเข้าสู่ระบบใหม่อีกครั้ง แล้วลองขอลบบัญชีอีกครั้ง",
  errorUnavailable:
    "ระบบไม่สามารถรับคำขอลบบัญชีได้ในขณะนี้ คำขอยังไม่ถูกส่ง บัญชีของคุณยังใช้งานได้ตามปกติ กรุณาลองใหม่ภายหลังหรือติดต่อเจ้าหน้าที่",
  errorNetwork:
    "ไม่สามารถเชื่อมต่อเครือข่ายได้ คำขอยังไม่ถูกยืนยัน กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองอีกครั้ง",
  errorUnconfirmed:
    "ยังไม่สามารถยืนยันผลคำขอได้ กรุณาลองอีกครั้ง การลองซ้ำจะไม่ทำให้เกิดคำขอซ้ำ",
  errorReauthEn: "We could not verify your identity. Please sign in again and retry the deletion request.",
  errorUnavailableEn:
    "The request could not be submitted right now. Nothing was submitted and your account still works normally. Please try again later or contact staff.",
  errorNetworkEn:
    "Network error. The request was not confirmed. Please check your connection and try again.",
  errorUnconfirmedEn:
    "We could not confirm the result of the request. Please try again; retrying will not create a duplicate request.",
} as const

export function confirmedMessage(status: ConfirmedDeletionStatus): string {
  switch (status) {
    case "PENDING":
      return DELETION_COPY.successPending
    case "PROCESSING":
      return DELETION_COPY.successProcessing
    case "FAILED":
      return DELETION_COPY.successFailed
  }
}

/** English counterpart shown together with `confirmedMessage` (no language switch). */
export function confirmedMessageEn(status: ConfirmedDeletionStatus): string {
  switch (status) {
    case "PENDING":
      return DELETION_COPY.successPendingEn
    case "PROCESSING":
      return DELETION_COPY.successProcessingEn
    case "FAILED":
      return DELETION_COPY.successFailedEn
  }
}

export function failureMessage(
  outcome: Exclude<DeletionRequestOutcome, { kind: "confirmed" }>
): string {
  switch (outcome.kind) {
    case "reauth_required":
      return DELETION_COPY.errorReauth
    case "unavailable":
      return DELETION_COPY.errorUnavailable
    case "network_error":
      return DELETION_COPY.errorNetwork
    case "unconfirmed":
      return DELETION_COPY.errorUnconfirmed
  }
}

/** English counterpart shown together with `failureMessage` (no language switch). */
export function failureMessageEn(
  outcome: Exclude<DeletionRequestOutcome, { kind: "confirmed" }>
): string {
  switch (outcome.kind) {
    case "reauth_required":
      return DELETION_COPY.errorReauthEn
    case "unavailable":
      return DELETION_COPY.errorUnavailableEn
    case "network_error":
      return DELETION_COPY.errorNetworkEn
    case "unconfirmed":
      return DELETION_COPY.errorUnconfirmedEn
  }
}

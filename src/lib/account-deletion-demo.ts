/**
 * UI-ONLY demonstration of the account-deletion confirmation flow
 * (iOS App Review demo video).
 *
 * This module is pure and has no side effects:
 *  - it sends NO network request,
 *  - it deletes or modifies NO account data,
 *  - it creates NO deletion request and holds NO authentication state.
 *
 * It only models the phases of the simulated flow so the UI cannot be
 * confirmed twice or dismissed while "processing".
 *
 * Future backend integration: replace the simulated delay in the component
 * (see DEMO_PROCESSING_MS) with the real request and dispatch "processed" only
 * after the backend confirms. The phase machine can stay as is.
 */

export type DemoPhase = "closed" | "confirm" | "processing" | "success" | "finishing"

export type DemoEvent =
  | "open"
  | "cancel"
  | "close"
  | "confirm"
  | "processed"
  | "acknowledge"

/** Simulated processing time (ms). Short enough for a demo video, long enough to read. */
export const DEMO_PROCESSING_MS = 2200

/**
 * Pure transition function. Events that are not valid for the current phase are
 * ignored (the same phase is returned), which is what prevents duplicate
 * confirmation and accidental dismissal.
 */
export function reduceDemoPhase(phase: DemoPhase, event: DemoEvent): DemoPhase {
  switch (phase) {
    case "closed":
      return event === "open" ? "confirm" : phase
    case "confirm":
      if (event === "cancel" || event === "close") return "closed"
      if (event === "confirm") return "processing"
      return phase
    case "processing":
      return event === "processed" ? "success" : phase
    case "success":
      return event === "acknowledge" ? "finishing" : phase
    case "finishing":
      return phase
  }
}

/** The modal may be dismissed (X, Cancel, Escape, outside click) only before confirming. */
export function canDismissDemo(phase: DemoPhase): boolean {
  return phase === "confirm" || phase === "closed"
}

export function isDemoModalOpen(phase: DemoPhase): boolean {
  return phase !== "closed"
}

/** Thai copy for the demo. Kept in one place so the UI and tests share it. */
export const DEMO_COPY = {
  settingsTitle: "ลบบัญชี",
  settingsDescription:
    "คุณสามารถขอลบบัญชี PaseoLife ได้ที่นี่ เจ้าหน้าที่จะตรวจสอบและดำเนินการตามขั้นตอนที่กำหนด",
  settingsButton: "ลบบัญชี",
  modalTitle: "ยืนยันการลบบัญชี",
  modalDescription: "คุณกำลังดำเนินการขอลบบัญชี PaseoLife โปรดอ่านเงื่อนไขก่อนยืนยัน",
  conditions: [
    "ผู้ใช้ต้องติดต่อเจ้าหน้าที่เพื่อแจ้งความประสงค์ในการลบบัญชี",
    "เจ้าหน้าที่จะตรวจสอบและยืนยันตัวตนก่อนดำเนินการ",
    "เมื่อผ่านการตรวจสอบ เจ้าหน้าที่จะดำเนินการลบบัญชีผ่านระบบจัดการ",
    "การดำเนินการอาจใช้เวลาสูงสุด 30 วันหลังจากคำขอได้รับการตรวจสอบและยืนยัน",
    "เมื่อดำเนินการเสร็จสมบูรณ์แล้ว ผู้ใช้จะไม่สามารถเข้าใช้งานบัญชีเดิมได้",
  ],
  cancel: "ยกเลิก",
  confirm: "ยืนยัน",
  processing: "กำลังดำเนินการ...",
  successTitle: "ดำเนินการสำเร็จ",
  successMessage: "ระบบได้จำลองขั้นตอนการดำเนินการเรียบร้อยแล้ว",
  successButton: "สำเร็จ",
  finishing: "กำลังออกจากระบบ...",
} as const

export type SearchView = "idle" | "typing" | "loading" | "results" | "empty" | "error"
export type SearchCategory = "all" | "shop" | "reward" | "coupon" | "event" | "campaign"

export type EditableLike = {
  tagName?: string
  isContentEditable?: boolean
} | null

export function isEditableTarget(target: EditableLike): boolean {
  if (!target?.tagName) return false
  const tag = target.tagName.toUpperCase()
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true
  return Boolean(target.isContentEditable)
}

export function viewForQuery(query: string, settled: SearchView | null, composing: boolean): SearchView {
  const trimmed = query.trim()
  const length = Array.from(trimmed).length
  if (length === 0) return "idle"
  if (composing || length < 2) return "typing"
  if (settled === "results" || settled === "empty" || settled === "error") return settled
  return "loading"
}

export function shouldApplyResponse(requestId: number, latestId: number): boolean {
  return requestId === latestId
}

export function syncDesktopPanel(input: {
  open: boolean
  desktop: boolean
  place: () => void
  subscribe: (onChange: () => void) => () => void
}): () => void {
  if (!input.open || !input.desktop) return () => {}
  input.place()
  return input.subscribe(input.place)
}

export function desktopPanelBox(
  anchor: { top: number; right: number; bottom: number; left: number },
  viewportWidth: number
) {
  const width = Math.min(680, Math.max(0, viewportWidth - 32))
  let left = anchor.right - width
  if (left < 16) left = 16
  const maxLeft = Math.max(16, viewportWidth - 16 - width)
  if (left > maxLeft) left = maxLeft
  return { top: anchor.bottom + 8, left, width }
}

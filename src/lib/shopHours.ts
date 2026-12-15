export type ShopHourRow = {
  dayOfWeek: number
  openTime?: string | null
  closeTime?: string | null
  isClosed?: boolean
}

export type ShopHourLine = {
  dayOfWeek: number
  label: string
  time: string
}

const DAY_LABELS = [
  "วันอาทิตย์",
  "วันจันทร์",
  "วันอังคาร",
  "วันพุธ",
  "วันพฤหัสบดี",
  "วันศุกร์",
  "วันเสาร์",
]

export function groupShopHours(hours: ShopHourRow[] | null | undefined): ShopHourLine[] {
  if (!hours?.length) return []

  const byDay = new Map<number, ShopHourRow[]>()
  for (const hour of hours) {
    if (!Number.isInteger(hour.dayOfWeek) || hour.dayOfWeek < 0 || hour.dayOfWeek > 6) continue
    const rows = byDay.get(hour.dayOfWeek) ?? []
    rows.push(hour)
    byDay.set(hour.dayOfWeek, rows)
  }

  const lines: ShopHourLine[] = []
  for (const day of [...byDay.keys()].sort((a, b) => a - b)) {
    const rows = byDay.get(day) ?? []
    const ranges = rows
      .filter((row) => !row.isClosed && row.openTime && row.closeTime)
      .map((row) => `${row.openTime}–${row.closeTime}`)

    if (ranges.length > 0) {
      lines.push({ dayOfWeek: day, label: DAY_LABELS[day], time: ranges.join(", ") })
      continue
    }

    if (rows.some((row) => row.isClosed)) {
      lines.push({ dayOfWeek: day, label: DAY_LABELS[day], time: "ปิด" })
    }
  }

  return lines
}

function parseTimeToMinutes(time: string): number {
  const [hours, minutes] = time.split(":").map((part) => parseInt(part, 10))
  return hours * 60 + minutes
}

/** Handles same-day hours and overnight ranges (e.g. 10:00–02:00). */
function isOpenNow(timeNow: number, open: number, close: number): boolean {
  if (close > open) {
    return timeNow >= open && timeNow < close
  }
  return timeNow >= open || timeNow < close
}

export function getShopStatus(hours: ShopHourRow[] | null | undefined) {
  if (!hours || hours.length === 0) {
    return null
  }

  const now = new Date()
  const day = now.getDay()
  const timeNow = now.getHours() * 60 + now.getMinutes()

  const todays = hours.filter((hour) => hour.dayOfWeek === day)
  if (todays.length === 0) {
    return null
  }

  for (const current of todays) {
    if (!current.isClosed && current.openTime && current.closeTime) {
      const open = parseTimeToMinutes(current.openTime)
      const close = parseTimeToMinutes(current.closeTime)

      if (isOpenNow(timeNow, open, close)) {
        return {
          open: true,
          closeTime: current.closeTime,
        }
      }
    }
  }

  // Early morning may still be within yesterday's overnight window
  const prevDay = (day + 6) % 7
  for (const previous of hours.filter((hour) => hour.dayOfWeek === prevDay)) {
    if (previous.isClosed || !previous.openTime || !previous.closeTime) continue
    const prevOpen = parseTimeToMinutes(previous.openTime)
    const prevClose = parseTimeToMinutes(previous.closeTime)

    if (prevClose <= prevOpen && isOpenNow(timeNow, prevOpen, prevClose)) {
      return {
        open: true,
        closeTime: previous.closeTime,
      }
    }
  }

  if (todays.every((hour) => hour.isClosed)) {
    return {
      open: false,
    }
  }

  const nextOpen = todays.find((hour) => !hour.isClosed && hour.openTime)
  return {
    open: false,
    ...(nextOpen?.openTime ? { openTime: nextOpen.openTime } : {}),
  }
}
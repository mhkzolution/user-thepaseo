/**
 * ค่าจาก API เป็น ISO ของ instant จริง (ลงท้าย Z หรือมี offset)
 * ค่า datetime-local ที่ไม่มี timezone ตีความเป็นเวลาไทย
 */
export function dateFromBangkokWallClock(input: string): Date {
  const s = String(input).trim();
  if (!s) return new Date(NaN);

  if (/[zZ]$/.test(s) || /[+-]\d{2}:?\d{2}$/.test(s)) {
    return new Date(s);
  }

  const m = s.match(
    /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?$/
  );
  if (!m) return new Date(s);

  const y = +m[1];
  const mo = +m[2];
  const d = +m[3];
  const h = +m[4];
  const min = +m[5];
  const sec = m[6] ? +m[6] : 0;
  return new Date(Date.UTC(y, mo - 1, d, h - 7, min, sec));
}

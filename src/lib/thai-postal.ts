import provincesData from "@/data/thai/provinces.json"
import type { Province } from "@/types/thai-address"

export type PostalMatch = {
  province: string
  district: string
  subDistrict: string
  postalCode: string
}

const provinces = provincesData as Province[]

let byZip: Map<string, PostalMatch[]> | null = null

function index(): Map<string, PostalMatch[]> {
  if (byZip) return byZip
  const map = new Map<string, PostalMatch[]>()
  for (const province of provinces) {
    for (const district of province.districts) {
      for (const sub of district.sub_districts) {
        const postalCode = String(sub.zip_code)
        const row: PostalMatch = {
          province: province.name_th,
          district: district.name_th,
          subDistrict: sub.name_th,
          postalCode,
        }
        const list = map.get(postalCode)
        if (list) list.push(row)
        else map.set(postalCode, [row])
      }
    }
  }
  byZip = map
  return map
}

export function lookupPostalCode(postalCode: string): PostalMatch[] {
  const zip = postalCode.trim()
  if (!/^\d{5}$/.test(zip)) return []
  return index().get(zip) ?? []
}

/** ตัวอย่างพื้นที่ของรหัสที่กำลังพิมพ์ รหัสไม่ครบ 5 หลักให้ตัวอย่างละรหัส */
export function suggestPostalCodes(query: string, limit = 12): PostalMatch[] {
  const zip = query.replace(/\D/g, "")
  if (zip.length < 2) return []
  if (zip.length === 5) return lookupPostalCode(zip).slice(0, 30)
  const out: PostalMatch[] = []
  for (const [code, rows] of index()) {
    if (!code.startsWith(zip) || !rows[0]) continue
    out.push(rows[0])
    if (out.length >= limit) break
  }
  return out
}

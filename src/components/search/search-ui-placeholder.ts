export type SearchPreviewCard = {
  id: string
  title: string
  subtitle: string
  imageUrl: string | null
  href: string
}

export type SearchPreviewGroup = {
  total: number
  items: SearchPreviewCard[]
}

/**
 * ข้อมูลสำหรับตรวจหน้าตาใน Phase 4A เท่านั้น
 * Phase 4B ต้องแทนที่ด้วยผลจาก API และไม่เรียกไฟล์นี้
 */
export function placeholderOutcome(query: string): "results" | "empty" | "error" {
  const text = query.trim().toLowerCase()
  if (text.includes("ผิดพลาด") || text === "error") return "error"
  if (text.includes("ไม่พบ") || text === "empty") return "empty"
  return "results"
}

export const previewGroups: Record<"shops" | "rewards" | "coupons" | "events" | "campaigns", SearchPreviewGroup> = {
  shops: {
    total: 5,
    items: [
      { id: "shop-1", title: "ร้านตัวอย่าง เดอะ พาซิโอ", subtitle: "อาหารและเครื่องดื่ม · กาญจนาภิเษก", imageUrl: null, href: "/directory" },
      { id: "shop-2", title: "คาเฟ่ตัวอย่างสำหรับตรวจการ์ดสองบรรทัด", subtitle: "เครื่องดื่ม", imageUrl: null, href: "/directory" },
      { id: "shop-3", title: "ร้านขนมตัวอย่าง", subtitle: "ของหวาน · ลาดกระบัง", imageUrl: null, href: "/directory" },
      { id: "shop-4", title: "ซูเปอร์มาร์เก็ตตัวอย่าง", subtitle: "ของใช้", imageUrl: null, href: "/directory" },
    ],
  },
  rewards: {
    total: 1,
    items: [{ id: "reward-1", title: "ของรางวัลตัวอย่าง", subtitle: "500 พอยท์", imageUrl: null, href: "/reward" }],
  },
  coupons: {
    total: 1,
    items: [{ id: "coupon-1", title: "คูปองตัวอย่าง", subtitle: "ส่วนลดสำหรับตรวจหน้าตา", imageUrl: null, href: "/coupon" }],
  },
  events: {
    total: 1,
    items: [{ id: "event-1", title: "กิจกรรมตัวอย่าง", subtitle: "9 ต.ค. 2568 – 12 ก.พ. 2569 · สิ้นสุดแล้ว", imageUrl: null, href: "/event" }],
  },
  campaigns: {
    total: 1,
    items: [{ id: "campaign-1", title: "แคมเปญตัวอย่าง", subtitle: "8 ต.ค. 2568 – 30 ต.ค. 2568 · สิ้นสุดแล้ว", imageUrl: null, href: "/campaign" }],
  },
}

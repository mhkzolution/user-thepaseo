export type BranchRef = {
  id: string
  name: string
  imageUrl?: string | null
  latitude?: number | null
  longitude?: number | null
  isActive?: boolean
}

export function isTestBranch(name?: string | null) {
  return Boolean(name && name.includes("บางนา"))
}

export function realBranches(branches: BranchRef[]) {
  return branches.filter((branch) => branch.id !== "all" && !isTestBranch(branch.name))
}

export type BranchBadgeItem = {
  id: string
  label: string
  href: string
}

function coversEveryBranch(assigned: BranchRef[], allBranches: BranchRef[]) {
  const catalog = realBranches(allBranches)
  return (
    catalog.length > 0 &&
    catalog.every((branch) => assigned.some((item) => item.id === branch.id))
  )
}

/** ครบทุกสาขาจริง (ไม่นับบางนา) ให้ขึ้นว่า ทุกสาขา */
export function branchBadgeLabel(
  itemBranches: BranchRef[] | undefined | null,
  allBranches: BranchRef[]
) {
  const assigned = realBranches(itemBranches ?? [])
  if (assigned.length === 0) return null
  if (coversEveryBranch(assigned, allBranches)) return "ทุกสาขา"
  return assigned.map((branch) => branch.name).join(", ")
}

/** แต่ละสาขากดไป /privilege พร้อมตัวกรองสาขานั้น ครบทุกสาขาไปโหมดทั้งหมด */
export function branchBadgeItems(
  itemBranches: BranchRef[] | undefined | null,
  allBranches: BranchRef[]
): BranchBadgeItem[] {
  const assigned = realBranches(itemBranches ?? [])
  if (assigned.length === 0) return []
  if (coversEveryBranch(assigned, allBranches)) {
    return [{ id: "all", label: "ทุกสาขา", href: "/privilege" }]
  }
  return assigned.map((branch) => ({
    id: branch.id,
    label: branch.name,
    href: `/privilege?branchId=${encodeURIComponent(branch.id)}`,
  }))
}

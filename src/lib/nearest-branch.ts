export type BranchPoint = {
  id: string
  name: string
  imageUrl?: string | null
  latitude?: number | null
  longitude?: number | null
  isActive?: boolean
}

function toRad(deg: number) {
  return (deg * Math.PI) / 180
}

export function distanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
) {
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

export function nearestBranch(
  lat: number,
  lng: number,
  branches: BranchPoint[]
): { id: string; name: string; km: number } | null {
  let best: { id: string; name: string; km: number } | null = null
  for (const branch of branches) {
    if (branch.isActive === false) continue
    if (branch.latitude == null || branch.longitude == null) continue
    if (!Number.isFinite(branch.latitude) || !Number.isFinite(branch.longitude)) {
      continue
    }
    const km = distanceKm(lat, lng, branch.latitude, branch.longitude)
    if (!best || km < best.km) {
      best = { id: branch.id, name: branch.name, km }
    }
  }
  return best
}

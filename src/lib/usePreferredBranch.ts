"use client"

import { useEffect, useState } from "react"
import { isTestBranch, type BranchRef } from "@/lib/branch-badge"
import { nearestBranch } from "@/lib/nearest-branch"

const DEFAULT_BRANCH_NAME = "กาญจนาภิเษก"

let cachedLocation: { lat: number; lng: number } | null | undefined
let locationRequest: Promise<{ lat: number; lng: number } | null> | null = null

function readLocation() {
  if (cachedLocation !== undefined) return Promise.resolve(cachedLocation)
  if (!locationRequest) {
    locationRequest = new Promise((resolve) => {
      if (typeof navigator === "undefined" || !navigator.geolocation) {
        cachedLocation = null
        resolve(null)
        return
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          cachedLocation = {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          }
          resolve(cachedLocation)
        },
        () => {
          cachedLocation = null
          resolve(null)
        },
        { enableHighAccuracy: false, timeout: 5000, maximumAge: 300000 }
      )
    })
  }
  return locationRequest
}

export function defaultBranchId(branches: BranchRef[]) {
  const real = branches.filter(
    (branch) => branch.id !== "all" && !isTestBranch(branch.name)
  )
  return (
    real.find((branch) => branch.name.includes(DEFAULT_BRANCH_NAME))?.id ??
    real[0]?.id ??
    null
  )
}

export function usePreferredBranchId(branches: BranchRef[]) {
  const [id, setId] = useState<string | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const usable = branches.filter(
      (branch) => branch.id !== "all" && !isTestBranch(branch.name)
    )
    if (usable.length === 0) return
    let cancelled = false
    readLocation().then((coords) => {
      if (cancelled) return
      const nearest = coords
        ? nearestBranch(coords.lat, coords.lng, usable)?.id
        : null
      setId(nearest || defaultBranchId(usable))
      setReady(true)
    })
    return () => {
      cancelled = true
    }
  }, [branches])

  return { id, ready }
}

/** ค่าเริ่มต้นของฟิลเตอร์: สาขาใกล้สุด หรือกาญจนาภิเษก แล้วให้ผู้ใช้เปลี่ยนเองได้ */
export function useBranchFilterState(branches: BranchRef[]) {
  const preferred = usePreferredBranchId(branches)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [touched, setTouched] = useState(false)

  useEffect(() => {
    if (touched || !preferred.ready || !preferred.id) return
    setSelectedId(preferred.id)
  }, [touched, preferred.ready, preferred.id])

  return {
    selectedId,
    ready: preferred.ready || touched,
    onChange: (id: string | null) => {
      setTouched(true)
      setSelectedId(id)
    },
  }
}

"use client"

import { useEffect, useState } from "react"
import { fetchWithAuth } from "@/lib/fetchWithAuth"
import { isTestBranch, type BranchRef } from "@/lib/branch-badge"

let pending: Promise<BranchRef[]> | null = null

function loadMemberBranches(apiUrl: string) {
  if (!pending) {
    pending = fetchWithAuth(`${apiUrl}/shop/branch`)
      .then(async (res) => {
        if (!res.ok) throw new Error("Failed to fetch branches")
        const data = await res.json()
        const list = Array.isArray(data) ? data : []
        return list.filter(
          (branch: BranchRef) => branch?.id && !isTestBranch(branch.name)
        )
      })
      .catch(() => {
        pending = null
        return [] as BranchRef[]
      })
  }
  return pending
}

export function useMemberBranches() {
  const API_URL = process.env.NEXT_PUBLIC_API_URL!
  const [branches, setBranches] = useState<BranchRef[]>([])

  useEffect(() => {
    let cancelled = false
    loadMemberBranches(API_URL).then((list) => {
      if (!cancelled) setBranches(list)
    })
    return () => {
      cancelled = true
    }
  }, [API_URL])

  return branches
}

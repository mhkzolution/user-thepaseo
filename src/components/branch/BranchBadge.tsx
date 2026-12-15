"use client"

import { useRouter } from "next/navigation"
import { CiLocationOn } from "react-icons/ci"
import { branchBadgeItems, branchBadgeLabel, type BranchRef } from "@/lib/branch-badge"

export default function BranchBadge({
  branches,
  allBranches,
}: {
  branches?: BranchRef[] | null
  allBranches: BranchRef[]
}) {
  const router = useRouter()
  const items = branchBadgeItems(branches, allBranches)
  if (items.length === 0) return null

  return (
    <span className="absolute left-2 top-2 z-10 flex max-w-[calc(100%-1rem)] flex-wrap gap-1">
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          onMouseDown={(event) => event.stopPropagation()}
          onClick={(event) => {
            event.preventDefault()
            event.stopPropagation()
            router.push(item.href)
          }}
          className="max-w-full truncate rounded-md bg-paseo px-2 py-1 text-xs font-semibold leading-tight text-white shadow-sm"
        >
          {item.label}
        </button>
      ))}
    </span>
  )
}

export function branchSummary(
  branches: BranchRef[] | undefined | null,
  allBranches: BranchRef[]
) {
  return branchBadgeLabel(branches, allBranches)
}

export function BranchLine({
  branches,
  allBranches,
}: {
  branches?: BranchRef[] | null
  allBranches: BranchRef[]
}) {
  const label = branchBadgeLabel(branches, allBranches)
  if (!label) return null

  return (
    <div className="flex flex-row items-start gap-2 min-w-0">
      <CiLocationOn size={24} className="shrink-0" />
      <p className="text-sm text-black min-w-0 break-words [overflow-wrap:anywhere]">
        สาขา : {label}
      </p>
    </div>
  )
}

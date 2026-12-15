"use client"

import Image from "next/image"
import type { BranchRef } from "@/lib/branch-badge"

function branchImage(branch: BranchRef) {
  if (branch.id === "all") return "/icon/icon-all.png"
  const src = branch.imageUrl?.trim()
  if (!src) return "/main/no-image.png"
  if (src.startsWith("/") || src.startsWith("http")) return src
  return "/main/no-image.png"
}

export default function BranchFilter({
  branches,
  selectedId,
  onChange,
  includeAll = true,
  selectionReady = true,
}: {
  branches: BranchRef[]
  selectedId: string | null
  onChange: (id: string | null) => void
  includeAll?: boolean
  selectionReady?: boolean
}) {
  const items = includeAll
    ? [...branches.filter((branch) => branch.id !== "all"), { id: "all", name: "ทั้งหมด" }]
    : branches.filter((branch) => branch.id !== "all")

  const moveFocus = (current: HTMLButtonElement, direction: 1 | -1) => {
    const tabs = Array.from(
      current.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]') ?? []
    )
    const index = tabs.indexOf(current)
    if (index < 0) return
    const next = tabs[(index + direction + tabs.length) % tabs.length]
    next?.focus()
  }

  return (
    <div
      className="mx-auto mb-4 flex w-max max-w-full justify-center gap-2 overflow-x-auto px-1 pb-1 md:gap-3"
      role="tablist"
    >
      {items.map((branch) => {
        const selected =
          selectedId === branch.id ||
          (selectionReady && selectedId === null && branch.id === "all")
        return (
          <button
            key={branch.id}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(branch.id === "all" ? null : branch.id)}
            onKeyDown={(event) => {
              if (event.key === "ArrowRight") {
                event.preventDefault()
                moveFocus(event.currentTarget, 1)
              } else if (event.key === "ArrowLeft") {
                event.preventDefault()
                moveFocus(event.currentTarget, -1)
              }
            }}
            data-selected={selected}
            className="paseo-choice paseo-choice-press flex h-[7.25rem] w-[4.75rem] shrink-0 flex-col items-center justify-start gap-2 rounded-2xl px-1.5 py-2 md:h-32 md:w-24 md:px-2 md:py-3"
          >
            <span className="flex h-12 w-12 items-center justify-center md:h-14 md:w-14">
              <Image
                src={branchImage(branch)}
                alt={branch.name}
                width={56}
                height={56}
                className={`h-full w-full ${
                  branch.id === "all" ? "object-contain" : "object-cover rounded-lg"
                }`}
                unoptimized
              />
            </span>
            <span className="line-clamp-2 min-h-8 text-center text-xs font-semibold leading-tight text-gray-900 md:text-sm">
              {branch.name}
            </span>
          </button>
        )
      })}
    </div>
  )
}

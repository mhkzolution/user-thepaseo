"use client"

import Image from "next/image"
import BranchBadge from "@/components/branch/BranchBadge"
import type { BranchRef } from "@/lib/branch-badge"

/** Catalog detail artwork is square (1000×1000 / 1200×1200 samples). */
export const DETAIL_HERO_ASPECT = "1 / 1"

const FALLBACK_SRC = "/main/no-image.png"

type DetailHeroImageProps = {
  src?: string | null
  alt: string
  branches?: BranchRef[]
  allBranches?: BranchRef[]
  className?: string
  /** Soft corners when hero sits inside the desktop white card */
  rounded?: boolean
}

export default function DetailHeroImage({
  src,
  alt,
  branches,
  allBranches,
  className = "",
  rounded = true,
}: DetailHeroImageProps) {
  const imageSrc = src && src.trim() ? src : FALLBACK_SRC

  return (
    <div
      className={`relative w-full overflow-hidden bg-gray-100 ${
        rounded ? "rounded-xl" : ""
      } ${className}`}
      style={{ aspectRatio: DETAIL_HERO_ASPECT }}
    >
      {branches && allBranches ? (
        <BranchBadge branches={branches} allBranches={allBranches} />
      ) : null}
      <Image
        src={imageSrc}
        alt={alt}
        fill
        sizes="(max-width: 768px) 100vw, 672px"
        className="object-cover"
        unoptimized
        priority
        placeholder="blur"
        blurDataURL="/blur-placeholder.jpg"
      />
    </div>
  )
}

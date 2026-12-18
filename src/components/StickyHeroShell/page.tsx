"use client"

import type { ReactNode } from "react"

/**
 * HeaderMobile: pt-2 + 48px logo + pb-2 = 64px (4rem / top-16).
 * Sticky hero must use the same offset so it sits under the fixed header on mobile.
 */
export const MOBILE_HEADER_HEIGHT_CLASS = "h-16"
export const MOBILE_STICKY_TOP_CLASS = "top-16"

type StickyHeroShellProps = {
  /** Fixed top chrome (e.g. HeaderMobile) */
  header: ReactNode
  /** Sticky on mobile, static on desktop */
  hero: ReactNode
  /** Opaque layer that scrolls over the hero */
  children: ReactNode
  /** Extra classes on the outer page wrapper */
  className?: string
  /** Extra classes on the content layer (padding, etc.) */
  contentClassName?: string
  /** Extra classes on the sticky hero wrapper */
  heroClassName?: string
  /** Content layer background — default white; Directory uses gray-100 */
  contentBackgroundClass?: string
}

/**
 * Document-scroll layered shell: sticky hero (mobile) + opaque content that
 * scrolls up and covers the hero. Avoid overflow/transform on ancestors.
 */
export default function StickyHeroShell({
  header,
  hero,
  children,
  className = "",
  contentClassName = "",
  heroClassName = "",
  contentBackgroundClass = "bg-white",
}: StickyHeroShellProps) {
  return (
    <div
      className={`relative max-w-2xl mx-auto p-0 mb-20 md:mt-10 md:mb-4 mb-4 rounded-xl ${className}`}
    >
      {header}

      {/* Clears fixed mobile header in normal flow (scrolls away). */}
      <div className={`md:hidden ${MOBILE_HEADER_HEIGHT_CLASS}`} aria-hidden />

      <div
        className={`z-0 sticky ${MOBILE_STICKY_TOP_CLASS} md:static md:top-auto ${heroClassName}`}
      >
        {hero}
      </div>

      <div
        className={`relative z-10 w-full rounded-t-3xl shadow-sm ${contentBackgroundClass} ${contentClassName}`}
      >
        {children}
      </div>
    </div>
  )
}

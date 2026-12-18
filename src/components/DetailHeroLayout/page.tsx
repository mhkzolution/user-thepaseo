"use client"

import type { ReactNode } from "react"
import HeaderMobile from "@/components/HeaderMobile/page"
import StickyHeroShell from "@/components/StickyHeroShell/page"

type DetailHeroLayoutProps = {
  /** Sticky hero on mobile (image outside white content) */
  hero: ReactNode
  /** Page body that scrolls over the hero on mobile */
  children: ReactNode
  /** Fixed bottom CTA — kept outside the white layer */
  footer?: ReactNode
  /** Extra classes on white content */
  contentClassName?: string
  /** Extra classes on sticky hero wrapper */
  heroClassName?: string
  /** When true, content gets pb-safe-clear-action for fixed footer clearance */
  clearFixedFooter?: boolean
}

/**
 * Mobile: sticky hero + overlapping white content (StickyHeroShell).
 * Desktop layout is owned by the page (render original card separately).
 */
export default function DetailHeroLayout({
  hero,
  children,
  footer,
  contentClassName = "",
  heroClassName = "",
  clearFixedFooter = false,
}: DetailHeroLayoutProps) {
  return (
    <div className="relative">
      <StickyHeroShell
        header={<HeaderMobile />}
        hero={hero}
        heroClassName={heroClassName}
        contentClassName={`page-enter flex flex-col md:gap-6 gap-4 ${
          clearFixedFooter ? "pb-safe-clear-action" : "pb-safe-page"
        } ${contentClassName}`}
      >
        {children}
      </StickyHeroShell>
      {footer}
    </div>
  )
}

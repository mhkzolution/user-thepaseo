// app/layout-client.tsx
'use client'

import Navbar from '../components/navbar/page'
import { Providers } from './providers'
import { usePathname, useRouter } from 'next/navigation'
import DeepLinkHandler from "@/components/DeepLinkHandler"
import CapacitorNativeChrome from "@/components/CapacitorNativeChrome"
import ShopReturnScroll from "@/components/ShopReturnScroll/page"
import { useContext, useEffect } from 'react'
import { AuthContext } from '@/contexts/AuthContext'
import { SearchProvider } from '@/components/search/search-context'

const PUBLIC_LEGAL_PATHS = [
  "/privacy",
  "/terms",
  "/terms-of-service",
  "/business-information",
  "/delete-account",
]

function RequirePhoneGuard({ pathname }: { pathname: string }) {
  const router = useRouter()
  const { user, loading } = useContext(AuthContext)

  useEffect(() => {
    if (loading || !user) return
    if (PUBLIC_LEGAL_PATHS.includes(pathname)) return

    const phone = typeof user.phone === "string" ? user.phone.trim() : ""

    if (!phone) {
      const onCompleteProfile =
        pathname === "/complete-profile" || pathname.startsWith("/complete-profile/")
      if (!onCompleteProfile) {
        router.replace("/complete-profile")
      }
    }
  }, [loading, user, pathname, router])

  return null
}

export default function LayoutClient({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()


  return (
    <Providers>
      <SearchProvider>
        <CapacitorNativeChrome />
        <RequirePhoneGuard pathname={pathname} />
        <DeepLinkHandler />
        <ShopReturnScroll />
        <Navbar />
        <main className="min-h-screen">{children}</main>
      </SearchProvider>
    </Providers>
  )
}

"use client"

import BannerCarousel, { useBannerSlides } from "@/components/banner/BannerCarousel"

export default function BannerLoginPage() {
  const { banners, loading } = useBannerSlides("banner/bannerlogin")
  return <BannerCarousel banners={banners} loading={loading} />
}

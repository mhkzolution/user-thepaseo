"use client"

import BannerCarousel, { useBannerSlides } from "@/components/banner/BannerCarousel"

export default function BannerHomePage() {
  const { banners, loading } = useBannerSlides("banner/bannerhome")
  return <BannerCarousel banners={banners} loading={loading} />
}

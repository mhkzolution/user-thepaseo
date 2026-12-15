"use client"

import BannerCarousel, { useBannerSlides } from "@/components/banner/BannerCarousel"

export default function BannerPointPage() {
  const { banners, loading } = useBannerSlides("banner/bannerpoint")
  return <BannerCarousel banners={banners} loading={loading} />
}

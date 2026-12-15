"use client"

import BannerCarousel, { useBannerSlides } from "@/components/banner/BannerCarousel"

export default function BannerRegisterPage() {
  const { banners, loading } = useBannerSlides("banner/bannerregister")
  return <BannerCarousel banners={banners} loading={loading} />
}

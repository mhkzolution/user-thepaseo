"use client"

import BannerCarousel, { useBannerSlides } from "@/components/banner/BannerCarousel"

export default function BannerUploadPage() {
  const { banners, loading } = useBannerSlides("banner/bannerupload")
  return <BannerCarousel banners={banners} loading={loading} />
}

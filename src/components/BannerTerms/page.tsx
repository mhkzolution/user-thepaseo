"use client"

import BannerCarousel, { useBannerSlides } from "@/components/banner/BannerCarousel"

export default function BannerTermsPage() {
  const { banners, loading } = useBannerSlides("banner/bannerterms")
  return <BannerCarousel banners={banners} loading={loading} />
}

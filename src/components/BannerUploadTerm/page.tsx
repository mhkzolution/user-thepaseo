"use client"

import BannerCarousel, {
  BANNER_SQUARE_ASPECT,
  useBannerSlides,
} from "@/components/banner/BannerCarousel"

export default function BannerUploadTermPage() {
  const { banners, loading } = useBannerSlides("banner/banneruploadterm")
  return (
    <BannerCarousel
      banners={banners}
      loading={loading}
      aspectRatio={BANNER_SQUARE_ASPECT}
    />
  )
}

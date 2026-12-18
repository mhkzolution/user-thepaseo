"use client"

import BannerCarousel, {
  BANNER_SQUARE_ASPECT,
  useBannerSlides,
} from "@/components/banner/BannerCarousel"

export default function BannerLoginPage() {
  const { banners, loading } = useBannerSlides("banner/bannerlogin")
  return (
    <BannerCarousel
      banners={banners}
      loading={loading}
      aspectRatio={BANNER_SQUARE_ASPECT}
    />
  )
}

"use client"

import { useEffect, useRef, useState } from "react"
import useEmblaCarousel from "embla-carousel-react"
import Autoplay from "embla-carousel-autoplay"
import Image from "next/image"
import Link from "next/link"
import { Skeleton } from "@/components/ui/skeleton"

export type BannerSlide = {
  id: string
  title: string
  linkUrl: string
  imageUrl: string
  isActive?: boolean
  startDate?: string | null
  endDate?: string | null
  order?: number
}

export function useBannerSlides(path: string) {
  const [banners, setBanners] = useState<BannerSlide[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      try {
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/${path}`)
        if (!res.ok) throw new Error("Failed to fetch banners")
        const data = await res.json()
        const now = new Date()
        const active = (Array.isArray(data) ? data : [])
          .filter((banner: BannerSlide) => {
            const endDate = banner.endDate ? new Date(banner.endDate) : null
            return banner.isActive && (!endDate || endDate >= now)
          })
          .sort((a: BannerSlide, b: BannerSlide) => (a.order ?? 0) - (b.order ?? 0))
        if (!cancelled) setBanners(active)
      } catch (error) {
        console.error("Error fetching banners:", error)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [path])

  return { banners, loading }
}

export default function BannerCarousel({
  banners,
  loading,
}: {
  banners: BannerSlide[]
  loading: boolean
}) {
  const autoplay = useRef(
    Autoplay({ delay: 5000, stopOnInteraction: true, stopOnMouseEnter: true })
  )
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [snapCount, setSnapCount] = useState(0)
  const [emblaRef, emblaApi] = useEmblaCarousel(
    {
      loop: banners.length > 1,
      align: "start",
      dragFree: false,
      skipSnaps: false,
      duration: 28,
    },
    [autoplay.current]
  )

  useEffect(() => {
    if (!emblaApi) return
    const sync = () => {
      setSnapCount(emblaApi.scrollSnapList().length)
      setSelectedIndex(emblaApi.selectedScrollSnap())
    }
    sync()
    emblaApi.on("select", sync)
    emblaApi.on("reInit", sync)
    return () => {
      emblaApi.off("select", sync)
      emblaApi.off("reInit", sync)
    }
  }, [emblaApi, banners.length])

  if (loading) {
    return (
      <div className="w-full overflow-hidden rounded-2xl shadow">
        <Skeleton className="w-full rounded-xl" />
      </div>
    )
  }

  if (banners.length === 0) return null

  const multiple = snapCount > 1

  return (
    <div className="relative">
      <div className="embla w-full overflow-hidden rounded-2xl shadow" ref={emblaRef}>
        <div className="embla__container h-full flex">
          {banners.map((banner) => (
            <div className="embla__slide min-w-0 flex-[0_0_100%]" key={banner.id}>
              <Link
                href={banner.linkUrl || "#"}
                className="block w-full"
                draggable={false}
              >
                <Image
                  src={banner.imageUrl}
                  alt={banner.title}
                  width={600}
                  height={600}
                  className="object-contain w-full h-full"
                  unoptimized
                  priority
                  placeholder="blur"
                  blurDataURL="/blur-placeholder.jpg"
                  draggable={false}
                />
              </Link>
            </div>
          ))}
        </div>
      </div>

      {multiple && (
        <>
          <button
            type="button"
            className="paseo-quiet absolute left-2 top-1/2 z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-lg text-gray-800 shadow md:flex"
            aria-label="แบนเนอร์ก่อนหน้า"
            onClick={() => emblaApi?.scrollPrev()}
          >
            ‹
          </button>
          <button
            type="button"
            className="paseo-quiet absolute right-2 top-1/2 z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-lg text-gray-800 shadow md:flex"
            aria-label="แบนเนอร์ถัดไป"
            onClick={() => emblaApi?.scrollNext()}
          >
            ›
          </button>
          <div className="pointer-events-none absolute inset-x-0 bottom-3 z-10 flex items-center justify-center">
            <div className="pointer-events-auto flex items-center justify-center gap-1.5">
              {Array.from({ length: snapCount }).map((_, index) => (
                <button
                  key={index}
                  type="button"
                  aria-label={`หน้า ${index + 1}`}
                  aria-current={index === selectedIndex}
                  onClick={() => emblaApi?.scrollTo(index)}
                  className={`paseo-quiet h-1.5 rounded-full transition-all duration-200 ${
                    index === selectedIndex ? "w-4 bg-white" : "w-1.5 bg-white/55"
                  }`}
                />
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  )
}

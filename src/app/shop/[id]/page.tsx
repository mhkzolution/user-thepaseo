'use client';

import { useContext, useEffect, useRef, useState } from 'react';
import Link from "next/link";
import { useParams } from 'next/navigation';
import useEmblaCarousel from "embla-carousel-react";
import { fetchWithAuth } from "@/lib/fetchWithAuth";
import Image from "next/image";
import HeaderMobile from '@/components/HeaderMobile/page';
import Loading from '@/components/loading';
import CouponList from '@/components/CouponList/page';
import EventList from '@/components/EventList/page';
import RewardList from '@/components/RewardList/page';
import FavoriteButton from "@/components/FavoriteButton/page";
import ShareButton from "@/components/ShareButton/page";
import { AuthContext } from "@/contexts/AuthContext";
import { getShopStatus, groupShopHours, type ShopHourRow } from "@/lib/shopHours"
import { FaPhoneAlt } from "react-icons/fa";
import { LuCalendarDays, LuMapPin, LuStore, LuTag } from "react-icons/lu";

interface Reward {
  id: string;
  name: string;
  imageUrl: string;
  description: string | null;
  pointCost: number | null;
  pointEarn: number | null;
  quantity: number | null;
  maxPerUser: number | null;
  startDate: string;
  endDate: string;
  participantCount: number;
}

interface Coupon {
  id: string;
  name: string;
  description?: string;
  imageUrl?: string;
  expiresAt?: string;
  startDate: string;
  endDate: string;
  pointCost?: number;
  pointEarn?: number;
}

interface Event {
  id: string;
  name: string;
  imageUrl: string;
  description: string | null;
  startDate: string;
  endDate: string;
  registrations: number;
}

interface Shop {
  id: string;
  name: string;
  description: string | null;
  phone: string | null;
  hours: ShopHourRow[];
  logoUrl: string | null;
  imageUrl: string | null;
  zone: {
    id: string;
    name: string;
    imageUrl?: string | null;
  } | null;
  location: string | null;
  category: { id: string; name: string } | null;
  branch: { id: string; name: string } | null;
  rewards: Reward[];
  coupon: Coupon[];
  event: Event[];
}

const actionClass =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[#E5E7EB] bg-white px-3 text-sm font-semibold text-gray-900 transition duration-150 ease-out hover:border-[#A3CF42] hover:bg-[#F7FAF0] active:scale-[0.97] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#86B82F] motion-reduce:transition-none motion-reduce:active:scale-100"

const iconActionClass =
  "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#E5E7EB] bg-white text-2xl transition duration-150 ease-out hover:border-[#A3CF42] hover:bg-[#F7FAF0] active:scale-[0.97] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#86B82F] motion-reduce:transition-none motion-reduce:active:scale-100"

function telHref(phone: string) {
  const cleaned = phone.replace(/[^\d+]/g, "")
  return cleaned ? `tel:${cleaned}` : null
}

function ShopGallery({
  name,
  images,
  fit,
}: {
  name: string
  images: string[]
  fit: "cover" | "contain"
}) {
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [snapCount, setSnapCount] = useState(0)
  const reduceMotion = useRef(
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  )
  const [emblaRef, emblaApi] = useEmblaCarousel({
    loop: images.length > 1,
    align: "start",
    dragFree: false,
    duration: reduceMotion.current ? 0 : 20,
  })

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
  }, [emblaApi, images.length])

  if (images.length === 0) {
    return (
      <div
        className="flex aspect-[4/3] w-full items-center justify-center rounded-2xl border border-[#E5E7EB] bg-gray-50 px-6 text-center lg:rounded-[20px]"
        aria-label="ยังไม่มีรูปร้าน"
      >
        <div>
          <p className="text-sm font-semibold text-gray-700">ยังไม่มีรูปร้าน</p>
          <p className="mt-1 text-xs text-gray-500">ดูรายละเอียดร้านได้ด้านล่าง</p>
        </div>
      </div>
    )
  }

  const multiple = snapCount > 1

  return (
    <div
      className="relative overflow-hidden rounded-2xl lg:rounded-[20px]"
      role="region"
      aria-roledescription="carousel"
      aria-label={`รูปร้าน ${name}`}
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") emblaApi?.scrollPrev()
        if (event.key === "ArrowRight") emblaApi?.scrollNext()
      }}
    >
      <div className="overflow-hidden" ref={emblaRef}>
        <div className="embla__container flex">
          {images.map((src, index) => (
            <div className="min-w-0 flex-[0_0_100%]" key={`${src}-${index}`}>
              <div className="relative aspect-[4/3] w-full bg-gray-50">
                <Image
                  src={src}
                  alt={images.length > 1 ? `รูปร้าน ${name} ${index + 1}` : `รูปร้าน ${name}`}
                  fill
                  sizes="(max-width: 1024px) 100vw, 400px"
                  className={fit === "contain" ? "object-contain" : "object-cover"}
                  unoptimized
                  priority={index === 0}
                  placeholder="blur"
                  blurDataURL="/blur-placeholder.jpg"
                  draggable={false}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {multiple && (
        <>
          <button
            type="button"
            className="absolute left-3 top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-xl text-gray-800 shadow transition duration-150 ease-out hover:bg-white active:scale-[0.97] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#86B82F] motion-reduce:transition-none motion-reduce:active:scale-100 lg:flex"
            aria-label="รูปก่อนหน้า"
            onClick={() => emblaApi?.scrollPrev()}
          >
            ‹
          </button>
          <button
            type="button"
            className="absolute right-3 top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-xl text-gray-800 shadow transition duration-150 ease-out hover:bg-white active:scale-[0.97] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#86B82F] motion-reduce:transition-none motion-reduce:active:scale-100 lg:flex"
            aria-label="รูปถัดไป"
            onClick={() => emblaApi?.scrollNext()}
          >
            ›
          </button>
          <div className="pointer-events-none absolute inset-x-0 bottom-3 z-10 flex justify-center">
            <div className="pointer-events-auto flex items-center gap-1.5">
              {Array.from({ length: snapCount }).map((_, index) => (
                <button
                  key={index}
                  type="button"
                  aria-label={`รูปที่ ${index + 1}`}
                  aria-current={index === selectedIndex}
                  onClick={() => emblaApi?.scrollTo(index)}
                  className={`h-1.5 rounded-full transition-all duration-200 ease-out motion-reduce:transition-none ${
                    index === selectedIndex ? "w-4 bg-white" : "w-1.5 bg-white/60"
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

export default function ShopPage() {
  const API_URL = process.env.NEXT_PUBLIC_API_URL!
  const { user } = useContext(AuthContext);
  const { id } = useParams();
  const [shop, setShop] = useState<Shop | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchShop() {
      try {
        const response = await fetchWithAuth(`${API_URL}/shop/${id}`);
        if (!response.ok) {
          throw new Error("โหลดข้อมูลร้านไม่สำเร็จ");
        }
        const data = await response.json();
        setShop(data);
      } catch (err) {
        if (err instanceof Error) {
          setError(err.message);
        } else {
          setError("เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง");
        }
      } finally {
        setLoading(false);
      }
    }
    fetchShop();
  }, [id, API_URL]);

  if (loading) return <Loading />;
  if (error) {
    return (
      <div className="max-w-2xl mx-auto px-6 pt-24 text-center text-gray-600">
        <p className="font-semibold text-gray-800">ไม่สามารถแสดงร้านค้าได้</p>
        <p className="mt-2 text-sm">{error}</p>
      </div>
    );
  }
  if (!shop) {
    return (
      <div className="max-w-2xl mx-auto px-6 pt-24 text-center text-gray-600">
        <p className="font-semibold text-gray-800">ไม่พบร้านค้า</p>
        <p className="mt-2 text-sm">ร้านนี้อาจถูกลบหรือย้ายไปแล้ว</p>
      </div>
    );
  }

  const photo = shop.imageUrl?.trim() || ""
  const logo = shop.logoUrl?.trim() || ""
  const images = photo ? [photo] : logo ? [logo] : []
  const status = getShopStatus(shop.hours)
  const hourLines = groupShopHours(shop.hours)
  const today = new Date().getDay()
  const phoneLink = shop.phone?.trim() ? telHref(shop.phone) : null
  const details = [
    shop.branch?.name ? { label: "สาขา", value: shop.branch.name, icon: LuStore } : null,
    shop.category?.name ? { label: "ประเภท", value: shop.category.name, icon: LuTag } : null,
    shop.location?.trim() ? { label: "ที่ตั้ง", value: shop.location.trim(), icon: LuMapPin } : null,
  ].filter((item): item is { label: string; value: string; icon: typeof LuStore } => Boolean(item))
  const hasMap = Boolean(shop.zone?.imageUrl?.trim())
  const hasLocation = Boolean(shop.zone?.name || shop.location?.trim() || hasMap)

  return (
    <div className="pt-16 md:pt-4">
      <HeaderMobile />

      <div className="mx-auto max-w-2xl px-4 pb-10 md:mt-20">
        <nav aria-label="breadcrumb" className="mb-3 hidden items-center gap-2 text-sm text-gray-500 md:flex">
          <Link href="/directory" className="transition-colors duration-150 hover:text-paseo-dark">
            ร้านค้า
          </Link>
          <span aria-hidden="true">/</span>
          <span className="min-w-0 truncate font-medium text-gray-800">{shop.name}</span>
        </nav>

        <div className="rounded-3xl bg-white p-4 shadow-xl md:p-6">
          <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <ShopGallery name={shop.name} images={images} fit={photo ? "cover" : "contain"} />

            <div className="flex min-w-0 flex-col gap-4">
              <div className="flex items-start justify-between gap-3">
                <h1 className="min-w-0 text-xl font-bold break-words text-gray-900 md:text-2xl">
                  {shop.name}
                </h1>
                {user?.id && (
                  <FavoriteButton
                    targetId={shop.id}
                    targetType="SHOP"
                    className={iconActionClass}
                  />
                )}
              </div>

              {status && (
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      status.open ? "bg-paseo text-white" : "bg-red-100 text-red-600"
                    }`}
                  >
                    {status.open ? "เปิดอยู่" : "ปิดแล้ว"}
                  </span>
                  {status.open && status.closeTime && (
                    <span className="text-sm text-gray-600">ปิดเวลา {status.closeTime} น.</span>
                  )}
                  {!status.open && "openTime" in status && status.openTime && (
                    <span className="text-sm text-gray-600">เปิดเวลา {status.openTime} น.</span>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2">
                {phoneLink && shop.phone && (
                  <a href={phoneLink} className={actionClass}>
                    <FaPhoneAlt className="text-paseo-dark" size={14} aria-hidden="true" />
                    {shop.phone.trim()}
                  </a>
                )}
                <ShareButton title={shop.name} className={iconActionClass} />
              </div>
            </div>
          </div>

          {(details.length > 0 || hourLines.length > 0) && (
            <div className={`mt-4 grid grid-cols-1 gap-4 ${details.length > 0 && hourLines.length > 0 ? "lg:grid-cols-2" : ""}`}>
              {details.length > 0 && (
                <section className="rounded-2xl border border-[#E5E7EB] bg-gray-50 p-4">
                  <h2 className="mb-3 text-sm font-semibold text-gray-900">ข้อมูลร้าน</h2>
                  <div className="flex flex-col gap-3">
                    {details.map((item) => {
                      const Icon = item.icon
                      return (
                        <div key={item.label} className="flex items-start gap-3">
                          <Icon className="mt-0.5 shrink-0 text-paseo-dark" size={18} aria-hidden="true" />
                          <div className="min-w-0">
                            <p className="text-xs text-gray-500">{item.label}</p>
                            <p className="text-sm font-semibold break-words text-gray-900">{item.value}</p>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </section>
              )}

              {hourLines.length > 0 && (
                <section className="rounded-2xl border border-[#E5E7EB] bg-gray-50 p-4">
                  <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-gray-900">
                    <LuCalendarDays className="text-paseo-dark" size={18} aria-hidden="true" />
                    เวลาเปิดทำการ
                  </h2>
                  <div className="flex flex-col gap-1">
                    {hourLines.map((line) => {
                      const current = line.dayOfWeek === today
                      return (
                        <div
                          key={line.dayOfWeek}
                          className={`flex items-start justify-between gap-3 rounded-lg px-2 py-1.5 text-sm ${
                            current ? "bg-paseo-hover font-semibold text-paseo-dark" : "text-gray-700"
                          }`}
                        >
                          <span>{line.label}</span>
                          <span className="text-right">{line.time}</span>
                        </div>
                      )
                    })}
                  </div>
                </section>
              )}
            </div>
          )}

          {hasLocation && (
            <section className="mt-4 rounded-2xl border border-[#E5E7EB] bg-gray-50 p-4">
              <div className="flex items-start justify-between gap-3">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-gray-900">
                  <LuMapPin className="text-paseo-dark" size={18} aria-hidden="true" />
                  ตำแหน่งร้าน
                </h2>
                {hasMap && (
                  <a href="#shop-map" className={actionClass}>
                    ดูแผนที่
                  </a>
                )}
              </div>
              <div className="mt-3 flex flex-col gap-2 text-sm">
                {shop.zone?.name && (
                  <div className="flex justify-between gap-3">
                    <span className="text-gray-500">โซน</span>
                    <span className="text-right font-semibold text-gray-900">{shop.zone.name}</span>
                  </div>
                )}
                {shop.location?.trim() && (
                  <div className="flex justify-between gap-3">
                    <span className="text-gray-500">ที่ตั้ง</span>
                    <span className="text-right font-semibold text-gray-900">{shop.location.trim()}</span>
                  </div>
                )}
              </div>
              {hasMap && shop.zone?.imageUrl && (
                <div id="shop-map" className="mt-3 overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white">
                  <Image
                    src={shop.zone.imageUrl}
                    alt={`แผนผังโซน ${shop.zone.name}`}
                    width={800}
                    height={400}
                    className="h-auto w-full object-contain"
                    unoptimized
                    placeholder="blur"
                    blurDataURL="/blur-placeholder.jpg"
                  />
                </div>
              )}
            </section>
          )}

          {shop.description && (
            <section className="mt-4">
              <h2 className="text-sm font-semibold text-gray-900">รายละเอียด</h2>
              <div
                className="prose mt-2 max-w-none text-sm text-gray-700 prose-ol:list-decimal prose-ol:pl-6 prose-ul:list-disc prose-ul:pl-6"
                dangerouslySetInnerHTML={{ __html: shop.description }}
              />
            </section>
          )}
        </div>

        <div className="mt-4 flex flex-col gap-4">
          {shop.rewards && shop.rewards.length > 0 && (
            <section className="rounded-2xl bg-white p-4 shadow-md">
              <RewardList shopId={id as string} />
            </section>
          )}
          {shop.coupon && shop.coupon.length > 0 && (
            <section className="rounded-2xl bg-white p-4 shadow-md">
              <CouponList shopId={id as string} />
            </section>
          )}
          {shop.event && shop.event.length > 0 && (
            <section className="rounded-2xl bg-white p-4 shadow-md">
              <EventList shopId={id as string} />
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

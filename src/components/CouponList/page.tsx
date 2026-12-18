"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import Loading from "@/components/loading";
import useEmblaCarousel from "embla-carousel-react";
import { fetchWithAuth } from "@/lib/fetchWithAuth";
import { RiMegaphoneLine } from "react-icons/ri";
import { couponCardAction, resolveCouponCta } from "@/lib/couponCta";
import BranchBadge from "@/components/branch/BranchBadge";
import { useMemberBranches } from "@/lib/useMemberBranches";
import type { BranchRef } from "@/lib/branch-badge";

type Coupon = {
  id: string;
  name: string;
  description?: string;
  imageUrl: string;
  startDate: string;
  endDate: string;
  pointCost: string;
  redemptionStatus?: string | null;
  redemptionMessage?: string | null;
  branches?: BranchRef[];
};

export default function CouponList({
  shopId,
  hideWhenEmpty = false,
}: {
  shopId?: string;
  hideWhenEmpty?: boolean;
}) {
  const API_URL = process.env.NEXT_PUBLIC_API_URL!
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [emblaRef, emblaApi] = useEmblaCarousel();
  const memberBranches = useMemberBranches();

  useEffect(() => {
    const fetchCoupons = async () => {
      try {
        // ✅ ถ้ามี shopId ให้เรียกเฉพาะของร้านนั้น
        const url = shopId
          ? `${API_URL}/coupon?shopId=${shopId}`
          : `${API_URL}/coupon`;

        const res = await fetchWithAuth(url);
        if (!res.ok) throw new Error("Failed to fetch coupons");
        const data = await res.json();
        setCoupons(data);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchCoupons();
  }, [shopId]); // ✅ refetch เมื่อ shopId เปลี่ยน

  if (loading) return <Loading />;

  if (!coupons.length && hideWhenEmpty) return null;

  if (!coupons.length) {
    return (
      <div className="p-0 max-w-5xl mx-auto mb-6">
        <div className="flex flex-row items-end justify-between mb-3">
          <span className="text-base font-bold">คูปอง</span>
        </div>

        <div
          className="rounded-2xl border border-gray-100 bg-gray-50 p-4 text-center"
          role="status"
          aria-live="polite"
        >
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-paseo-hover">
            <RiMegaphoneLine className="text-paseo-dark" size={24} aria-hidden />
          </div>
          <p className="text-sm font-semibold text-gray-800">ยังไม่มีคูปอง</p>
        </div>
      </div>
    );
  }

  const monthNames = [
    "ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.",
    "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค.",
  ];

  return (
    <div className="p-0 max-w-5xl mx-auto mb-0">
      <div className="flex flex-row items-end justify-between mb-3">
        <span className="text-base font-bold">คูปอง</span>
        {!shopId && (
          <Link href="/coupon" className="bg-gray-100 px-2 py-1 rounded-full border border-gray-20 text-xs">
            ดูทั้งหมด
          </Link>
        )}
      </div>

      <section className="embla_post">
        <div className="embla__viewport_post rounded-lg" ref={emblaRef}>
          <div className="embla__container_post">
            {coupons.map((r) => {
              const startDate = new Date(r.startDate);
              const endDate = new Date(r.endDate);
              const now = new Date();

              let status = "";
              if (now < startDate) status = "กำลังจะจัด";
              else if (now >= startDate && now <= endDate) status = "กำลังจัด";
              else status = "สิ้นสุดแล้ว";
              const cta = couponCardAction(resolveCouponCta(r, { status }), r.pointCost, r.redemptionStatus);
      
              return (
                <div
                  className="embla__slide_coupon relative w-full"
                  key={r.id}
                >

                  {/* Card เนื้อหา */}
                  <Link
                    href={`/coupon/${r.id}`}
                    className="paseo-press w-full h-full flex flex-row p-0 rounded-xl overflow-hidden"
                  >
                    <div className="relative w-full h-full flex flex-col">
                      <div className="relative w-full h-full flex flex-col">
                        <div className="paseo-card-image relative w-full aspect-square overflow-hidden p-3 bg-gray-100">
                          <BranchBadge branches={r.branches} allBranches={memberBranches} />
                          <Image
                            src={r.imageUrl || "/main/no-image.png"}
                            alt={r.name}
                            width={300}
                            height={300}
                            sizes="(max-width: 768px) 45vw, 200px"
                            className="paseo-press-image w-full h-full rounded-xl"
                            unoptimized
                            loading="lazy"
                            placeholder="blur"
                            blurDataURL="/blur-placeholder.jpg"
                          />
                        </div>
                    
                        <div className="paseo-card-body w-full flex flex-col gap-2 p-2 bg-gray-100">

                          <h3 className="paseo-card-title text-xs font-semibold leading-4">
                            {r.name}
                          </h3>
                                            
                          {!cta.hidden && (
                          <button
                            className={`py-1 w-full rounded-full text-xs md:text-sm font-bold flex flex-row items-center justify-center gap-2 ${
                            cta.disabled
                              ? "bg-gray-300 text-gray-600 cursor-not-allowed"
                              : "bg-paseo text-white"
                            }`}
                            disabled={cta.disabled}
                          >
                            {cta.label}
                          </button>
                          )}
                        </div>
                      </div>

                    </div>
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}

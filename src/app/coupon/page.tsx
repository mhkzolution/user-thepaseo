"use client";

import { useEffect, useState } from "react";
import { fetchWithAuth } from "@/lib/fetchWithAuth";
import Link from "next/link";
import Image from "next/image";
import { TicketCardSkeleton } from "@/components/ui/skeleton";
import UserProfile from '@/components/UserProfile/page';
import HeaderMobile from '@/components/HeaderMobile/page';
import { couponCardAction, resolveCouponCta } from "@/lib/couponCta";
import BranchBadge from "@/components/branch/BranchBadge";
import BranchFilter from "@/components/branch/BranchFilter";
import { useMemberBranches } from "@/lib/useMemberBranches";
import { useBranchFilterState } from "@/lib/usePreferredBranch";
import type { BranchRef } from "@/lib/branch-badge";

type Coupon = {
  id: string;
  name: string;
  description?: string;
  imageUrl?: string;
  startDate: string;
  endDate: string;
  pointCost: string;
  participantCount: number;
  redemptionStatus?: string | null;
  redemptionMessage?: string | null;
  branches?: BranchRef[];
};

export default function CouponPage() {
  const API_URL = process.env.NEXT_PUBLIC_API_URL!
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const memberBranches = useMemberBranches();
  const branchFilter = useBranchFilterState(memberBranches);

  useEffect(() => {
    const fetchCoupons = async () => {
      try {
        const res = await fetchWithAuth(`${API_URL}/coupon`);
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error || "โหลดคูปองไม่สำเร็จ");
        setCoupons(Array.isArray(data) ? data : []);
        setLoadError("");
      } catch (error) {
        setCoupons([]);
        setLoadError(error instanceof Error ? error.message : "โหลดคูปองไม่สำเร็จ");
      } finally {
        setLoading(false);
      }
    };
    fetchCoupons();
  }, []);

  const monthNames = [
    "ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.",
    "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค.",
  ];

  return (
    <div className="max-w-2xl mx-auto p-0 px-0 mb-10 md:mt-0 mt-0 md:mb-0 mb-4 rounded-xl">
          <HeaderMobile />
    
          <div className="md:hidden p-0 pt-8 md:mt-20 -mb-18 rounded-xl">
            <div className="w-full pt-4 pb-0 px-4 md:pt-0 md:px-20 md:pb-0">
              <UserProfile showOn="both" />
            </div>
          </div>
    
          <div className="page-enter w-full bg-white p-4 pt-16 md:p-10 md:mt-20 mt-6 md:pt-10 rounded-3xl">
            <h1 className="text-xl font-semibold mb-4">คูปอง</h1>
            <BranchFilter
              branches={memberBranches}
              selectedId={branchFilter.selectedId}
              selectionReady={branchFilter.ready}
              onChange={branchFilter.onChange}
            />

            {loading ? (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3" aria-busy="true" aria-label="กำลังโหลดคูปอง">
                {Array.from({ length: 6 }).map((_, index) => (
                  <TicketCardSkeleton key={index} />
                ))}
              </div>
            ) : loadError ? (
              <div className="rounded-2xl border border-red-100 bg-red-50 p-4 text-center" role="alert">
                <p className="text-sm font-semibold text-red-700">{loadError}</p>
              </div>
            ) : (
            <div className="paseo-stagger grid grid-cols-2 gap-4 sm:grid-cols-3">
              {coupons
              .filter((r) => !branchFilter.selectedId || r.branches?.some((branch) => branch.id === branchFilter.selectedId))
              .map((r) => {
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
                    key={r.id}
                    className="embla__slide_campaign relative w-full"
                  >
                    <Link
                      href={`/coupon/${r.id}`}
                      className="paseo-press w-full h-full flex flex-row p-0 rounded-xl overflow-hidden"
                    >
                      <div className="relative w-full h-full flex flex-col shadow-lg">
                        <div className="relative w-full h-full flex flex-col">
                          <div className="paseo-card-image relative w-full aspect-square overflow-hidden p-3 bg-gray-100">
                            <BranchBadge branches={r.branches} allBranches={memberBranches} />
                            <Image
                              src={r.imageUrl || "/main/no-image.png"}
                              alt={r.name}
                              width={300}
                              height={300}
                              className="paseo-press-image w-full h-full rounded-xl"
                              unoptimized
                              priority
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
            )}

      </div>

    </div>
  );
}
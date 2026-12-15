"use client";

import { useEffect, useState } from "react";
import { useContext } from "react";
import { AuthContext } from "@/contexts/AuthContext";
import { fetchWithAuth } from "@/lib/fetchWithAuth"
import { useParams } from "next/navigation";
import FavoriteButton from "@/components/FavoriteButton/page";
import { CiCalendar } from "react-icons/ci";
import ShareButton from "@/components/ShareButton/page";
import Loading from "@/components/loading";
import Link from "next/link";
import Image from "next/image";
import UserProfile from '@/components/UserProfile/page';
import HeaderMobile from '@/components/HeaderMobile/page';
import { dateFromBangkokWallClock } from "@/lib/bangkokDate";
import { couponCardAction, resolveCouponCta } from "@/lib/couponCta";
import BranchBadge, { BranchLine, branchSummary } from "@/components/branch/BranchBadge";
import { useMemberBranches } from "@/lib/useMemberBranches";
import type { BranchRef } from "@/lib/branch-badge";
import { GiPerspectiveDiceSixFacesRandom } from "react-icons/gi";

type Coupon = {
  id: string;
  name: string;
  description?: string;
  imageUrl?: string;
  expiresAt?: string;
  startDate: string;
  endDate: string;
  pointCost?: number;
  pointEarn?: number;
  redemptionStatus?: string | null;
  redemptionMessage?: string | null;
  branches?: BranchRef[];
};

type Campaign = {
  id: string;
  name: string;
  description?: string;
  linkShare?: string;
  terms?: string;
  imageUrl?: string;
  pointCost: number;
  pointEarn: number;
  maxPerUser: number | null;
  quantity: number | null;
  joinedCount: number;
  startDate: string;
  endDate: string;
  isJoined: boolean;
  coupons: Coupon[];
  branches?: BranchRef[];
};

type MiniGameItem = {
  id: string;
  type: string;
  name: string;
  description?: string;
  imageUrl?: string;
  canSpin?: boolean;
  canClaim?: boolean;
  hasSpun: boolean;
  spinPointCost?: number;
  progress?: { checkInCount: number; checkInTarget: number };
};

function htmlForDisplay(html: string) {
  return html.replace(/&nbsp;/gi, " ").replace(/\u00a0/g, " ");
}

export default function CampaignSinglePage() {
  const API_URL = process.env.NEXT_PUBLIC_API_URL!
  const { user } = useContext(AuthContext);
  const { id } = useParams();
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [miniGames, setMiniGames] = useState<MiniGameItem[]>([]);
  const memberBranches = useMemberBranches();

  // ✅ ดึงข้อมูล campaign + coupon
  useEffect(() => {
    const fetchCampaign = async () => {
      setLoading(true);
      try {
        const res = await fetchWithAuth(`${API_URL}/campaign/${id}`);
        if (!res.ok) throw new Error("ไม่พบ Campaign");
        const data = await res.json();
        setCampaign(data);
      } catch (err: any) {
        setError(err.message || "เกิดข้อผิดพลาด");
      } finally {
        setLoading(false);
      }
    };
    if (id) fetchCampaign();
  }, [id]);

  useEffect(() => {
    const fetchMiniGames = async () => {
      if (!id) return;
      try {
        const res = await fetchWithAuth(
          `${API_URL}/mini-games?campaignId=${id}&excludePlayed=true`
        );
        if (!res.ok) return;
        setMiniGames(await res.json());
      } catch {
        setMiniGames([]);
      }
    };
    fetchMiniGames();
  }, [API_URL, id]);

  if (loading) return <Loading />;
  if (!campaign)
    return (
      <div className="p-6 max-w-3xl mx-auto text-center">
        <p>{error || "ไม่พบข้อมูล Campaign นี้"}</p>
      </div>
    );

  const now = new Date();

  const startDate = dateFromBangkokWallClock(campaign.startDate);
  const endDate = dateFromBangkokWallClock(campaign.endDate);

  const canJoin =
    !campaign.isJoined && now >= startDate && now <= endDate;

  // status
  let status = "";
  if (now < startDate) {
    status = "กำลังจะจัด";
  } else if (now >= startDate && now <= endDate) {
    status = "กำลังจัด";
  } else {
    status = "สิ้นสุดแล้ว";
  }

  const formatThai = (date: Date) => {
    return new Intl.DateTimeFormat("th-TH", {
      timeZone: "Asia/Bangkok",
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(date);
  };

  return (
      <div className="md:pt-10 pt-16">
        <HeaderMobile />
      
        <div
          className="page-enter relative max-w-2xl mx-auto md:pt-10 md:pb-0 pb-safe-page mb-4 md:mb-10 pt-8 md:mt-6 mt-0 bg-white rounded-3xl flex flex-col md:gap-6 gap-4 min-w-0 overflow-x-hidden"
        >
  
          <div className="px-6 md:px-10">
            {campaign.imageUrl &&
              <div className="relative">
                <BranchBadge branches={campaign.branches} allBranches={memberBranches} />
                <Image
                  width={600}
                  height={600}
                  src={campaign.imageUrl} alt={campaign.name}
                  className="w-full h-full object-cover rounded-xl"
                  unoptimized
                  priority
                  placeholder="blur"
                  blurDataURL="/blur-placeholder.jpg"
                />
              </div>}

            <div className="w-full flex flex-row justify-end px-4 py-2 items-center gap-4">
              {user?.id && (
                <FavoriteButton
                  targetId={campaign.id}
                  targetType="CAMPAIGN"
                />
              )}
              
              <ShareButton
                title={campaign?.name || "Campaign"}
                linkShare={campaign?.linkShare}
              />
            </div>
  
          </div>

          <div className="px-6 md:px-10 min-w-0">
            <div className="flex flex-row justify-between items-start px-6 min-w-0">
              <h1 className="text-sm font-bold text-center min-w-0 w-full break-words [overflow-wrap:anywhere]">
                {campaign.name}
              </h1>
            </div>
          </div>

          <div className="px-4 md:px-10 min-w-0">
            <div className="flex flex-row justify-between items-start gap-4 bg-paseo-hover md:p-6 p-4 px-4 rounded-xl min-w-0">
              <div className="flex flex-col gap-2 min-w-0 w-full">
                <div className="flex flex-row items-center gap-2 min-w-0">
                  <CiCalendar size={32} className="shrink-0" />
                  <p className="text-sm text-black min-w-0 break-words [overflow-wrap:anywhere]">
                    วันที่ {formatThai(startDate)} - {formatThai(endDate)} นี้
                  </p>
                </div>
                <BranchLine branches={campaign.branches} allBranches={memberBranches} />

              </div>
  
            </div>
          </div>

          <div className="px-6 md:px-10 min-w-0">
            <div className="flex flex-col justify-between items-start gap-4 min-w-0 w-full">
              {campaign.description && (
                <div className="mb-4 min-w-0 w-full overflow-hidden">
                  <span className="text-base font-bold">รายละเอียด</span>
                  <div
                    className="text-sm prose max-w-none text-gray-700 break-words [overflow-wrap:anywhere] [&_*]:max-w-full [&_*]:break-words [&_*]:whitespace-normal [&_img]:h-auto"
                    dangerouslySetInnerHTML={{ __html: htmlForDisplay(campaign.description) }}
                  />
                </div>
              )}

              {campaign.terms && (
                <div className="mb-4 min-w-0 w-full overflow-hidden">
                  <span className="text-base font-bold">เงื่อนไข</span>
                  <div
                    className="text-sm prose max-w-none text-gray-700 break-words [overflow-wrap:anywhere] [&_*]:max-w-full [&_*]:break-words [&_*]:whitespace-normal [&_img]:h-auto"
                    dangerouslySetInnerHTML={{ __html: htmlForDisplay(campaign.terms) }}
                  />
                </div>
              )}

              {branchSummary(campaign.branches, memberBranches) && (
                <div className="mb-4 min-w-0 w-full overflow-hidden">
                  <span className="text-base font-bold">สาขา</span>
                  <p className="text-sm text-gray-700">
                    {branchSummary(campaign.branches, memberBranches)}
                  </p>
                </div>
              )}

            </div>

          </div>

            {miniGames.length > 0 && (
              <div className="flex flex-col gap-4 bg-white md:p-6 p-4">
                <h3 className="text-sm font-semibold">มินิเกม</h3>
                <div className="grid grid-cols-1 gap-4">
                  {miniGames.map((game) => (
                    <Link
                      key={game.id}
                      href={game.type === "CHECK_IN" ? `/games/check-in/${game.id}` : `/games/lucky-spin/${game.id}`}
                      className="flex items-stretch rounded-2xl overflow-hidden bg-gradient-to-r from-[#6B7B3C] to-[#8a9a52] text-white min-h-[100px]"
                    >
                      <div className="w-1/3 flex items-center justify-center p-4">
                        {game.imageUrl ? (
                          <Image
                            src={game.imageUrl}
                            alt={game.name}
                            width={100}
                            height={100}
                            className="rounded-xl object-cover"
                            unoptimized
                          />
                        ) : (
                          <GiPerspectiveDiceSixFacesRandom size={40} className="text-yellow-300" />
                        )}
                      </div>
                      <div className="flex flex-col justify-center p-4 gap-1 flex-1">
                        <h4 className="font-bold">{game.name}</h4>
                        <p className="text-sm opacity-90">
                          {game.type === "CHECK_IN" ? "Check-in" : "Lucky Spin"} ·{" "}
                          {game.type === "CHECK_IN"
                            ? game.canClaim
                              ? "พร้อมรับรางวัล"
                              : game.progress
                                ? `${game.progress.checkInCount}/${game.progress.checkInTarget} ครั้ง`
                                : "ดูความคืบหน้า"
                            : game.canSpin
                              ? `พร้อมหมุน (${game.spinPointCost} พอยท์)`
                              : "ดูเงื่อนไข"}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* ✅ แสดงคูปองของแคมเปญ */}
            {campaign.coupons?.length > 0 && (
              <div className="flex flex-col justify-between align-start gap-4 bg-white md:p-6 p-4">
                <h3 className="text-sm font-semibold mb-2">คูปองในแคมเปญนี้</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {campaign.coupons.map((coupon) => {
                    const now = new Date();

                    // ✅ เช็กว่ามี start/end หรือไม่
                    const startDate = dateFromBangkokWallClock(coupon.startDate);
                    const endDate = dateFromBangkokWallClock(coupon.endDate);

                    let status = "";
                    if (startDate && endDate) {
                      if (now < startDate) status = "กำลังจะจัด";
                      else if (now >= startDate && now <= endDate) status = "กำลังจัด";
                      else if (now > endDate) status = "สิ้นสุดแล้ว";
                    }
                    const cta = couponCardAction(
                      resolveCouponCta(coupon, { status }),
                      coupon.pointCost,
                      coupon.redemptionStatus
                    );

              return (
                <div className="embla__slide_campaign relative w-full" key={coupon.id}>

                  <Link
                    href={`/coupon/${coupon.id}`}
                    className="paseo-press w-full h-full flex flex-row p-0 rounded-xl overflow-hidden"
                  >
                    <div className="relative w-full h-full flex flex-col">
                      <div className="relative w-full h-full flex flex-col">
                        <div className="paseo-card-image relative w-full aspect-square overflow-hidden p-3 bg-gray-100">
                          <BranchBadge branches={coupon.branches} allBranches={memberBranches} />
                          <Image
                            src={coupon.imageUrl || "/main/no-image.png"}
                            alt={coupon.name}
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
                            {coupon.name}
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
      )}

      </div>
    </div>
  );
}

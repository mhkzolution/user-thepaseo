"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import useEmblaCarousel from "embla-carousel-react";
import { fetchWithAuth } from "@/lib/fetchWithAuth";
import Image from "next/image";
import Loading from "@/components/loading";
import { BsClipboardCheck } from "react-icons/bs";
import { dateFromBangkokWallClock } from "@/lib/bangkokDate";
import { RiCoupon2Fill, RiGiftLine, RiMegaphoneLine } from "react-icons/ri";
import { GiPerspectiveDiceSixFacesRandom } from "react-icons/gi";
import { FaListCheck } from "react-icons/fa6";
import { couponCardAction, resolveCouponCta } from "@/lib/couponCta";
import BranchBadge from "@/components/branch/BranchBadge";
import BranchFilter from "@/components/branch/BranchFilter";
import type { BranchRef } from "@/lib/branch-badge";
import { usePreferredBranchId } from "@/lib/usePreferredBranch";

function PrivilegeEmptyState({
  icon,
  title,
}: {
  icon: React.ReactNode;
  title: string;
}) {
  return (
    <div
      className="rounded-2xl border border-gray-100 bg-gray-50 p-4 text-center"
      role="status"
      aria-live="polite"
    >
      <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-paseo-hover">
        {icon}
      </div>
      <p className="text-sm font-semibold text-gray-800">{title}</p>
    </div>
  );
}

function comparePrivilegeEvents(a: PrivilegeItem, b: PrivilegeItem) {
  const now = new Date()
  const rank = (item: PrivilegeItem) => {
    const start = dateFromBangkokWallClock(item.startDate)
    const end = dateFromBangkokWallClock(item.endDate)
    if (now >= start && now <= end) return 0
    if (now < start) return 1
    return 2
  }
  const byStatus = rank(a) - rank(b)
  if (byStatus !== 0) return byStatus
  return dateFromBangkokWallClock(a.startDate).getTime() - dateFromBangkokWallClock(b.startDate).getTime()
}

type PrivilegeItem = {
  id: string;
  name: string;
  description?: string;
  imageUrl?: string;
  participantCount: number;
  type: "CAMPAIGN" | "EVENT" | "COUPON" | "REWARD";
  startDate: string;
  endDate: string;
  pointCost?: number;
  createdAt?: string;
  joined?: boolean;
  redemptionStatus?: string | null;
  redemptionMessage?: string | null;
  branches?: BranchRef[];
};

type Branch = BranchRef & {
  imageUrl?: string;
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

function getMiniGameStatus(game: MiniGameItem): { label: string; disabled: boolean } {
  if (game.type === "CHECK_IN") {
    if (game.canClaim) return { label: "รับรางวัล", disabled: false };
    if (game.progress) {
      return {
        label: `${game.progress.checkInCount}/${game.progress.checkInTarget} ครั้ง`,
        disabled: true,
      };
    }
    return { label: "ดูความคืบหน้า", disabled: false };
  }

  if (game.canSpin) {
    const cost = game.spinPointCost ?? 0;
    return {
      label: cost === 0 ? "หมุนเลย" : `${cost} พอยท์`,
      disabled: false,
    };
  }

  return { label: "ดูเงื่อนไข", disabled: true };
}

function getMiniGameHref(game: MiniGameItem) {
  return game.type === "CHECK_IN"
    ? `/games/check-in/${game.id}`
    : `/games/lucky-spin/${game.id}`;
}

export default function PrivilegeCampaignList() {
  const API_URL = process.env.NEXT_PUBLIC_API_URL!
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [campaigns, setCampaigns] = useState<PrivilegeItem[]>([]);
  const [events, setEvents] = useState<PrivilegeItem[]>([]);
  const [coupons, setCoupons] = useState<PrivilegeItem[]>([]);
  const [rewards, setRewards] = useState<PrivilegeItem[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const branchFromUrl = searchParams.get("branchId")
  const [selectedBranch, setSelectedBranch] = useState<string | null>(
    branchFromUrl && branchFromUrl !== "all" ? branchFromUrl : null
  );
  const [selectedType, setSelectedType] = useState<"ALL" | "COUPON" | "REWARD">("ALL");
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [privilegesError, setPrivilegesError] = useState<string | null>(null);
  const [privilegesRetryKey, setPrivilegesRetryKey] = useState(0);
  const [miniGames, setMiniGames] = useState<MiniGameItem[]>([]);
  const firstPrivilegesDone = useRef(false);
  const preferredBranch = usePreferredBranchId(branches);
  const defaultApplied = useRef(false);

  // ✅ Fetch Branches from API
  useEffect(() => {
    const ac = new AbortController();
    const fetchBranches = async () => {
      try {
        const res = await fetchWithAuth(`${API_URL}/shop/branch`, {
          signal: ac.signal,
        });
        if (!res.ok) throw new Error("Failed to fetch branches");
        const data = await res.json();

        const filteredBranches = data.filter(
          (branch: Branch) => branch.name !== "บางนา"
        );

        if (ac.signal.aborted) return;
        setBranches([
          ...filteredBranches,
          { id: "all", name: "ทั้งหมด" },
        ]);
        setError(null);
      } catch (err: unknown) {
        if (ac.signal.aborted || (err as Error)?.name === "AbortError") return;
        setBranches([{ id: "all", name: "ทั้งหมด" }]);
        setError("ไม่สามารถโหลดรายการสาขาได้ — แสดงโหมดทั้งหมด");
      }
    };
    fetchBranches();
    return () => ac.abort();
  }, []);

  const selectBranch = (id: string | null) => {
    const params = new URLSearchParams(searchParams.toString())
    if (id && id !== "all") params.set("branchId", id)
    else params.delete("branchId")
    const query = params.toString()
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false })
  }

  useEffect(() => {
    const id = searchParams.get("branchId")
    setSelectedBranch(id && id !== "all" ? id : null)
  }, [searchParams]);

  useEffect(() => {
    if (defaultApplied.current) return
    const fromUrl = searchParams.get("branchId")
    if (fromUrl && fromUrl !== "all") {
      defaultApplied.current = true
      return
    }
    if (!preferredBranch.ready || !preferredBranch.id) return
    defaultApplied.current = true
    selectBranch(preferredBranch.id)
  }, [preferredBranch.ready, preferredBranch.id, searchParams]);

  // ✅ Fetch Privileges
  useEffect(() => {
    const ac = new AbortController();
    const fetchPrivileges = async () => {
      const isFirst = !firstPrivilegesDone.current;
      try {
        if (isFirst) setLoading(true);
        else setIsRefreshing(true);

        setPrivilegesError(null);

        const url =
          selectedBranch && selectedBranch !== "all"
            ? `${API_URL}/privileges?branchId=${selectedBranch}`
            : `${API_URL}/privileges`;
        const res = await fetchWithAuth(
          url,
          { signal: ac.signal },
          { maxRetries: 3, baseDelayMs: 500 }
        );
        if (!res.ok) throw new Error("Failed to fetch privileges");
        const data = await res.json();

        if (ac.signal.aborted) return;
        setCampaigns(data.campaigns ?? []);
        setEvents(data.events ?? []);
        setCoupons(data.coupons ?? []);
        setRewards(data.rewards ?? []);
      } catch (e: unknown) {
        if (ac.signal.aborted || (e as Error)?.name === "AbortError") return;
        console.error(e);
        setPrivilegesError(
          "โหลดสิทธิพิเศษไม่สำเร็จ กดลองใหม่หรือรอสักครู่แล้วลองอีกครั้ง"
        );
      } finally {
        if (ac.signal.aborted) return;
        setIsRefreshing(false);
        if (isFirst) {
          firstPrivilegesDone.current = true;
          setLoading(false);
        }
      }
    };

    fetchPrivileges();
    return () => ac.abort();
  }, [selectedBranch, privilegesRetryKey]);

  useEffect(() => {
    const ac = new AbortController();
    const fetchMiniGames = async () => {
      try {
        const params = new URLSearchParams({
          excludePlayed: "true",
        });
        if (selectedBranch) params.set("branchId", selectedBranch);
        const res = await fetchWithAuth(`${API_URL}/mini-games?${params}`, {
          signal: ac.signal,
        });
        if (!res.ok) return;
        setMiniGames(await res.json());
      } catch (e: unknown) {
        if (ac.signal.aborted || (e as Error)?.name === "AbortError") return;
        setMiniGames([]);
      }
    };
    fetchMiniGames();
    return () => ac.abort();
  }, [API_URL, selectedBranch]);

  useEffect(() => {
    if (selectedType === "COUPON" && coupons.length === 0) {
      setSelectedType(rewards.length > 0 ? "REWARD" : "ALL");
    } else if (selectedType === "REWARD" && rewards.length === 0) {
      setSelectedType(coupons.length > 0 ? "COUPON" : "ALL");
    }
  }, [coupons.length, rewards.length, selectedType]);

  const [campaignEmblaRef] = useEmblaCarousel();

  if (loading) {
    return <Loading />;
  }

  if (error && branches.length === 0) {
    return <p className="text-center text-red-500 mt-10">{error}</p>;
  }

  // ✅ Branch Tabs (Dynamic from API)
  const renderBranchTabs = () => (
    <BranchFilter
      branches={branches.filter((branch) => branch.id !== "all")}
      selectedId={selectedBranch}
      selectionReady={Boolean(selectedBranch) || preferredBranch.ready}
      onChange={selectBranch}
    />
  );

  const renderMiniGameSection = () => (
    <div className="mb-8">
      <h2 className="text-lg font-bold mb-4">มินิเกม</h2>
      {miniGames.length === 0 ? (
        <PrivilegeEmptyState
          icon={<GiPerspectiveDiceSixFacesRandom className="text-paseo-dark" size={24} aria-hidden />}
          title="ยังไม่มีมินิเกมในสาขานี้"
        />
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {miniGames.map((game) => {
            const { label, disabled } = getMiniGameStatus(game);

            return (
              <div className="embla__slide_campaign relative w-full" key={game.id}>
                <Link
                  href={getMiniGameHref(game)}
                  className="paseo-press w-full h-full flex flex-row p-0 rounded-xl overflow-hidden"
                >
                  <div className="relative w-full h-full flex flex-col shadow-lg">
                    <div className="relative w-full h-full flex flex-col">
                      <div className="paseo-card-image relative w-full aspect-square overflow-hidden p-3 bg-gray-100">
                        {game.imageUrl ? (
                          <Image
                            src={game.imageUrl}
                            alt={game.name}
                            width={300}
                            height={300}
                            className="paseo-press-image w-full h-full rounded-xl object-cover"
                            unoptimized
                            priority
                            placeholder="blur"
                            blurDataURL="/blur-placeholder.jpg"
                          />
                        ) : (
                          <div className="w-full h-full rounded-xl flex items-center justify-center bg-gradient-to-br from-[#6B7B3C] to-[#8a9a52]">
                            {game.type === "CHECK_IN" ? (
                              <FaListCheck size={48} className="text-yellow-300" />
                            ) : (
                              <GiPerspectiveDiceSixFacesRandom size={52} className="text-yellow-300" />
                            )}
                          </div>
                        )}
                      </div>

                      <div className="paseo-card-body w-full flex flex-col gap-2 p-2 bg-gray-100">
                        <h3 className="paseo-card-title text-xs font-semibold leading-4">
                          {game.name}
                        </h3>

                        <button
                          type="button"
                          className={`py-1 w-full rounded-full text-xs md:text-sm font-bold flex flex-row items-center justify-center gap-2 hover:text-black ${
                            disabled
                              ? "bg-gray-300 text-gray-600 cursor-not-allowed"
                              : "bg-paseo text-white"
                          }`}
                          disabled={disabled}
                        >
                          {label}
                        </button>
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
  );

  // Render carousel for Campaign
  const renderCampaignCarousel = () => (
    <div className="mb-8">
      <h2 className="text-lg font-bold mb-4">แคมเปญ</h2>
      {campaigns.length === 0 ? (
        <PrivilegeEmptyState
          icon={<RiMegaphoneLine className="text-paseo-dark" size={24} aria-hidden />}
          title="ยังไม่มีแคมเปญ"
        />
      ) : (
        <section className="embla_post">
          <div className="embla__viewport_post rounded-lg" ref={campaignEmblaRef}>
            <div className="embla__container_post">
              {campaigns.map((item) => (
                <div className="embla__slide_campaign relative w-full" key={item.id}>
                  <Link href={`/campaign/${item.id}`} className="paseo-press block">
                    <div className="embla__slide__number_campaign overflow-hidden bg-gray-100 border rounded-2xl">
                      <div className="w-40% relative overflow-hidden">
                        <BranchBadge branches={item.branches} allBranches={branches} />
                        <Image
                          width={600}
                          height={600}
                          src={item.imageUrl || "/main/no-image.png"}
                          alt={item.name}
                          className="paseo-press-image w-full object-cover rounded-l-2xl"
                          unoptimized
                          priority
                          placeholder="blur"
                          blurDataURL="/blur-placeholder.jpg"
                        />
                      </div>
                      <div className="flex flex-col flex-grow w-60% md:p-4 p-2 gap-2">
                        <h3 className="text-black text-sm md:text-xl font-bold line-clamp-1">
                          {item.name}
                        </h3>
                        <div className="flex-grow">
                        <div
                            className="prose prose-ol:list-decimal prose-ol:pl-6 prose-ul:list-disc prose-ul:pl-6 text-xs md:text-sm text-gray-600 line-clamp-2"
                            dangerouslySetInnerHTML={{
                            __html: item.description
                                ? item.description.length > 100
                                ? `${item.description.substring(0, 100)}...`
                                : item.description
                                : "<p>ยังไม่มีเงื่อนไข...</p>",
                            }}
                        />
                        </div>
                      </div>
                    </div>
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );

  // Render Event section (grid layout)
  const renderEventSection = () => {
    const monthNames = [
      "ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.",
      "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค.",
    ];

    const dateOptions: Intl.DateTimeFormatOptions = {
      year: "numeric",
      month: "long",
      day: "numeric",
    };
    const timeOptions: Intl.DateTimeFormatOptions = {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    };

    return (
      <div className="mb-8">
        <h2 className="text-lg font-bold mb-4">กิจกรรม</h2>
        {events.length === 0 ? (
          <div className="p-6 text-center">
            <p>ยังไม่มีกิจกรรม</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-1 md:grid-cols-1 auto-rows-fr">
            {[...events].sort(comparePrivilegeEvents).map((r) => {
             const startDate = dateFromBangkokWallClock(r.startDate);
              const endDate = dateFromBangkokWallClock(r.endDate);
              const now = new Date();

              let status = "";
              if (now < startDate) {
                status = "เร็วๆนี้";
              } else if (now >= startDate && now <= endDate) {
                status = "กำลังจัด";
              } else if (now > endDate) {
                status = "สิ้นสุดแล้ว";
              }

              let buttonText = "";
              let buttonClass = "";
              let disabled = false;

              if (r.joined) {
                buttonText = "เข้าร่วมแล้ว";
                buttonClass = "bg-blue-500 text-white";
                disabled = true;
              } else if (now < startDate) {
                buttonText = "เร็วๆนี้";
                buttonClass = "bg-yellow-400 text-black";
                disabled = true;
              } else if (now >= startDate && now <= endDate) {
                buttonText = "เข้าร่วมกิจกรรม";
                buttonClass = "bg-paseo text-white";
              } else {
                buttonText = "สิ้นสุดแล้ว";
                buttonClass = "bg-gray-300 text-gray-600";
                disabled = true;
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
                <div className=" relative w-full flex flex-col" key={r.id}>
    
                  <Link
                    href={`/event/${r.id}`}
                    className="paseo-press block"
                    >
                    <div className="embla__slide__number_campaign overflow-hidden bg-gray-100 border rounded-2xl flex items-stretch">
                      <div className="w-40% relative overflow-hidden">
                        <BranchBadge branches={r.branches} allBranches={branches} />
                        <Image
                          src={r.imageUrl || "/main/no-image.png"}
                          alt={r.name}
                          width={300}
                          height={300}
                          className="paseo-press-image w-full h-full rounded-l-xl"
                          unoptimized
                          priority
                          placeholder="blur"
                          blurDataURL="/blur-placeholder.jpg"
                        />
                      </div>

                    <div className="flex flex-col w-60% md:p-4 p-2 gap-2 justify-between">

                      <div className="pt-0 flex flex-col flex-grow gap-2">
                        <h3 className="text-black text-sm md:text-xl font-bold line-clamp-1">
                          {r.name.length > 50 ? r.name.substring(0, 50) + "..." : r.name}
                        </h3>
                        <p className="text-xs md:text-sm text-gray-600 line-clamp-2 mb-2">
                          {formatThai(startDate)} - {formatThai(endDate)}
                        </p>
                      </div>

                      <div className="px-4 md:px-8">

                      <button
                        className={`py-2 w-full rounded-full text-sm md:text-base font-bold flex items-center justify-center gap-2 transition ${buttonClass}`}
                        disabled={disabled}
                      >
                        <BsClipboardCheck size={18} />
                        <span className="text-xs md:text-sm">{buttonText}</span>
                      </button>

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
    );
  };

  // Render Coupon/Reward section (grid layout)
  const renderCouponRewardSection = () => {
    const visibleSelectedType =
      selectedType === "COUPON" && coupons.length === 0
        ? "REWARD"
        : selectedType === "REWARD" && rewards.length === 0
        ? "COUPON"
        : selectedType;

    const monthNames = [
      "ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.",
      "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค.",
    ];

    const dateOptions: Intl.DateTimeFormatOptions = {
      year: "numeric",
      month: "long",
      day: "numeric",
    };
    const timeOptions: Intl.DateTimeFormatOptions = {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    };

    const displayedItems =
      visibleSelectedType === "ALL"
        ? [...coupons, ...rewards].sort(
            (a, b) => new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime()
          )
        : visibleSelectedType === "COUPON"
        ? coupons
        : rewards;

    return (
      <div className="mb-8">
        <h2 className="text-lg font-bold mb-4">คูปองและรางวัล</h2>
        <div className="flex justify-start gap-4 mb-4" role="tablist">

        {/* COUPON */}
        {coupons.length > 0 && (
          <button
            onClick={() => setSelectedType("COUPON")}
            onKeyDown={(event) => {
              if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return
              event.preventDefault()
              const tabs = Array.from(event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]') ?? [])
              const index = tabs.indexOf(event.currentTarget)
              const next = tabs[(index + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length]
              next?.focus()
              next?.click()
            }}
            className="paseo-choice-press group flex flex-col items-center gap-3"
            role="tab"
            aria-selected={visibleSelectedType === "COUPON"}
          >
            <div
              data-selected={visibleSelectedType === "COUPON"}
              className="paseo-choice w-20 h-20 p-2 rounded-xl flex items-center justify-center"
            >
              <Image
                src="/icon/icon-coupon.png"
                alt="PaseoLife"
                width={300}
                height={300}
                className="w-full h-full rounded-l-xl"
                unoptimized
                priority
              />
            </div>

            <span className="text-xs md:text-sm font-semibold text-gray-900">
              คูปอง
            </span>
          </button>
        )}


        {/* REWARD */}
        {rewards.length > 0 && (
          <button
            onClick={() => setSelectedType("REWARD")}
            onKeyDown={(event) => {
              if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return
              event.preventDefault()
              const tabs = Array.from(event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]') ?? [])
              const index = tabs.indexOf(event.currentTarget)
              const next = tabs[(index + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length]
              next?.focus()
              next?.click()
            }}
            className="paseo-choice-press group flex flex-col items-center gap-3"
            role="tab"
            aria-selected={visibleSelectedType === "REWARD"}
          >
            <div
              data-selected={visibleSelectedType === "REWARD"}
              className="paseo-choice w-20 h-20 p-2 rounded-xl flex items-center justify-center"
            >
              <Image
                src="/icon/icon-reward.png"
                alt="PaseoLife"
                width={300}
                height={300}
                className="w-full h-full rounded-l-xl"
                unoptimized
                priority
              />
            </div>

            <span className="text-xs md:text-sm font-semibold text-gray-900">
              รางวัล
            </span>
          </button>
        )}

        {/* ALL */}
        <button
          onClick={() => setSelectedType("ALL")}
          onKeyDown={(event) => {
            if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return
            event.preventDefault()
            const tabs = Array.from(event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]') ?? [])
            const index = tabs.indexOf(event.currentTarget)
            const next = tabs[(index + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length]
            next?.focus()
            next?.click()
          }}
          className="paseo-choice-press group flex flex-col items-center gap-3"
          role="tab"
          aria-selected={visibleSelectedType === "ALL"}
        >
          <div
            data-selected={visibleSelectedType === "ALL"}
            className="paseo-choice w-20 h-20 p-2 rounded-xl flex items-center justify-center"
          >
            <Image
              src="/icon/icon-all.png"
              alt="all"
              width={40}
              height={40}
              className="w-full h-full object-contain"
              unoptimized
              priority
            />
          </div>

          <span className="text-xs md:text-sm font-semibold text-gray-900">
            ทั้งหมด
          </span>
        </button>

      </div>
        {displayedItems.length === 0 ? (
          selectedType === "COUPON" ? (
            <PrivilegeEmptyState
              icon={<RiCoupon2Fill className="text-paseo-dark" size={24} aria-hidden />}
              title="ยังไม่มีคูปอง"
            />
          ) : selectedType === "REWARD" ? (
            <PrivilegeEmptyState
              icon={<RiGiftLine className="text-paseo-dark" size={24} aria-hidden />}
              title="ยังไม่มีของรางวัล"
            />
          ) : (
            <PrivilegeEmptyState
              icon={<RiCoupon2Fill className="text-paseo-dark" size={24} aria-hidden />}
              title="ยังไม่มีคูปองหรือรางวัล"
            />
          )
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {displayedItems.map((r) => {
              const startDate = new Date(r.startDate!);
              const endDate = new Date(r.endDate!);
              const now = new Date();

              let status = "";
              if (now < startDate) {
                status = "กำลังจะจัด";
              } else if (now >= startDate && now <= endDate) {
                status = "กำลังจัด";
              } else if (now > endDate) {
                status = "สิ้นสุดแล้ว";
              }
              const cta = r.type === "COUPON" ? couponCardAction(resolveCouponCta(r, { status }), r.pointCost, r.redemptionStatus) : null;

              const start_day = startDate.getDate();
              const start_month_index = startDate.getMonth();
              const start_year = startDate.getFullYear() + 543;

              const end_day = endDate.getDate();
              const end_month_index = endDate.getMonth();
              const end_year = endDate.getFullYear() + 543;

              const start_month_text = monthNames[start_month_index];
              const end_month_text = monthNames[end_month_index];

              const monthOptions: Intl.DateTimeFormatOptions = { month: "long" };
              const start_month_long = startDate.toLocaleDateString("th-TH", monthOptions);
              const end_month_long = endDate.toLocaleDateString("th-TH", monthOptions);

              return (
                <div className="embla__slide_campaign relative w-full" key={`${r.type}-${r.id}`}>
                  <Link
                    href={`/${r.type.toLowerCase()}/${r.id}`}
                    className="paseo-press w-full h-full flex flex-row p-0 rounded-xl overflow-hidden"
                  >
                    <div className="relative w-full h-full flex flex-col shadow-lg">
                      <div className="relative w-full h-full flex flex-col">
                        <div className="paseo-card-image relative w-full aspect-square overflow-hidden p-3 bg-gray-100">
                          <BranchBadge branches={r.branches} allBranches={branches} />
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

                          {cta?.hidden ? null : (
                          <button
                            className={`py-1 w-full rounded-full text-xs md:text-sm font-bold flex flex-row items-center justify-center gap-2 ${
                              (cta ? cta.disabled : status !== "กำลังจัด")
                                ? "bg-gray-300 text-gray-600 cursor-not-allowed"
                                : "bg-paseo text-white"
                            }`}
                            disabled={cta ? cta.disabled : status !== "กำลังจัด"}
                          >
                            {cta
                              ? cta.label
                              : status === "สิ้นสุดแล้ว"
                              ? "สิ้นสุดแล้ว"
                              : status === "กำลังจะจัด"
                              ? "ยังไม่เริ่ม"
                              : Number(r.pointCost) === 0
                              ? "รับสิทธิ์"
                              : `${r.pointCost} พอยท์`}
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
    );
  };

  return (
    <div className="p-0 max-w-5xl mx-auto mb-6">
      {privilegesError && (
        <div
          className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
          role="alert"
        >
          <span>{privilegesError}</span>
          <button
            type="button"
            className="shrink-0 rounded-full bg-paseo px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
            onClick={() => setPrivilegesRetryKey((k) => k + 1)}
          >
            ลองโหลดใหม่
          </button>
        </div>
      )}
      {isRefreshing && (
        <p className="mb-2 text-center text-xs text-gray-500">กำลังอัปเดต…</p>
      )}
      {error && branches.length > 0 && (
        <p className="mb-2 text-center text-xs text-amber-700">{error}</p>
      )}

      {renderBranchTabs()}

      {miniGames.length > 0 && renderMiniGameSection()}

      {/* Campaign Section */}
      {campaigns.length > 0 && renderCampaignCarousel()}

      {/* Coupon/Reward Section */}
      {(coupons.length > 0 || rewards.length > 0) && renderCouponRewardSection()}

      {/* Event Section */}
      {events.length > 0 && renderEventSection()}
    </div>
  );
}
"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useParams } from "next/navigation";
import { useContext } from "react";
import { AuthContext } from "@/contexts/AuthContext";
import { fetchWithAuth } from "@/lib/fetchWithAuth";
import Image from "next/image";
import FavoriteButton from '@/components/FavoriteButton/page';
import { CiCalendar } from "react-icons/ci";
import ShareButton from '@/components/ShareButton/page';
import Loading from '@/components/loading';
import UserProfile from '@/components/UserProfile/page';
import HeaderMobile from '@/components/HeaderMobile/page';
import UseRewardModal from "@/components/reward/UseRewardModal";
import AuthRequiredScreen from "@/components/AuthRequiredScreen/page";
import { dateFromBangkokWallClock } from "@/lib/bangkokDate";
import BranchBadge, { BranchLine, branchSummary } from "@/components/branch/BranchBadge";
import { useMemberBranches } from "@/lib/useMemberBranches";
import type { BranchRef } from "@/lib/branch-badge";

type Reward = {
  id: string;
  name: string;
  description?: string;
  terms?: string;
  imageUrl?: string;
  linkShare?: string;
  pointCost: number;
  pointEarn: number;
  quantity: number | null;
  maxPerUser: number | null;
  joinedCount: number;
  joinedCountByUser: number;
  hasJoined: boolean;
  reachedLimit: boolean;
  userPointBalance: number;
  isFull: boolean;
  isExpired: boolean;
  canRedeem: boolean;
  startDate: string;
  endDate: string;
  locationLabel: string;
  branches?: BranchRef[];
};

export default function RewardSinglePage() {
  const API_URL = process.env.NEXT_PUBLIC_API_URL!
  const { user, loading: authLoading } = useContext(AuthContext);
  const { id } = useParams();
  const [reward, setReward] = useState<Reward | null>(null);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const joiningRef = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [authError, setAuthError] = useState(false);
  const [pointBalance, setPointBalance] = useState<number>(0);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  const [showUseModal, setShowUseModal] = useState(false);
  const [userRewardId, setUserRewardId] = useState<string | null>(null);

  const memberBranches = useMemberBranches();

  // ✅ ดึงข้อมูลพอยท์ของ user
  const fetchBalance = useCallback(async () => {
    try {
      const res = await fetchWithAuth(`${API_URL}/points/balance`);
      if (!res.ok) return;
      const data = await res.json();
      setPointBalance(data.balance || 0);
    } catch {
      setPointBalance(0);
    }
  }, []);

  // ✅ ดึงข้อมูล reward
  const fetchReward = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const res = await fetchWithAuth(`${API_URL}/reward/${id}`);
      if (!res.ok) throw new Error("ไม่พบ Reward");
      const data = await res.json();
      setReward(data);
    } catch (err: any) {
      setError(err.message || "เกิดข้อผิดพลาด");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    const reloadKey = `auth-retry:${window.location.pathname}`;

    if (authLoading) {
      setLoading(true);
      return;
    }

    if (!user?.id) {
      if (sessionStorage.getItem(reloadKey) !== "1") {
        sessionStorage.setItem(reloadKey, "1");
        window.location.reload();
        return;
      }
      setAuthError(true);
      setLoading(false);
      return;
    }

    sessionStorage.removeItem(reloadKey);
    fetchBalance();
    fetchReward();
  }, [user?.id, authLoading, fetchBalance, fetchReward]);

  // ✅ แลกรางวัล
const handleJoin = async () => {
  if (!reward || joiningRef.current) return;
  joiningRef.current = true;
  setJoining(true);
  setError(null);

  try {
    const res = await fetchWithAuth(`${API_URL}/reward/${reward.id}/join`, {
      method: "POST",
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "ไม่สามารถแลกรางวัลได้");

    setShowConfirmModal(false);
    setUserRewardId(data.participation?.id);
    setShowUseModal(true);

    await Promise.all([fetchReward(), fetchBalance()]);
  } catch (err: any) {
    setShowConfirmModal(false);
    setError(err.message || "เกิดข้อผิดพลาด");
  } finally {
    joiningRef.current = false;
    setJoining(false);
  }
};

  // ✅ โหลดหน้า
  if (loading) return <Loading />;
  if (authError) return <AuthRequiredScreen />;
  if (!reward)
    return (
      <div className="p-6 max-w-3xl mx-auto text-center">
        <p>{error || "ไม่พบข้อมูล Reward นี้"}</p>
      </div>
    );

  const now = new Date();
  const startDate = dateFromBangkokWallClock(reward.startDate);
  const endDate = dateFromBangkokWallClock(reward.endDate);
  const hasValidSchedule =
    !!reward.startDate &&
    !!reward.endDate &&
    !Number.isNaN(startDate.getTime()) &&
    !Number.isNaN(endDate.getTime());
  const isNotStartedYet = hasValidSchedule && now < startDate;
  const isEnded = hasValidSchedule && now > endDate;
  const canJoin =
    reward.canRedeem &&
    now >= startDate &&
    now <= endDate;

  const monthNames = [
    "ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.",
    "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค.",
  ];

  const dateOptions: Intl.DateTimeFormatOptions = {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "Asia/Bangkok",
  };
  const timeOptions: Intl.DateTimeFormatOptions = {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Bangkok",
  };

  let status = "";
  if (now < startDate) {
    status = "กำลังจะจัด";
  } else if (now >= startDate && now <= endDate) {
    status = "กำลังจัด";
  } else if (now > endDate) {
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

  const start_day = startDate.getDate();
  const start_month_index = startDate.getMonth();
  const start_year = startDate.getFullYear() + 543;

  const end_day = endDate.getDate();
  const end_month_index = endDate.getMonth();
  const end_year = endDate.getFullYear() + 543;

  const start_month_text = monthNames[start_month_index];
  const end_month_text = monthNames[end_month_index];

  const monthOptions: Intl.DateTimeFormatOptions = {
    month: "long",
    timeZone: "Asia/Bangkok",
  };
  const start_month_long = startDate.toLocaleDateString("th-TH", monthOptions);
  const end_month_long = endDate.toLocaleDateString("th-TH", monthOptions);

  const startDate_time = startDate.toLocaleTimeString("th-TH", timeOptions);
  const endDate_time = endDate.toLocaleTimeString("th-TH", timeOptions);

  // ✅ ปุ่มแลกรางวัล
  const renderButton = () => {
    let disabled = false;
    let message = "";
    let showAction = true;

    if (!hasValidSchedule) {
      disabled = true;
      message = "รางวัลยังไม่ได้กำหนดช่วงเวลาแลก";
      showAction = false;
    } else if (isNotStartedYet) {
      disabled = true;
      message = "รางวัลนี้ยังไม่เริ่มให้แลก";
    } else if (isEnded) {
      disabled = true;
      message = "กิจกรรมสิ้นสุดแล้ว";
      showAction = false;
    } else if (reward.isFull) {
      disabled = true;
      message = "ของรางวัลหมดแล้ว";
      showAction = false;
    } else if (reward.pointCost > pointBalance) {
      disabled = true;
      message = `พอยท์ไม่เพียงพอ`;
    }

    return (
      <div className="flex flex-row justify-between items-center gap-2">
        
        {/* INFO */}
        <div className="flex flex-col gap-1">
          {reward.maxPerUser && (
            <span className="text-sm text-gray-600 leading-none">
              แลกแล้ว {reward.joinedCountByUser} / {reward.maxPerUser} ครั้ง
            </span>
          )}

          <p className="text-sm text-black">
            พอยท์ของคุณ : <b>{pointBalance}</b> พอยท์
          </p>

          {(message || error) && (
            <span className="text-xs text-red-500" role="alert">{message || error}</span>
          )}
        </div>

        {/* BUTTON */}
        {showAction && (
          <button
            onClick={() => setShowConfirmModal(true)}
            disabled={disabled || joining}
            className={`inline-flex min-w-[8.5rem] items-center justify-center md:py-2 py-2 md:px-6 px-5 rounded-full ${
              disabled ? "bg-gray-300" : "bg-paseo"
            }`}
          >
            <span className="inline-flex items-center justify-center gap-1.5 md:text-sm text-xs font-bold text-white">
              {joining && <span className="paseo-spinner" aria-hidden />}
              {joining ? "กำลังแลกรางวัล..." : "แลกของรางวัล"}
            </span>
          </button>
        )}
      </div>
    );
  };

  return (
      <div className="pt-16">
        <HeaderMobile />

        <div
          className="page-enter relative max-w-2xl mx-auto md:pt-10 md:pb-0 pb-safe-clear-action mb-4 md:mb-10 pt-8 md:mt-6 mt-0 bg-white rounded-3xl flex flex-col md:gap-6 gap-4 min-w-0 overflow-x-hidden"
        >
  
          <div className="px-6 md:px-10">
            {reward.imageUrl && (
              <div className="relative">
                <BranchBadge branches={reward.branches} allBranches={memberBranches} />
                <Image
                  width={600}
                  height={600}
                  src={reward.imageUrl}
                  alt={reward.name}
                  className="w-full h-full object-cover rounded-xl"
                  unoptimized
                  priority
                  placeholder="blur"
                  blurDataURL="/blur-placeholder.jpg"
                />
              </div>
            )}

            <div className="w-full flex flex-row justify-end px-4 py-2 items-center gap-4">
              {user?.id && (
                <FavoriteButton
                  targetId={reward.id}
                  targetType="REWARD"
                />
              )}
              
              <ShareButton
                title={reward?.name || "REWARD"}
                linkShare={reward?.linkShare}
              />
            </div>
          </div>

          <div className="px-6 md:px-10 min-w-0">
            <div className="flex flex-row justify-between items-start px-6 min-w-0">
              <h1 className="text-sm font-bold text-center min-w-0 w-full break-words [overflow-wrap:anywhere]">
                {reward.name}
              </h1>
            </div>
          </div>

          <div className="px-4 md:px-10 min-w-0">
            <div className="flex flex-row justify-between items-start gap-4 bg-paseo-hover md:p-6 p-4 px-4 rounded-xl min-w-0 w-full overflow-hidden">
              <div className="flex flex-col gap-2 min-w-0 w-full">
                <div className="flex flex-row items-start gap-2 min-w-0">
                  <CiCalendar size={32} className="shrink-0" />
                  <p className="text-sm text-black min-w-0 break-words [overflow-wrap:anywhere]">
                    วันที่ {formatThai(startDate)} - {formatThai(endDate)} นี้
                  </p>
                </div>
  
                {reward.pointCost > 0 && 
                <div className="flex flex-row items-start gap-2 min-w-0">
                  <Image
                    src="/icon/icon-point.png"
                    alt="Thepaseo"
                    width={100}
                    height={100}
                    className="w-6 h-6 object-contain shrink-0"
                    unoptimized
                    priority
                  />
                  <p className="text-sm text-black min-w-0 break-words [overflow-wrap:anywhere]">จำนวนพอยท์ : {reward.pointCost} พอยท์</p>
                </div>
                }
  
                {reward.pointEarn > 0 && 
                <div className="flex flex-row items-start gap-2 min-w-0">
                  <Image
                    src="/icon/icon-point.png"
                    alt="Thepaseo"
                    width={100}
                    height={100}
                    className="w-6 h-6 object-contain shrink-0"
                    unoptimized
                    priority
                  />
                  <p className="text-sm text-black min-w-0 break-words [overflow-wrap:anywhere]">ผู้เข้าร่วมจะได้รับ: {reward.pointEarn} พอยท์</p>
                </div>
                }
  
                <div className="flex flex-row items-start gap-2 min-w-0">
                  <Image
                    src="/icon/icon-point.png"
                    alt="Thepaseo"
                    width={100}
                    height={100}
                    className="w-6 h-6 object-contain shrink-0"
                    unoptimized
                    priority
                  />
                  <p className="text-sm text-black min-w-0 break-words [overflow-wrap:anywhere]">
                    พอยท์ของคุณ : {pointBalance} พอยท์
                  </p>
                </div>
                <BranchLine branches={reward.branches} allBranches={memberBranches} />
                
              </div>
  
            </div>
            
          </div>

        <div className="px-6 md:px-10 min-w-0">
          <div className="flex flex-col justify-between items-start gap-4 min-w-0 w-full">
            {reward.description && (
              <div className="mb-4 min-w-0 w-full overflow-hidden">
                <span className="text-base font-bold">รายละเอียด</span>
                <div
                  className="text-sm prose max-w-none text-gray-700 break-words [overflow-wrap:anywhere] [&_*]:max-w-full [&_*]:break-words [&_*]:whitespace-normal [&_img]:h-auto"
                  dangerouslySetInnerHTML={{ __html: reward.description }}
                />
              </div>
            )}

            {reward.terms && (
              <div className="mb-4 min-w-0 w-full overflow-hidden">
                <span className="text-base font-bold">เงื่อนไข</span>
                <div
                  className="text-sm prose max-w-none text-gray-700 break-words [overflow-wrap:anywhere] [&_*]:max-w-full [&_*]:break-words [&_*]:whitespace-normal [&_img]:h-auto"
                  dangerouslySetInnerHTML={{ __html: reward.terms }}
                />
              </div>
            )}

            {(reward.locationLabel || branchSummary(reward.branches, memberBranches)) && 
              <div className="mb-4 min-w-0 w-full overflow-hidden">
                <span className="text-base font-bold">จุดแลกรับของราลวัล</span>
                {reward.locationLabel && (
                  <p className="text-sm text-gray-700 break-words [overflow-wrap:anywhere]">{reward.locationLabel}</p>
                )}
                {branchSummary(reward.branches, memberBranches) && (
                  <p className="text-sm text-gray-700 break-words [overflow-wrap:anywhere]">
                    สาขา: {branchSummary(reward.branches, memberBranches)}
                  </p>
                )}
              </div>
            }
          </div>

        </div>

        {/* ✅ ปุ่มรับคูปอง */}
        <div className="md:relative md:bottom-0 md:border-0 md:rounded-xl fixed bottom-0 max-w-2xl mx-auto bg-white w-full p-2 pb-safe-action md:p-8 border">
          {renderButton()}
        </div>

        {/* ✅ Modal ยืนยันการแลก */}
        {showConfirmModal && (
        <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
              style={{ backdropFilter: "blur(2px)" }}
            >
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-2">
            <div className="bg-white p-6 rounded-xl shadow-md max-w-sm w-full text-center">
              <h2 className="text-sm font-semibold mb-2">ยืนยันการแลก</h2>
              <p className="text-gray-700 mb-4">
                คุณต้องการแลกรางวัลนี้โดยใช้ {reward.pointCost} พอยท์หรือไม่?
              </p>

              <div className="flex justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowConfirmModal(false)}
                  disabled={joining}
                  className="px-4 py-2 border rounded-lg hover:bg-gray-100 disabled:opacity-60"
                >
                  ยกเลิก
                </button>
                <button
                  type="button"
                  disabled={joining}
                  onClick={() => {
                    void handleJoin();
                  }}
                  className="inline-flex min-w-[5.5rem] items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-paseo text-white font-semibold disabled:opacity-70"
                >
                  {joining && <span className="paseo-spinner" aria-hidden />}
                  {joining ? "กำลังแลก..." : "ยืนยัน"}
                </button>
              </div>
            </div>
          </div>
        </div>
        )}

        {/* ✅ Modal หลังแลกรางวัลสำเร็จ */}
        <UseRewardModal
          show={showUseModal}
          onClose={() => setShowUseModal(false)}
          userRewardId={userRewardId}
        />


      </div>
    </div>
  );
}

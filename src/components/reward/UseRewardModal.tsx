"use client";

import { useEffect, useState } from "react";
import { fetchWithAuth } from "@/lib/fetchWithAuth"
import { useRouter } from "next/navigation";
import Image from "next/image";
import RedeemCodeTabs from "@/components/coupon/RedeemCodeTabs";

interface UseRewardModalProps {
  show: boolean;
  onClose: () => void;
  userRewardId: string | null;
}

export default function UseRewardModal({ show, onClose, userRewardId }: UseRewardModalProps) {
  const API_URL =
    process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ||
    "https://admin.thepaseo.co.th/api";
  const router = useRouter();
  const [reward, setReward] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showConfirm, setShowConfirm] = useState(false);
  const [usingReward, setUsingReward] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

    useEffect(() => {
      if (show) {
        document.body.style.overflow = "hidden";
      } else {
        document.body.style.overflow = "";
      }

      return () => {
        document.body.style.overflow = "";
      };
    }, [show]);

    // ⭐ รีเซ็ตสถานะ modal ทุกครั้งที่เปิด
    useEffect(() => {
      if (show) {
        setLoading(true);
        setError(null);
        setReward(null);
      }
    }, [show]);

    // ⭐ โหลดข้อมูลใหม่ทุกครั้งที่ userRewardId เปลี่ยน
    useEffect(() => {
      if (!show || !userRewardId) return;

      async function fetchReward() {
        try {
          const res = await fetchWithAuth(`${API_URL}/profile/reward/${userRewardId}`);
          const text = await res.text();
          let data: { error?: string } | null = null;
          try {
            data = text ? JSON.parse(text) : null;
          } catch {
            throw new Error("เซิร์ฟเวอร์ตอบกลับไม่ถูกต้อง กรุณาลองใหม่");
          }
          if (!res.ok) {
            throw new Error(
              (data && typeof data === "object" && "error" in data && data.error) ||
                "ไม่สามารถโหลดข้อมูลรางวัลได้"
            );
          }
          setReward(data);
        } catch (err: any) {
          setError(err.message);
          setReward(null);
        } finally {
          setLoading(false);
        }
      }

      fetchReward();
    }, [show, userRewardId]);


  async function handleUseReward() {
    if (!reward || !userRewardId) return;
    setUsingReward(true);
    try {
      const res = await fetchWithAuth(`${API_URL}/reward/${userRewardId}/use`, {
        method: "POST",
      });
      const text = await res.text();
      let data: { error?: string } = {};
      try {
        data = text ? JSON.parse(text) : {};
      } catch {
        throw new Error("เซิร์ฟเวอร์ตอบกลับไม่ถูกต้อง กรุณาลองใหม่");
      }

      if (!res.ok) throw new Error(data.error || "ไม่สามารถใช้รางวัลได้");

      // ✅ ตั้งค่าหลังใช้สำเร็จ (สอดคล้องกับหน้า profile/reward/[id])
      setSuccessMessage("✅ ใช้รางวัลเรียบร้อยแล้ว");
      setReward({
        ...reward,
        used: true,
        usedAt: new Date().toISOString(),
        status: "REDEEMED",
      });
      setShowConfirm(false);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setUsingReward(false);
    }
  }

  function handleSuccessClose() {
    setSuccessMessage(null);
    onClose();
    router.push("/profile/reward");
  }

  if (!show) return null;

  return (
    <>
      <div className="fixed inset-0 z-50 overflow-y-auto overscroll-contain bg-black/50">
        <div className="relative mx-auto min-h-full w-full max-w-2xl bg-white pb-28">
          {error && <p className="text-center p-6 text-red-500">{error}</p>}

          {reward && (
            <div className="relative">
              <button
                onClick={onClose}
                className="absolute top-6 right-6 z-10 h-8 w-8 rounded-full border border-gray-300 text-xl font-bold md:top-10 md:right-10"
              >
                X
              </button>

              <div className="px-4 pt-4 md:px-8 md:pt-8">
                <RedeemCodeTabs
                  redeemCode={reward.redeemCode}
                  label="รหัสสำหรับใช้รางวัล"
                />
              </div>

              <div className="p-4 md:p-8">
                {reward.reward?.imageUrl && (
                  <Image
                    width={600}
                    height={600}
                    src={reward.reward.imageUrl}
                    alt={reward.reward.name}
                    className="h-auto w-full rounded-xl object-cover"
                    unoptimized
                    priority
                    placeholder="blur"
                    blurDataURL="/blur-placeholder.jpg"
                  />
                )}
              </div>

              <div className="px-4 pt-0 md:px-8">
                <div className="flex flex-col items-start gap-4 rounded-lg bg-white p-4">
                  <h1 className="text-sm font-bold">{reward.reward?.name}</h1>

                  {reward.reward?.description && (
                    <div
                      className="prose max-w-none text-sm text-gray-700"
                      dangerouslySetInnerHTML={{ __html: reward.reward?.description }}
                    />
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {reward && (
        <div className="fixed bottom-0 left-0 right-0 z-[55] mx-auto w-full max-w-2xl border-t bg-white p-4 pb-safe-action md:p-6">
            {!reward.used && (
              <button
                onClick={() => setShowConfirm(true)}
                className="btn-main w-full"
              >
                กดใช้รางวัลนี้
              </button>
            )}
            {reward.used && (
              <p className="text-center font-medium text-green-600">
                ✅ ใช้แล้วเมื่อ{" "}
                {reward.usedAt
                  ? new Date(reward.usedAt).toLocaleString("th-TH")
                  : "ไม่ทราบเวลา"}
              </p>
            )}
          </div>
      )}

      {showConfirm && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 px-4">
          <div className="w-80 space-y-4 rounded-xl bg-white p-6 text-center shadow-lg">
            <h2 className="text-xl font-bold">ยืนยันการใช้รางวัล</h2>
            <p className="text-sm text-gray-600">
              เมื่อกดยืนยันแล้วจะไม่สามารถย้อนกลับได้
            </p>

            <div className="mt-4 flex justify-center gap-2">
              <button
                onClick={() => setShowConfirm(false)}
                className="rounded-lg border px-4 py-2 text-gray-600 hover:bg-gray-100"
              >
                ยกเลิก
              </button>
              <button
                onClick={handleUseReward}
                disabled={usingReward}
                className="rounded-lg bg-paseo px-4 py-2 text-white hover:bg-paseo-dark"
              >
                {usingReward ? "กำลังใช้..." : "ยืนยันใช้รางวัล"}
              </button>
            </div>
          </div>
        </div>
      )}

      {successMessage && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-sm rounded-xl bg-white p-6 text-center shadow-md">
            <h2 className="mb-2 text-lg font-semibold">{successMessage}</h2>
            <p className="mb-4 text-gray-600">คุณสามารถกลับไปยังหน้ารางวัลของคุณได้</p>

            <button
              onClick={handleSuccessClose}
              className="rounded-lg bg-paseo px-4 py-2 font-semibold text-white transition hover:bg-paseo-dark"
            >
              ตกลง
            </button>
          </div>
        </div>
      )}
    </>
  );
}

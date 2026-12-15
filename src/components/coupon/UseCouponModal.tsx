"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { fetchWithAuth } from "@/lib/fetchWithAuth";
import RedeemCodeTabs from "@/components/coupon/RedeemCodeTabs";

interface UseCouponModalProps {
  show: boolean;
  onClose: () => void;
  userCouponId: string | null;
  initialRedeemCode?: string | null;
}

export default function UseCouponModal({
  show,
  onClose,
  userCouponId,
  initialRedeemCode = null,
}: UseCouponModalProps) {
  const API_URL =
    process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ||
    "https://admin.thepaseo.co.th/api";
  const router = useRouter();
  const [coupon, setCoupon] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showConfirm, setShowConfirm] = useState(false);
  const [usingCoupon, setUsingCoupon] = useState(false);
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

  useEffect(() => {
    if (!show || !userCouponId) return;

    async function fetchCoupon() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetchWithAuth(
          `${API_URL}/profile/usercoupon/${userCouponId}`
        );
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
              "ไม่สามารถโหลดข้อมูลคูปองได้"
          );
        }
        setCoupon(data);
      } catch (err: any) {
        setError(err.message);
        setCoupon(null);
      } finally {
        setLoading(false);
      }
    }
    fetchCoupon();
  }, [show, userCouponId]);

  async function handleUseCoupon() {
    if (!coupon || !userCouponId) return;
    setUsingCoupon(true);
    try {
      const res = await fetchWithAuth(`${API_URL}/coupon/${userCouponId}/use`, {
        method: "POST",
      });
      const text = await res.text();
      let data: { error?: string } = {};
      try {
        data = text ? JSON.parse(text) : {};
      } catch {
        throw new Error("เซิร์ฟเวอร์ตอบกลับไม่ถูกต้อง กรุณาลองใหม่");
      }

      if (!res.ok) throw new Error(data.error || "ไม่สามารถใช้คูปองได้");

      // ✅ ตั้งค่าหลังใช้สำเร็จ
      setSuccessMessage("✅ ใช้คูปองเรียบร้อยแล้ว");
      setCoupon({
        ...coupon,
        used: true,
        usedAt: new Date().toISOString(),
      });
      setShowConfirm(false);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setUsingCoupon(false);
    }
  }

  function handleSuccessClose() {
    setSuccessMessage(null);
    onClose();
    router.push("/profile/coupon");
  }

  if (!show) return null;

  return (
    <>
      <div className="fixed inset-0 z-[90] overflow-y-auto overscroll-contain bg-black/50">
        <div className="relative mx-auto min-h-full w-full max-w-2xl bg-white pb-28">
          {loading && !coupon && !initialRedeemCode && (
            <p className="p-6 text-center text-sm text-gray-500">กำลังโหลดรหัสคูปอง...</p>
          )}
          {error && <p className="text-center p-6 text-red-500">{error}</p>}

          {(coupon || initialRedeemCode) && (
            <div className="relative">
              <button
                onClick={onClose}
                className="absolute top-6 right-6 z-10 h-8 w-8 rounded-full border border-gray-300 text-xl font-bold md:top-10 md:right-10"
              >
                X
              </button>

              <div className="px-4 pt-4 md:px-8 md:pt-8">
                <RedeemCodeTabs redeemCode={coupon?.redeemCode || initialRedeemCode} />
              </div>

              <div className="p-4 md:p-8">
                {coupon?.coupon?.imageUrl && (
                  <Image
                    width={600}
                    height={600}
                    src={coupon.coupon.imageUrl}
                    alt={coupon.coupon.name}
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
                  {coupon?.coupon?.expiresAt && (
                    <p className="text-sm text-gray-500">
                      หมดอายุ:{" "}
                      {new Date(coupon.coupon.expiresAt).toLocaleDateString("th-TH")}
                    </p>
                  )}

                  {coupon?.coupon?.name && (
                    <h1 className="text-sm font-bold">{coupon.coupon.name}</h1>
                  )}

                  {coupon?.coupon?.description && (
                    <div
                      className="prose max-w-none text-sm text-gray-700"
                      dangerouslySetInnerHTML={{ __html: coupon.coupon.description }}
                    />
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {coupon && (
        <div className="fixed bottom-0 left-0 right-0 z-[95] mx-auto w-full max-w-2xl border-t bg-white p-4 pb-safe-action md:p-6">
            {!coupon.used && (
              <button
                onClick={() => setShowConfirm(true)}
                className="btn-main w-full"
              >
                กดใช้คูปองนี้
              </button>
            )}
            {coupon.used && (
              <p className="text-center font-medium text-green-600">
                ✅ ใช้แล้วเมื่อ{" "}
                {coupon.usedAt
                  ? new Date(coupon.usedAt).toLocaleString("th-TH")
                  : "ไม่ทราบเวลา"}
              </p>
            )}
          </div>
      )}

      {showConfirm && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 px-4">
          <div className="w-80 space-y-4 rounded-xl bg-white p-6 text-center">
            <h2 className="text-xl font-bold">ยืนยันการใช้คูปอง</h2>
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
                onClick={handleUseCoupon}
                disabled={usingCoupon}
                className="rounded-lg bg-paseo px-4 py-2 text-white hover:bg-paseo-dark"
              >
                {usingCoupon ? "กำลังใช้..." : "ยืนยันใช้คูปอง"}
              </button>
            </div>
          </div>
        </div>
      )}

      {successMessage && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-sm rounded-xl bg-white p-6 text-center">
            <h2 className="mb-2 text-lg font-semibold">{successMessage}</h2>
            <p className="mb-4 text-gray-600">
              คุณสามารถกลับไปยังหน้าคูปองของคุณได้
            </p>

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

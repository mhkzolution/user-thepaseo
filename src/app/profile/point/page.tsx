"use client";

import { useState, useEffect } from "react";
import Loading from "@/components/loading";
import { fetchWithAuth } from "@/lib/fetchWithAuth"
import { loginUrlForPath } from "@/lib/auth-destination"
import Image from "next/image";

import { MdDiscount } from "react-icons/md";
import { FaClock } from "react-icons/fa";
import { FaReceipt } from "react-icons/fa";

/* ================= TYPES ================= */
type PointTransaction = {
  id: string;
  type: string;
  amount: number;
  balanceAfter: number;
  description?: string;
  createdAt: string;
  receipt: {
    amount: number;
    status: string;
    rejectReason: string;
    shopName: string;
    branchName: string;
  };
};

type UserCoupon = {
  id: string;
  used: boolean;
  assignedAt: string;
  coupon: {
    id: string;
    code: string;
    name: string;
    expiresAt: string;
    shops?: { name: string }[];
    branches?: { name: string }[];
  };
};

/* ================= COMPONENT ================= */
export default function HistoryScorePage() {
  const API_URL =
    process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ||
    "https://admin.thepaseo.co.th/api";
  const [balance, setBalance] = useState(0);
  const [points, setPoints] = useState<PointTransaction[]>([]);
  const [coupons, setCoupons] = useState<UserCoupon[]>([]);
  const [loading, setLoading] = useState(false);

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [activeMainTab, setActiveMainTab] =
    useState<"Score" | "Coupon">("Score");
  const [selectedMonth, setSelectedMonth] = useState("");
  const [selectedYear, setSelectedYear] = useState("");

  const PAGE_SIZE = 20;

  /* ================= FETCH ================= */
  useEffect(() => {
    const fetchHistory = async () => {
      setLoading(true);
      try {
        const res = await fetchWithAuth(`${API_URL}/history?page=${page}&limit=${PAGE_SIZE}`);
        if (res.status === 401) {
          window.location.replace(
            loginUrlForPath(`${window.location.pathname}${window.location.search}`)
          );
          return;
        }
        if (!res.ok) throw new Error("Failed to fetch history");

        const data = await res.json();
        setBalance(data.balance || 0);
        setPoints(data.points || []);
        setCoupons(data.coupons || []);
        setTotalPages(data.totalPages || 1);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchHistory();
  }, [page]);

  /* ================= HELPERS ================= */
  const thaiMonths = [
    { value: "01", label: "มกราคม" },
    { value: "02", label: "กุมภาพันธ์" },
    { value: "03", label: "มีนาคม" },
    { value: "04", label: "เมษายน" },
    { value: "05", label: "พฤษภาคม" },
    { value: "06", label: "มิถุนายน" },
    { value: "07", label: "กรกฎาคม" },
    { value: "08", label: "สิงหาคม" },
    { value: "09", label: "กันยายน" },
    { value: "10", label: "ตุลาคม" },
    { value: "11", label: "พฤศจิกายน" },
    { value: "12", label: "ธันวาคม" },
  ];

  const getMonthYear = (dateString: string) => {
    const date = new Date(dateString);
    return {
      month: String(date.getMonth() + 1).padStart(2, "0"),
      year: String(date.getFullYear()),
    };
  };

  const getYears = () => {
    const years = new Set<string>();
    points.forEach((p) => years.add(getMonthYear(p.createdAt).year));
    coupons.forEach((c) => years.add(getMonthYear(c.assignedAt).year));
    return Array.from(years).sort((a, b) => Number(b) - Number(a));
  };

  const filteredPoints = points.filter((p) => {
    const { month, year } = getMonthYear(p.createdAt);
    return (
      (!selectedMonth || month === selectedMonth) &&
      (!selectedYear || year === selectedYear)
    );
  });

  const filteredCoupons = coupons.filter((c) => {
    const { month, year } = getMonthYear(c.assignedAt);
    return (
      (!selectedMonth || month === selectedMonth) &&
      (!selectedYear || year === selectedYear)
    );
  });

  /* ================= UI ================= */
  return (
    <>
      <h1 className="text-base font-semibold text-center mb-2">
        ประวัติการได้รับพอยท์
      </h1>

      {/* Tabs */}
      <div className="flex flex-row justify-between mb-4 bg-gray-100 rounded-xl p-2">
        <button
          className={`flex-1 py-2 px-2 rounded-xl text-sm font-bold ${
            activeMainTab === "Score"
              ? "bg-paseo text-white"
              : "text-gray-600"
          }`}
          onClick={() => setActiveMainTab("Score")}
        >
          พอยท์
        </button>
        <button
          className={`flex-1 py-2 px-2 rounded-xl text-sm font-bold ${
            activeMainTab === "Coupon"
              ? "bg-paseo text-white"
              : "text-gray-600"
          }`}
          onClick={() => setActiveMainTab("Coupon")}
        >
          คูปอง
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-row gap-2 mb-4">
        <select
          className="flex-1 p-2 rounded-xl border text-sm"
          value={selectedMonth}
          onChange={(e) => setSelectedMonth(e.target.value)}
        >
          <option value="">ทุกเดือน</option>
          {thaiMonths.map((m) => (
            <option key={m.value} value={m.value}>
              {m.label}
            </option>
          ))}
        </select>

        <select
          className="flex-1 p-2 rounded-xl border text-sm"
          value={selectedYear}
          onChange={(e) => setSelectedYear(e.target.value)}
        >
          <option value="">ทุกปี</option>
          {getYears().map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
      </div>

      {/* ================= TAB SCORE ================= */}
      {activeMainTab === "Score" && (
        <div>
          {loading ? (
            <Loading />
          ) : filteredPoints.length === 0 ? (
            <p className="text-sm text-gray-500 text-center">
              ยังไม่มีประวัติพอยท์
            </p>
          ) : (
            <div className="space-y-4 w-full">
              {filteredPoints.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-row items-center md:gap-4 gap-2 md:p-4 p-4 rounded-xl shadow-sm bg-white border"
                >
                  <div className="w-14 h-14 flex flex-row justify-center items-center bg-gray-100 p-2 rounded-full">
                    <FaReceipt size={24} className="text-paseo" />
                  </div>

                  <div className="flex flex-col w-full md:gap-2 gap-1">
                    <div className="w-full flex flex-row justify-between">
                      <div className="flex flex-row items-center gap-2">
                        <FaClock size={20} className="text-paseo" />
                        <p className="text-xs text-gray-500">
                          {new Date(p.createdAt).toLocaleString()}
                        </p>
                      </div>

                      <div className="flex flex-row gap-2">
                        <Image
                          src="/icon/icon-point.png"
                          alt="Thepaseo"
                          width={24}
                          height={24}
                          className="w-5 h-5 object-contain"
                          unoptimized
                          priority
                        />
                        <span
                          className={`font-bold text-sm ${
                            p.amount > 0 ? "text-paseo" : "text-red-500"
                          }`}
                        >
                          {p.amount > 0 ? `+${p.amount}` : p.amount}
                        </span>
                      </div>
                    </div>

                    <h3 className="text-sm font-bold line-clamp-2">
                      {p.description || "รายการพอยท์"}
                    </h3>

                    {p.type === "RECEIPT" && p.receipt && (
                      <div className="flex flex-col gap-0">
                        <div className="flex flex-col justify-between">
                          <span className="text-xs">
                            ร้านค้า: {p.receipt.shopName}
                          </span>
                          <span className="text-xs">
                            สาขา: {p.receipt.branchName}
                          </span>
                        </div>

                        <span className="text-sm text-gray-500">
                          สถานะ:{" "}
                          <span
                            className={
                              p.receipt.status === "APPROVED"
                                ? "text-paseo font-semibold"
                                : p.receipt.status === "REJECTED"
                                ? "text-red-600 font-semibold"
                                : "text-gray-600 font-semibold"
                            }
                          >
                            {p.receipt.status === "APPROVED"
                              ? "อนุมัติแล้ว"
                              : p.receipt.status === "REJECTED"
                              ? `ถูกปฏิเสธ (${p.receipt.rejectReason || "-"})`
                              : "รอตรวจสอบ ⏳"}
                          </span>
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex justify-between items-center mt-6">
              <button
                disabled={page === 1}
                onClick={() => setPage((p) => p - 1)}
                className="px-4 py-1 border rounded-xl disabled:opacity-50"
              >
                ◀ ก่อนหน้า
              </button>

              <span className="text-sm text-gray-600">
                หน้า {page} / {totalPages}
              </span>

              <button
                disabled={page === totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-4 py-1 border rounded-xl disabled:opacity-50"
              >
                ถัดไป ▶
              </button>
            </div>
          )}
        </div>
      )}

      {/* ================= TAB COUPON ================= */}
      {activeMainTab === "Coupon" && (
        <div>
          {loading ? (
            <Loading />
          ) : filteredCoupons.length === 0 ? (
            <p className="text-gray-500 text-center">ยังไม่มีคูปอง</p>
          ) : (
            <div className="space-y-4">
              {filteredCoupons.map((uc) => (
                <div
                  key={uc.id}
                  className="flex items-center gap-4 p-4 rounded-xl shadow-sm bg-white border relative"
                >
                  <div className="flex-shrink-0 p-2 bg-red-500 rounded-full">
                    <MdDiscount size={20} className="text-white" />
                  </div>

                  <div className="flex-1">
                    <h3 className="text-xs font-semibold">
                      {uc.coupon.name}
                    </h3>
                    <p className="text-xs text-gray-500">
                      หมดอายุ{" "}
                      {new Date(uc.coupon.expiresAt).toLocaleDateString()}
                    </p>

                    <div className="text-xs text-gray-500">
                      ร้านค้า:{" "}
                      {uc.coupon.shops?.map((s) => s.name).join(", ") || "-"}
                    </div>
                    <div className="text-xs text-gray-500">
                      สาขา:{" "}
                      {uc.coupon.branches?.map((b) => b.name).join(", ") || "-"}
                    </div>

                    <span
                      className={`absolute bottom-10 right-4 py-1 px-2 rounded-lg text-xs font-bold ${
                        uc.used
                          ? "text-gray-400 bg-gray-100"
                          : "bg-paseo text-white"
                      }`}
                    >
                      {uc.used ? "ใช้แล้ว" : "ยังไม่ใช้"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
}

// components/ProfileSetting/page.tsx
'use client';

import { useEffect, useState } from 'react';
import { fetchWithAuth } from "@/lib/fetchWithAuth"
import GreenCard from '@/components/GreenCard/page';
import { FaAddressCard } from "react-icons/fa";
import { FaEdit } from "react-icons/fa";
import Link from 'next/link';
interface ProfileSettingData {
  id: string;
  name: string;
  firstName: string;
  lastName: string;
  phone?: string;
  email?: string;
  dateOfBirth?: string;
  gender?: string;
  occupation?: string;
  branch?: { name: string };
  residenceType?: string;
  address: string;
  subDistrict?: string;
  district?: string;
  postalCode?: string;
  avatar?: string;
  point: number;
  totalSpending: number;
  referralCode: string;
  referredBy?: string;
}

export default function ProfileSetting() {
  const API_URL = process.env.NEXT_PUBLIC_API_URL!
  const [user, setUser] = useState<ProfileSettingData | null>(null);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const res = await fetchWithAuth(`${API_URL}/profile`);
        const data = await res.json();
        if (data.user) setUser(data.user);
      } catch {
        /* กัน unhandled rejection ใน LIFF / WebView */
      }
    };
    fetchUser();
  }, []);

  const rows: { label: string; value: string }[] = user
    ? [
        { label: "ชื่อ", value: `${user.firstName || user.name || ""} ${user.lastName || ""}`.trim() },
        { label: "อีเมลล์", value: user.email || "" },
        { label: "วันเกิด", value: user.dateOfBirth ? new Date(user.dateOfBirth).toLocaleDateString("th-TH") : "-" },
        { label: "เบอร์โทรศัพท์", value: user.phone || "" },
      ]
    : [];

  return (
    <GreenCard title="โปรไฟล์">
      <div className="profile-setting w-full overflow-hidden rounded-xl border border-gray-200 bg-gray-50">
        <div className="profile-setting-header flex flex-row items-center justify-between gap-2 px-4 py-3 border-b border-gray-200">
          <div className="profile-setting-header-1 flex min-w-0 flex-row items-center gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white border border-gray-200" aria-hidden="true">
              <FaAddressCard className="text-paseo" size={18} />
            </span>
            <span className="text-sm font-bold">โปรไฟล์</span>
          </div>

          <Link
            href="/profile/edit"
            className="profile-setting-header-2 flex shrink-0 items-center gap-1 rounded-full bg-paseo-hover px-3 py-1.5 text-xs font-bold text-paseo-dark transition-colors active:opacity-80"
          >
            <FaEdit size={14} aria-hidden="true" />
            แก้ไข
          </Link>
        </div>

        <dl className="profile-setting-items px-4 py-1">
          {user
            ? rows.map((row) => (
                <div
                  key={row.label}
                  className="profile-setting-item flex flex-row items-start gap-3 py-2.5 border-b border-gray-200 last:border-b-0"
                >
                  <dt className="w-24 shrink-0 text-xs text-gray-500">{row.label}</dt>
                  <dd className="min-w-0 flex-1 break-words text-xs font-medium text-black">
                    {row.value}
                  </dd>
                </div>
              ))
            : [0, 1, 2, 3].map((i) => (
                <div key={i} className="flex flex-row items-center gap-3 py-2.5" aria-hidden="true">
                  <div className="h-3 w-24 shrink-0 animate-pulse rounded bg-gray-200" />
                  <div className="h-3 flex-1 animate-pulse rounded bg-gray-200" />
                </div>
              ))}
        </dl>
      </div>
    </GreenCard>
  );
}

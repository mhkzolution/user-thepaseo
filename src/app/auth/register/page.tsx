'use client'

import { useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image';
import Link from 'next/link';
import React from 'react';
import OTPInputSimple from "@/components/ui/input-otp"
import { REGEXP_ONLY_DIGITS } from "input-otp"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import BannerRegister from "@/components/BannerRegister/page"
import HeaderMobile from '@/components/HeaderMobile/page';
import { AuthContext } from "@/contexts/AuthContext";

import ChoiceGroup from '@/components/form/ChoiceGroup'
import BirthdaySelect from '@/components/form/BirthdaySelect'
import FormField from '@/components/form/FormField'
import PostalCodeAddress from '@/components/address/PostalCodeAddress'
import BranchFilter from '@/components/branch/BranchFilter'
import { nearestBranch } from '@/lib/nearest-branch'

const fieldInputClass = "w-full py-4 px-4 border rounded-xl bg-white text-sm"
const stepPrimaryClass =
  "min-h-11 w-40% text-sm text-white px-2 pr-4 py-2 rounded-full flex flex-row gap-2 items-center justify-between bg-paseo shadow-sm transition-[box-shadow,filter] duration-200 ease-out hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-paseo-dark active:shadow-sm active:brightness-95 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none motion-reduce:transition-none"
const stepSecondaryClass =
  "min-h-11 w-40% text-sm text-white px-2 pl-4 py-2 rounded-full flex flex-row gap-2 items-center justify-between bg-paseo-dark shadow-sm transition-[box-shadow,filter] duration-200 ease-out hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-paseo-dark active:shadow-sm active:brightness-95 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none motion-reduce:transition-none"
const modalButtonClass =
  "shadow-sm transition-[box-shadow,filter] duration-200 ease-out hover:shadow-md active:brightness-95 disabled:cursor-not-allowed motion-reduce:transition-none"


import { FaArrowLeft, FaArrowRight } from "react-icons/fa6";
import { FaUser } from "react-icons/fa";

interface Interest {
  id: string;
  name: string;
}

interface Branch {
  id: string;
  name: string;
  type?: string;
  imageUrl?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  isActive?: boolean;
}

function finiteCoord(value: unknown): number | null {
  const coord = typeof value === "number" ? value : Number(value)
  return Number.isFinite(coord) ? coord : null
}

const HIDDEN_BRANCH_IDS = new Set([
  "c7522197-846f-412a-88db-4905bde06911", // บางนา
]);

function normalizeInterestsPayload(payload: unknown): Interest[] {
  const list = Array.isArray(payload)
    ? payload
    : payload && typeof payload === "object"
    ? Array.isArray((payload as any).data)
      ? (payload as any).data
      : Array.isArray((payload as any).interests)
      ? (payload as any).interests
      : []
    : [];

  return list
    .filter((i: any) => i && typeof i.id === "string" && typeof i.name === "string")
    .map((i: any) => ({ id: i.id, name: i.name }));
}

function normalizeBranchesPayload(payload: unknown): Branch[] {
  const list = Array.isArray(payload)
    ? payload
    : payload && typeof payload === "object"
    ? Array.isArray((payload as any).data)
      ? (payload as any).data
      : Array.isArray((payload as any).branches)
      ? (payload as any).branches
      : []
    : [];

  return list
    .filter((b: any) => b && typeof b.id === "string" && typeof b.name === "string")
    .map((b: any) => ({
      id: b.id,
      name: b.name,
      type: typeof b.type === "string" ? b.type : undefined,
      imageUrl: typeof b.imageUrl === "string" ? b.imageUrl : null,
      latitude: finiteCoord(b.latitude),
      longitude: finiteCoord(b.longitude),
      isActive: typeof b.isActive === "boolean" ? b.isActive : undefined,
    }));
}

function getTokenFromPayload(payload: unknown): string | null {
  if (!payload || typeof payload !== "object") return null;
  const obj = payload as Record<string, any>;
  if (typeof obj.token === "string" && obj.token) return obj.token;
  if (obj.data && typeof obj.data === "object" && typeof obj.data.token === "string") {
    return obj.data.token;
  }
  if (obj.result && typeof obj.result === "object" && typeof obj.result.token === "string") {
    return obj.result.token;
  }
  return null;
}

type FormState = {
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  gender: string;
  phone: string;
  email: string;
  occupation: string;
  residenceType: string;
  address: string;
  subDistrict: string;
  district: string;
  province: string;
  postalCode: string;
  branchId: string;
  referralCode: string;
  interests: string[];
}

export default function RegisterPage() {
  const API_URL = process.env.NEXT_PUBLIC_API_URL!
  const { refreshUser, setUser } = useContext(AuthContext)
  const router = useRouter()
  const [step, setStep] = useState(1)
  const [interests, setInterests] = useState<Interest[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [error, setError] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [otp, setOtp] = useState("")
  const [success, setSuccess] = useState(false)
  const [showOtpModal, setShowOtpModal] = useState(false)
  const [otpLoading, setOtpLoading] = useState(false)
  const [checkingPhone, setCheckingPhone] = useState(false)
  const [addressErrors, setAddressErrors] = useState<{ province?: string; district?: string; subDistrict?: string }>({})
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null)
  const [locating, setLocating] = useState(true)
  const locationTask = useRef<Promise<{ lat: number; lng: number } | null> | null>(null)

  const [form, setForm] = useState<FormState>({
    firstName: '',
    lastName: '',
    dateOfBirth: '',
    gender: '',
    phone: '',
    email: '',
    address: '',
    subDistrict: '',
    district: '',
    province: '',
    postalCode: '',
    branchId: "",
    occupation: '',
    residenceType: "",
    referralCode: '',
    interests: [],
  })

  const stepNames = ['ข้อมูลส่วนตัว', 'ที่อยู่', 'ข้อมูลเพิ่มเติม']
  const thaiPhoneRegex = /^0[689]\d{8}$/

  useEffect(() => {
    const task = new Promise<{ lat: number; lng: number } | null>((resolve) => {
      if (typeof navigator === "undefined" || !navigator.geolocation) {
        resolve(null)
        return
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => resolve(null),
        { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 }
      )
    })
    locationTask.current = task
    setLocating(true)
    task.then((next) => {
      setCoords(next)
      setLocating(false)
    })
  }, [])

  const assignedBranch = useMemo(
    () => (coords ? nearestBranch(coords.lat, coords.lng, branches) : null),
    [coords, branches]
  )
  const selectableBranches = useMemo(
    () =>
      branches.filter(
        (branch) => branch.isActive !== false && !branch.name.includes("บางนา")
      ),
    [branches]
  )

  useEffect(() => {
    if (!assignedBranch) return
    setForm((prev) =>
      prev.branchId === assignedBranch.id
        ? prev
        : { ...prev, branchId: assignedBranch.id }
    )
  }, [assignedBranch])

  const checkPhoneDuplicated = async (phone: string) => {
    const check = await fetch(`${API_URL}/auth/register/check-phone`, {
      credentials: "include",
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone }),
    })
    const checkData = await check.json()
    return {
      ok: check.ok,
      error: checkData?.error || "ไม่สามารถตรวจสอบเบอร์โทรได้",
    }
  }

  const sendOtp = async () => {
    setError("")

    const res = await fetch(`${API_URL}/auth/register/send-otp`, {
      credentials: "include",
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone: form.phone }),
    })

    const data = await res.json()

    if (!res.ok) {
      setError(data.error || "ไม่สามารถส่ง OTP ได้")
      return false
    }

    setOtpSent(true)
    return true
  }

  useEffect(() => {
    const fetchInterests = async () => {
      try {
        const res = await fetch(`${API_URL}/interests`, {
          method: "GET",
          cache: "no-store",
        });
        if (!res.ok) throw new Error("โหลดความสนใจไม่สำเร็จ");
        const data = await res.json();
        setInterests(normalizeInterestsPayload(data));
      } catch (error) {
        console.error("Error fetching interests:", error);
        setInterests([]);
      }
    };
    fetchInterests();
  }, [API_URL]);

  useEffect(() => {
    const fetchBranches = async () => {
      try {
        const res = await fetch(`${API_URL}/branch`, {
          credentials: "include",
        });
        if (!res.ok) throw new Error("โหลดสาขาไม่สำเร็จ");
        const data = await res.json();
        const normalized = normalizeBranchesPayload(data).filter(
          (branch) => !HIDDEN_BRANCH_IDS.has(branch.id)
        );
        setBranches(normalized);
      } catch (error) {
        console.error("โหลดสาขาไม่สำเร็จ:", error);
      }
    };
    fetchBranches();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
    if (name === "phone" && !thaiPhoneRegex.test(value)) {
      setError("กรุณากรอกเบอร์โทรศัพท์ให้ถูกต้อง (เช่น 0812345678)");
    } else {
      setError("");
    }
  }

  const toggleInterest = (id: string) => {
    setForm((prev) => ({
      ...prev,
      interests: prev.interests.includes(id)
        ? prev.interests.filter((x) => x !== id)
        : [...prev.interests, id],
    }))
  }

  const handlePrevStep = () => {
    setError('');
    setAddressErrors({});
    setStep(step - 1);
  };

  const handleNextStep = async () => {
    setError("")

    if (step === 1) {
      if (!thaiPhoneRegex.test(form.phone)) {
        setError("กรุณากรอกเบอร์โทรศัพท์ให้ถูกต้อง")
        return
      }

      // ✅ เช็คเบอร์ก่อน (กันหลุดอีกชั้น)
      const check = await checkPhoneDuplicated(form.phone)
      if (!check.ok) {
        setError(check.error)
        return
      }

      // ✅ ค่อยส่ง OTP
      const otpOk = await sendOtp()
      if (!otpOk) return

      setShowOtpModal(true)
      return
    }

    if (step === 2) {
      const addrErr: { province?: string; district?: string; subDistrict?: string } = {}
      if (!form.province.trim()) addrErr.province = "กรุณาเลือกจังหวัด"
      if (!form.district.trim()) addrErr.district = "กรุณาเลือกเขต / อำเภอ"
      if (!form.subDistrict.trim()) addrErr.subDistrict = "กรุณาเลือกแขวง / ตำบล"
      setAddressErrors(addrErr)
      if (Object.keys(addrErr).length > 0) return
    }

    setStep(step + 1)
  }

  useEffect(() => {
    if (step !== 1) return
    if (form.phone.length === 0) {
      setCheckingPhone(false)
      return
    }
    if (!thaiPhoneRegex.test(form.phone)) return

    const timer = setTimeout(async () => {
      try {
        setCheckingPhone(true)
        const result = await checkPhoneDuplicated(form.phone)
        if (!result.ok) {
          setError(result.error)
        } else if (error === "เบอร์นี้ลงทะเบียนแล้ว") {
          setError("")
        }
      } catch {
        setError("ไม่สามารถตรวจสอบเบอร์โทรได้")
      } finally {
        setCheckingPhone(false)
      }
    }, 400)

    return () => clearTimeout(timer)
  }, [form.phone, step])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess(false);

    if (!form.province.trim() || !form.district.trim() || !form.subDistrict.trim()) {
      setError("จังหวัด/เขต/แขวง ไม่ครบ — กรุณาย้อนกลับไปขั้นที่ 2 กรอกให้ครบ")
      return
    }

    const resolvedCoords = coords ?? (await locationTask.current)
    const nearest = resolvedCoords
      ? nearestBranch(resolvedCoords.lat, resolvedCoords.lng, branches)
      : null
    const branchId = nearest?.id || form.branchId
    if (!nearest && !selectableBranches.some((branch) => branch.id === branchId)) {
      setError("กรุณาเลือกสาขา")
      return
    }

    if (!form.interests.length) {
      setError('กรุณาเลือกความสนใจอย่างน้อยหนึ่งอย่าง');
      return;
    }

    try {
      const res = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: "include", // สำคัญมาก
        body: JSON.stringify({ ...form, branchId }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'เกิดข้อผิดพลาดในการสมัครสมาชิก');
        return;
      }

      const token = getTokenFromPayload(data);
      if (token) {
        localStorage.setItem("token", token);
        if (data?.user && typeof data.user === "object") {
          setUser(data.user);
          localStorage.setItem("user", JSON.stringify(data.user));
        }
        // refresh เบื้องหลัง เพื่อดึงข้อมูล user เต็มจาก /me แต่ไม่ block การเข้าใช้งาน
        void refreshUser();
        window.location.assign("/");
        return;
      }

      // fallback: ถ้า backend ยังไม่ส่ง token ให้กลับหน้า login
      router.push("/auth/login");
      
    } catch (err) {
      console.error(err);
      setError('เกิดข้อผิดพลาดในการสมัครสมาชิก');
    }
  };

  return (
    <div className="max-w-lg mx-auto md:py-0 py-6 pb-0 rounded-xl relative">

        <div className="fixed inset-x-0 top-0 overflow-hidden pt-2 pb-2 md:hidden z-50 bg-white/60 backdrop-blur-lg rounded-b-xl shadow-sm border border-gray-200 flex flex-col">
          <div className="relative flex flex-row justify-center">

            <div className="flex flex-row justify-center gap-2 h-min">
              <Image
                src="/logo.png"
                alt="Thepaseo"
                width={40}
                height={40}
                unoptimized
                priority
              />
            </div>
    
          </div>
        </div>

        <div className="md:pt-4 pt-10 mb-0 py-4 px-4 md:px-4">
          <BannerRegister />
        </div>

        <div className="relative z-50 m-0 w-full rounded-xl bg-white px-4 pt-4 pb-safe-clear-action shadow md:relative md:mb-20 md:p-10">
          <div className="mb-2 flex items-center justify-center gap-4">
            <Image
              src="/logo-paseo-register.png"
              width={46}
              height={46}
              unoptimized
              priority
              alt="ThePaseo"
            />
            <h2 className="text-center text-xl font-semibold">สมัครสมาชิก</h2>
          </div>

          <div className="mb-4 flex items-start justify-center">
            {stepNames.map((name, index) => (
              <div key={index} className="flex min-w-0 flex-1 flex-col items-center">
                <div
                  aria-current={step === index + 1 ? "step" : undefined}
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-all duration-300
                    ${step > index + 1 ? 'text-white' : ''}
                    ${step === index + 1 ? 'text-white font-bold' : ''}
                    ${step < index + 1 ? 'text-gray-600' : ''}`}
                  style={
                    step > index + 1 ? { backgroundColor: '#9DC93C' } :
                    step === index + 1 ? { backgroundColor: '#688e22' } :
                    { backgroundColor: '#ddd' }
                  }
                >
                  {step > index + 1 ? (
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  ) : (
                    index + 1
                  )}
                </div>
                <div className={`mt-1 px-0.5 text-center text-xs font-medium leading-tight ${step === index + 1 ? 'text-black' : 'text-gray-500'}`}>
                  {name}
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={handleSubmit}>
            {/* Step 1 */}
            {step === 1 && (
              <div className="flex flex-col gap-0 pb-16">
                <div className='flex flex-row gap-2'>
                  <FormField label="ชื่อ" required>
                    <Input
                      type="text"
                      placeholder="ชื่อของคุณ *"
                      name="firstName"
                      className={fieldInputClass}
                      onChange={handleChange}
                      value={form.firstName}
                      required
                    />
                  </FormField>
                  <FormField label="นามสกุล" required>
                    <Input
                      type="text"
                      placeholder="นามสกุลของคุณ *"
                      name="lastName"
                      className={fieldInputClass}
                      onChange={handleChange}
                      value={form.lastName}
                      required
                    />
                  </FormField>
                </div>

                <FormField label="วันเกิด" required>
                  <BirthdaySelect
                    roundedClassName="rounded-xl"
                    value={form.dateOfBirth}
                    onChange={(dateOfBirth) =>
                      setForm((prev) => ({ ...prev, dateOfBirth }))
                    }
                  />
                </FormField>

                <FormField label="เพศ" required>
                  <ChoiceGroup
                    label="เพศ"
                    value={form.gender}
                    onChange={(value) => setForm({ ...form, gender: value })}
                    options={[
                      { value: 'MALE', label: 'ชาย' },
                      { value: 'FEMALE', label: 'หญิง' },
                      { value: 'OTHER', label: 'อื่นๆ' },
                    ]}
                  />
                </FormField>

                <FormField label="เบอร์โทรศัพท์" required>
                  <Input
                    type="tel"
                    inputMode="numeric"
                    placeholder="เบอร์โทรศัพท์ (เช่น 0812345678)"
                    name="phone"
                    className={fieldInputClass}
                    onChange={handleChange}
                    onBlur={async () => {
                      if (!thaiPhoneRegex.test(form.phone)) return
                      setCheckingPhone(true)
                      try {
                        const result = await checkPhoneDuplicated(form.phone)
                        if (!result.ok) setError(result.error)
                      } finally {
                        setCheckingPhone(false)
                      }
                    }}
                    value={form.phone}
                    required
                  />
                  {error &&
                    (error.includes("เบอร์โทร") ||
                      error.includes("เบอร์นี้") ||
                      error.includes("บัญชีอื่น")) && (
                      <p className="text-red-500 text-sm">{error}</p>
                    )}
                  {!error && checkingPhone && (
                    <p className="text-gray-500 text-sm">กำลังตรวจสอบเบอร์โทร...</p>
                  )}
                </FormField>

                <FormField label="อีเมล" required>
                  <Input
                    type="email"
                    placeholder="อีเมล *"
                    name="email"
                    className={fieldInputClass}
                    onChange={handleChange}
                    value={form.email}
                    required
                  />
                </FormField>
              </div>
            )}

            {/* Step 2 */}
            {step === 2 && (
              <div className="flex flex-col gap-0 pb-20">
                <FormField label="อาชีพ" required>
                  <ChoiceGroup
                    label="อาชีพ"
                    value={form.occupation}
                    onChange={(value) => setForm({ ...form, occupation: value })}
                    options={[
                      { value: 'STUDENT', label: 'นักศึกษา' },
                      { value: 'PRIVATE_EMPLOYEE', label: 'พนักงานเอกชน' },
                      { value: 'STATE_ENTERPRISE', label: 'พนักงานรัฐวิสาหกิจ' },
                      { value: 'FREELANCER', label: 'อาชีพอิสระ' },
                      { value: 'BUSINESS_OWNER', label: 'เจ้าของกิจการ' },
                      { value: 'HOMEMAKER', label: 'พ่อบ้าน - แม่บ้าน' },
                      { value: 'OTHER', label: 'อื่นๆ' },
                    ]}
                  />
                </FormField>

                <FormField label="ที่อยู่ (ไม่บังคับ)">
                  <Input
                    name="address"
                    placeholder="ที่อยู่"
                    className={`${fieldInputClass} mb-2`}
                    onChange={handleChange}
                    value={form.address}
                  />
                </FormField>
                <PostalCodeAddress
                  inputClassName={fieldInputClass}
                  value={{
                    province: form.province,
                    district: form.district,
                    subDistrict: form.subDistrict,
                    postalCode: form.postalCode,
                  }}
                  onChange={(addr) => {
                    setForm((f) => ({
                      ...f,
                      province: addr.province || "",
                      district: addr.district || "",
                      subDistrict: addr.subDistrict || "",
                      postalCode: addr.postalCode || "",
                    }))
                    setAddressErrors((prev) => {
                      const next = { ...prev }
                      if (addr.province) delete next.province
                      if (addr.district) delete next.district
                      if (addr.subDistrict) delete next.subDistrict
                      return next
                    })
                  }}
                />
                {addressErrors.province && (
                  <p className="pl-2 text-xs text-red-500">{addressErrors.province}</p>
                )}
                {addressErrors.district && (
                  <p className="pl-2 text-xs text-red-500">{addressErrors.district}</p>
                )}
                {addressErrors.subDistrict && (
                  <p className="pl-2 text-xs text-red-500">{addressErrors.subDistrict}</p>
                )}
              </div>
            )}

            {/* Step 3 */}
            {step === 3 && (
              <div className="flex flex-col gap-4 pb-10">
                {locating && (
                  <p className="text-sm text-gray-600">กำลังหาสาขาที่ใกล้คุณ...</p>
                )}
                {!locating && assignedBranch && (
                  <p className="text-sm text-gray-800">
                    สาขาที่ใกล้คุณ: {assignedBranch.name}
                  </p>
                )}
                {!locating && !assignedBranch && (
                  <FormField label="สาขา" required>
                    <div className="w-full min-w-0">
                      <BranchFilter
                        includeAll={false}
                        branches={selectableBranches}
                        selectedId={form.branchId || null}
                        onChange={(branchId) =>
                          setForm({ ...form, branchId: branchId || "" })
                        }
                      />
                    </div>
                  </FormField>
                )}
                <Input
                  name="referralCode"
                  type="text"
                  placeholder="รหัสผู้แนะนำ (ถ้ามี)"
                  value={form.referralCode}
                  onChange={handleChange}
                  className="rounded-xl"
                />
                <FormField label="ความสนใจ" required>
                  <div className="flex flex-wrap gap-2" role="group" aria-label="ความสนใจ">
                    {interests.map((interest) => {
                      const selected = form.interests.includes(interest.id)
                      return (
                        <button
                          key={interest.id}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => toggleInterest(interest.id)}
                          className={`rounded-xl border px-3 py-2 text-xs transition ${
                            selected
                              ? "border-paseo bg-paseo text-white"
                              : "border-gray-200 bg-white text-gray-700"
                          }`}
                        >
                          {interest.name}
                        </button>
                      )
                    })}
                  </div>
                </FormField>
                {error && <p className="mt-4 text-center text-sm text-red-500">{error}</p>}
              </div>
            )}

            <div className="pb-safe-action fixed bottom-0 left-0 z-40 flex w-full items-center justify-between rounded-t-xl border bg-white/60 px-4 pt-2 shadow-lg backdrop-blur-lg md:relative md:z-auto md:mt-4 md:border-none md:bg-transparent md:px-0 md:py-0 md:shadow-none">
              {step > 1 ? (
                <button
                  type="button"
                  onClick={handlePrevStep}
                  className={stepSecondaryClass}
                >
                ย้อนกลับ
                <FaArrowLeft color="#000" className="bg-white rounded-full p-1" size={24} aria-hidden />
                </button>
              ) : <div className="invisible"></div>}

              {step < 3 ? (
                <button
                  type="button"
                  onClick={handleNextStep}
                  className={stepPrimaryClass}
                >
                  <FaArrowRight color="#000" className="bg-white rounded-full p-1" size={24} aria-hidden />
                  ถัดไป
                </button>
              ) : (
                <button
                  type="submit"
                  className={stepPrimaryClass}
                >
                <FaUser color="#000" className="bg-white rounded-full p-1" size={24} aria-hidden />
                  สมัครสมาชิก
                </button>
              )}
            </div>
          </form>

          {showOtpModal && (
          <div
            className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-xs overlay p-4"
          >
            <div className="bg-white rounded-2xl p-6 w-full max-w-sm">
              <h3 className="text-lg font-semibold text-center mb-2">
                ยืนยัน OTP
              </h3>

              <p className="text-sm text-center text-gray-600 mb-4">
                ระบบได้ส่งรหัส OTP ไปที่ <br />
                <strong>{form.phone}</strong>
              </p>

              <OTPInputSimple
                value={otp}
                onChange={(val) => {
                  setOtp(val)
                  setError("")
                }}
              />

              {error && (
                <p className="text-red-500 text-sm text-center mb-2">
                  {error}
                </p>
              )}

              <div className="flex gap-2 mt-4">
                <Button
                  type="button"
                  variant="outline"
                  className={`w-1/2 bg-gray-100 ${modalButtonClass}`}
                  onClick={() => {
                    setShowOtpModal(false)
                    setOtp("")
                  }}
                >
                  ยกเลิก
                </Button>

                <Button
                  type="button"
                  className={`w-1/2 bg-paseo ${modalButtonClass}`}
                  disabled={otpLoading}
                  onClick={async () => {
                    setOtpLoading(true)

                    const res = await fetch(`${API_URL}/auth/register/verify-otp`, {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      credentials: "include",
                      body: JSON.stringify({
                        phone: form.phone,
                        otp,
                        purpose: "VERIFY_PHONE",
                      }),
                    })

                    const data = await res.json()
                    setOtpLoading(false)

                    if (!res.ok) {
                      setError(data.error || "OTP ไม่ถูกต้อง")
                      return
                    }

                    // ✅ OTP ผ่าน
                    setShowOtpModal(false)
                    setOtp("")
                    setStep(2) // 👈 ไป step ถัดไป
                  }}
                >
                  ยืนยัน
                </Button>
              </div>
            </div>
          </div>
        )}

          <div className="mb-4 mt-4 text-center md:mb-0">
            มีบัญชีอยู่แล้ว?{' '}
            <Link href="/auth/login" className="rounded-sm font-bold text-paseo focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-paseo-dark">เข้าสู่ระบบ</Link>
          </div>
        </div>
    </div>
  )
}

'use client';

import { useEffect, useState, useRef } from 'react';
import React from 'react';
import { useRouter } from 'next/navigation';
import { fetchWithAuth } from "@/lib/fetchWithAuth"
import Image from "next/image";
import BackButton from '@/components/BackButton/page';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import Loading from '@/components/loading';

import ChoiceGroup from '@/components/form/ChoiceGroup'
import BirthdaySelect from '@/components/form/BirthdaySelect'
import FormField from '@/components/form/FormField'
import PostalCodeAddress from '@/components/address/PostalCodeAddress'
import { lookupPostalCode } from '@/lib/thai-postal'
import { Camera } from "lucide-react";

interface Interest {
  id: string;
  name: string;
}

interface ProfileForm {
  avatar: string;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  dateOfBirth: string;
  gender: string;
  occupation: string;
  address: string;
  subDistrict: string;
  district: string;
  province: string;
  postalCode: string;
  interests: string[];
}

const GENDER_VALUES = new Set(["MALE", "FEMALE", "OTHER"]);
const OCCUPATION_VALUES = new Set([
  "STUDENT",
  "PRIVATE_EMPLOYEE",
  "STATE_ENTERPRISE",
  "FREELANCER",
  "BUSINESS_OWNER",
  "HOMEMAKER",
  "OTHER",
]);
const THAI_PHONE = /^0[689]\d{8}$/

function formatDateOnlyLocal(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export default function ProfileEditPage() {
  const API_URL = process.env.NEXT_PUBLIC_API_URL!
  const API_ORIGIN = API_URL.replace(/\/api\/?$/, "");
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [interests, setInterests] = useState<any[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false); // State for modal
  const [originalPhone, setOriginalPhone] = useState("");
  const [showOtpModal, setShowOtpModal] = useState(false);
  const [otp, setOtp] = useState("");
  const [otpError, setOtpError] = useState("");
  const [otpVerifiedForPhone, setOtpVerifiedForPhone] = useState("");
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<ProfileForm>({
    avatar: '',
    firstName: '',
    lastName: '',
    phone: '',
    email: '',
    dateOfBirth: '',
    gender: '',
    occupation: '',
    address: '',
    subDistrict: '',
    district: '',
    province: '',
    postalCode: '',
    interests: [],
  });

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const handleClickUpload = () => {
    fileInputRef.current?.click();
  };

  async function readResponseSafely(res: Response): Promise<any> {
    const contentType = res.headers.get("content-type") || ""
    if (contentType.includes("application/json")) {
      return res.json()
    }
    const text = await res.text()
    return { error: text || "Unexpected response format" }
  }

  function sanitizeProfilePayload(input: ProfileForm) {
    const trimmed = (v: string) => (typeof v === "string" ? v.trim() : "");
    const date =
      input.dateOfBirth && !Number.isNaN(new Date(input.dateOfBirth).getTime())
        ? input.dateOfBirth
        : "";

    return {
      avatar: trimmed(input.avatar) || undefined,
      firstName: trimmed(input.firstName),
      lastName: trimmed(input.lastName),
      phone: trimmed(input.phone) || undefined,
      email: trimmed(input.email) || undefined,
      dateOfBirth: date || null,
      gender: GENDER_VALUES.has(input.gender) ? input.gender : undefined,
      occupation: OCCUPATION_VALUES.has(input.occupation)
        ? input.occupation
        : undefined,
      address: trimmed(input.address) || null,
      subDistrict: trimmed(input.subDistrict) || null,
      district: trimmed(input.district) || null,
      province: trimmed(input.province) || null,
      postalCode: trimmed(input.postalCode) || null,
      interests: Array.isArray(input.interests)
        ? input.interests.filter(Boolean)
        : [],
    };
  }

  const toggleInterest = (id: string) => {
    setForm((prev) => {
      if (prev.interests.includes(id)) {
        return {
          ...prev,
          interests: prev.interests.filter((x) => x !== id),
        }
      }
      return {
        ...prev,
        interests: [...prev.interests, id],
      }
    })
  }

  const getAvatarSrc = (avatar?: string) => {
    if (!avatar) return "";
    if (avatar.startsWith("http://") || avatar.startsWith("https://")) return avatar;
    // รองรับค่าที่ admin คืนจาก makePublicUrl เช่น /uploads/user/xxx.png
    if (avatar.startsWith("/")) return `${API_ORIGIN}${avatar}`;
    // fallback กรณี API เก่าส่งเป็น filename อย่างเดียว
    return `${API_ORIGIN}/uploads/user/${avatar}`;
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);
    
    const fullName = `${form.firstName || ''}_${form.lastName || ''}`
      .trim()
      .replace(/\s+/g, '_')
      .toLowerCase();

    const fileName = `${fullName}_${Date.now()}`;

    formData.append('firstName', fileName || 'user');

    const res = await fetchWithAuth(`${API_URL}/profile/avatar`, {
      method: "POST",
      body: formData,
    })

    const data = await res.json();
    if (res.ok) {
      const nextAvatar = data.avatar || data.url || data.filename;
      setForm((prev) => ({ ...prev, avatar: nextAvatar }));
    } else {
      console.error('Upload error:', data.error);
      alert(data.error || 'อัปโหลดไม่สำเร็จ');
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      const userRes = await fetchWithAuth(`${API_URL}/profile`);
      const interestRes = await fetchWithAuth(`${API_URL}/interests`);
      const userData = await readResponseSafely(userRes);
      const interestsData = await readResponseSafely(interestRes);

      if (userData.user) {
        const savedPhone =
          typeof userData.user.phone === "string" ? userData.user.phone.trim() : "";
        setOriginalPhone(savedPhone);
        setForm({
          ...form,
          avatar: userData.user.avatar ?? form.avatar,
          firstName: userData.user.firstName ?? form.firstName,
          lastName: userData.user.lastName ?? form.lastName,
          phone: userData.user.phone ?? form.phone,
          email: userData.user.email ?? form.email,
          gender: userData.user.gender ?? form.gender,
          occupation: userData.user.occupation ?? form.occupation,
          address: userData.user.address ?? form.address,
          subDistrict: userData.user.subDistrict ?? form.subDistrict,
          district: userData.user.district ?? form.district,
          province: userData.user.province ?? form.province,
          postalCode: userData.user.postalCode ?? form.postalCode,
          dateOfBirth: userData.user.dateOfBirth
            ? formatDateOnlyLocal(new Date(userData.user.dateOfBirth))
            : '',
          interests: userData.user.interests?.map((i: any) => i.id) || [],
        });
      }
      setInterests(Array.isArray(interestsData) ? interestsData : []);
      setLoading(false);
    };
    fetchData();
  }, []);

  const saveProfile = async () => {
    setSaving(true);
    try {
      let res: Response;
      const payload = sanitizeProfilePayload(form);

      try {
        res = await fetchWithAuth(`${API_URL}/profile`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
      } catch {
        res = await fetchWithAuth(`${API_URL}/profile`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
      }

      if (res.ok) {
        setOriginalPhone(form.phone.trim());
        setIsModalOpen(true);
      } else {
        const data = await readResponseSafely(res);
        console.error('Update error:', data.error);
        alert(data.error || 'บันทึกไม่สำเร็จ');
      }
    } catch (err) {
      console.error("Profile update failed:", err);
      alert("ไม่สามารถบันทึกข้อมูลได้ กรุณาลองใหม่อีกครั้ง");
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const phone = form.phone.trim();
    const email = form.email.trim();

    if (!THAI_PHONE.test(phone)) {
      alert("กรุณากรอกเบอร์โทรศัพท์ให้ถูกต้อง (เช่น 0812345678)");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      alert("กรุณากรอกอีเมลให้ถูกต้อง");
      return;
    }
    if (!OCCUPATION_VALUES.has(form.occupation)) {
      alert("กรุณาเลือกอาชีพ");
      return;
    }

    const zip = form.postalCode.trim();
    if (!/^\d{5}$/.test(zip) || lookupPostalCode(zip).length === 0) {
      alert("กรุณากรอกรหัสไปรษณีย์ให้ถูกต้อง");
      return;
    }
    if (!form.province || !form.district || !form.subDistrict) {
      alert("กรุณาเลือกจังหวัด เขต และแขวงจากรหัสไปรษณีย์");
      return;
    }

    const needsOtp = phone !== originalPhone.trim() && phone !== otpVerifiedForPhone;
    if (needsOtp) {
      const dup = await fetch(`${API_URL}/auth/register/check-phone`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      const dupData = await dup.json().catch(() => ({}));
      if (!(dup.ok && dupData.ok === true)) {
        alert(dupData.error || "ไม่สามารถใช้เบอร์โทรศัพท์นี้ได้");
        return;
      }

      const res = await fetch(`${API_URL}/auth/register/send-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        alert(data.error || "ไม่สามารถส่ง OTP ได้");
        return;
      }
      setOtp("");
      setOtpError("");
      setShowOtpModal(true);
      return;
    }

    await saveProfile();
  };

  const handleModalClose = () => {
    setIsModalOpen(false);
    router.push('/profile');
  };

  if (loading) {
    return <Loading />;
  }

  return (
    <div className="h-full max-w-2xl mx-auto pt-10 p-0 mt-0 mb-4 md:mt-0 mb-4 bg-white">
      <div className="flex flex-row justify-start relative pt-4 pb-4 pl-2 rounded-t-xl">
        <h1 className="text-xl font-bold text-paseo">แก้ไขข้อมูลส่วนตัว</h1>
      </div>

      <div className="w-full rounded-xl flex flex-row justify-center relative my-0">
        <form onSubmit={handleSubmit} className="space-y-4 md:space-y-8">

          <div className="profile-image md:py-6 md:px-6 p-4 rounded-xl bg-gray-50 border border-gray-200 flex flex-col gap-2">
            <div className="mb-4 relative overflow-hidden">
              <p className="font-semibold mb-2">รูปโปรไฟล์</p>
              <div className="flex flex-col items-center gap-2">
                <div className="relative w-24 h-24">
                  {/* รูป */}
                  {form.avatar ? (
                    <Image
                      src={getAvatarSrc(form.avatar)}
                      alt="avatar"
                      fill
                      className="rounded-full object-cover border"
                      unoptimized
                      priority
                      placeholder="blur"
                      blurDataURL="/blur-placeholder.jpg"
                    />
                  ) : (
                    <div className="w-full h-full rounded-full bg-gray-200 flex items-center justify-center text-gray-400">
                      ไม่มีรูป
                    </div>
                  )}

                  {/* ปุ่ม + / กล้อง */}
                  <button
                    type="button"
                    onClick={handleClickUpload}
                    className="absolute bottom-0 right-0 bg-paseo text-white p-2 rounded-full hover:scale-105 transition"
                  >
                    <Camera size={16} />
                  </button>
                </div>

                {/* input ซ่อน */}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarChange}
                  className="hidden"
                />
              </div>
            </div>

            <div className='flex flex-row gap-2'>
              <FormField label="ชื่อ" required>
                <Input
                  type="text"
                  placeholder="ชื่อของคุณ *"
                  name="firstName"
                  className="w-full py-1 px-2 border rounded-xl bg-white text-xs"
                  value={form.firstName}
                  onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                  required
                />
              </FormField>

              <FormField label="นามสกุล" required>
                <Input
                  type="text"
                  placeholder="นามสกุลของคุณ *"
                  name="lastName"
                  className="w-full py-1 px-2 border rounded-xl bg-white text-xs"
                  value={form.lastName}
                  onChange={(e) => setForm({ ...form, lastName: e.target.value })}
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
                placeholder="เบอร์โทรศัพท์ *"
                name="phone"
                className="w-full py-1 px-2 border rounded-xl focus:outline-none focus:ring focus:ring-paseo text-xs bg-white"
                value={form.phone}
                onChange={(e) => {
                  const phone = e.target.value
                  setForm({ ...form, phone })
                  if (phone.trim() !== otpVerifiedForPhone) setOtpVerifiedForPhone("")
                }}
                required
              />
            </FormField>

            <FormField label="อีเมล" required>
              <Input
                type="email"
                placeholder="อีเมล *"
                name="email"
                className="w-full py-1 px-2 border rounded-xl focus:outline-none focus:ring focus:ring-paseo text-xs bg-white"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                required
              />
            </FormField>

          </div>
          
          
          <div className="profile-address md:py-6 md:px-6 p-4 rounded-xl bg-gray-50 border border-gray-200 flex flex-col gap-2">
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
                type="text"
                placeholder="ที่อยู่"
                name="address"
                className="w-full py-1 px-2 mb-2 border rounded-xl bg-white focus:outline-none focus:ring focus:ring-paseo text-xs"
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                value={form.address}
              />
            </FormField>

            <PostalCodeAddress
              value={{
                province: form.province,
                district: form.district,
                subDistrict: form.subDistrict,
                postalCode: form.postalCode,
              }}
              onChange={(addr) =>
                setForm((f) => ({
                  ...f,
                  province: addr.province || "",
                  district: addr.district || "",
                  subDistrict: addr.subDistrict || "",
                  postalCode: addr.postalCode || "",
                }))
              }
            />
          </div>

          <div className="profile-other md:py-6 md:px-6 p-4 rounded-xl bg-gray-50 border border-gray-200 flex flex-col gap-2">
            <div>
              <p className="text-sm block font-medium pl-2">ความสนใจ (ไม่บังคับ)</p>
              <div className="flex flex-wrap gap-2">
                {interests.map((i) => {
                  const selected = form.interests.includes(i.id);
                  return (
                    <Badge
                      key={i.id}
                      onClick={() => toggleInterest(i.id)}
                      className={cn(
                        "cursor-pointer rounded-full px-2 py-1 text-xs transition",
                        selected
                          ? "bg-paseo text-white hover:bg-paseo-hover"
                          : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                      )}
                    >
                      {i.name}
                    </Badge>
                  );
                })}
              </div>
            </div>
          </div>
          

          <Button type="submit" disabled={saving} className="w-full text-white p-3 rounded-xl bg-paseo">
            {saving ? "กำลังบันทึก..." : "บันทึก"}
          </Button>
        </form>
      </div>

      {showOtpModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 max-w-sm w-full">
            <h2 className="text-lg font-bold mb-2 text-center">ยืนยันเบอร์โทรศัพท์</h2>
            <p className="text-sm text-gray-600 text-center mb-4">
              ส่งรหัส OTP ไปที่ <strong>{form.phone}</strong>
            </p>
            <Input
              placeholder="กรอกรหัส OTP"
              className="rounded-xl"
              value={otp}
              onChange={(e) => {
                setOtp(e.target.value)
                setOtpError("")
              }}
            />
            {otpError && (
              <p className="text-red-500 text-sm mt-2 text-center">{otpError}</p>
            )}
            <div className="flex justify-center gap-3 mt-4">
              <Button
                type="button"
                variant="outline"
                className="bg-gray-200"
                onClick={() => setShowOtpModal(false)}
              >
                ยกเลิก
              </Button>
              <Button
                type="button"
                className="bg-paseo text-white"
                onClick={async () => {
                  const res = await fetch(`${API_URL}/auth/register/verify-otp`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ phone: form.phone.trim(), otp }),
                  })
                  const data = await res.json().catch(() => ({}))
                  if (!res.ok) {
                    setOtpError(data.error || "OTP ไม่ถูกต้อง")
                    return
                  }
                  setOtpVerifiedForPhone(form.phone.trim())
                  setShowOtpModal(false)
                  await saveProfile()
                }}
              >
                ยืนยัน OTP
              </Button>
            </div>
          </div>
        </div>
      )}

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 max-w-sm w-full">
            <h2 className="text-lg font-bold mb-2">อัปเดตข้อมูลสำเร็จ</h2>
            <p className="text-gray-600 mb-4">ข้อมูลส่วนตัวของคุณได้รับการอัปเดตเรียบร้อยแล้ว</p>
            <div className="flex justify-end">
              <Button
                onClick={handleModalClose}
                className="text-white p-2 rounded-xl bg-paseo"
              >
                ตกลง
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
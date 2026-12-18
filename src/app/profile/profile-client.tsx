//app/profile/profile-client.tsx
"use client";

import ProfileSetting from "@/components/ProfileSetting/page";
import LogoutButton from "@/components/logoutbutton/page";
import {
  ProfileMenuItem,
  ProfileMenuList,
  ProfileSection,
} from "@/components/ProfileSection/page";
import { DELETION_LABELS } from "@/lib/account-deletion-request";
import {
  MdBusiness,
  MdDeleteForever,
  MdDescription,
  MdGavel,
  MdHelpCenter,
  MdPrivacyTip,
} from "react-icons/md";

export default function ProfileClient({ user }: { user: any }) {
  return (
    <div className="flex flex-col gap-6 mt-2">
      <ProfileSection title="ตั้งค่าบัญชี">
        <ProfileSetting />
      </ProfileSection>

      <ProfileSection title="ความช่วยเหลือ">
        <ProfileMenuList>
          <ProfileMenuItem href="/help" icon={<MdHelpCenter size={22} />} title="Help Center" />
        </ProfileMenuList>
      </ProfileSection>

      <ProfileSection title="เกี่ยวกับ PaseoLife">
        <ProfileMenuList>
          <ProfileMenuItem
            href="/privacy"
            icon={<MdPrivacyTip size={22} />}
            title="นโยบายความเป็นส่วนตัว"
          />
          <ProfileMenuItem
            href="/terms"
            icon={<MdDescription size={22} />}
            title="ข้อกำหนดและเงื่อนไขการใช้งาน"
          />
          <ProfileMenuItem
            href="/business-information"
            icon={<MdBusiness size={22} />}
            title="ข้อมูลธุรกิจ"
          />
          <ProfileMenuItem
            href="/terms-of-service"
            icon={<MdGavel size={22} />}
            title="เงื่อนไขการใช้บริการ"
          />
          <ProfileMenuItem
            href="/delete-account"
            icon={<MdDeleteForever size={22} />}
            title={DELETION_LABELS.menuTitle}
          />
        </ProfileMenuList>
      </ProfileSection>

      <div className="pt-2">
        <LogoutButton
          iconSize={20}
          className="w-full flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white py-3 text-sm text-gray-500 transition-colors hover:bg-gray-50 hover:text-black active:bg-gray-100"
        />
      </div>
    </div>
  );
}

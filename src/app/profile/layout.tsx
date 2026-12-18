"use client";

import HeaderMobile from '@/components/HeaderMobile/page';
import UserProfile from "@/components/UserProfile/page";
import MenuProfile from "@/components/MenuProfile/page";
import StickyHeroShell from "@/components/StickyHeroShell/page";
import { usePathname } from "next/navigation";

export default function ProfileLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isEditPage = pathname === "/profile/edit";

  // Edit keeps a focused form (no profile card hero) but still clears the fixed header.
  if (isEditPage) {
    return (
      <div className="relative max-w-2xl mx-auto p-0 mb-20 md:mt-10 md:mb-4 mb-4 rounded-xl">
        <HeaderMobile />
        <div className="md:hidden h-16" aria-hidden />
        <div className="relative z-10 w-full bg-white p-4 pt-4 md:p-6 rounded-t-3xl shadow-sm">
          {children}
        </div>
      </div>
    );
  }

  return (
    <StickyHeroShell
      header={<HeaderMobile />}
      heroClassName="px-4 md:px-20 md:mt-16"
      hero={
        <div className="py-4 md:py-10">
          <UserProfile showOn="both" />
        </div>
      }
      contentClassName="p-4 pt-6 md:p-10"
    >
      <MenuProfile />
      <div className="pt-4">{children}</div>
    </StickyHeroShell>
  );
}

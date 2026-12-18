// components/NewHomePage.tsx
'use client';

import HomePopup from '@/components/HomePopup/page';
import RewardList from '@/components/RewardList/page';
import EventList from '@/components/EventList/page';
import CampaignList from '@/components/CampaignList/page';
import MiniGameList from '@/components/mini-game/MiniGameList';
import CouponList from '@/components/CouponList/page';
import BannerHome from "@/components/BannerHome/page"
import HeaderMobile from '@/components/HeaderMobile/page';
import UserProfile from '@/components/UserProfile/page';
import StickyHeroShell from '@/components/StickyHeroShell/page';

interface NewHomePageProps {
  user: {
    name: string | null;
    email: string | null;
    phone: string | null;
    point: number;
    referralCode: string | null;
    role: string;
    avatar: string | null;
    dateOfBirth: Date | null;
    gender: string | null;
    branch: string | null
    occupation: string | null;
  };
}

export default function NewHomePage(_props: NewHomePageProps) {
  return (
    <>
      <StickyHeroShell
        header={<HeaderMobile showBack={false} />}
        heroClassName="px-4 md:mt-16"
        hero={
          <>
            <div className="md:hidden pt-4 pb-0">
              <UserProfile showOn="both" />
            </div>
            <div className="py-4">
              <BannerHome />
            </div>
          </>
        }
        contentClassName="pt-4 p-4 md:p-10"
      >
        <div className="p-0 max-w-5xl mx-auto mb-6 empty:hidden">
          <MiniGameList hideWhenEmpty />
        </div>

        <div className="p-0 max-w-5xl mx-auto mb-6 empty:hidden">
          <CampaignList hideWhenEmpty />
        </div>

        <div className="p-0 max-w-5xl mx-auto mb-6 empty:hidden">
          <RewardList hideWhenEmpty />
        </div>

        <div className="p-0 max-w-5xl mx-auto mb-6 empty:hidden">
          <CouponList hideWhenEmpty />
        </div>

        <div className="p-0 max-w-5xl mx-auto mb-0 empty:hidden">
          <EventList hideExpired hideWhenEmpty />
        </div>
      </StickyHeroShell>

      <HomePopup />
    </>
  );
}

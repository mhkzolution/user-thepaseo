"use client";

import { useState, useEffect } from "react";
import axios from "axios";
import BannerUploadTerm from "@/components/BannerUploadTerm/page";
import HeaderMobile from '@/components/HeaderMobile/page';
import StickyHeroShell from '@/components/StickyHeroShell/page';
import Loading from "@/components/loading";

interface UploadTerm {
  id: string;
  description: string;
}

export default function UploadTermPage() {
  const API_URL = process.env.NEXT_PUBLIC_API_URL!
  const [term, setTerm] = useState<UploadTerm>({ id: "", description: "" });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchTerm = async () => {
      try {
        const response = await axios.get(`${API_URL}/admin/receipts/terms`);
        setTerm(response.data);
        setLoading(false);
      } catch (err) {
        setError("Failed to load terms");
        setLoading(false);
      }
    };
    fetchTerm();
  }, []);

  if (loading) {
    return (
      <Loading />
    );
  }

  if (error) {
    return (
      <StickyHeroShell
        header={<HeaderMobile showBack={true} />}
        heroClassName="md:mt-16"
        hero={<div className="md:hidden" aria-hidden />}
        contentClassName="min-h-dvh flex items-center justify-center shadow"
      >
        <div className="text-center text-red-500 p-4">{error}</div>
      </StickyHeroShell>
    );
  }

  return (
    <StickyHeroShell
      header={<HeaderMobile showBack={true} />}
      heroClassName="px-4 py-4 md:mt-16"
      hero={<BannerUploadTerm />}
      contentClassName="min-h-dvh shadow"
    >
      <div className="space-y-4 md:p-10 py-8 px-4 overflow-hidden">
        <h3 className="text-black text-base font-bold">เงื่อนไขการสะสมพอยท์</h3>

        {term.description ? (
          <div
            className="prose text-wrap text-sm mb-2 prose-ol:list-decimal prose-ol:pl-6 prose-ul:list-disc prose-ul:pl-6"
            dangerouslySetInnerHTML={{ __html: term.description }}
          />
        ) : (
          <p className="text-gray-500">No terms defined.</p>
        )}
      </div>
    </StickyHeroShell>
  );
}

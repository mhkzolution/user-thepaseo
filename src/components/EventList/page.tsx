"use client";

import { useEffect, useState } from "react";
import { fetchWithAuth } from "@/lib/fetchWithAuth"
import Link from "next/link";
import Image from "next/image";
import { BsClipboardCheck } from "react-icons/bs";
import Loading from "@/components/loading";
import { dateFromBangkokWallClock } from "@/lib/bangkokDate";
import { RiMegaphoneLine } from "react-icons/ri";
import React from "react";
import BranchBadge from "@/components/branch/BranchBadge";
import BranchFilter from "@/components/branch/BranchFilter";
import { useMemberBranches } from "@/lib/useMemberBranches";
import { useBranchFilterState } from "@/lib/usePreferredBranch";
import type { BranchRef } from "@/lib/branch-badge";

const noBranches: BranchRef[] = [];

type Event = {
  id: string;
  name: string;
  description?: string;
  imageUrl?: string;
  startDate: string;
  endDate: string;
  registrations: number;
  joined?: boolean;
  branches?: BranchRef[];
};


function isEventExpired(endDate: string): boolean {
  return new Date() > dateFromBangkokWallClock(endDate);
}

export default function EventList({
  shopId,
  hideExpired = false,
  showViewAllLink,
  hideWhenEmpty = false,
  enableBranchFilter = false,
}: {
  shopId?: string;
  hideExpired?: boolean;
  showViewAllLink?: boolean;
  hideWhenEmpty?: boolean;
  enableBranchFilter?: boolean;
}) {
  const API_URL = process.env.NEXT_PUBLIC_API_URL!
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const memberBranches = useMemberBranches();
  const branchFilter = useBranchFilterState(enableBranchFilter ? memberBranches : noBranches);

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const url = shopId
          ? `${API_URL}/event?shopId=${shopId}`
          : `${API_URL}/event`;

        const res = await fetchWithAuth(url);
        if (!res.ok) throw new Error("Failed to fetch events");
        const data: Event[] = await res.json();
        const visible = hideExpired
          ? data.filter((event) => !isEventExpired(event.endDate))
          : data;
        setEvents(visible);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchEvents();
  }, [shopId, hideExpired]);

  const viewAllLinkVisible = showViewAllLink ?? !shopId;
  const visibleEvents = enableBranchFilter && branchFilter.selectedId
    ? events.filter((event) => event.branches?.some((branch) => branch.id === branchFilter.selectedId))
    : events;

  if (loading) {
    return (
      <Loading />
    );
  }

  if (!events.length && hideWhenEmpty) return null;

  if (!events.length && !enableBranchFilter) {
    return (
      <div className="p-0 max-w-5xl mx-auto mb-6">
        <div className="flex flex-row items-end justify-between mb-3">
          <span className="text-base font-bold">กิจกรรม</span>
        </div>

        <div
          className="rounded-2xl border border-gray-100 bg-gray-50 p-4 text-center"
          role="status"
          aria-live="polite"
        >
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-paseo-hover">
            <RiMegaphoneLine className="text-paseo-dark" size={24} aria-hidden />
          </div>
          <p className="text-sm font-semibold text-gray-800">ยังไม่มีกิจกรรม</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full p-0 max-w-5xl mx-auto mb-0">
      <div className="flex flex-row items-end justify-between mb-3">
        <span className="text-base font-bold">กิจกรรม</span>
        {!shopId && viewAllLinkVisible && (
          <Link href="/event" className="bg-gray-100 px-2 py-1 rounded-full border border-gray-20 text-xs">
            ดูทั้งหมด
          </Link>
        )}
      </div>

      {enableBranchFilter && (
        <BranchFilter
          branches={memberBranches}
          selectedId={branchFilter.selectedId}
          selectionReady={branchFilter.ready}
          onChange={branchFilter.onChange}
        />
      )}

      {visibleEvents.length === 0 ? (
        <div className="rounded-2xl border border-gray-100 bg-gray-50 p-4 text-center">
          <p className="text-sm font-semibold text-gray-800">
            {branchFilter.selectedId ? "ยังไม่มีกิจกรรมในสาขานี้" : "ยังไม่มีกิจกรรม"}
          </p>
        </div>
      ) : (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-1 md:grid-cols-1 auto-rows-fr">
        {visibleEvents.map((r) => {
          const startDate = dateFromBangkokWallClock(r.startDate);
          const endDate = dateFromBangkokWallClock(r.endDate);
          const now = new Date();

          let status = "";
          if (now < startDate) {
            status = "เร็วๆนี้";
          } else if (now >= startDate && now <= endDate) {
            status = "กำลังจัด";
          } else if (now > endDate) {
            status = "สิ้นสุดแล้ว";
          }

          let buttonText = "";
          let buttonClass = "";
          let disabled = false;

          if (r.joined) {
            buttonText = "เข้าร่วมแล้ว";
            buttonClass = "bg-blue-500 text-white";
            disabled = true;
          } else if (now < startDate) {
            buttonText = "เร็วๆนี้";
            buttonClass = "bg-yellow-400 text-black";
            disabled = true;
          } else if (now >= startDate && now <= endDate) {
            buttonText = "เข้าร่วมกิจกรรม";
            buttonClass = "bg-paseo text-white";
          } else {
            buttonText = "สิ้นสุดแล้ว";
            buttonClass = "bg-gray-300 text-gray-600";
            disabled = true;
          }

          const formatThai = (date: Date) => {
            return new Intl.DateTimeFormat("th-TH", {
              timeZone: "Asia/Bangkok",
              day: "numeric",
              month: "long",
              year: "numeric",
            }).format(date);
          };

          return (
            <div className=" relative w-full flex flex-col" key={r.id}>

              <Link
                href={`/event/${r.id}`}
                className="paseo-press block"
                >
                <div className="embla__slide__number_campaign overflow-hidden bg-gray-100 border rounded-2xl flex items-stretch">
                  <div className="w-40% relative overflow-hidden">
                    <BranchBadge branches={r.branches} allBranches={memberBranches} />
                    <Image
                      src={r.imageUrl || "/main/no-image.png"}
                      alt={r.name}
                      width={300}
                      height={300}
                      sizes="(max-width: 768px) 40vw, 240px"
                      className="paseo-press-image w-full h-full rounded-l-xl aspect-square object-cover"
                      unoptimized
                      loading="lazy"
                      placeholder="blur"
                      blurDataURL="/blur-placeholder.jpg"
                    />
                  </div>

                <div className="flex flex-col w-60% md:p-4 p-2 gap-2 justify-between">

                  <div className="pt-0 flex flex-col flex-grow gap-2">
                    <h3 className="text-black text-sm md:text-xl font-bold line-clamp-1">
                      {r.name.length > 40 ? r.name.substring(0, 40) + "..." : r.name}
                    </h3>
                    <p className="text-xs md:text-sm text-gray-600 line-clamp-2 mb-2">
                      {formatThai(startDate)} - {formatThai(endDate)}
                    </p>
                  </div>

                  <div className="px-4 md:px-8">

                  <button
                    className={`py-2 w-full rounded-full text-sm md:text-base font-bold flex items-center justify-center gap-2 transition ${buttonClass}`}
                    disabled={disabled}
                  >
                    <BsClipboardCheck size={18} />
                    <span className="text-xs md:text-sm">{buttonText}</span>
                  </button>

                  </div>

                </div>

              </div>

                
              </Link>
            </div>
          );
        })}
      </div>
      )}
    </div>
  );
}

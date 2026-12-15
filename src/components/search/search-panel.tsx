"use client"

import { IoChevronForward, IoClose, IoTimeOutline } from "react-icons/io5"
import { MdArrowBackIos } from "react-icons/md"
import { suggestionLabel, type PopularItem, type RecentItem, type SearchGroups, type SearchSuggestion } from "@/lib/search-client"
import type { SearchCategory, SearchView } from "@/lib/search-ui"

const CATEGORIES: { id: SearchCategory; label: string }[] = [
  { id: "all", label: "ทั้งหมด" },
  { id: "shop", label: "ร้านค้า" },
  { id: "reward", label: "รางวัล" },
  { id: "coupon", label: "คูปอง" },
  { id: "event", label: "กิจกรรม" },
  { id: "campaign", label: "แคมเปญ" },
]

const GROUP_LABEL = {
  shops: "ร้านค้า",
  rewards: "รางวัล",
  coupons: "คูปอง",
  events: "กิจกรรม",
  campaigns: "แคมเปญ",
} as const

const GROUP_CATEGORY = {
  shops: "shop",
  rewards: "reward",
  coupons: "coupon",
  events: "event",
  campaigns: "campaign",
} as const

export function SearchPanel({
  inputRef,
  query,
  category,
  view,
  groups,
  suggestion,
  recent,
  popular,
  recentError,
  showBack,
  onQueryChange,
  onCompositionStart,
  onCompositionEnd,
  onCategory,
  onClear,
  onClose,
  onRetry,
  onSeeAll,
  onSubmit,
  onPickKeyword,
  onSuggestion,
  onDeleteRecent,
  onClearRecent,
}: {
  inputRef: React.RefObject<HTMLInputElement | null>
  query: string
  category: SearchCategory
  view: SearchView
  groups: SearchGroups
  suggestion: SearchSuggestion | null
  recent: RecentItem[]
  popular: PopularItem[]
  recentError: boolean
  showBack: boolean
  onQueryChange: (value: string) => void
  onCompositionStart: () => void
  onCompositionEnd: () => void
  onCategory: (category: SearchCategory) => void
  onClear: () => void
  onClose: () => void
  onRetry: () => void
  onSeeAll: (category: SearchCategory) => void
  onSubmit: () => void
  onPickKeyword: (keyword: string) => void
  onSuggestion: () => void
  onDeleteRecent: (id: string) => void
  onClearRecent: () => void
}) {
  return (
    <>
      <div className="flex shrink-0 items-center gap-2 px-4 pb-3 pt-3">
        {showBack ? (
          <button
            type="button"
            aria-label="ปิดการค้นหา"
            onClick={onClose}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-paseo transition duration-150 ease-out hover:bg-paseo-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#86B82F] active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100"
          >
            <MdArrowBackIos size={22} />
          </button>
        ) : null}
        <div className="relative min-w-0 flex-1">
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            onCompositionStart={onCompositionStart}
            onCompositionEnd={onCompositionEnd}
            onKeyDown={(event) => {
              if (event.key === "Enter") onSubmit()
            }}
            placeholder="ค้นหาร้านค้า คูปอง รางวัล กิจกรรม..."
            aria-label="คำค้นหา"
            className="h-11 w-full rounded-full border border-[#E5E7EB] bg-white pl-4 pr-11 text-sm text-gray-900 outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#86B82F]"
          />
          {query ? (
            <button
              type="button"
              aria-label="ล้างคำค้น"
              onClick={onClear}
              className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-gray-500 hover:bg-paseo-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#86B82F]"
            >
              <IoClose size={18} />
            </button>
          ) : null}
        </div>
        {showBack ? (
          <button
            type="button"
            onClick={onSubmit}
            className="h-11 shrink-0 rounded-full bg-paseo px-4 text-sm font-semibold text-white transition duration-150 ease-out hover:bg-paseo-hover hover:text-paseo-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#86B82F] active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100"
          >
            ค้นหา
          </button>
        ) : null}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
        <div className="mb-3 flex gap-2 overflow-x-auto">
          {CATEGORIES.map((item) => {
            const selected = item.id === category
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={selected}
                onClick={() => onCategory(item.id)}
                className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-semibold transition duration-150 ease-out focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#86B82F] motion-reduce:transition-none ${
                  selected ? "bg-paseo text-white" : "bg-white text-gray-800 hover:bg-paseo-hover"
                }`}
              >
                {item.label}
              </button>
            )
          })}
        </div>
        <SearchViewBody
          view={view}
          query={query}
          groups={groups}
          suggestion={suggestion}
          recent={recent}
          popular={popular}
          recentError={recentError}
          onRetry={onRetry}
          onClose={onClose}
          onSeeAll={onSeeAll}
          onPickKeyword={onPickKeyword}
          onSuggestion={onSuggestion}
          onDeleteRecent={onDeleteRecent}
          onClearRecent={onClearRecent}
        />
      </div>
    </>
  )
}

function SearchViewBody({
  view,
  query,
  groups,
  suggestion,
  recent,
  popular,
  recentError,
  onRetry,
  onClose,
  onSeeAll,
  onPickKeyword,
  onSuggestion,
  onDeleteRecent,
  onClearRecent,
}: {
  view: SearchView
  query: string
  groups: SearchGroups
  suggestion: SearchSuggestion | null
  recent: RecentItem[]
  popular: PopularItem[]
  recentError: boolean
  onRetry: () => void
  onClose: () => void
  onSeeAll: (category: SearchCategory) => void
  onPickKeyword: (keyword: string) => void
  onSuggestion: () => void
  onDeleteRecent: (id: string) => void
  onClearRecent: () => void
}) {
  if (view === "typing") {
    return <SearchPrompt />
  }

  if (view === "idle") {
    const showPrompt = popular.length === 0 && recent.length === 0
    return (
      <div className="flex flex-col gap-4">
        {popular.length > 0 ? (
          <section aria-label="คำค้นยอดนิยม">
            <div className="flex gap-2 overflow-x-auto">
              {popular.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onPickKeyword(item.keyword)}
                  className="shrink-0 rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-gray-800 hover:bg-paseo-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#86B82F]"
                >
                  {item.keyword}
                </button>
              ))}
            </div>
          </section>
        ) : null}
        {recent.length > 0 ? (
          <section aria-label="ค้นหาล่าสุด">
            <div className="mb-2 flex items-center justify-between gap-3">
              <h2 className="text-sm font-semibold text-gray-900">ค้นหาล่าสุด</h2>
              <button
                type="button"
                onClick={onClearRecent}
                className="text-sm font-semibold text-paseo-dark hover:text-paseo focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#86B82F]"
              >
                ล้างทั้งหมด
              </button>
            </div>
            <div className="flex flex-col">
              {recent.map((item) => (
                <div key={item.id} className="flex items-center gap-2 rounded-2xl px-2 py-2">
                  <IoTimeOutline className="shrink-0 text-gray-400" />
                  <button
                    type="button"
                    onClick={() => onPickKeyword(item.keyword)}
                    className="min-w-0 flex-1 truncate text-left text-sm text-gray-900 hover:text-paseo-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#86B82F]"
                  >
                    {item.keyword}
                  </button>
                  <button
                    type="button"
                    aria-label={`ลบ ${item.keyword}`}
                    onClick={() => onDeleteRecent(item.id)}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-gray-500 hover:bg-paseo-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#86B82F]"
                  >
                    <IoClose size={16} />
                  </button>
                </div>
              ))}
            </div>
          </section>
        ) : null}
        {recentError ? <p className="px-2 text-center text-sm text-gray-500">ประวัติการค้นหายังโหลดไม่ได้</p> : null}
        {showPrompt ? <SearchPrompt /> : null}
      </div>
    )
  }

  if (view === "loading") {
    return (
      <div className="flex flex-col gap-3" aria-busy="true" aria-label="กำลังค้นหา">
        <ShimmerCard />
        <ShimmerCard />
        <ShimmerCard />
      </div>
    )
  }

  if (view === "empty") {
    return (
      <div className="px-2 py-8 text-center">
        <p className="text-base font-semibold text-gray-900">ไม่พบสิ่งที่คุณค้นหา</p>
        <p className="mt-1 text-sm text-gray-600">ลองตรวจสอบคำค้นหา หรือใช้คำอื่นในการค้นหา</p>
        <p className="mt-3 text-sm font-medium text-paseo-dark">{query.trim()}</p>
        <SuggestionButton suggestion={suggestion} onSuggestion={onSuggestion} />
      </div>
    )
  }

  if (view === "error") {
    return (
      <div className="px-2 py-8 text-center">
        <p className="text-base font-semibold text-gray-900">ค้นหาไม่สำเร็จ</p>
        <p className="mt-1 text-sm text-gray-600">ลองค้นหาอีกครั้ง</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 rounded-full bg-paseo px-4 py-2 text-sm font-semibold text-white hover:bg-paseo-hover hover:text-paseo-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#86B82F] active:scale-[0.98] motion-reduce:active:scale-100"
        >
          ลองอีกครั้ง
        </button>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <SuggestionButton suggestion={suggestion} onSuggestion={onSuggestion} />
      {(Object.keys(GROUP_LABEL) as (keyof typeof GROUP_LABEL)[]).map((key) => {
        const group = groups[key]
        if (group.total === 0) return null
        return (
          <section key={key} aria-label={GROUP_LABEL[key]}>
            <div className="mb-2 flex items-center justify-between gap-3">
              <h2 className="text-sm font-semibold text-gray-900">
                {GROUP_LABEL[key]} <span className="text-gray-500">{group.total}</span>
              </h2>
              {group.total > group.items.length ? (
                <button
                  type="button"
                  onClick={() => onSeeAll(GROUP_CATEGORY[key])}
                  className="text-sm font-semibold text-paseo-dark hover:text-paseo focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#86B82F]"
                >
                  ดูทั้งหมด
                </button>
              ) : null}
            </div>
            <div className="flex flex-col gap-2">
              {group.items.map((item) => (
                <a
                  key={item.id}
                  href={item.href}
                  onClick={onClose}
                  className="flex items-center gap-3 rounded-2xl px-2 py-2 transition duration-150 ease-out hover:bg-paseo-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#86B82F] active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100"
                >
                  <img
                    src={item.imageUrl || "/main/no-image.png"}
                    alt=""
                    className="h-14 w-14 shrink-0 rounded-xl object-cover"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 text-sm font-semibold text-gray-900">{item.title}</span>
                    <span className="block truncate text-xs text-gray-500">{item.subtitle}</span>
                  </span>
                  <IoChevronForward className="shrink-0 text-gray-400" />
                </a>
              ))}
            </div>
          </section>
        )
      })}
    </div>
  )
}

function SearchPrompt() {
  return (
    <p className="px-2 py-8 text-center text-sm text-gray-600">
      พิมพ์เพื่อค้นหาร้านค้า รางวัล คูปอง กิจกรรม และแคมเปญ
    </p>
  )
}

function SuggestionButton({
  suggestion,
  onSuggestion,
}: {
  suggestion: SearchSuggestion | null
  onSuggestion: () => void
}) {
  if (!suggestion) return null
  return (
    <button
      type="button"
      onClick={onSuggestion}
      className="text-left text-sm font-semibold text-paseo-dark hover:text-paseo focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#86B82F]"
    >
      {suggestionLabel(suggestion)}
    </button>
  )
}

function ShimmerCard() {
  return (
    <div className="flex items-center gap-3 rounded-2xl px-2 py-2">
      <div className="paseo-shimmer h-14 w-14 shrink-0 rounded-xl" />
      <div className="min-w-0 flex-1">
        <div className="paseo-shimmer h-4 w-3/4 rounded" />
        <div className="paseo-shimmer mt-2 h-3 w-1/2 rounded" />
      </div>
    </div>
  )
}

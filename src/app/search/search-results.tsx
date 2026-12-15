"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { IoChevronForward } from "react-icons/io5"
import HeaderMobile from "@/components/HeaderMobile/page"
import { fetchWithAuth } from "@/lib/fetchWithAuth"
import {
  SearchClientError,
  fetchSearch,
  suggestionLabel,
  pageSearchRequest,
  type SearchGroups,
  type SearchPayload,
  type SearchFetcher,
} from "@/lib/search-client"
import {
  apiCategoryFor,
  pageCount,
  pageWindow,
  parseSearchLocation,
  RESULT_GROUPS,
  searchPageCorrection,
  searchPageHref,
  selectedTotal,
  showAllCategoryLink,
  showPagination,
  visibleGroups,
  type PageCategory,
  type ResultGroupKey,
} from "@/lib/search-page"
import { shouldApplyResponse } from "@/lib/search-ui"

const LABELS: Record<PageCategory, string> = {
  all: "ทั้งหมด",
  shops: "ร้านค้า",
  rewards: "รางวัล",
  coupons: "คูปอง",
  events: "กิจกรรม",
  campaigns: "แคมเปญ",
}

function apiBase() {
  return process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ?? ""
}

const searchFetcher: SearchFetcher = (url, init) =>
  fetchWithAuth(url, { method: init?.method, body: init?.body, signal: init?.signal }, { maxRetries: 0 })

export default function SearchResults() {
  const params = useSearchParams()
  const router = useRouter()
  const location = parseSearchLocation(new URLSearchParams(params.toString()))
  const [draft, setDraft] = useState(location.q)
  const [payload, setPayload] = useState<SearchPayload | null>(null)
  const [counts, setCounts] = useState<Partial<Record<ResultGroupKey, number>>>({})
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(false)
  const [retryTick, setRetryTick] = useState(0)
  const latestRequest = useRef(0)
  const editedQuery = useRef(false)

  useEffect(() => {
    editedQuery.current = false
    setDraft(location.q)
  }, [location.q])

  useEffect(() => {
    if (location.category !== "all" || location.problem) return
    const rawPage = params.get("page")
    if (rawPage == null || rawPage === "" || rawPage === "1") return
    router.replace(searchPageHref({ q: location.q, category: "all", page: 1 }))
  }, [location.category, location.problem, location.q, params, router])

  useEffect(() => {
    if (!editedQuery.current) return
    const timer = window.setTimeout(() => {
      const next = draft.trim()
      if (next === location.q) return
      router.replace(searchPageHref({ q: next, category: location.category, page: 1 }))
    }, 300)
    return () => window.clearTimeout(timer)
  }, [draft, location.category, location.q, router])

  useEffect(() => {
    if (location.problem) {
      setLoading(false)
      setError(false)
      return
    }
    const request = pageSearchRequest(
      location.q,
      apiCategoryFor(location.category),
      location.category === "all" ? 1 : location.page
    )
    if (!request) return
    const controller = new AbortController()
    const requestId = latestRequest.current + 1
    latestRequest.current = requestId
    setLoading(true)
    setError(false)
    fetchSearch(apiBase(), request, searchFetcher, controller.signal)
      .then((result) => {
        if (!shouldApplyResponse(requestId, latestRequest.current)) return
        const correction = searchPageCorrection(location, selectedTotal(result.groups, location.category))
        if (correction) {
          router.replace(correction)
          return
        }
        setPayload(result)
        setCounts((current) => {
          if (location.category === "all") {
            return Object.fromEntries(RESULT_GROUPS.map((key) => [key, result.groups[key].total]))
          }
          return { ...current, [location.category]: result.groups[location.category].total }
        })
        setLoading(false)
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted || (error instanceof SearchClientError && error.code === "aborted")) return
        if (!shouldApplyResponse(requestId, latestRequest.current)) return
        setError(true)
        setLoading(false)
      })
    return () => controller.abort()
  }, [location.category, location.page, location.problem, location.q, retryTick, router])

  const groups = payload?.groups
  const activeTotal = groups && location.category !== "all" ? groups[location.category].total : 0

  return (
    <div className="mx-auto mb-20 max-w-3xl md:mb-8 md:mt-10">
      <HeaderMobile />
      <div className="mt-0 mb-0 pt-16 md:mt-16 md:pt-4">
        <div className="mx-auto flex max-w-3xl flex-col gap-4 rounded-3xl bg-white px-4 py-6 shadow-md md:px-10">
          <div>
            <h1 className="text-lg font-bold text-gray-900">ผลการค้นหา</h1>
            {location.q ? <p className="mt-1 text-sm font-medium text-paseo-dark">{location.q}</p> : null}
          </div>
          <form
            onSubmit={(event) => {
              event.preventDefault()
              router.replace(searchPageHref({ q: draft.trim(), category: location.category, page: 1 }))
            }}
          >
            <input
              value={draft}
              onChange={(event) => {
                editedQuery.current = true
                setDraft(event.target.value)
              }}
              placeholder="ค้นหาร้านค้า คูปอง รางวัล กิจกรรม..."
              aria-label="คำค้นหา"
              className="w-full rounded-full border border-gray-200 px-4 py-2 text-sm outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#86B82F]"
            />
          </form>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {(["all", ...RESULT_GROUPS] as PageCategory[]).map((category) => {
              const selected = location.problem !== "category" && category === location.category
              const count = category === "all" ? allCount(counts) : counts[category]
              return (
                <Link
                  key={category}
                  href={searchPageHref({ q: location.q, category, page: 1 })}
                  aria-current={selected ? "page" : undefined}
                  className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#86B82F] ${selected ? "bg-paseo text-white" : "text-gray-800 hover:bg-paseo-hover"}`}
                >
                  {LABELS[category]}{count == null ? "" : ` ${count}`}
                </Link>
              )
            })}
          </div>
          {location.problem ? <Problem problem={location.problem} /> : null}
          {!location.problem && error ? <SearchError onRetry={() => setRetryTick((value) => value + 1)} /> : null}
          {!location.problem && !error && loading ? <LoadingCards /> : null}
          {!location.problem && !error && !loading && payload ? (
            <ResultBody
              q={location.q}
              category={location.category}
              groups={groups!}
              suggestion={payload.suggestion}
              onSuggestion={(query) => router.replace(searchPageHref({ q: query, category: location.category, page: 1 }))}
            />
          ) : null}
          {!location.problem && !error && !loading && showPagination(location.category, activeTotal) ? (
            <Pagination q={location.q} category={location.category} page={location.page} total={activeTotal} />
          ) : null}
        </div>
      </div>
    </div>
  )
}

function allCount(counts: Partial<Record<ResultGroupKey, number>>): number | null {
  if (RESULT_GROUPS.some((key) => counts[key] == null)) return null
  return RESULT_GROUPS.reduce((sum, key) => sum + (counts[key] ?? 0), 0)
}

function ResultBody({
  q,
  category,
  groups,
  suggestion,
  onSuggestion,
}: {
  q: string
  category: PageCategory
  groups: SearchGroups
  suggestion: SearchPayload["suggestion"]
  onSuggestion: (query: string) => void
}) {
  const keys = visibleGroups(category)
  const empty = keys.every((key) => groups[key].total === 0)
  return (
    <div className="flex flex-col gap-5">
      {suggestion ? (
        <button
          type="button"
          onClick={() => onSuggestion(suggestion.query)}
          className="rounded-2xl bg-paseo-hover px-3 py-2 text-left text-sm font-medium text-paseo-dark"
        >
          {suggestionLabel(suggestion)}
        </button>
      ) : null}
      {empty ? <EmptyCopy q={q} category={category} /> : null}
      {keys.map((key) => {
        const group = groups[key]
        if (group.total === 0) return null
        return (
          <section key={key} aria-label={LABELS[key]}>
            <div className="mb-2 flex items-center justify-between gap-3">
              <h2 className="text-sm font-semibold text-gray-900">
                {LABELS[key]} <span className="text-gray-500">{group.total}</span>
              </h2>
              {showAllCategoryLink(category, group.total, group.items.length) ? (
                <Link href={searchPageHref({ q, category: key, page: 1 })} className="text-sm font-semibold text-paseo-dark">
                  ดูทั้งหมด
                </Link>
              ) : null}
            </div>
            <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
              {group.items.map((item) => (
                <a
                  key={`${item.type}-${item.id}`}
                  href={item.href}
                  className="flex min-w-0 items-center gap-3 rounded-2xl px-2 py-2 hover:bg-paseo-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#86B82F] active:scale-[0.98] motion-reduce:active:scale-100"
                >
                  <img src={item.imageUrl || "/main/no-image.png"} alt="" className="h-14 w-14 shrink-0 rounded-xl object-cover" />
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

function Pagination({
  q,
  category,
  page,
  total,
}: {
  q: string
  category: PageCategory
  page: number
  total: number
}) {
  const count = pageCount(total)
  return (
    <nav aria-label="หน้ารายการ" className="flex flex-wrap items-center justify-center gap-2">
      {page > 1 ? <PageLink q={q} category={category} page={page - 1} label="ก่อนหน้า" /> : null}
      {pageWindow(page, count).map((number) => (
        <PageLink key={number} q={q} category={category} page={number} label={String(number)} current={number === page} />
      ))}
      {page < count ? <PageLink q={q} category={category} page={page + 1} label="ถัดไป" /> : null}
    </nav>
  )
}

function PageLink({
  q,
  category,
  page,
  label,
  current = false,
}: {
  q: string
  category: PageCategory
  page: number
  label: string
  current?: boolean
}) {
  return (
    <Link
      href={searchPageHref({ q, category, page })}
      aria-current={current ? "page" : undefined}
      className={`rounded-full px-3 py-2 text-sm font-semibold ${current ? "bg-paseo text-white" : "text-gray-800 hover:bg-paseo-hover"}`}
    >
      {label}
    </Link>
  )
}

function EmptyCopy({ q, category }: { q: string; category: PageCategory }) {
  return (
    <div className="px-2 py-8 text-center">
      <p className="text-base font-semibold text-gray-900">ไม่พบสิ่งที่คุณค้นหา</p>
      <p className="mt-1 text-sm text-gray-600">
        {category === "all" ? "ลองตรวจสอบคำค้นหา หรือใช้คำอื่นในการค้นหา" : `ไม่พบผลลัพธ์ในหมวด${LABELS[category]}`}
      </p>
      <p className="mt-3 text-sm font-medium text-paseo-dark">{q}</p>
    </div>
  )
}

function SearchError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="px-2 py-8 text-center">
      <p className="text-base font-semibold text-gray-900">ค้นหาไม่สำเร็จ</p>
      <p className="mt-1 text-sm text-gray-600">ลองค้นหาอีกครั้ง</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 rounded-full bg-paseo px-4 py-2 text-sm font-semibold text-white hover:bg-paseo-hover hover:text-paseo-dark"
      >
        ลองอีกครั้ง
      </button>
    </div>
  )
}

function Problem({ problem }: { problem: "query" | "category" | "page" }) {
  const copy = {
    query: "คำค้นสั้นเกินไป",
    category: "หมวดไม่ถูกต้อง",
    page: "หน้าไม่ถูกต้อง",
  }[problem]
  return <p className="px-2 py-8 text-center text-sm font-medium text-gray-700">{copy}</p>
}

function LoadingCards() {
  return (
    <div className="flex flex-col gap-3" aria-busy="true" aria-label="กำลังค้นหา">
      <Shimmer />
      <Shimmer />
      <Shimmer />
    </div>
  )
}

function Shimmer() {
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

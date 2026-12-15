import { PAGE_LIMIT, type SearchGroups } from "./search-client"
import type { SearchCategory } from "./search-ui"
import { shouldApplyResponse } from "./search-ui"

export const PAGE_CATEGORIES = ["all", "shops", "rewards", "coupons", "events", "campaigns"] as const

export type PageCategory = (typeof PAGE_CATEGORIES)[number]
export type ResultGroupKey = Exclude<PageCategory, "all">

export type SearchLocation = {
  q: string
  category: PageCategory
  page: number
  problem: null | "query" | "category" | "page"
}

const API_CATEGORY: Record<PageCategory, SearchCategory> = {
  all: "all",
  shops: "shop",
  rewards: "reward",
  coupons: "coupon",
  events: "event",
  campaigns: "campaign",
}

const PAGE_CATEGORY: Record<string, PageCategory> = {
  all: "all",
  shop: "shops",
  shops: "shops",
  reward: "rewards",
  rewards: "rewards",
  coupon: "coupons",
  coupons: "coupons",
  event: "events",
  events: "events",
  campaign: "campaigns",
  campaigns: "campaigns",
}

export const RESULT_GROUPS: ResultGroupKey[] = ["shops", "rewards", "coupons", "events", "campaigns"]

export function parseSearchLocation(params: URLSearchParams): SearchLocation {
  const q = (params.get("q") ?? "").trim()
  const rawCategory = params.get("category")
  const category = rawCategory == null || rawCategory === "" ? "all" : PAGE_CATEGORY[rawCategory]
  if (!category) {
    return { q, category: "all", page: 1, problem: "category" }
  }
  const rawPage = params.get("page")
  if (rawPage != null && rawPage !== "" && !/^[1-9]\d*$/.test(rawPage)) {
    return { q, category, page: 1, problem: "page" }
  }
  const page = rawPage ? Number(rawPage) : 1
  if (Array.from(q).length < 2) {
    return { q, category, page, problem: "query" }
  }
  return { q, category, page: category === "all" ? 1 : page, problem: null }
}

export function apiCategoryFor(category: PageCategory): SearchCategory {
  return API_CATEGORY[category]
}

export function searchPageHref(input: { q: string; category: PageCategory; page: number }): string {
  const params = new URLSearchParams({
    q: input.q,
    category: input.category,
    page: String(input.category === "all" ? 1 : input.page),
  })
  return `/search?${params.toString()}`
}

export function pageCount(total: number, limit = PAGE_LIMIT): number {
  if (total <= 0) return 0
  return Math.ceil(total / limit)
}

export function resolvedSearchPage(category: PageCategory, page: number, total: number, limit = PAGE_LIMIT): number {
  if (category === "all" || total <= 0) return 1
  return Math.min(page, pageCount(total, limit))
}

export function searchPageCorrection(
  location: Pick<SearchLocation, "q" | "category" | "page">,
  total: number
): string | null {
  const page = resolvedSearchPage(location.category, location.page, total)
  if (page === location.page) return null
  return searchPageHref({ q: location.q, category: location.category, page })
}

export function showPagination(category: PageCategory, total: number, limit = PAGE_LIMIT): boolean {
  if (category === "all") return false
  return pageCount(total, limit) > 1
}

export function visibleGroups(category: PageCategory): ResultGroupKey[] {
  return category === "all" ? RESULT_GROUPS : [category]
}

export function showAllCategoryLink(category: PageCategory, total: number, shown: number): boolean {
  return category === "all" && total > shown
}

export function pageWindow(current: number, count: number): number[] {
  if (count <= 0) return []
  const end = Math.min(count, Math.max(current, 1) + 2)
  const start = Math.max(1, end - 4)
  const pages: number[] = []
  for (let page = start; page <= Math.min(count, start + 4); page += 1) pages.push(page)
  return pages
}

export function applyCurrentResult<T>(requestId: number, latestId: number, value: T): T | null {
  return shouldApplyResponse(requestId, latestId) ? value : null
}

export function selectedTotal(groups: SearchGroups, category: PageCategory): number {
  if (category === "all") return RESULT_GROUPS.reduce((sum, key) => sum + groups[key].total, 0)
  return groups[category].total
}

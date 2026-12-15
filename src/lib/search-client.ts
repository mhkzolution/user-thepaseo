import type { SearchCategory } from "./search-ui"

export const SEARCH_DEBOUNCE_MS = 300
export const SEARCH_MIN_CODE_POINTS = 2
export const PANEL_LIMIT = 4
export const PAGE_LIMIT = 20
export const RECENT_LIMIT = 15

export type SearchSuggestion = {
  title: string
  query: string
}

export type SearchCard = {
  id: string
  type: string
  title: string
  subtitle: string
  imageUrl: string | null
  href: string
  status: string | null
  branchName: string | null
}

export type SearchGroup = {
  total: number
  items: SearchCard[]
}

export type SearchGroups = {
  shops: SearchGroup
  rewards: SearchGroup
  coupons: SearchGroup
  events: SearchGroup
  campaigns: SearchGroup
}

export type SearchPayload = {
  outcome: "results" | "empty"
  suggestion: SearchSuggestion | null
  groups: SearchGroups
}

export type SearchRequest = {
  q: string
  category: SearchCategory
  page: number
  limit: number
}

export type RecentItem = {
  id: string
  keyword: string
  createdAt: string
}

export type PopularItem = {
  id: string
  keyword: string
  sortOrder: number
}

export type SearchFetcher = (
  url: string,
  init?: { method?: string; body?: string; signal?: AbortSignal }
) => Promise<{ ok: boolean; status: number; json: () => Promise<unknown> }>

export class SearchClientError extends Error {
  code: "failed" | "unauthorized" | "aborted"
  scope: "search" | "history" | "popular"

  constructor(code: "failed" | "unauthorized" | "aborted", scope: "search" | "history" | "popular") {
    super(code)
    this.name = "SearchClientError"
    this.code = code
    this.scope = scope
  }
}

const GROUP_KEYS = ["shops", "rewards", "coupons", "events", "campaigns"] as const

export function panelSearchRequest(query: string, category: SearchCategory): SearchRequest | null {
  const q = query.trim()
  if (Array.from(q).length < SEARCH_MIN_CODE_POINTS) return null
  return { q, category, page: 1, limit: PANEL_LIMIT }
}

export function pageSearchRequest(query: string, category: SearchCategory, page: number): SearchRequest | null {
  const q = query.trim()
  if (Array.from(q).length < SEARCH_MIN_CODE_POINTS) return null
  if (!Number.isInteger(page) || page < 1) return null
  return { q, category, page, limit: PAGE_LIMIT }
}

export function searchPath(request: SearchRequest): string {
  const params = new URLSearchParams({
    q: request.q,
    category: request.category,
    page: String(request.page),
    limit: String(request.limit),
  })
  return `/search?${params.toString()}`
}

export function searchDelay(explicit: boolean): number {
  return explicit ? 0 : SEARCH_DEBOUNCE_MS
}

export function planSearchAction(input: {
  query: string
  category: SearchCategory
  explicit: boolean
}): { search: SearchRequest | null; saveRecent: boolean } {
  const search = panelSearchRequest(input.query, input.category)
  return { search, saveRecent: Boolean(input.explicit && search) }
}

export function suggestionLabel(suggestion: SearchSuggestion | null): string {
  if (!suggestion) return ""
  return `คุณกำลังค้นหา ${suggestion.title} ใช่ไหม?`
}

export function emptySearchGroups(): SearchGroups {
  return {
    shops: { total: 0, items: [] },
    rewards: { total: 0, items: [] },
    coupons: { total: 0, items: [] },
    events: { total: 0, items: [] },
    campaigns: { total: 0, items: [] },
  }
}

export async function settleSearch<T>(options: {
  requestId: number
  latestId: () => number
  run: () => Promise<T>
}): Promise<{ applied: true; payload: T } | { applied: false }> {
  const payload = await options.run()
  if (options.requestId !== options.latestId()) return { applied: false }
  return { applied: true, payload }
}

export function fetchSearch(
  baseUrl: string,
  request: SearchRequest,
  fetcher: SearchFetcher,
  signal?: AbortSignal
): Promise<SearchPayload> {
  return requestJson(baseUrl, searchPath(request), { signal }, fetcher, "search").then(parseSearchPayload)
}

export function fetchRecent(baseUrl: string, fetcher: SearchFetcher, signal?: AbortSignal): Promise<RecentItem[]> {
  return requestJson(baseUrl, "/search/recent", { signal }, fetcher, "history").then((body) => parseRecentItems(body))
}

export function postRecent(baseUrl: string, keyword: string, fetcher: SearchFetcher): Promise<RecentItem[]> {
  return requestJson(
    baseUrl,
    "/search/recent",
    { method: "POST", body: JSON.stringify({ keyword }) },
    fetcher,
    "history"
  ).then((body) => parseRecentItems(body))
}

export function deleteOneRecent(baseUrl: string, id: string, fetcher: SearchFetcher): Promise<RecentItem[]> {
  return requestJson(
    baseUrl,
    `/search/recent/${encodeURIComponent(id)}`,
    { method: "DELETE" },
    fetcher,
    "history"
  ).then((body) => parseRecentItems(body))
}

export function deleteAllRecent(baseUrl: string, fetcher: SearchFetcher): Promise<RecentItem[]> {
  return requestJson(baseUrl, "/search/recent", { method: "DELETE" }, fetcher, "history").then((body) =>
    parseRecentItems(body)
  )
}

export function fetchPopular(baseUrl: string, fetcher: SearchFetcher, signal?: AbortSignal): Promise<PopularItem[]> {
  return requestJson(baseUrl, "/search/popular", { signal }, fetcher, "popular").then((body) => parsePopularItems(body))
}

function endpoint(baseUrl: string, path: string): string {
  return `${baseUrl.replace(/\/$/, "")}${path}`
}

async function requestJson(
  baseUrl: string,
  path: string,
  init: { method?: string; body?: string; signal?: AbortSignal },
  fetcher: SearchFetcher,
  scope: SearchClientError["scope"]
): Promise<unknown> {
  if (init.signal?.aborted) throw new SearchClientError("aborted", scope)
  try {
    const response = await Promise.race([
      fetcher(endpoint(baseUrl, path), init),
      abortRejection(init.signal, scope),
    ])
    if (response.status === 401) throw new SearchClientError("unauthorized", scope)
    if (!response.ok) throw new SearchClientError("failed", scope)
    return await response.json()
  } catch (error) {
    if (error instanceof SearchClientError) throw error
    if (init.signal?.aborted) throw new SearchClientError("aborted", scope)
    throw new SearchClientError("failed", scope)
  }
}

function abortRejection(signal: AbortSignal | undefined, scope: SearchClientError["scope"]): Promise<never> {
  if (!signal) return new Promise(() => {})
  if (signal.aborted) return Promise.reject(new SearchClientError("aborted", scope))
  return new Promise((_, reject) => {
    signal.addEventListener("abort", () => reject(new SearchClientError("aborted", scope)), { once: true })
  })
}

function parseSearchPayload(body: unknown): SearchPayload {
  const record = asRecord(body)
  const groups = parseGroups(record?.groups)
  const suggestion = parseSuggestion(record?.suggestion)
  const outcome = GROUP_KEYS.some((key) => groups[key].total > 0 || groups[key].items.length > 0) ? "results" : "empty"
  return { outcome, suggestion, groups }
}

function parseGroups(value: unknown): SearchGroups {
  const record = asRecord(value)
  if (!record) throw new SearchClientError("failed", "search")
  return {
    shops: parseGroup(record.shops),
    rewards: parseGroup(record.rewards),
    coupons: parseGroup(record.coupons),
    events: parseGroup(record.events),
    campaigns: parseGroup(record.campaigns),
  }
}

function parseGroup(value: unknown): SearchGroup {
  const record = asRecord(value)
  const total = record && typeof record.total === "number" ? record.total : 0
  const source = record && Array.isArray(record.items) ? record.items : []
  const items = source.flatMap((item) => {
    const card = parseCard(item)
    return card ? [card] : []
  })
  return { total, items }
}

function parseCard(value: unknown): SearchCard | null {
  const record = asRecord(value)
  if (!record) return null
  if (typeof record.id !== "string" || typeof record.href !== "string") return null
  return {
    id: record.id,
    type: typeof record.type === "string" ? record.type : "",
    title: typeof record.title === "string" ? record.title : "",
    subtitle: typeof record.subtitle === "string" ? record.subtitle : "",
    imageUrl: typeof record.imageUrl === "string" ? record.imageUrl : null,
    href: record.href,
    status: typeof record.status === "string" ? record.status : null,
    branchName: typeof record.branchName === "string" ? record.branchName : null,
  }
}

function parseSuggestion(value: unknown): SearchSuggestion | null {
  if (value == null) return null
  const record = asRecord(value)
  if (!record || typeof record.title !== "string" || typeof record.query !== "string") return null
  return { title: record.title, query: record.query }
}

function parseRecentItems(body: unknown): RecentItem[] {
  const items = asRecord(body)?.items
  if (!Array.isArray(items)) throw new SearchClientError("failed", "history")
  return items.flatMap((item) => {
    const record = asRecord(item)
    if (!record || typeof record.id !== "string" || typeof record.keyword !== "string") return []
    return [
      {
        id: record.id,
        keyword: record.keyword,
        createdAt: typeof record.createdAt === "string" ? record.createdAt : "",
      },
    ]
  }).slice(0, RECENT_LIMIT)
}

function parsePopularItems(body: unknown): PopularItem[] {
  const items = asRecord(body)?.items
  if (!Array.isArray(items)) throw new SearchClientError("failed", "popular")
  return items.flatMap((item) => {
    const record = asRecord(item)
    if (!record || typeof record.id !== "string" || typeof record.keyword !== "string") return []
    return [
      {
        id: record.id,
        keyword: record.keyword,
        sortOrder: typeof record.sortOrder === "number" ? record.sortOrder : 0,
      },
    ]
  })
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object") return null
  return value as Record<string, unknown>
}

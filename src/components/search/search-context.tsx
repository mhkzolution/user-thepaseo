"use client"

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { useRouter } from "next/navigation"
import { AuthContext } from "@/contexts/AuthContext"
import { fetchWithAuth } from "@/lib/fetchWithAuth"
import {
  deleteAllRecent,
  deleteOneRecent,
  emptySearchGroups,
  fetchPopular,
  fetchRecent,
  fetchSearch,
  planSearchAction,
  postRecent,
  searchDelay,
  SearchClientError,
  settleSearch,
  type PopularItem,
  type RecentItem,
  type SearchGroups,
  type SearchRequest,
  type SearchSuggestion,
} from "@/lib/search-client"
import { desktopPanelBox, isEditableTarget, shouldApplyResponse, syncDesktopPanel, viewForQuery, type SearchCategory, type SearchView } from "@/lib/search-ui"
import { SearchPanel } from "./search-panel"
import styles from "./search-panel.module.css"

function apiBase(): string {
  return process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ?? ""
}

const searchFetcher = (
  url: string,
  init?: { method?: string; body?: string; signal?: AbortSignal }
) => fetchWithAuth(url, { method: init?.method, body: init?.body, signal: init?.signal }, { maxRetries: 0 })

type TriggerVariant = "desktop" | "mobile"

type SearchContextValue = {
  open: boolean
  openSearch: (variant: TriggerVariant, trigger: HTMLButtonElement | null) => void
  closeSearch: () => void
  toggleSearch: (variant: TriggerVariant, trigger: HTMLButtonElement | null) => void
  registerTrigger: (variant: TriggerVariant, trigger: HTMLButtonElement | null) => void
}

const SearchContext = createContext<SearchContextValue | null>(null)

export function useSearch() {
  const value = useContext(SearchContext)
  if (!value) throw new Error("SearchProvider is missing")
  return value
}

export function SearchProvider({ children }: { children: React.ReactNode }) {
  const { user } = useContext(AuthContext)
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [present, setPresent] = useState(false)
  const [shown, setShown] = useState(false)
  const [query, setQuery] = useState("")
  const [category, setCategory] = useState<SearchCategory>("all")
  const [composing, setComposing] = useState(false)
  const [settled, setSettled] = useState<SearchView | null>(null)
  const [groups, setGroups] = useState<SearchGroups>(emptySearchGroups)
  const [suggestion, setSuggestion] = useState<SearchSuggestion | null>(null)
  const [recent, setRecent] = useState<RecentItem[]>([])
  const [popular, setPopular] = useState<PopularItem[]>([])
  const [recentError, setRecentError] = useState(false)
  const [desktop, setDesktop] = useState(false)
  const [box, setBox] = useState({ top: 64, left: 16, width: 680 })
  const latestRequest = useRef(0)
  const timerRef = useRef(0)
  const abortRef = useRef<AbortController | null>(null)
  const skipQuery = useRef<string | null>(null)
  const returnFocus = useRef<HTMLButtonElement | null>(null)
  const triggers = useRef<Record<TriggerVariant, HTMLButtonElement | null>>({ desktop: null, mobile: null })
  const panelRef = useRef<HTMLDivElement | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)
  const openedForFocus = useRef(false)

  const signedIn = Boolean(user)
  const view = viewForQuery(query, settled, composing)

  const placeDesktop = useCallback((trigger: HTMLButtonElement | null) => {
    if (!trigger) return
    const rect = trigger.getBoundingClientRect()
    setBox(desktopPanelBox(rect, window.innerWidth))
  }, [])

  const closeSearch = useCallback(() => {
    setOpen(false)
    const trigger = returnFocus.current
    window.setTimeout(() => trigger?.focus(), 0)
  }, [])

  const openSearch = useCallback((variant: TriggerVariant, trigger: HTMLButtonElement | null) => {
    returnFocus.current = trigger
    if (variant === "desktop") placeDesktop(trigger)
    setOpen(true)
  }, [placeDesktop])

  const toggleSearch = useCallback((variant: TriggerVariant, trigger: HTMLButtonElement | null) => {
    if (open) closeSearch()
    else openSearch(variant, trigger)
  }, [closeSearch, open, openSearch])

  const registerTrigger = useCallback((variant: TriggerVariant, trigger: HTMLButtonElement | null) => {
    triggers.current[variant] = trigger
  }, [])

  useEffect(() => {
    return syncDesktopPanel({
      open,
      desktop,
      place: () => placeDesktop(triggers.current.desktop),
      subscribe: (onChange) => {
        let frame = 0
        const schedule = () => {
          window.cancelAnimationFrame(frame)
          frame = window.requestAnimationFrame(onChange)
        }
        window.addEventListener("resize", schedule)
        const trigger = triggers.current.desktop
        const observer = new ResizeObserver(schedule)
        if (trigger) observer.observe(trigger)
        return () => {
          window.cancelAnimationFrame(frame)
          window.removeEventListener("resize", schedule)
          observer.disconnect()
        }
      },
    })
  }, [desktop, open, placeDesktop])

  useEffect(() => {
    const media = window.matchMedia("(min-width: 768px)")
    const apply = () => setDesktop(media.matches)
    apply()
    media.addEventListener("change", apply)
    return () => media.removeEventListener("change", apply)
  }, [])

  useEffect(() => {
    if (!signedIn) setOpen(false)
  }, [signedIn])

  useEffect(() => {
    if (open) {
      setPresent(true)
      const frame = window.requestAnimationFrame(() => setShown(true))
      return () => window.cancelAnimationFrame(frame)
    }
    setShown(false)
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    if (reduce) {
      setPresent(false)
      return
    }
    const timer = window.setTimeout(() => setPresent(false), 150)
    return () => window.clearTimeout(timer)
  }, [open])

  useEffect(() => {
    if (!open) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [open])

  useEffect(() => {
    if (!open || !present) {
      if (!open) openedForFocus.current = false
      return
    }
    if (openedForFocus.current) return
    openedForFocus.current = true
    inputRef.current?.focus()
  }, [open, present, desktop])

  useEffect(() => {
    if (!signedIn) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && open) {
        event.preventDefault()
        closeSearch()
        return
      }
      if (!desktop || open || event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return
      const target = event.target
      if (target instanceof HTMLElement) {
        if (isEditableTarget(target) || target.closest("input, textarea, select, [contenteditable='true']")) return
      }
      event.preventDefault()
      openSearch("desktop", triggers.current.desktop)
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [closeSearch, desktop, open, openSearch, signedIn])

  useEffect(() => {
    if (!open || !desktop) return
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target
      if (!(target instanceof Node)) return
      if (panelRef.current?.contains(target)) return
      if (returnFocus.current?.contains(target)) return
      closeSearch()
    }
    document.addEventListener("pointerdown", onPointerDown)
    return () => document.removeEventListener("pointerdown", onPointerDown)
  }, [closeSearch, desktop, open])

  const executeSearch = useCallback(async (request: SearchRequest, requestId: number, signal: AbortSignal, saveRecent: boolean) => {
    try {
      const payload = await fetchSearch(apiBase(), request, searchFetcher, signal)
      const settledResult = await settleSearch({
        requestId,
        latestId: () => latestRequest.current,
        run: async () => payload,
      })
      if (!settledResult.applied || signal.aborted) return
      setGroups(settledResult.payload.groups)
      setSuggestion(settledResult.payload.suggestion)
      setSettled(settledResult.payload.outcome)
      if (!saveRecent) return
      try {
        setRecent(await postRecent(apiBase(), request.q, searchFetcher))
        setRecentError(false)
      } catch (error) {
        if (error instanceof SearchClientError && error.code === "aborted") return
        setRecentError(true)
      }
    } catch (error) {
      if (signal.aborted || (error instanceof SearchClientError && error.code === "aborted")) return
      if (!shouldApplyResponse(requestId, latestRequest.current)) return
      setSettled("error")
    }
  }, [])

  const scheduleSearch = useCallback((explicit: boolean, sourceQuery: string) => {
    const plan = planSearchAction({ query: sourceQuery, category, explicit })
    window.clearTimeout(timerRef.current)
    abortRef.current?.abort()
    if (!plan.search) {
      latestRequest.current += 1
      return
    }
    setSettled((current) => (current === "error" ? null : current))
    const requestId = latestRequest.current + 1
    latestRequest.current = requestId
    const controller = new AbortController()
    abortRef.current = controller
    timerRef.current = window.setTimeout(() => {
      void executeSearch(plan.search!, requestId, controller.signal, plan.saveRecent)
    }, searchDelay(explicit))
  }, [category, executeSearch])

  useEffect(() => {
    if (!open) {
      window.clearTimeout(timerRef.current)
      abortRef.current?.abort()
      return
    }
    if (composing) {
      window.clearTimeout(timerRef.current)
      abortRef.current?.abort()
      return
    }
    if (skipQuery.current === query) return
    skipQuery.current = null
    scheduleSearch(false, query)
  }, [composing, open, query, scheduleSearch])

  useEffect(() => {
    if (!open || composing) return
    skipQuery.current = null
    scheduleSearch(false, query)
  }, [category])

  useEffect(() => {
    if (!open || !signedIn) return
    const controller = new AbortController()
    void fetchRecent(apiBase(), searchFetcher, controller.signal)
      .then((items) => {
        if (!controller.signal.aborted) {
          setRecent(items)
          setRecentError(false)
        }
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted || (error instanceof SearchClientError && error.code === "aborted")) return
        if (!controller.signal.aborted) setRecentError(true)
      })
    void fetchPopular(apiBase(), searchFetcher, controller.signal)
      .then((items) => {
        if (!controller.signal.aborted) setPopular(items)
      })
      .catch(() => {
        if (!controller.signal.aborted) setPopular([])
      })
    return () => controller.abort()
  }, [open, signedIn])

  const clearQuery = useCallback(() => {
    latestRequest.current += 1
    abortRef.current?.abort()
    setQuery("")
    setSettled(null)
    setSuggestion(null)
    setGroups(emptySearchGroups())
    inputRef.current?.focus()
  }, [])

  const retry = useCallback(() => {
    scheduleSearch(false, query)
  }, [query, scheduleSearch])

  const submitSearch = useCallback((keyword?: string) => {
    const next = keyword ?? query
    const plan = planSearchAction({ query: next, category, explicit: true })
    if (!plan.search) return
    skipQuery.current = next
    if (next !== query) setQuery(next)
    scheduleSearch(true, next)
  }, [category, query, scheduleSearch])

  const seeAll = useCallback((nextCategory: SearchCategory) => {
    const params = new URLSearchParams({ q: query.trim(), category: nextCategory })
    closeSearch()
    router.push(`/search?${params.toString()}`)
  }, [closeSearch, query, router])

  const value = useMemo(
    () => ({ open, openSearch, closeSearch, toggleSearch, registerTrigger }),
    [closeSearch, open, openSearch, registerTrigger, toggleSearch]
  )

  return (
    <SearchContext.Provider value={value}>
      {children}
      {present && signedIn
        ? createPortal(
            <SearchShell
              desktop={desktop}
              shown={shown && open}
              box={box}
              panelRef={panelRef}
              inputRef={inputRef}
              query={query}
              category={category}
              view={view}
              groups={groups}
              suggestion={suggestion}
              recent={recent}
              popular={popular}
              recentError={recentError}
              onQueryChange={setQuery}
              onCompositionStart={() => setComposing(true)}
              onCompositionEnd={() => setComposing(false)}
              onCategory={setCategory}
              onClear={clearQuery}
              onClose={closeSearch}
              onRetry={retry}
              onSeeAll={seeAll}
              onSubmit={() => submitSearch()}
              onPickKeyword={submitSearch}
              onSuggestion={() => {
                if (suggestion) submitSearch(suggestion.query)
              }}
              onDeleteRecent={(id) => {
                void deleteOneRecent(apiBase(), id, searchFetcher)
                  .then((items) => {
                    setRecent(items)
                    setRecentError(false)
                  })
                  .catch(() => setRecentError(true))
              }}
              onClearRecent={() => {
                void deleteAllRecent(apiBase(), searchFetcher)
                  .then((items) => {
                    setRecent(items)
                    setRecentError(false)
                  })
                  .catch(() => setRecentError(true))
              }}
            />,
            document.body
          )
        : null}
    </SearchContext.Provider>
  )
}

function SearchShell({
  desktop,
  shown,
  box,
  panelRef,
  inputRef,
  query,
  category,
  view,
  groups,
  suggestion,
  recent,
  popular,
  recentError,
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
  desktop: boolean
  shown: boolean
  box: { top: number; left: number; width: number }
  panelRef: React.RefObject<HTMLDivElement | null>
  inputRef: React.RefObject<HTMLInputElement | null>
  query: string
  category: SearchCategory
  view: SearchView
  groups: SearchGroups
  suggestion: SearchSuggestion | null
  recent: RecentItem[]
  popular: PopularItem[]
  recentError: boolean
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
  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (desktop || event.key !== "Tab") return
    const root = panelRef.current
    if (!root) return
    const items = [...root.querySelectorAll<HTMLElement>("button, input, a, [href], [tabindex]:not([tabindex='-1'])")]
      .filter((item) => !item.hasAttribute("disabled"))
    const first = items[0]
    const last = items[items.length - 1]
    if (!first || !last) return
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  if (desktop) {
    return (
      <div
        ref={panelRef}
        id="member-search-panel"
        role="dialog"
        aria-modal="false"
        aria-label="ค้นหา"
        data-state={shown ? "open" : "closed"}
        className={`${styles.surface} fixed flex max-h-[80vh] flex-col overflow-hidden rounded-[20px] border border-[#E5E7EB] bg-white shadow-[0_12px_40px_rgba(17,24,39,0.12)]`}
        style={{ zIndex: 60, top: box.top, left: box.left, width: box.width }}
      >
        <SearchPanel
          inputRef={inputRef}
          query={query}
          category={category}
          view={view}
          groups={groups}
          showBack={false}
          onQueryChange={onQueryChange}
          onCompositionStart={onCompositionStart}
          onCompositionEnd={onCompositionEnd}
          onCategory={onCategory}
          onClear={onClear}
          onClose={onClose}
          onRetry={onRetry}
          onSeeAll={onSeeAll}
          onSubmit={onSubmit}
          suggestion={suggestion}
          recent={recent}
          popular={popular}
          recentError={recentError}
          onPickKeyword={onPickKeyword}
          onSuggestion={onSuggestion}
          onDeleteRecent={onDeleteRecent}
          onClearRecent={onClearRecent}
        />
      </div>
    )
  }

  return (
    <div
      ref={panelRef}
      id="member-search-panel"
      role="dialog"
      aria-modal="true"
      aria-label="ค้นหา"
      data-state={shown ? "open" : "closed"}
      onKeyDown={onKeyDown}
      className={`${styles.surface} ${styles.mobile} fixed inset-x-0 top-0 flex w-full flex-col bg-white`}
      style={{ zIndex: 70 }}
    >
      <SearchPanel
        inputRef={inputRef}
        query={query}
        category={category}
        view={view}
        groups={groups}
        showBack
        onQueryChange={onQueryChange}
        onCompositionStart={onCompositionStart}
        onCompositionEnd={onCompositionEnd}
        onCategory={onCategory}
        onClear={onClear}
        onClose={onClose}
          onRetry={onRetry}
          onSeeAll={onSeeAll}
          onSubmit={() => {
            onSubmit()
            inputRef.current?.blur()
          }}
          suggestion={suggestion}
          recent={recent}
          popular={popular}
          recentError={recentError}
          onPickKeyword={onPickKeyword}
          onSuggestion={onSuggestion}
          onDeleteRecent={onDeleteRecent}
          onClearRecent={onClearRecent}
        />
    </div>
  )
}

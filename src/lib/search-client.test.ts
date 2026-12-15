import assert from "node:assert/strict"
import { describe, it } from "node:test"
import {
  SEARCH_DEBOUNCE_MS,
  deleteAllRecent,
  deleteOneRecent,
  fetchPopular,
  fetchRecent,
  fetchSearch,
  panelSearchRequest,
  planSearchAction,
  postRecent,
  searchDelay,
  searchPath,
  settleSearch,
  suggestionLabel,
  type SearchPayload,
} from "./search-client.ts"

const payload = {
  query: "pizza",
  suggestion: { title: "Pizza Hut", query: "Pizza Hut" },
  total: 1,
  page: 1,
  limit: 4,
  groups: {
    shops: {
      total: 1,
      items: [
        {
          id: "shop-1",
          type: "shop",
          title: "Pizza Hut",
          subtitle: "อาหาร · กาญจนาภิเษก",
          imageUrl: "/images/hut.png",
          href: "/shop/shop-1",
          status: null,
          branchName: "กาญจนาภิเษก",
        },
      ],
    },
    rewards: { total: 0, items: [] },
    coupons: { total: 0, items: [] },
    events: { total: 0, items: [] },
    campaigns: { total: 0, items: [] },
  },
}

function jsonResponse(status: number, body: unknown) {
  return { ok: status >= 200 && status < 300, status, json: async () => body }
}

describe("search request", () => {
  it("does not call the API before the backend minimum length", () => {
    assert.equal(panelSearchRequest("  ก  ", "all"), null)
    assert.equal(panelSearchRequest("", "shop"), null)
    assert.deepEqual(panelSearchRequest(" กา ", "all"), {
      q: "กา",
      category: "all",
      page: 1,
      limit: 4,
    })
  })

  it("builds the panel query without a user id", () => {
    const request = panelSearchRequest("pizza hut", "all")
    assert.ok(request)
    assert.equal(searchPath(request), "/search?q=pizza+hut&category=all&page=1&limit=4")
    assert.equal(searchPath(request).includes("userId"), false)
  })

  it("debounces typing and submits immediately", () => {
    assert.equal(SEARCH_DEBOUNCE_MS, 300)
    assert.equal(searchDelay(false), 300)
    assert.equal(searchDelay(true), 0)
    assert.deepEqual(planSearchAction({ query: "p", category: "all", explicit: true }), {
      search: null,
      saveRecent: false,
    })
    assert.deepEqual(planSearchAction({ query: "pizza", category: "shop", explicit: false }), {
      search: { q: "pizza", category: "shop", page: 1, limit: 4 },
      saveRecent: false,
    })
    assert.deepEqual(planSearchAction({ query: "pizza", category: "all", explicit: true }), {
      search: { q: "pizza", category: "all", page: 1, limit: 4 },
      saveRecent: true,
    })
  })
})

describe("search response", () => {
  it("maps backend fields and keeps the returned href", async () => {
    const result = await fetchSearch("https://api.test/api/", panelSearchRequest("pizza", "all")!, async (url) => {
      assert.equal(url, "https://api.test/api/search?q=pizza&category=all&page=1&limit=4")
      return jsonResponse(200, payload)
    })
    assert.equal(result.outcome, "results")
    assert.equal(result.groups.shops.items[0]?.href, "/shop/shop-1")
    assert.equal(result.groups.shops.items[0]?.branchName, "กาญจนาภิเษก")
    assert.equal(result.groups.shops.items[0]?.status, null)
    assert.equal(suggestionLabel(result.suggestion), "คุณกำลังค้นหา Pizza Hut ใช่ไหม?")
  })

  it("treats an empty 200 as no results", async () => {
    const empty = structuredClone(payload)
    empty.total = 0
    empty.suggestion = null
    empty.groups.shops = { total: 0, items: [] }
    const result = await fetchSearch("https://api.test/api", panelSearchRequest("zz", "all")!, async () => jsonResponse(200, empty))
    assert.equal(result.outcome, "empty")
    assert.equal(result.suggestion, null)
  })

  it("drops an item that has no href instead of inventing one", async () => {
    const broken = structuredClone(payload) as { groups: { shops: { items: Array<Record<string, unknown>> } } }
    delete broken.groups.shops.items[0].href
    const result = await fetchSearch("https://api.test/api", panelSearchRequest("pizza", "all")!, async () => jsonResponse(200, broken))
    assert.equal(result.groups.shops.items.length, 0)
    assert.equal(result.groups.shops.total, 1)
  })

  it("turns an API failure into a search error without the token", async () => {
    await assert.rejects(
      () =>
        fetchSearch("https://api.test/api", panelSearchRequest("pizza", "all")!, async () =>
          jsonResponse(500, { error: "ค้นหาไม่สำเร็จ", token: "secret-token" })
        ),
      (error: unknown) => {
        assert.equal((error as { code: string }).code, "failed")
        assert.equal(String(error).includes("secret-token"), false)
        return true
      }
    )
  })

  it("treats an expired JWT as unauthorized and does not save history", async () => {
    await assert.rejects(
      () => fetchSearch("https://api.test/api", panelSearchRequest("pizza", "all")!, async () => jsonResponse(401, { error: "Unauthorized" })),
      (error: unknown) => {
        assert.equal((error as { code: string }).code, "unauthorized")
        assert.equal(String(error).includes("Bearer"), false)
        return true
      }
    )
    const plan = planSearchAction({ query: "pizza", category: "all", explicit: true })
    assert.equal(plan.saveRecent, true)
  })

  it("ignores a stale response", async () => {
    let release: (value: SearchPayload) => void = () => {}
    const pending = new Promise<SearchPayload>((resolve) => {
      release = resolve
    })
    const latest = { id: 1 }
    const settled = settleSearch({
      requestId: 1,
      latestId: () => latest.id,
      run: () => pending,
    })
    latest.id = 2
    release({
      outcome: "results",
      suggestion: null,
      groups: payload.groups,
    })
    assert.deepEqual(await settled, { applied: false })
  })

  it("stops a replaced request", async () => {
    const controller = new AbortController()
    const task = fetchSearch(
      "https://api.test/api",
      panelSearchRequest("pizza", "all")!,
      () => new Promise(() => {}),
      controller.signal
    )
    controller.abort()
    await assert.rejects(task, (error: unknown) => {
      assert.equal((error as { code: string }).code, "aborted")
      return true
    })
  })
})

describe("recent and popular", () => {
  it("loads at most 15 recent rows", async () => {
    const items = Array.from({ length: 16 }, (_, index) => ({
      id: `h-${index}`,
      keyword: `word-${index}`,
      createdAt: "2026-01-01T00:00:00.000Z",
    }))
    const recent = await fetchRecent("https://api.test/api", async () => jsonResponse(200, { items }))
    assert.equal(recent.length, 15)
    assert.equal(recent[0]?.id, "h-0")
  })

  it("saves a submitted keyword and uses the returned list", async () => {
    let sent = ""
    const items = await postRecent("https://api.test/api", "Pizza Hut", async (_url, init) => {
      sent = init?.body ?? ""
      assert.equal(init?.method, "POST")
      return jsonResponse(200, {
        items: [{ id: "1", keyword: "pizza hut", createdAt: "2026-01-01T00:00:00.000Z" }],
      })
    })
    assert.deepEqual(JSON.parse(sent), { keyword: "Pizza Hut" })
    assert.equal(JSON.parse(sent).userId, undefined)
    assert.equal(items[0]?.keyword, "pizza hut")
  })

  it("keeps a failed history write away from the search result", async () => {
    await assert.rejects(
      () => postRecent("https://api.test/api", "pizza", async () => jsonResponse(500, { error: "ค้นหาไม่สำเร็จ" })),
      (error: unknown) => {
        assert.equal((error as { scope: string }).scope, "history")
        return true
      }
    )
  })

  it("deletes one row and clears all rows", async () => {
    const one = await deleteOneRecent("https://api.test/api", "row/1", async (url, init) => {
      assert.equal(url, "https://api.test/api/search/recent/row%2F1")
      assert.equal(init?.method, "DELETE")
      return jsonResponse(200, { items: [] })
    })
    assert.deepEqual(one, [])
    const all = await deleteAllRecent("https://api.test/api", async (url, init) => {
      assert.equal(url, "https://api.test/api/search/recent")
      assert.equal(init?.method, "DELETE")
      return jsonResponse(200, { items: [] })
    })
    assert.deepEqual(all, [])
  })

  it("loads popular rows and hides an empty list", async () => {
    const rows = await fetchPopular("https://api.test/api", async (url) => {
      assert.equal(url, "https://api.test/api/search/popular")
      return jsonResponse(200, { items: [{ id: "p1", keyword: "พิซซ่า", sortOrder: 1 }] })
    })
    assert.deepEqual(rows, [{ id: "p1", keyword: "พิซซ่า", sortOrder: 1 }])
    const empty = await fetchPopular("https://api.test/api", async () => jsonResponse(200, { items: [] }))
    assert.deepEqual(empty, [])
  })

  it("submits a popular keyword through the normal search flow", () => {
    const plan = planSearchAction({ query: "พิซซ่า", category: "all", explicit: true })
    assert.equal(plan.saveRecent, true)
    assert.equal(plan.search?.q, "พิซซ่า")
  })
})

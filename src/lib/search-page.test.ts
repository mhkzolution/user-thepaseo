import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { pageSearchRequest } from "./search-client.ts"
import {
  applyCurrentResult,
  pageCount,
  pageWindow,
  resolvedSearchPage,
  searchPageCorrection,
  parseSearchLocation,
  searchPageHref,
  selectedTotal,
  showAllCategoryLink,
  showPagination,
  visibleGroups,
} from "./search-page.ts"
import { emptySearchGroups } from "./search-client.ts"

describe("search page url", () => {
  it("defaults category and page", () => {
    assert.deepEqual(parseSearchLocation(new URLSearchParams("q=pizza")), {
      q: "pizza",
      category: "all",
      page: 1,
      problem: null,
    })
  })

  it("reads the full results url", () => {
    assert.deepEqual(parseSearchLocation(new URLSearchParams("q=pizza&category=shops&page=2")), {
      q: "pizza",
      category: "shops",
      page: 2,
      problem: null,
    })
  })

  it("accepts the panel category and keeps the grouped url plural", () => {
    const location = parseSearchLocation(new URLSearchParams("q=pizza&category=shop&page=3"))
    assert.equal(location.category, "shops")
    assert.equal(location.page, 3)
    assert.equal(searchPageHref({ q: "pizza", category: "shops", page: 1 }), "/search?q=pizza&category=shops&page=1")
  })

  it("rejects an unknown category and an invalid page before searching", () => {
    assert.equal(parseSearchLocation(new URLSearchParams("q=pizza&category=nope")).problem, "category")
    assert.equal(parseSearchLocation(new URLSearchParams("q=pizza&page=0")).problem, "page")
    assert.equal(parseSearchLocation(new URLSearchParams("q=p")).problem, "query")
  })

  it("forces the all category back to page 1", () => {
    assert.equal(parseSearchLocation(new URLSearchParams("q=pizza&category=all&page=4")).page, 1)
    assert.equal(searchPageHref({ q: "pizza", category: "all", page: 4 }), "/search?q=pizza&category=all&page=1")
  })
})

describe("search page requests", () => {
  it("requests 20 items for the selected api category", () => {
    assert.deepEqual(pageSearchRequest("pizza", "shop", 2), {
      q: "pizza",
      category: "shop",
      page: 2,
      limit: 20,
    })
  })

  it("does not build a request for a short query or an invalid page", () => {
    assert.equal(pageSearchRequest("p", "all", 1), null)
    assert.equal(pageSearchRequest("pizza", "all", 0), null)
  })

  it("resets the page when the category or query changes", () => {
    assert.equal(searchPageHref({ q: "pizza", category: "rewards", page: 1 }), "/search?q=pizza&category=rewards&page=1")
    assert.equal(searchPageHref({ q: "coupon", category: "shops", page: 1 }), "/search?q=coupon&category=shops&page=1")
  })
})

describe("search page results", () => {
  it("calculates pages from one category total", () => {
    assert.equal(pageCount(0), 0)
    assert.equal(pageCount(20), 1)
    assert.equal(pageCount(21), 2)
    assert.equal(showPagination("shops", 21), true)
    assert.equal(showPagination("shops", 20), false)
    assert.equal(showPagination("all", 80), false)
  })

  it("shows every group for all and one group for a category", () => {
    assert.deepEqual(visibleGroups("all"), ["shops", "rewards", "coupons", "events", "campaigns"])
    assert.deepEqual(visibleGroups("coupons"), ["coupons"])
  })

  it("links to a category when all has more items than the first page", () => {
    assert.equal(showAllCategoryLink("all", 21, 20), true)
    assert.equal(showAllCategoryLink("all", 2, 2), false)
    assert.equal(showAllCategoryLink("shops", 40, 20), false)
  })

  it("uses the selected group total and ignores an older response", () => {
    const groups = emptySearchGroups()
    groups.shops.total = 2
    assert.equal(selectedTotal(groups, "shops"), 2)
    assert.equal(applyCurrentResult(1, 2, "old"), null)
    assert.equal(applyCurrentResult(2, 2, "new"), "new")
  })

  it("keeps a short page window", () => {
    assert.deepEqual(pageWindow(1, 1), [1])
    assert.deepEqual(pageWindow(6, 10), [4, 5, 6, 7, 8])
  })
})

describe("search page correction", () => {
  it("keeps a valid page", () => {
    assert.equal(resolvedSearchPage("shops", 2, 45), 2)
    assert.equal(searchPageCorrection({ q: "pizza", category: "shops", page: 2 }, 45), null)
  })

  it("moves a page past the end back to the last page", () => {
    assert.equal(resolvedSearchPage("shops", 2, 2), 1)
    assert.equal(resolvedSearchPage("shops", 2, 20), 1)
    assert.equal(resolvedSearchPage("shops", 2, 21), 2)
    assert.equal(resolvedSearchPage("shops", 3, 21), 2)
    assert.equal(resolvedSearchPage("shops", 3, 45), 3)
    assert.equal(resolvedSearchPage("shops", 4, 45), 3)
  })

  it("uses page 1 when the category has no results", () => {
    assert.equal(resolvedSearchPage("shops", 4, 0), 1)
    assert.equal(
      searchPageCorrection({ q: "pizza", category: "shops", page: 4 }, 0),
      "/search?q=pizza&category=shops&page=1"
    )
  })

  it("does not create pagination for the all category", () => {
    assert.equal(resolvedSearchPage("all", 4, 80), 1)
    assert.equal(showPagination("all", 80), false)
    assert.equal(searchPageCorrection({ q: "pizza", category: "all", page: 1 }, 80), null)
  })

  it("corrects the url once", () => {
    const corrected = searchPageCorrection({ q: "pizza", category: "shops", page: 2 }, 2)
    assert.equal(corrected, "/search?q=pizza&category=shops&page=1")
    const next = parseSearchLocation(new URLSearchParams(corrected!.slice(corrected!.indexOf("?") + 1)))
    assert.equal(searchPageCorrection(next, 2), null)
  })
})

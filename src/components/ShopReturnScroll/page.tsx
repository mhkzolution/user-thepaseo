"use client";

import { useEffect } from "react";

const STORAGE_KEY = "thepaseo.shop.returnScroll";

type SavedScroll = { path: string; y: number };

function readSaved(): SavedScroll | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as Partial<SavedScroll>;
    if (typeof data.path !== "string" || typeof data.y !== "number" || data.y < 0) {
      return null;
    }
    return { path: data.path, y: data.y };
  } catch {
    return null;
  }
}

export function restoreShopReturnScroll() {
  const saved = readSaved();
  if (!saved || saved.path !== window.location.pathname) return;

  const y = saved.y;
  const apply = () => window.scrollTo(0, y);
  apply();
  window.setTimeout(apply, 0);
  window.setTimeout(apply, 50);
  window.setTimeout(apply, 200);
  window.setTimeout(() => {
    apply();
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
  }, 400);
}

export default function ShopReturnScroll() {
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest("a[href]");
      if (!anchor || anchor.getAttribute("target") === "_blank") return;

      const href = anchor.getAttribute("href") || "";
      const path = href.split("?")[0];
      if (!path.startsWith("/shop/")) return;

      try {
        sessionStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({ path: window.location.pathname, y: window.scrollY })
        );
      } catch {
        /* ignore quota / private mode */
      }
    };

    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  return null;
}

// app/auth/liff-entry/page.tsx
"use client";

import { useEffect } from "react";
import liff from "@line/liff";
import { Capacitor } from "@capacitor/core";
import { useRouter } from "next/navigation";
import { initLiff } from "@/lib/liff-client";
import {
  beginLiffLogin,
  buildLiffLoginRedirectUri,
  clearMemberSession,
  consumeAuthDestination,
  liffLoginGate,
  loginUrlForPath,
  probeMemberSession,
  resolveAuthDestination,
  sessionResumeAction,
} from "@/lib/auth-destination";

export default function LiffEntry() {
  const router = useRouter();

  useEffect(() => {
    let cancelled = false;

    const autoLogin = async () => {
      const ready = await initLiff();
      if (cancelled) return;

      const dest = resolveAuthDestination({
        search: window.location.search,
        pathname: window.location.pathname,
        storage: localStorage,
        liffReady: ready,
      });
      const loginUrl = loginUrlForPath(dest);

      try {
        if (!ready) {
          router.push(loginUrl);
          return;
        }

        const storedToken = localStorage.getItem("token");
        if (storedToken) {
          const action = sessionResumeAction({
            hasToken: true,
            meStatus: await probeMemberSession(
              process.env.NEXT_PUBLIC_API_URL || "",
              storedToken
            ),
          });
          if (cancelled) return;
          if (action === "resume") {
            consumeAuthDestination(localStorage);
            window.location.replace(dest);
            return;
          }
          if (action === "clear") {
            clearMemberSession(localStorage);
          }
          if (action === "stay") {
            router.push(loginUrl);
            return;
          }
        }

        if (!liff.isLoggedIn()) {
          const gate = liffLoginGate(localStorage);
          if (gate === "wait") return;
          if (gate === "stop") {
            router.replace(loginUrl);
            return;
          }
          beginLiffLogin(localStorage, dest);
          if (dest !== "/") {
            liff.login({
              redirectUri: buildLiffLoginRedirectUri(window.location.href, dest),
            });
            return;
          }
          liff.login();
          return;
        }

        const idToken = liff.getIDToken();

        if (!idToken) {
          router.push(loginUrl);
          return;
        }

        const res = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/auth/line`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ idToken }),
          }
        );
        const data = await res.json();
        if (cancelled) return;

        if (!res.ok || typeof data.token !== "string" || !data.token) {
          router.push(loginUrl);
          return;
        }

        if (Capacitor.isNativePlatform()) {
          const deepLink = new URL("user.thepaseo://login");
          deepLink.searchParams.set("token", data.token);
          if (dest !== "/") deepLink.searchParams.set("redirect", dest);
          window.location.href = deepLink.toString();
          return;
        }

        localStorage.setItem("token", data.token);
        consumeAuthDestination(localStorage);
        window.location.replace(dest);
      } catch (err) {
        console.error("LIFF Auto Login Failed", err);
        router.push(loginUrl);
      }
    };

    void autoLogin();
    return () => {
      cancelled = true;
    };
  }, [router]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-gray-50">
      <div className="h-12 w-12 animate-spin rounded-full border-4 border-paseo-dark border-t-transparent"></div>
      <p className="text-lg">กำลังเข้าสู่ระบบ...</p>
    </div>
  );
}
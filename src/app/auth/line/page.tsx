"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import liff from "@line/liff"
import { Capacitor } from "@capacitor/core"
import { initLiff } from "@/lib/liff-client"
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
} from "@/lib/auth-destination"

export default function LineCallback() {

  const router = useRouter()

  useEffect(() => {
    let cancelled = false

    async function init() {
      const ready = await initLiff()
      if (cancelled) return

      const dest = resolveAuthDestination({
        search: window.location.search,
        pathname: window.location.pathname,
        storage: localStorage,
        liffReady: ready,
      })
      const params = new URLSearchParams(window.location.search)
      const token = params.get("token")

      const openNative = (sessionToken: string) => {
        const deepLink = new URL("user.thepaseo://login")
        deepLink.searchParams.set("token", sessionToken)
        if (dest !== "/") deepLink.searchParams.set("redirect", dest)
        window.location.href = deepLink.toString()
      }

      const openWeb = (sessionToken: string) => {
        localStorage.setItem("token", sessionToken)
        consumeAuthDestination(localStorage)
        window.setTimeout(() => {
          window.location.replace(dest)
        }, 100)
      }

      if (token) {
        if (Capacitor.isNativePlatform()) openNative(token)
        else openWeb(token)
        return
      }

      if (!ready) {
        router.replace(loginUrlForPath(dest))
        return
      }

      const storedToken = localStorage.getItem("token")
      if (storedToken) {
        const action = sessionResumeAction({
          hasToken: true,
          meStatus: await probeMemberSession(
            process.env.NEXT_PUBLIC_API_URL || "",
            storedToken
          ),
        })
        if (cancelled) return
        if (action === "resume") {
          consumeAuthDestination(localStorage)
          window.location.replace(dest)
          return
        }
        if (action === "clear") {
          clearMemberSession(localStorage)
        }
        if (action === "stay") {
          router.replace(loginUrlForPath(dest))
          return
        }
      }

      const goToLineLogin = () => {
        const gate = liffLoginGate(localStorage)
        if (gate === "wait") return
        if (gate === "stop") {
          router.replace(loginUrlForPath(dest))
          return
        }
        beginLiffLogin(localStorage, dest)
        if (dest !== "/") {
          liff.login({
            redirectUri: buildLiffLoginRedirectUri(window.location.href, dest),
          })
          return
        }
        liff.login()
      }

      try {
        if (!liff.isLoggedIn()) {
          goToLineLogin()
          return
        }

        const idToken = liff.getIDToken()
        if (!idToken) {
          goToLineLogin()
          return
        }

        const res = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/auth/line`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json"
            },
            body: JSON.stringify({ idToken })
          }
        )

        const data = await res.json()

        if (data.token) {
          if (Capacitor.isNativePlatform()) openNative(data.token)
          else openWeb(data.token)
        }
      } catch (err) {
        console.error("LIFF login error", err)
        router.replace(loginUrlForPath(dest))
      }
    }

    void init()
    return () => {
      cancelled = true
    }
  }, [router])

  return (
    <div className="flex flex-col items-center justify-center h-screen p-4">
      <div className="relative">
        <div className="w-16 h-16 border-4 border-gray-200 rounded-full border-t-4 border-paseo animate-spin"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
          <span className="text-sm font-semibold text-paseo-hover">
            <svg
              className="w-8 h-8 animate-pulse"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={2}
              stroke="#9DC93C"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z"
              />
            </svg>
          </span>
        </div>
      </div>
      <div className="text-gray-600 mt-4 text-center text-sm">กำลังเข้าสู่ระบบ...</div>
    </div>
  )
}
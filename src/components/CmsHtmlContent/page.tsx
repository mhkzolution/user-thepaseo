"use client"

import { useEffect, useState } from "react"
import type { CmsSettingHtml } from "@/lib/cms-settings"

type Loader = () => Promise<CmsSettingHtml | null>

export default function CmsHtmlContent({ load }: { load: Loader }) {
  const [html, setHtml] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    let cancelled = false

    const run = async () => {
      try {
        setLoading(true)
        setError(false)
        const data = await load()
        if (cancelled) return
        setHtml(data?.description ?? null)
      } catch {
        if (!cancelled) {
          setError(true)
          setHtml(null)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    run()
    return () => {
      cancelled = true
    }
  }, [load])

  if (loading) {
    return (
      <div className="space-y-3 animate-pulse" aria-busy="true">
        <div className="h-4 w-3/4 rounded bg-gray-100" />
        <div className="h-4 w-full rounded bg-gray-100" />
        <div className="h-4 w-5/6 rounded bg-gray-100" />
        <div className="h-4 w-2/3 rounded bg-gray-100" />
      </div>
    )
  }

  if (error) {
    return <p className="text-sm text-gray-500">ไม่สามารถโหลดข้อมูลได้ในขณะนี้</p>
  }

  if (!html) {
    return <p className="text-sm text-gray-500">ไม่มีข้อมูล</p>
  }

  return (
    <div
      className="prose prose-sm max-w-none text-gray-700 prose-ol:list-decimal prose-ol:pl-6 prose-ul:list-disc prose-ul:pl-6"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}

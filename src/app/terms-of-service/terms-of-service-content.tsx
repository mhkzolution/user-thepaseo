"use client"

import { useCallback } from "react"
import CmsHtmlContent from "@/components/CmsHtmlContent/page"
import { fetchTermsOfService } from "@/lib/cms-settings"

export default function TermsOfServiceContent() {
  const load = useCallback(() => fetchTermsOfService(), [])
  return <CmsHtmlContent load={load} />
}

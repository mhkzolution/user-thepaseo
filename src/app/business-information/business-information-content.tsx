"use client"

import { useCallback } from "react"
import CmsHtmlContent from "@/components/CmsHtmlContent/page"
import { fetchBusinessInformation } from "@/lib/cms-settings"

export default function BusinessInformationContent() {
  const load = useCallback(() => fetchBusinessInformation(), [])
  return <CmsHtmlContent load={load} />
}

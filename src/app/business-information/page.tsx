import type { Metadata } from "next"
import LegalPageShell from "@/components/LegalPageShell/page"
import BusinessInformationContent from "./business-information-content"

export const metadata: Metadata = {
  title: "ข้อมูลธุรกิจ | PaseoLife",
  description: "ข้อมูลธุรกิจของ PaseoLife",
}

export default function BusinessInformationPage() {
  return (
    <LegalPageShell title="ข้อมูลธุรกิจ">
      <BusinessInformationContent />
    </LegalPageShell>
  )
}

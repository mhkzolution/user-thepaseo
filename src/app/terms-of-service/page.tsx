import type { Metadata } from "next"
import LegalPageShell from "@/components/LegalPageShell/page"
import TermsOfServiceContent from "./terms-of-service-content"

export const metadata: Metadata = {
  title: "เงื่อนไขการใช้บริการ | PaseoLife",
  description: "เงื่อนไขการใช้บริการของแอปพลิเคชัน PaseoLife",
}

export default function TermsOfServicePage() {
  return (
    <LegalPageShell title="เงื่อนไขการใช้บริการ">
      <TermsOfServiceContent />
    </LegalPageShell>
  )
}

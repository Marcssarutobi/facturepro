import type { Metadata } from "next"
import { Pricing } from "@/components/landing/pricing"

export const metadata: Metadata = {
  title: "Tarifs",
  description: "Les plans Free, Pro et Business de FacturePro, en FCFA.",
  alternates: { canonical: "/tarifs" },
}

export default function PricingPage() {
  return (
    <Pricing />
  )
}

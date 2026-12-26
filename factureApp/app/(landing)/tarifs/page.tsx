import type { Metadata } from "next"
import { PageHeader } from "@/components/landing/page-header"
import { CallToAction } from "@/components/landing/cta"
import { Pricing } from "@/components/landing/pricing"

export const metadata: Metadata = {
  title: "Tarifs",
  description: "Les plans Free, Pro et Business de FacturePro, en FCFA.",
  alternates: { canonical: "/tarifs" },
}

export default function PricingPage() {
  return (
    <>
      <PageHeader eyebrow="Tarifs" title="Des tarifs simples, en FCFA" text="Payez pour 1 à 12 mois, sans reconduction automatique." />
      <Pricing showTitle={false} />
      <CallToAction />
    </>
  )
}

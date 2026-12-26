import type { Metadata } from "next"
import { PageHeader } from "@/components/landing/page-header"
import { About } from "@/components/landing/about"
import { CallToAction } from "@/components/landing/cta"

export const metadata: Metadata = {
  title: "À propos",
  description: "Pourquoi FacturePro existe et à qui il s'adresse.",
  alternates: { canonical: "/a-propos" },
}

export default function AboutPage() {
  return (
    <>
      <PageHeader eyebrow="À propos" title="Conçu pour les commerces qui avancent" text="Caisse, factures et stock, pensés pour le terrain." />
      <About />
      <CallToAction />
    </>
  )
}

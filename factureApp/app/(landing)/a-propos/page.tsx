import type { Metadata } from "next"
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
      <About />
      <CallToAction />
    </>
  )
}

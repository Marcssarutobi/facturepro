import type { Metadata } from "next"
import { Features } from "@/components/landing/features"
import { ProductPreview } from "@/components/landing/product-preview"
import { CallToAction } from "@/components/landing/cta"

export const metadata: Metadata = {
  title: "Fonctionnalités",
  description: "Caisse, factures de vente normalisées, stock, lots et péremption : les fonctions de FacturePro.",
  alternates: { canonical: "/fonctionnalites" },
}

export default function FeaturesPage() {
  return (
    <>
      <Features />
      <ProductPreview />
      <CallToAction />
    </>
  )
}

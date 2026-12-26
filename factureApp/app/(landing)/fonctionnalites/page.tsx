import type { Metadata } from "next"
import { PageHeader } from "@/components/landing/page-header"
import { Steps } from "@/components/landing/steps"
import { BusinessTypes } from "@/components/landing/business-types"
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
      <PageHeader eyebrow="Fonctionnalités" title="Tout ce qu'il faut derrière le comptoir" text="De la vente au suivi du stock et des paiements." />
      <Features showTitle={false} />
      <ProductPreview />
      <BusinessTypes />
      <Steps />
      <CallToAction />
    </>
  )
}

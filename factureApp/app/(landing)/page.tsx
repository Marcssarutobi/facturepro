import { site } from "@/lib/site"
import { Hero } from "@/components/landing/hero"
import { ProductPreview } from "@/components/landing/product-preview"
import { BusinessTypes } from "@/components/landing/business-types"
import { Features } from "@/components/landing/features"
import { Pricing } from "@/components/landing/pricing"
import { FAQ } from "@/components/landing/faq"
import { Steps } from "@/components/landing/steps"
import { CallToAction } from "@/components/landing/cta"

const siteUrl = site.url

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${siteUrl}/#organization`,
      name: "FacturePro",
      url: siteUrl,
      logo: `${siteUrl}/logoFacture.png`,
      contactPoint: {
        "@type": "ContactPoint",
        contactType: "customer support",
        email: site.contactEmail,
        availableLanguage: ["fr"],
      },
    },
    {
      "@type": "SoftwareApplication",
      "@id": `${siteUrl}/#software`,
      name: "FacturePro",
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      url: siteUrl,
      image: `${siteUrl}/og.png`,
      description:
        "Logiciel SaaS de facturation pour créer des factures de vente normalisées, générer des PDF professionnels, gérer les clients et suivre les paiements.",
      offers: [
        {
          "@type": "Offer",
          name: "Free",
          price: "0",
          priceCurrency: "XOF",
        },
        {
          "@type": "Offer",
          name: "Pro",
          price: "5000",
          priceCurrency: "XOF",
        },
        {
          "@type": "Offer",
          name: "Business",
          price: "12000",
          priceCurrency: "XOF",
        },
      ],
      publisher: {
        "@id": `${siteUrl}/#organization`,
      },
    },
  ],
}

export default function LandingPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />
      <Hero />
      <Features />
      <BusinessTypes />
      <ProductPreview />
      <Steps />
      <Pricing />
      <FAQ />
      <CallToAction />
    </>
  )
}

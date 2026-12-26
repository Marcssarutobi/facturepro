import type { Metadata } from "next"
import { PageHeader } from "@/components/landing/page-header"
import { FAQ, faqs } from "@/components/landing/faq"
import { CallToAction } from "@/components/landing/cta"

export const metadata: Metadata = {
  title: "Questions fréquentes",
  description: "Réponses sur la facturation normalisée, la caisse, le stock et les abonnements FacturePro.",
  alternates: { canonical: "/faq" },
}

export default function FaqPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: faqs.map((faq) => ({
              "@type": "Question",
              name: faq.question,
              acceptedAnswer: { "@type": "Answer", text: faq.answer },
            })),
          }).replace(/</g, "\\u003c"),
        }}
      />
      <PageHeader eyebrow="FAQ" title="Questions fréquentes" text="Les réponses essentielles avant de vous inscrire." />
      <FAQ showTitle={false} />
      <CallToAction />
    </>
  )
}

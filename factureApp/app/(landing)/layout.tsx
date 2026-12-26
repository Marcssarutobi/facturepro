import type { Metadata } from "next"
import { Navbar } from "@/components/landing/navbar"
import { Footer } from "@/components/landing/footer"

export const metadata: Metadata = {
  title: "Logiciel de facturation et factures de vente normalisées",
  description:
    "FacturePro permet aux indépendants et petites entreprises de créer des factures de vente normalisées, générer des PDF professionnels, suivre les paiements et gérer les clients.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "FacturePro - Logiciel de facturation en ligne",
    description:
      "Créez des factures de vente normalisées, générez vos PDF et suivez vos paiements depuis un espace SaaS simple.",
    url: "/",
    siteName: "FacturePro",
    locale: "fr_FR",
    type: "website",
    images: [
      {
        url: "/og.png",
        width: 1200,
        height: 630,
        alt: "FacturePro : caisse, factures et stock",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "FacturePro - Logiciel de facturation en ligne",
    description:
      "Générez des factures de vente normalisées, téléchargez vos PDF et suivez vos paiements.",
    images: ["/og.png"],
  },
}

export default function LandingLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  )
}

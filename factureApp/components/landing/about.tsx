import { Building2, FileText, Handshake } from "lucide-react"
import Image from "next/image"

const values = [
  { icon: FileText, title: "Clarté", description: "Des factures lisibles, structurées et faciles à retrouver." },
  { icon: Building2, title: "Simplicité", description: "Une interface directe, pour les commerces et les équipes qui veulent aller vite." },
  { icon: Handshake, title: "Fiabilité", description: "Ventes, stock et documents suivis au même endroit." },
]

export function About() {
  return (
    <>
      <section className="py-16 sm:py-24">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div>
            <h2 className="text-3xl font-bold tracking-tight text-foreground">Pourquoi FacturePro</h2>
            <p className="mt-5 text-lg leading-8 text-muted-foreground">
              FacturePro aide les boutiques, pharmacies, petites entreprises et indépendants à produire des factures
              propres, suivre les paiements et garder un stock juste. L&apos;objectif est simple : passer moins de temps
              sur l&apos;administratif pour en consacrer plus à votre métier.
            </p>
          </div>
          <Image src="/apercu-tableau.png" alt="Tableau de bord FacturePro" width={1600} height={1000} className="h-auto w-full rounded-xl border shadow-lg" />
        </div>
      </section>
      <section className="bg-muted/50 py-16 sm:py-24">
        <div className="mx-auto grid max-w-7xl gap-6 px-4 sm:px-6 md:grid-cols-3 lg:px-8">
          {values.map((value) => (
            <div key={value.title} className="rounded-xl border bg-card p-6">
              <value.icon className="h-6 w-6 text-primary" />
              <h3 className="mt-4 text-lg font-semibold text-foreground">{value.title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{value.description}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  )
}

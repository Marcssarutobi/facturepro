import Image from "next/image"
import { CheckCircle2 } from "lucide-react"

const highlights = [
  {
    title: "Le chiffre d'affaires en un coup d'œil",
    description: "Ventes du mois, factures payées et montants en attente dès la connexion.",
  },
  {
    title: "Douze mois d'activité",
    description: "Suivez l'évolution de vos ventes mois par mois.",
  },
  {
    title: "Vos dernières factures",
    description: "Retrouvez leur montant et leur statut, puis téléchargez-les en PDF.",
  },
]

export function ProductPreview() {
  return (
    <section id="demo" className="bg-background py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          <div className="relative order-2 lg:order-1">
            <div className="overflow-hidden rounded-xl border bg-card shadow-lg">
              <Image
                src="/apercu-tableau.png"
                alt="Tableau de bord FacturePro avec des données de démonstration"
                width={1600}
                height={1000}
                className="w-full"
              />
            </div>
          </div>

          <div className="order-1 lg:order-2">
            <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Pilotez votre commerce sans tableur
            </h2>
            <p className="mt-4 text-lg text-muted-foreground">
              Chaque vente en caisse ou facture met à jour votre tableau de bord.
            </p>

            <div className="mt-8 space-y-6">
              {highlights.map((highlight) => (
                <div key={highlight.title} className="flex gap-4">
                  <div className="flex-shrink-0">
                    <CheckCircle2 className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground">{highlight.title}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">{highlight.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

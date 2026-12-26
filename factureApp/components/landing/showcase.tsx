import Image from "next/image"
import { CheckCircle2 } from "lucide-react"

const rows = [
  {
    title: "Tout votre catalogue au même endroit",
    text: "Chaque produit avec son prix et la quantité disponible.",
    points: ["Recherche par nom, référence ou code-barres", "Entrée de stock avec numéro de lot et péremption", "Les produits en stock bas sont signalés"],
    image: "/apercu-produits.png",
    alt: "Liste des produits avec leur prix et leur stock",
    width: 1600,
    height: 1000,
  },
  {
    title: "Voyez les problèmes avant qu'ils coûtent",
    text: "Une page regroupe ce qui demande votre attention.",
    points: ["Lots périmés", "Lots qui périment dans les 90 jours", "Produits à réapprovisionner"],
    image: "/apercu-alertes.png",
    alt: "Page des alertes de stock : lots périmés, bientôt périmés et stock bas",
    width: 1600,
    height: 1000,
  },
  {
    title: "Vos factures suivies une par une",
    text: "Retrouvez une facture par son numéro ou son client.",
    points: ["Numérotation automatique", "Statuts : brouillon, envoyée, payée, en retard", "Normalisation e-MECeF avec votre token de la DGI"],
    image: "/apercu-factures.png",
    alt: "Liste des factures avec leur montant et leur statut",
    width: 1600,
    height: 1000,
  },
  {
    title: "Un PDF propre à remettre au client",
    text: "Téléchargez la facture, imprimez-la ou envoyez-la.",
    points: ["Votre logo et vos coordonnées", "Plusieurs modèles au choix", "Ticket de caisse sur imprimante avec QZ Tray"],
    image: "/apercu-facture-pdf.png",
    alt: "Exemple de facture PDF",
    width: 910,
    height: 1130,
    narrow: true,
  },
]

export function Showcase() {
  return (
    <section className="bg-muted/50 py-16 sm:py-24">
      <div className="mx-auto max-w-7xl space-y-20 px-4 sm:px-6 lg:px-8">
        {rows.map((row, index) => (
          <div key={row.title} className="grid items-center gap-10 lg:grid-cols-5 lg:gap-14">
            <div className={`lg:col-span-2 ${index % 2 ? "lg:order-2" : ""}`}>
              <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">{row.title}</h2>
              <p className="mt-3 text-lg text-muted-foreground">{row.text}</p>
              <ul className="mt-6 space-y-3">
                {row.points.map((point) => (
                  <li key={point} className="flex gap-3 text-foreground">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 flex-shrink-0 text-primary" />
                    {point}
                  </li>
                ))}
              </ul>
            </div>
            <div className="lg:col-span-3">
              <Image
                src={row.image}
                alt={row.alt}
                width={row.width}
                height={row.height}
                className={`h-auto w-full rounded-xl border bg-card shadow-lg ${row.narrow ? "mx-auto max-w-md" : ""}`}
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

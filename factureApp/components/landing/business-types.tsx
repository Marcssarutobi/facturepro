import { Check, Pill, ShoppingCart, Store } from "lucide-react"

const types = [
  {
    icon: Store,
    title: "Boutique",
    text: "Pour vendre vite au comptoir et savoir ce qui reste en rayon.",
    points: ["Caisse avec rendu de monnaie", "Stock mis à jour à chaque vente", "Alerte quand un produit passe sous son seuil"],
  },
  {
    icon: ShoppingCart,
    title: "Supermarché",
    text: "Pour plusieurs vendeurs, plusieurs rayons ou plusieurs points de vente.",
    points: ["Lecture des codes-barres (douchette ou caméra)", "Boutiques et magasins, avec transferts de stock", "Rôles gérant, vendeur et magasinier"],
  },
  {
    icon: Pill,
    title: "Pharmacie",
    text: "Pour suivre chaque lot jusqu'à sa date de péremption.",
    points: ["Le lot qui périme en premier sort en premier", "Les lots périmés ne peuvent pas être vendus", "Mention « Sur ordonnance » affichée à la caisse"],
  },
]

export function BusinessTypes() {
  return (
    <section className="bg-background py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">Adapté à votre commerce</h2>
          <p className="mt-4 text-lg text-muted-foreground">
            La caisse et le stock font partie du plan Business. La facturation est disponible dans tous les plans.
          </p>
        </div>
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {types.map((type) => (
            <div key={type.title} className="rounded-xl border bg-card p-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                <type.icon className="h-6 w-6 text-primary" />
              </div>
              <h3 className="mt-4 text-xl font-semibold text-foreground">{type.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{type.text}</p>
              <ul className="mt-5 space-y-3">
                {type.points.map((point) => (
                  <li key={point} className="flex gap-3 text-sm text-foreground">
                    <Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-primary" />
                    {point}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

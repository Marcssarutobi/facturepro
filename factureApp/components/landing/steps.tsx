import Image from "next/image"

const steps = [
  { title: "Créez votre compte", text: "Indiquez votre commerce et choisissez un plan." },
  { title: "Ajoutez vos produits et clients", text: "Saisissez le catalogue, les quantités et, en pharmacie, les lots." },
  { title: "Encaissez et facturez", text: "Scannez ou touchez un produit : le stock et le tableau de bord suivent." },
]

export function Steps() {
  return (
    <section className="bg-background py-16 sm:py-24">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-[1fr_auto] lg:px-8">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">Commencez en trois étapes</h2>
          <ol className="mt-10 space-y-8">
            {steps.map((step, index) => (
              <li key={step.title} className="flex gap-4">
                <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-primary font-bold text-primary-foreground">
                  {index + 1}
                </span>
                <div>
                  <h3 className="text-lg font-semibold text-foreground">{step.title}</h3>
                  <p className="mt-1 text-muted-foreground">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
          <p className="mt-10 text-muted-foreground">
            La caisse fonctionne aussi dans le navigateur d&apos;un téléphone. Une connexion Internet est nécessaire.
          </p>
        </div>
        <Image
          src="/apercu-mobile.png"
          alt="La caisse FacturePro sur un téléphone"
          width={780}
          height={1560}
          className="mx-auto h-auto w-64 rounded-[2rem] border-8 border-foreground shadow-2xl"
        />
      </div>
    </section>
  )
}

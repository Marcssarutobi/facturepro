import Link from "next/link"
import { Button } from "@/components/ui/button"

export function CallToAction() {
  return (
    <section className="bg-primary py-16 text-primary-foreground">
      <div className="mx-auto max-w-3xl px-4 text-center">
        <h2 className="text-3xl font-bold tracking-tight">Essayez avec votre commerce</h2>
        <p className="mt-3 opacity-90">Le plan Free est gratuit : 3 factures par mois, sans paiement à l'inscription.</p>
        <Button size="lg" variant="secondary" className="mt-6" asChild>
          <Link href="/register">Créer un compte</Link>
        </Button>
      </div>
    </section>
  )
}

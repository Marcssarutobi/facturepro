import type { Metadata } from "next"
import Link from "next/link"
import { PageHeader } from "@/components/landing/page-header"
import { BookOpen, CircleHelp, Mail } from "lucide-react"
import { Button } from "@/components/ui/button"
import { site } from "@/lib/site"

export const metadata: Metadata = {
  title: "Contact et support",
  description: "Contacter le support FacturePro.",
  alternates: { canonical: "/contact" },
}

export default function ContactPage() {
  return (
    <>
      <PageHeader eyebrow="Contact" title="Comment pouvons-nous vous aider ?" text="Indiquez le nom de votre organisation et joignez une capture si possible." />
      <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
      <div className="grid gap-6 md:grid-cols-3">
        <div className="rounded-xl border bg-card p-6">
          <Mail className="h-6 w-6 text-primary" />
          <h2 className="mt-4 font-semibold">Par e-mail</h2>
          <p className="mt-2 break-words text-sm text-muted-foreground">{site.contactEmail}</p>
          <Button className="mt-4" asChild><a href={`mailto:${site.contactEmail}`}>Écrire au support</a></Button>
        </div>
        <div className="rounded-xl border bg-card p-6">
          <CircleHelp className="h-6 w-6 text-primary" />
          <h2 className="mt-4 font-semibold">Questions fréquentes</h2>
          <p className="mt-2 text-sm text-muted-foreground">La réponse s&apos;y trouve peut-être déjà.</p>
          <Button className="mt-4" variant="outline" asChild><Link href="/faq">Lire la FAQ</Link></Button>
        </div>
        <div className="rounded-xl border bg-card p-6">
          <BookOpen className="h-6 w-6 text-primary" />
          <h2 className="mt-4 font-semibold">Token e-MCF</h2>
          <p className="mt-2 text-sm text-muted-foreground">Le guide pour la facturation normalisée au Bénin.</p>
          <Button className="mt-4" variant="outline" asChild><Link href="/documentation/emcef">Voir le guide</Link></Button>
        </div>
      </div>
        <p className="mt-10 text-center text-sm text-muted-foreground">
          N&apos;envoyez jamais votre mot de passe ni votre token e-MCF.
        </p>
      </div>
    </>
  )
}

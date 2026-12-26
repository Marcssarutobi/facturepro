import Link from "next/link"
import { ArrowRight, LayoutGrid, Tag, CircleHelp } from "lucide-react"

const pages = [
  { href: "/fonctionnalites", icon: LayoutGrid, title: "Fonctionnalités", text: "Caisse, factures normalisées, stock, lots et péremption." },
  { href: "/tarifs", icon: Tag, title: "Tarifs", text: "Free, Pro et Business, payables en FCFA." },
  { href: "/faq", icon: CircleHelp, title: "Questions fréquentes", text: "Les réponses avant de vous inscrire." },
]

export function Explore() {
  return (
    <section className="bg-muted/50 py-16 sm:py-24">
      <div className="mx-auto grid max-w-7xl gap-6 px-4 sm:px-6 md:grid-cols-3 lg:px-8">
        {pages.map((page) => (
          <Link key={page.href} href={page.href} className="group rounded-xl border bg-card p-6 transition-shadow hover:shadow-md">
            <page.icon className="h-6 w-6 text-primary" />
            <h2 className="mt-4 text-lg font-semibold text-foreground">{page.title}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{page.text}</p>
            <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-primary">
              En savoir plus <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </span>
          </Link>
        ))}
      </div>
    </section>
  )
}

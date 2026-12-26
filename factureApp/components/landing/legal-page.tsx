import type { ReactNode } from "react"
import Link from "next/link"
import { site } from "@/lib/site"
import { PageHeader } from "@/components/landing/page-header"

const legalPages = [
  { href: "/mentions-legales", name: "Mentions légales" },
  { href: "/conditions", name: "Conditions d'utilisation" },
  { href: "/confidentialite", name: "Confidentialité" },
  { href: "/cookies", name: "Cookies" },
]

export function LegalPage({ title, current, children }: { title: string; current: string; children: ReactNode }) {
  return (
    <>
    <PageHeader eyebrow="Informations légales" title={title} text={`Dernière mise à jour : ${site.legalUpdatedAt}`} />
    <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[14rem_1fr] lg:px-8">
      <nav aria-label="Pages légales" className="flex flex-wrap gap-2 lg:sticky lg:top-24 lg:flex-col lg:self-start">
        {legalPages.map((page) => (
          <Link
            key={page.href}
            href={page.href}
            aria-current={page.href === current ? "page" : undefined}
            className="rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-muted aria-[current=page]:bg-primary/10 aria-[current=page]:font-medium aria-[current=page]:text-primary"
          >
            {page.name}
          </Link>
        ))}
      </nav>
      <article className="max-w-3xl leading-7 text-muted-foreground [&_a]:text-primary [&_a]:underline [&_h2]:mb-3 [&_h2]:mt-10 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-foreground [&_li]:mt-1 [&_p]:mt-3 [&_strong]:text-foreground [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5">
        {children}
      </article>
    </div>
    </>
  )
}

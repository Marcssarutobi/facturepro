import { Logo } from "@/components/logo"
import Link from "next/link"
import { CookieSettingsButton } from "@/components/cookie-consent"

const columns = [
  {
    title: "Produit",
    links: [
      { name: "Fonctionnalités", href: "/fonctionnalites" },
      { name: "Tarifs", href: "/tarifs" },
      { name: "FAQ", href: "/faq" },
      { name: "Guide token e-MCF", href: "/documentation/emcef" },
    ],
  },
  {
    title: "Entreprise",
    links: [
      { name: "À propos", href: "/a-propos" },
      { name: "Contact et support", href: "/contact" },
      { name: "Se connecter", href: "/login" },
      { name: "Créer un compte", href: "/register" },
    ],
  },
  {
    title: "Informations légales",
    links: [
      { name: "Mentions légales", href: "/mentions-legales" },
      { name: "Conditions d'utilisation", href: "/conditions" },
      { name: "Confidentialité", href: "/confidentialite" },
      { name: "Cookies", href: "/cookies" },
    ],
  },
]

export function Footer() {
  return (
    <footer className="border-t bg-background">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="md:col-span-1">
            <Link href="/" className="flex items-center gap-2">
              <Logo />
            </Link>
            <p className="mt-4 text-sm leading-6 text-muted-foreground">
              La solution SaaS pour créer, suivre et télécharger vos factures professionnelles.
            </p>
          </div>

          {columns.map((column) => (
            <div key={column.title}>
              <h2 className="font-semibold text-foreground">{column.title}</h2>
              <ul className="mt-4 space-y-3">
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="text-sm text-muted-foreground transition-colors hover:text-foreground">
                      {link.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 border-t pt-8">
          <p className="text-center text-sm text-muted-foreground">
            © {new Date().getFullYear()} FacturePro. Tous droits réservés.
          </p>
          <p className="mt-2 text-center">
            <CookieSettingsButton className="text-sm text-muted-foreground underline hover:text-foreground">Gérer les cookies</CookieSettingsButton>
          </p>
        </div>
      </div>
    </footer>
  )
}

import type { Metadata } from "next"
import { CookieSettingsButton } from "@/components/cookie-consent"
import { LegalPage } from "@/components/landing/legal-page"

export const metadata: Metadata = {
  title: "Gestion des cookies",
  description: "Cookies et stockage local utilisés par FacturePro, et comment changer votre choix.",
  alternates: { canonical: "/cookies" },
}

export default function CookiesPage() {
  return (
    <LegalPage title="Gestion des cookies" current="/cookies">
      <h2>Nécessaire au fonctionnement</h2>
      <p>Ces éléments sont enregistrés dans le stockage local de votre navigateur et ne servent pas à vous suivre.</p>
      <ul>
        <li><strong>token</strong> : garde votre session ouverte, jusqu&apos;à la déconnexion.</li>
        <li><strong>user</strong> : votre profil et votre rôle pour afficher la bonne interface, jusqu&apos;à la déconnexion.</li>
        <li><strong>cookie-consent</strong> : mémorise votre choix ci-dessous.</li>
      </ul>
      <h2>Paiement</h2>
      <p>Le module FedaPay est chargé uniquement sur les pages d&apos;inscription et d&apos;organisation, où l&apos;on peut payer un abonnement. FedaPay peut y déposer ses propres cookies.</p>
      <h2>Mesure d&apos;audience (facultative)</h2>
      <p>Vercel Analytics compte les visites sans cookie publicitaire. Il ne se charge que si vous l&apos;acceptez.</p>
      <h2>Votre choix</h2>
      <CookieSettingsButton className="mt-4 rounded-md border px-4 py-2 text-sm font-medium text-foreground hover:bg-muted">
        Modifier mon choix
      </CookieSettingsButton>
    </LegalPage>
  )
}

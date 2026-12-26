import { site } from "@/lib/site"

export const dynamic = "force-static"

export function GET() {
  return new Response(`# FacturePro

> Logiciel en ligne de caisse, de facturation (factures normalisées e-MECeF au Bénin) et de gestion de stock.

- [Fonctionnalités](${site.url}/fonctionnalites)
- [Tarifs](${site.url}/tarifs)
- [Questions fréquentes](${site.url}/faq)
- [Guide token e-MCF](${site.url}/documentation/emcef)
- [Contact](${site.url}/contact)
`, { headers: { "Content-Type": "text/plain; charset=utf-8" } })
}

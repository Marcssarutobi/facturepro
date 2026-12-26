import type { Metadata } from "next"
import { LegalPage } from "@/components/landing/legal-page"
import { orTodo, site } from "@/lib/site"

export const metadata: Metadata = {
  title: "Mentions légales",
  description: "Éditeur et hébergeurs du service FacturePro.",
  alternates: { canonical: "/mentions-legales" },
}

export default function LegalNoticePage() {
  return (
    <LegalPage title="Mentions légales" current="/mentions-legales">
      <h2>Éditeur du service</h2>
      <ul>
        <li><strong>Raison sociale :</strong> {orTodo(site.legalName)}</li>
        <li><strong>Forme juridique :</strong> {orTodo(site.legalForm)}</li>
        <li><strong>Adresse :</strong> {orTodo(site.address)}</li>
        <li><strong>RCCM :</strong> {orTodo(site.rccm)}</li>
        <li><strong>IFU :</strong> {orTodo(site.ifu)}</li>
        <li><strong>Téléphone :</strong> {orTodo(site.phone)}</li>
        <li><strong>E-mail :</strong> <a href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a></li>
        <li><strong>Directeur de la publication :</strong> {orTodo(site.publisherName)}</li>
      </ul>
      <h2>Hébergement</h2>
      <ul>
        <li><strong>Site web :</strong> Vercel Inc., <a href="https://vercel.com">vercel.com</a></li>
        <li><strong>API et base de données :</strong> {orTodo(site.backendHost)}</li>
      </ul>
      <h2>Propriété intellectuelle</h2>
      <p>Le nom, le logo, les textes et le logiciel FacturePro appartiennent à l&apos;éditeur. Les données et documents saisis par les utilisateurs restent les leurs.</p>
    </LegalPage>
  )
}

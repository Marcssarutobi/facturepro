import type { Metadata } from "next"
import Link from "next/link"
import { LegalPage } from "@/components/landing/legal-page"
import { site } from "@/lib/site"

export const metadata: Metadata = {
  title: "Politique de confidentialité",
  description: "Quelles données FacturePro traite, pourquoi, et comment exercer vos droits.",
  alternates: { canonical: "/confidentialite" },
}

export default function PrivacyPage() {
  return (
    <LegalPage title="Politique de confidentialité" current="/confidentialite">
      <h2>Qui est responsable</h2>
      <p>L&apos;éditeur du service (identifié dans les <Link href="/mentions-legales">mentions légales</Link>) est responsable des données des comptes. Pour les données de vos propres clients, votre organisation décide de leur usage et FacturePro les traite pour son compte.</p>
      <h2>Données traitées</h2>
      <ul>
        <li><strong>Compte et organisation :</strong> noms, e-mail, téléphone, adresse, pays, type de commerce, logo, rôle des membres.</li>
        <li><strong>Activité :</strong> clients (nom, téléphone, adresse, IFU), produits, stock, ventes et factures.</li>
        <li><strong>Facturation normalisée :</strong> IFU et token e-MCF de l&apos;organisation, chiffrés dans la base.</li>
        <li><strong>Abonnement :</strong> plan, durée, téléphone et références de paiement. FacturePro n&apos;enregistre pas votre numéro de carte.</li>
        <li><strong>Technique :</strong> journaux des serveurs (adresse IP, date, requête).</li>
      </ul>
      <h2>Pourquoi</h2>
      <p>Pour fournir le service que vous demandez (exécution du contrat), sécuriser les accès, respecter les obligations comptables et fiscales et, seulement si vous l&apos;acceptez, mesurer l&apos;audience du site.</p>
      <h2>Destinataires</h2>
      <ul>
        <li><strong>FedaPay</strong>, pour le paiement des abonnements ;</li>
        <li><strong>DGI du Bénin (e-MECeF)</strong>, pour les factures que vous normalisez ;</li>
        <li><strong>nos hébergeurs</strong> (voir les <Link href="/mentions-legales">mentions légales</Link>) et notre prestataire d&apos;e-mail ;</li>
        <li><strong>Vercel Analytics</strong>, uniquement avec votre accord.</li>
      </ul>
      <p>Certains de ces prestataires peuvent traiter des données hors du Bénin. Vos données ne sont pas vendues.</p>
      <h2>Durée de conservation</h2>
      <p>Les données sont conservées tant que le compte existe. La suppression de l&apos;organisation les efface de l&apos;application. Des traces de paiement, des journaux et des sauvegardes peuvent subsister pendant les durées imposées par la loi ou la rotation technique.</p>
      <h2>Sécurité</h2>
      <p>Mots de passe enregistrés sous forme d&apos;empreinte, accès séparés par organisation et par rôle, limitation des tentatives de connexion. Aucun système n&apos;est infaillible.</p>
      <h2>Vos droits</h2>
      <p>La loi n° 2017-20 portant Code du numérique en République du Bénin vous permet notamment de demander l&apos;accès à vos données, leur rectification, leur suppression, ou de vous opposer à un traitement. Écrivez à <a href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a>. Vous pouvez aussi saisir l&apos;APDP, l&apos;autorité de protection des données personnelles.</p>
    </LegalPage>
  )
}

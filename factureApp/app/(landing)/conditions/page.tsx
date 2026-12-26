import type { Metadata } from "next"
import Link from "next/link"
import { LegalPage } from "@/components/landing/legal-page"
import { site } from "@/lib/site"

export const metadata: Metadata = {
  title: "Conditions d'utilisation",
  description: "Conditions d'utilisation et d'abonnement de FacturePro.",
  alternates: { canonical: "/conditions" },
}

export default function TermsPage() {
  return (
    <LegalPage title="Conditions d'utilisation" current="/conditions">
      <h2>1. Objet</h2>
      <p>FacturePro est un service en ligne de facturation, de caisse et de gestion de stock destiné aux commerces et professionnels. Créer un compte vaut acceptation des présentes conditions.</p>
      <h2>2. Compte</h2>
      <p>Vous fournissez des informations exactes, gardez vos mots de passe secrets et répondez des actions des membres que vous invitez. Signalez-nous sans délai tout accès non autorisé.</p>
      <h2>3. Plans et paiement</h2>
      <p>Les fonctions et prix de chaque plan figurent sur la page <Link href="/tarifs">Tarifs</Link>. Les plans payants sont réglés d&apos;avance en FCFA, pour une durée de 1 à 12 mois, via FedaPay. Il n&apos;y a pas de reconduction automatique.</p>
      <p><strong>Remboursement :</strong> conditions à compléter.</p>
      <h2>4. Vos obligations fiscales et professionnelles</h2>
      <p>Vous restez responsable de l&apos;exactitude des factures, des taux de taxe, de vos déclarations et, au Bénin, de vos démarches auprès de la DGI (e-MECeF). Pour une pharmacie, FacturePro ne remplace ni le contrôle des ordonnances ni les registres réglementaires.</p>
      <h2>5. Usages interdits</h2>
      <ul>
        <li>émettre des factures fausses ou frauduleuses ;</li>
        <li>accéder aux données d&apos;une autre organisation ;</li>
        <li>perturber le service ou tenter de contourner ses protections.</li>
      </ul>
      <p>Un compte qui enfreint ces règles peut être suspendu.</p>
      <h2>6. Disponibilité et responsabilité</h2>
      <p>Le service nécessite une connexion Internet et peut être interrompu pour maintenance ou incident. Aucune disponibilité permanente n&apos;est garantie. Conservez des copies PDF des documents que la loi vous impose d&apos;archiver. Ces limites ne retirent aucun droit que la loi vous accorde.</p>
      <h2>7. Résiliation</h2>
      <p>Vous pouvez arrêter à tout moment. Un administrateur peut supprimer l&apos;organisation depuis la page Organisation : cette action est définitive, exportez vos factures avant.</p>
      <h2>8. Droit applicable et contact</h2>
      <p>Les présentes conditions sont soumises au droit béninois. Pour toute réclamation, écrivez à <a href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a>.</p>
    </LegalPage>
  )
}

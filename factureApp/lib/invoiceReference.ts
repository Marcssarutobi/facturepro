/**
 * Référentiel e-MECeF (types de facture, groupes de taxation, AIB), basé sur
 * le "Manuel d'utilisation d'e-MECeF" (SyGMEF, DGI Bénin). Sert de source
 * unique pour les libellés et infobulles d'aide affichés dans l'app, afin
 * que l'utilisateur sache quand utiliser chaque option.
 *
 * Ce référentiel correspond à celui exposé par l'API sur GET /meta/invoice
 * (InvoiceMetaController) : garder les deux synchronisés en cas de modification.
 */

export type InvoiceType = "FV" | "FA" | "EV" | "EA"
export type TaxGroup = "A" | "B"

export const INVOICE_TYPES: Record<
  InvoiceType,
  { label: string; short: string; description: string; when: string }
> = {
  FV: {
    label: "Facture de vente",
    short: "Vente",
    description: "Facture standard émise pour une vente à un client situé au Bénin.",
    when: "À utiliser par défaut pour toute vente locale.",
  },
  FA: {
    label: "Facture d'avoir",
    short: "Avoir",
    description:
      "Annule tout ou partie d'une facture de vente déjà normalisée (remboursement, erreur, retour de marchandise).",
    when: "Générée depuis une facture de vente existante et déjà normalisée : jamais créée directement.",
  },
  EV: {
    label: "Facture de vente à l'exportation",
    short: "Vente export",
    description: "Facture de vente dont le client se trouve hors du Bénin.",
    when: "Cochez « Facture à l'exportation » lors de la création si le client/la livraison est à l'étranger.",
  },
  EA: {
    label: "Facture d'avoir à l'exportation",
    short: "Avoir export",
    description: "Avoir portant sur une facture de vente à l'exportation.",
    when: "Générée automatiquement lorsque vous créez un avoir sur une facture de type EV.",
  },
}

export const TAX_GROUPS: Record<
  TaxGroup,
  { label: string; rate: number; when: string }
> = {
  A: {
    label: "A - Exonéré",
    rate: 0,
    when: "Article/prestation non soumis à la TVA (produits exonérés par la réglementation fiscale).",
  },
  B: {
    label: "B - Taxable 18%",
    rate: 0.18,
    when: "Cas standard : la quasi-totalité des ventes de biens et services au Bénin.",
  },
}

export const AIB_RATES: Array<{ value: number | null; label: string; when: string }> = [
  {
    value: null,
    label: "N/A",
    when: "Aucune retenue d'AIB. À utiliser par défaut, notamment quand le client n'a pas d'IFU renseigné.",
  },
  {
    value: 1,
    label: "AIB 1%",
    when: "Client professionnel détenteur d'un IFU valide, relevant du régime réel (taux réduit).",
  },
  {
    value: 5,
    label: "AIB 5%",
    when: "Client professionnel détenteur d'un IFU valide, ne relevant pas du régime réel (taux normal).",
  },
]

export const resolveTaxGroup = (taxGroup: string | null | undefined, vatRate: number): TaxGroup =>
  taxGroup === "A" || taxGroup === "B" ? taxGroup : vatRate > 0 ? "B" : "A"

export const taxGroupToVatRate = (group: TaxGroup): number => TAX_GROUPS[group].rate

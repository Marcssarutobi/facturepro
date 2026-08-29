<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;

/**
 * Fournit au frontend les définitions officielles utilisées par e-MECeF
 * (types de facture, groupes de taxation, AIB), telles que décrites dans le
 * "Manuel d'utilisation d'e-MECeF" (SyGMEF, DGI Bénin). Ceci évite de
 * dupliquer/désynchroniser ces libellés entre l'API et l'app, et sert de
 * source unique pour les infobulles d'aide affichées à l'utilisateur.
 */
class InvoiceMetaController extends Controller
{
    // GET /api/meta/invoice
    public function index(): JsonResponse
    {
        return response()->json([
            'success' => true,
            'data' => [
                'invoice_types' => [
                    [
                        'value' => 'FV',
                        'label' => 'Facture de vente',
                        'description' => 'Facture standard émise pour une vente à un client situé au Bénin.',
                        'when' => "À utiliser par défaut pour toute vente locale.",
                    ],
                    [
                        'value' => 'FA',
                        'label' => "Facture d'avoir",
                        'description' => "Annule tout ou partie d'une facture de vente déjà normalisée (remboursement, erreur, retour de marchandise).",
                        'when' => "Générée depuis une facture de vente existante et déjà normalisée : jamais créée directement.",
                    ],
                    [
                        'value' => 'EV',
                        'label' => "Facture de vente à l'exportation",
                        'description' => "Facture de vente dont le client se trouve hors du Bénin.",
                        'when' => "Cochez « Facture à l'exportation » lors de la création si le client/la livraison est à l'étranger.",
                    ],
                    [
                        'value' => 'EA',
                        'label' => "Facture d'avoir à l'exportation",
                        'description' => "Avoir portant sur une facture de vente à l'exportation.",
                        'when' => "Générée automatiquement lorsque vous créez un avoir sur une facture de type EV.",
                    ],
                ],
                'tax_groups' => [
                    [
                        'value' => 'A',
                        'label' => 'A - Exonéré',
                        'rate' => 0,
                        'when' => "Article/prestation non soumis à la TVA (produits exonérés par la réglementation fiscale).",
                    ],
                    [
                        'value' => 'B',
                        'label' => 'B - Taxable 18%',
                        'rate' => 0.18,
                        'when' => "Cas standard : la quasi-totalité des ventes de biens et services au Bénin.",
                    ],
                ],
                'aib_rates' => [
                    [
                        'value' => null,
                        'label' => 'N/A',
                        'when' => "Aucune retenue d'AIB. À utiliser par défaut, notamment quand le client n'a pas d'IFU renseigné.",
                    ],
                    [
                        'value' => 1,
                        'label' => 'AIB 1%',
                        'when' => "Client professionnel détenteur d'un IFU valide, relevant du régime réel (taux réduit).",
                    ],
                    [
                        'value' => 5,
                        'label' => 'AIB 5%',
                        'when' => "Client professionnel détenteur d'un IFU valide, ne relevant pas du régime réel (taux normal).",
                    ],
                ],
                'payment_types' => [
                    ['value' => 'ESPECES', 'label' => 'Espèces'],
                    ['value' => 'MOBILEMONEY', 'label' => 'Mobile Money'],
                    ['value' => 'CARTEBANCAIRE', 'label' => 'Carte bancaire'],
                    ['value' => 'VIREMENT', 'label' => 'Virement'],
                    ['value' => 'CHEQUES', 'label' => 'Chèque'],
                    ['value' => 'CREDIT', 'label' => 'Crédit'],
                    ['value' => 'AUTRE', 'label' => 'Autre'],
                ],
            ],
        ]);
    }
}

"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { Header } from "@/components/dashboard/header"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Plus, Trash2, Save, ArrowLeft, Loader2, HelpCircle } from "lucide-react"
import axiosInstance from "@/lib/axiosInstance"
import { toast } from "@/hooks/use-toast"
import { autoPrintReceipt } from "@/lib/printService"
import { DescriptionAutocomplete } from "../../../../factures/components/invoices/description-autocomplete"
import { ProductPicker } from "@/components/stock/ProductPicker"
import type { Product } from "@/lib/stockTypes"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import {
  AIB_RATES,
  INVOICE_TYPES,
  TAX_GROUPS,
  type TaxGroup,
  resolveTaxGroup,
  taxGroupToVatRate,
} from "@/lib/invoiceReference"

// Petite bulle d'aide réutilisable : affiche la description e-MECeF au survol,
// pour que l'utilisateur sache quand utiliser chaque option.
function HelpTooltip({ text }: { text: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <HelpCircle className="h-3.5 w-3.5 shrink-0 cursor-help text-muted-foreground" />
      </TooltipTrigger>
      <TooltipContent className="max-w-64 text-left">{text}</TooltipContent>
    </Tooltip>
  )
}

type Customer = {
  id: number
  fullname: string
  email: string | null
  phone: string | null
  adresse: string | null
  invoices_count: number
  organization_id: number
  created_at: string
  updated_at: string
}

type InvoiceItem = {
  id: string
  description: string
  quantity: number
  unit_price: number
  vat_rate: number
  tax_group: TaxGroup
  specific_tax: number
  // Renseignés uniquement si la ligne vient du catalogue produit (module
  // Stock & Vente, plan Business) — nuls pour une ligne en saisie libre.
  product_id?: number | null
  location_id?: number | null
}

type InvoiceResponse = {
  id: number
  customer_id: number
  invoice_number: string
  due_at: string
  echeance_at: string
  items: Array<{
    id: number
    description: string
    quantity: number
    unit_price: string
    vat_rate: string
    tax_group?: TaxGroup
    specific_tax?: string
    product_id?: number | null
    location_id?: number | null
  }>
}

const defaultLine: InvoiceItem = {
  id: "",
  description: "",
  quantity: 1,
  unit_price: 0,
  vat_rate: 0.18,
  tax_group: "B",
  specific_tax: 0,
  product_id: null,
  location_id: null,
}

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("fr-FR", { style: "currency", currency: "XOF" }).format(amount)

const toDateInputValue = (value: string) => value.split("T")[0]

const roundAmount = (amount: number) => Number(amount.toFixed(2))

const getLineTotalHT = (line: Pick<InvoiceItem, "quantity" | "unit_price">) =>
  roundAmount(line.quantity * line.unit_price)

const getLineTotalTVA = (line: Pick<InvoiceItem, "quantity" | "unit_price" | "vat_rate">) =>
  roundAmount(getLineTotalHT(line) * line.vat_rate)

const getLineTotalTTC = (
  line: Pick<InvoiceItem, "quantity" | "unit_price" | "vat_rate" | "specific_tax">
) => roundAmount(getLineTotalHT(line) + getLineTotalTVA(line) + (line.specific_tax || 0))

export default function NewInvoicePage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const invoiceId = searchParams.get("invoiceId")
  const isEditMode = Boolean(invoiceId)

  const [selectedClient, setSelectedClient] = useState("")
  const [customers, setCustomers] = useState<Customer[]>([])
  const [invoiceNumber, setInvoiceNumber] = useState("")
  const [issueDate, setIssueDate] = useState("")
  const [dueDate, setDueDate] = useState("")
  const [lines, setLines] = useState<InvoiceItem[]>([{ ...defaultLine, id: "1" }])
  const [loading, setLoading] = useState(false)
  const [loadingInvoice, setLoadingInvoice] = useState(isEditMode)
  const [error, setError] = useState("")
  // Module Stock & Vente (plan Business) : si actif, permet de sélectionner
  // un produit du catalogue en plus de la saisie libre habituelle.
  const [hasStockModule, setHasStockModule] = useState(false)
  const [pickerOpenForLine, setPickerOpenForLine] = useState<string | null>(null)
  // ✅ Normalisation e-MCF automatique à la création (active par défaut)
  const [autoNormalize, setAutoNormalize] = useState(false)
  // ✅ Coché par défaut : imprime le ticket et marque la facture payée à la création
  const [autoPrintTicket, setAutoPrintTicket] = useState(true)
  const [printing, setPrinting] = useState(false)
  // ✅ Facture de vente à l'exportation (client hors du Bénin) -> type EV
  const [isExport, setIsExport] = useState(false)
  // ✅ AIB (Acompte sur Impôt sur le Bénéfice) : null = N/A, sinon 1 ou 5
  const [aibRate, setAibRate] = useState<number | null>(null)

  useEffect(() => {
    if (isEditMode) return

    const now = new Date()
    setIssueDate(now.toISOString().split("T")[0])
    setDueDate(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0])
  }, [isEditMode])

  const handleAllCustomer = async () => {
    try {
      const res = await axiosInstance.get("/customers")
      if (res.status === 200) {
        setCustomers(res.data.data)
      }
    } catch (fetchError) {
      console.error(fetchError)
      setError("Impossible de charger les clients.")
    }
  }

  useEffect(() => {
    handleAllCustomer()
  }, [])

  // Vérifie si l'organisation a le plan Business, pour afficher ou non le
  // sélecteur de produit du module Stock & Vente.
  useEffect(() => {
    axiosInstance
      .get("/organizations")
      .then((res) => {
        const organization = res.data?.data?.[0]
        setHasStockModule(organization?.plan === "business")
      })
      .catch(() => setHasStockModule(false))
  }, [])

  useEffect(() => {
    if (!invoiceId) {
      setLoadingInvoice(false)
      return
    }

    const fetchInvoice = async () => {
      setLoadingInvoice(true)
      setError("")

      try {
        const res = await axiosInstance.get(`/invoices/${invoiceId}`)
        if (res.status === 200) {
          const invoice = res.data.data as InvoiceResponse

          setSelectedClient(String(invoice.customer_id))
          setInvoiceNumber(invoice.invoice_number)
          setIssueDate(toDateInputValue(invoice.due_at))
          setDueDate(toDateInputValue(invoice.echeance_at))
          setLines(
            invoice.items.length > 0
              ? invoice.items.map((item) => {
                  const vat_rate = Number(item.vat_rate)
                  return {
                    id: String(item.id),
                    description: item.description,
                    quantity: item.quantity,
                    unit_price: Number(item.unit_price),
                    vat_rate,
                    tax_group: resolveTaxGroup(item.tax_group, vat_rate),
                    specific_tax: item.specific_tax ? Number(item.specific_tax) : 0,
                    product_id: item.product_id ?? null,
                    location_id: item.location_id ?? null,
                  }
                })
              : [{ ...defaultLine, id: "1" }]
          )
        }
      } catch (fetchError: any) {
        console.error(fetchError)
        setError(fetchError.response?.data?.message || "Erreur lors du chargement de la facture.")
      } finally {
        setLoadingInvoice(false)
      }
    }

    fetchInvoice()
  }, [invoiceId])

  const addLine = () => {
    setLines((previous) => [
      ...previous,
      { ...defaultLine, id: Date.now().toString() },
    ])
  }

  const removeLine = (id: string) => {
    if (lines.length > 1) {
      setLines((previous) => previous.filter((line) => line.id !== id))
    }
  }

  const updateLine = (
    id: string,
    field: keyof Omit<InvoiceItem, "id">,
    value: string | number
  ) => {
    setLines((previous) =>
      previous.map((line) => (line.id === id ? { ...line, [field]: value } : line))
    )
  }

  // ✅ Le groupe de taxation détermine le taux de TVA appliqué (A = 0%,
  // B = 18%), conformément aux groupes utilisés par e-MECeF.
  const updateLineTaxGroup = (id: string, group: TaxGroup) => {
    setLines((previous) =>
      previous.map((line) =>
        line.id === id ? { ...line, tax_group: group, vat_rate: taxGroupToVatRate(group) } : line
      )
    )
  }

  // Applique en une seule fois toutes les infos d'un produit sélectionné
  // dans le catalogue (module Stock & Vente) à la ligne concernée.
  const applyProductToLine = (lineId: string, product: Product, locationId: number, availableStock: number) => {
    if (availableStock < 1) {
      setError(`Attention : "${product.name}" n'a plus de stock disponible à cet emplacement.`)
    }
    setLines((previous) =>
      previous.map((line) =>
        line.id === lineId
          ? {
              ...line,
              description: product.name,
              unit_price: Number(product.unit_price),
              vat_rate: Number(product.vat_rate),
              tax_group: resolveTaxGroup(undefined, Number(product.vat_rate)),
              product_id: product.id,
              location_id: locationId,
            }
          : line
      )
    )
  }

  const totals = useMemo(() => {
    let totalHT = 0
    let totalTVA = 0
    let totalTTC = 0

    lines.forEach((line) => {
      const lineHT = getLineTotalHT(line)
      const lineTVA = getLineTotalTVA(line)
      const lineTTC = getLineTotalTTC(line)

      totalHT += lineHT
      totalTVA += lineTVA
      totalTTC += lineTTC
    })

    return {
      totalHT: roundAmount(totalHT),
      totalTVA: roundAmount(totalTVA),
      totalTTC: roundAmount(totalTTC),
    }
  }, [lines])

  const handleSubmit = async () => {
    // if (!selectedClient) {
    //   setError("Veuillez sélectionner un client")
    //   toast({
    //     variant: "destructive",
    //     title: "Erreur lors de l'enregistrement de la facture",
    //     description: "Veuillez sélectionner un client",
    //   })
    //   return
    // }

    setLoading(true)
    setError("")

    try {
      const payload = {
        customer_id: selectedClient ? Number(selectedClient) : null,
        invoice_number: invoiceNumber || undefined,
        due_at: issueDate,
        echeance_at: dueDate,
        total_tva: totals.totalTVA,
        items: lines.map(({ id, ...item }) => ({
          ...item,
          unit_price: roundAmount(item.unit_price),
        })),
        // ✅ Facture de vente à l'exportation (client hors du Bénin) -> type EV
        is_export: isExport,
        // ✅ AIB (Acompte sur Impôt sur le Bénéfice) : null si N/A
        aib_rate: aibRate,
        // ✅ Uniquement pertinent à la création : normalisation e-MCF automatique
        ...(isEditMode ? {} : { auto_normalize: autoNormalize }),
      }

      const res = isEditMode
        ? await axiosInstance.put(`/invoices/${invoiceId}`, payload)
        : await axiosInstance.post("/invoices", payload)

      if ((isEditMode && res.status === 200) || (!isEditMode && res.status === 201)) {
        const normalization = res.data?.normalization as
          | { attempted: boolean; success: boolean; message: string }
          | null
          | undefined

        const createdInvoiceId = res.data?.data?.id as number | undefined

        // ✅ Ticket automatique : imprime + marque payée (sauf si auto_normalize
        // l'a déjà fait, qui passe aussi la facture en "payée" côté serveur).
        let printOutcome: "printed" | "fallback" | "error" | null = null

        if (!isEditMode && autoPrintTicket && createdInvoiceId) {
          setPrinting(true)
          try {
            if (!normalization?.attempted) {
              await axiosInstance.put(`/invoices/${createdInvoiceId}/status`, {
                status: "paid",
              })
            }
            printOutcome = await autoPrintReceipt(createdInvoiceId)
          } finally {
            setPrinting(false)
          }
        }

        router.push("/invoices")

        if (normalization?.attempted && normalization.success) {
          toast({
            title: "Facture créée et normalisée",
            description: "La facture a été enregistrée, marquée payée et normalisée auprès d'e-MCF.",
          })
        } else if (normalization?.attempted && !normalization.success) {
          toast({
            variant: "destructive",
            title: "Facture créée, normalisation en attente",
            description: `La facture a été enregistrée et marquée payée, mais la normalisation e-MCF a échoué : ${normalization.message}`,
          })
        } else if (printOutcome === "printed") {
          toast({
            title: "Facture créée et payée",
            description: "Le ticket a été envoyé à l'imprimante.",
          })
        } else if (printOutcome === "fallback") {
          toast({
            title: "Facture créée et payée",
            description: "Imprimante non détectée : le PDF a été ouvert à la place.",
          })
        } else if (printOutcome === "error") {
          toast({
            variant: "destructive",
            title: "Facture créée et payée",
            description: "L'impression du ticket a échoué, mais la facture a bien été enregistrée.",
          })
        } else {
          toast({
            title: "Facture ajoutée",
            description: "La facture a bien été enregistrée.",
          })
        }
      }
    } catch (submitError: any) {
      console.error(submitError)
      setError(
        submitError.response?.data?.message ||
          (isEditMode
            ? "Erreur lors de la modification de la facture."
            : "Erreur lors de la création de la facture.")
      )
      toast({
        variant: "destructive",
        title: "Erreur lors de l'enregistrement de la facture",
        description: submitError.response?.data?.message,
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <Header title={isEditMode ? "Modifier la facture" : "Nouvelle facture"} showNewInvoice={false} />
      <main className="flex-1 overflow-y-auto p-4 lg:p-6">
        <div className="mb-6">
          <Button variant="ghost" size="sm" className="gap-2" asChild>
            <Link href="/invoices">
              <ArrowLeft className="h-4 w-4" />
              Retour aux factures
            </Link>
          </Button>
        </div>

        {error && <p className="mb-4 text-sm text-destructive">{error}</p>}

        {isEditMode && loadingInvoice ? (
          <div className="flex h-[50vh] items-center justify-center rounded-lg border border-dashed">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Chargement de la facture...
            </div>
          </div>
        ) : isEditMode && !loadingInvoice && !invoiceNumber ? (
          <div className="flex h-[50vh] items-center justify-center rounded-lg border border-dashed">
            <p className="text-sm text-muted-foreground">
              La facture demandée n&apos;a pas pu être chargée.
            </p>
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="space-y-6 lg:col-span-2">
              <Card className="border-border/50">
                <CardHeader>
                  <CardTitle className="text-lg">Détails de la facture</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label>Client</Label>
                      <Select value={selectedClient} onValueChange={setSelectedClient}>
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Sélectionner un client" />
                        </SelectTrigger>
                        <SelectContent>
                          {customers.map((customer) => (
                            <SelectItem key={customer.id} value={String(customer.id)}>
                              {customer.fullname}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Numéro de facture</Label>
                      <Input
                        placeholder="Attribué automatiquement"
                        value={invoiceNumber}
                        readOnly={!isEditMode}
                        onChange={(event) => setInvoiceNumber(event.target.value)}
                        className={isEditMode ? "" : "bg-muted"}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Date d&apos;émission</Label>
                      <Input
                        type="date"
                        value={issueDate}
                        onChange={(event) => setIssueDate(event.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Date d&apos;échéance</Label>
                      <Input
                        type="date"
                        value={dueDate}
                        onChange={(event) => setDueDate(event.target.value)}
                      />
                    </div>
                  </div>

                  {!isEditMode && (
                    <div className="mt-4 grid gap-4 border-t pt-4 sm:grid-cols-2">
                      <div className="flex items-start gap-2 rounded-lg border p-3">
                        <Checkbox
                          id="is-export"
                          checked={isExport}
                          onCheckedChange={(checked) => setIsExport(checked === true)}
                          className="mt-1"
                        />
                        <Label htmlFor="is-export" className="cursor-pointer font-normal flex flex-col items-start gap-1">
                          <span className="flex items-center gap-1.5 font-medium text-foreground">
                            Facture à l&apos;exportation
                            <HelpTooltip
                              text={`${INVOICE_TYPES.EV.description} ${INVOICE_TYPES.EV.when}`}
                            />
                          </span>
                          <span className="block text-sm text-muted-foreground">
                            Client situé hors du Bénin — la facture sera transmise à la DGI en
                            tant que « {INVOICE_TYPES.EV.label} » (type EV) au lieu de FV.
                          </span>
                        </Label>
                      </div>

                      <div className="space-y-2">
                        <Label className="flex items-center gap-1.5">
                          AIB (Acompte sur Impôt sur le Bénéfice)
                          <HelpTooltip text="L'AIB dépend du régime fiscal et de l'IFU du client. Laissez N/A si vous ne savez pas." />
                        </Label>
                        <Select
                          value={aibRate === null ? "na" : String(aibRate)}
                          onValueChange={(value) => setAibRate(value === "na" ? null : Number(value))}
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {AIB_RATES.map((option) => (
                              <SelectItem
                                key={option.label}
                                value={option.value === null ? "na" : String(option.value)}
                              >
                                <span className="flex flex-col">
                                  <span>{option.label}</span>
                                </span>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <p className="text-xs text-muted-foreground">
                          {aibRate === null
                            ? AIB_RATES[0].when
                            : AIB_RATES.find((option) => option.value === aibRate)?.when}
                        </p>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card className="border-border/50">
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle className="text-lg">Lignes de facture</CardTitle>
                  <Button type="button" variant="outline" size="sm" className="gap-2" onClick={addLine}>
                    <Plus className="h-4 w-4" />
                    Ajouter une ligne
                  </Button>
                </CardHeader>
                <CardContent>
                  <p className="mb-4 text-sm text-muted-foreground">
                    Saisissez les montants en HT. La TVA et le total TTC sont calcules
                    automatiquement pour l&apos;enregistrement et la normalisation e-MCF.
                  </p>
                  <div className="overflow-x-auto rounded-lg border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-[32%]">Description</TableHead>
                          <TableHead>Qté</TableHead>
                          <TableHead>Prix unitaire HT</TableHead>
                          <TableHead>
                            <span className="flex items-center gap-1">
                              Groupe de taxation
                              <HelpTooltip text="Groupe DGI appliqué à l'article : détermine le taux de TVA transmis à e-MCF." />
                            </span>
                          </TableHead>
                          <TableHead>
                            <span className="flex items-center gap-1">
                              T.S.
                              <HelpTooltip text="Taxe spécifique (facultative) : montant total pour la quantité entière de l'article." />
                            </span>
                          </TableHead>
                          <TableHead className="text-right">Total TTC</TableHead>
                          <TableHead className="w-[50px]"></TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {lines.map((line) => (
                          <TableRow key={line.id}>
                            <TableCell>
                              {hasStockModule && (
                                <button
                                  type="button"
                                  onClick={() => setPickerOpenForLine(line.id)}
                                  className="mb-1 block whitespace-nowrap text-xs font-medium text-primary hover:underline"
                                >
                                  Choisir un produit du catalogue
                                </button>
                              )}
                              <DescriptionAutocomplete
                                value={line.description}
                                onChange={(description) =>
                                  updateLine(line.id, "description", description)
                                }
                                onSelectTemplate={(template) => {
                                  updateLine(line.id, "description", template.description)
                                  updateLine(line.id, "unit_price", template.unit_price)
                                  updateLine(line.id, "vat_rate", template.vat_rate)
                                  updateLineTaxGroup(
                                    line.id,
                                    resolveTaxGroup(undefined, template.vat_rate)
                                  )
                                }}
                                className="border-0 bg-transparent p-0 shadow-none focus-visible:ring-0"
                              />
                            </TableCell>
                            <TableCell>
                              <Input
                                type="number"
                                min="1"
                                value={line.quantity}
                                onChange={(event) =>
                                  updateLine(line.id, "quantity", parseInt(event.target.value, 10) || 1)
                                }
                                className="w-16 border-0 bg-transparent p-0 shadow-none focus-visible:ring-0"
                              />
                            </TableCell>
                            <TableCell>
                              <Input
                                type="number"
                                min="0"
                                step="0.01"
                                value={line.unit_price}
                                onChange={(event) =>
                                  updateLine(line.id, "unit_price", parseFloat(event.target.value) || 0)
                                }
                                className="w-28 border-0 bg-transparent p-0 shadow-none focus-visible:ring-0"
                              />
                            </TableCell>
                            <TableCell>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <div>
                                    <Select
                                      value={line.tax_group}
                                      onValueChange={(value) =>
                                        updateLineTaxGroup(line.id, value as TaxGroup)
                                      }
                                    >
                                      <SelectTrigger className="w-36 border-0 bg-transparent p-0 shadow-none focus:ring-0">
                                        <SelectValue />
                                      </SelectTrigger>
                                      <SelectContent>
                                        {(Object.keys(TAX_GROUPS) as TaxGroup[]).map((group) => (
                                          <SelectItem key={group} value={group}>
                                            {TAX_GROUPS[group].label}
                                          </SelectItem>
                                        ))}
                                      </SelectContent>
                                    </Select>
                                  </div>
                                </TooltipTrigger>
                                <TooltipContent className="max-w-64 text-left">
                                  {TAX_GROUPS[line.tax_group].when}
                                </TooltipContent>
                              </Tooltip>
                            </TableCell>
                            <TableCell>
                              <Input
                                type="number"
                                min="0"
                                step="0.01"
                                value={line.specific_tax || ""}
                                placeholder="0"
                                onChange={(event) =>
                                  updateLine(
                                    line.id,
                                    "specific_tax",
                                    parseFloat(event.target.value) || 0
                                  )
                                }
                                className="w-20 border-0 bg-transparent p-0 shadow-none focus-visible:ring-0"
                              />
                            </TableCell>
                            <TableCell className="text-right font-medium">
                              {formatCurrency(getLineTotalTTC(line))}
                            </TableCell>
                            <TableCell>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                onClick={() => removeLine(line.id)}
                                disabled={lines.length === 1}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="space-y-6">
              <Card className="sticky top-6 border-border/50">
                <CardHeader>
                  <CardTitle className="text-lg">Récapitulatif</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Total HT</span>
                    <span className="font-medium">{formatCurrency(totals.totalHT)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">TVA</span>
                    <span className="font-medium">{formatCurrency(totals.totalTVA)}</span>
                  </div>
                  <div className="border-t pt-4">
                    <div className="flex justify-between">
                      <span className="font-semibold">Total TTC</span>
                      <span className="text-xl font-bold text-primary">
                        {formatCurrency(totals.totalTTC)}
                      </span>
                    </div>
                  </div>

                  {isEditMode ? (
                    <div className="space-y-2 pt-4">
                      <Button
                        type="button"
                        className="w-full gap-2"
                        disabled={loading}
                        onClick={handleSubmit}
                      >
                        {loading ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Save className="h-4 w-4" />
                        )}
                        {loading ? "Mise à jour..." : "Mettre à jour la facture"}
                      </Button>
                      <Button type="button" variant="outline" className="w-full gap-2" asChild>
                        <Link href="/invoices">Annuler</Link>
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-4 pt-4">
                      <div className="flex items-start gap-2 rounded-lg border p-3">
                        <Checkbox
                          id="auto-normalize"
                          checked={autoNormalize}
                          onCheckedChange={(checked) => setAutoNormalize(checked === true)}
                          className="mt-1"
                        />
                        <Label htmlFor="auto-normalize" className="cursor-pointer font-normal flex flex-col items-start gap-1">
                          <span className="block font-medium text-foreground">
                            Normaliser automatiquement
                          </span>
                          <span className="block text-sm text-muted-foreground">
                            La facture sera marquée payée et normalisée auprès d&apos;e-MCF dès sa
                            création.
                          </span>
                        </Label>
                      </div>

                      <div className="flex items-start gap-2 rounded-lg border p-3">
                        <Checkbox
                          id="auto-print-ticket"
                          checked={autoPrintTicket}
                          onCheckedChange={(checked) => setAutoPrintTicket(checked === true)}
                          className="mt-1"
                        />
                        <Label htmlFor="auto-print-ticket" className="cursor-pointer font-normal flex flex-col items-start gap-1">
                          <span className="block font-medium text-foreground">
                            Imprimer le ticket automatiquement
                          </span>
                          <span className="block text-sm text-muted-foreground">
                            Le ticket sortira directement sur l&apos;imprimante et la facture sera
                            marquée payée à la création.
                          </span>
                        </Label>
                      </div>

                      {/* <Button
                        type="button"
                        className="w-full gap-2"
                        disabled={loading}
                        onClick={handleSubmit}
                      >
                        <Send className="h-4 w-4" />
                        {loading ? "Envoi..." : "Générer et envoyer"}
                      </Button> */}
                      <Button
                        type="button"
                        variant="outline"
                        className="w-full gap-2"
                        disabled={loading || printing}
                        onClick={handleSubmit}
                      >
                        {loading || printing ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Save className="h-4 w-4" />
                        )}
                        {loading
                          ? "Enregistrement..."
                          : printing
                            ? "Impression du ticket..."
                            : autoNormalize
                              ? "Créer et normaliser"
                              : "Enregistrer brouillon"}
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </main>

      {hasStockModule && (
        <ProductPicker
          open={pickerOpenForLine !== null}
          onOpenChange={(open) => { if (!open) setPickerOpenForLine(null) }}
          onSelect={(product, locationId, availableStock) => {
            if (pickerOpenForLine) {
              applyProductToLine(pickerOpenForLine, product, locationId, availableStock)
            }
            setPickerOpenForLine(null)
          }}
        />
      )}
    </>
  )
}
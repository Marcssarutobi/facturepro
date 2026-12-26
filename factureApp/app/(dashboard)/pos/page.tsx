"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { Loader, Minus, Plus, Search, Trash2 } from "lucide-react"
import { Header } from "@/components/dashboard/header"
import { BarcodeScanner } from "@/components/stock/BarcodeScanner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { toast } from "@/hooks/use-toast"
import axiosInstance from "@/lib/axiosInstance"
import { autoPrintReceipt } from "@/lib/printService"
import type { Location, Product } from "@/lib/stockTypes"
import { getApiErrorMessage } from "@/lib/utils"

type Line = { product: Product; quantity: number }

const PAYMENTS = [
  ["ESPECES", "Espèces"],
  ["MOBILEMONEY", "Mobile Money"],
  ["CARTEBANCAIRE", "Carte"],
] as const

const money = (n: number) => `${Math.round(n).toLocaleString("fr-FR")} FCFA`
const priceTTC = (p: Product) => Number(p.unit_price) * (1 + Number(p.vat_rate))

export default function PointOfSalePage() {
  const [locations, setLocations] = useState<Location[]>([])
  const [locationId, setLocationId] = useState<number | null>(null)
  const [search, setSearch] = useState("")
  const [products, setProducts] = useState<Product[]>([])
  const [cart, setCart] = useState<Line[]>([])
  const [payment, setPayment] = useState<string>("ESPECES")
  const [received, setReceived] = useState("")
  const [normalize, setNormalize] = useState(false)
  const [saving, setSaving] = useState(false)
  const searchRef = useRef<HTMLInputElement>(null)

  const loadProducts = useCallback(async (term: string) => {
    try {
      const res = await axiosInstance.get("/products", { params: { search: term } })
      setProducts(res.data.data.data ?? res.data.data)
    } catch (error) {
      toast({ variant: "destructive", title: "Catalogue indisponible", description: getApiErrorMessage(error) })
    }
  }, [])

  useEffect(() => {
    axiosInstance.get("/locations").then((res) => {
      const list: Location[] = res.data.data
      setLocations(list)
      setLocationId((list.find((l) => l.is_default) ?? list[0])?.id ?? null)
    }).catch((error) => {
      toast({
        variant: "destructive",
        title: "Emplacements indisponibles",
        description: getApiErrorMessage(error),
      })
    })
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => loadProducts(search), 250)
    return () => clearTimeout(timer)
  }, [search, loadProducts])

  const available = (p: Product): number => {
    const stock = p.stocks?.find((s) => s.location_id === locationId)
    return stock?.sellable ?? stock?.quantity ?? 0
  }

  const add = (product: Product) => {
    const inCart = cart.find((l) => l.product.id === product.id)?.quantity ?? 0
    if (inCart >= available(product)) {
      toast({ variant: "destructive", title: "Stock insuffisant", description: product.name })
      return
    }
    setCart((lines) =>
      inCart
        ? lines.map((l) => (l.product.id === product.id ? { ...l, quantity: l.quantity + 1 } : l))
        : [...lines, { product, quantity: 1 }],
    )
  }

  const scan = async (code: string) => {
    try {
      const res = await axiosInstance.get(`/products/barcode/${encodeURIComponent(code)}`)
      add(res.data.data)
      setSearch("")
    } catch (error) {
      toast({ variant: "destructive", title: "Code inconnu", description: getApiErrorMessage(error) })
    }
  }

  const setQuantity = (id: number, quantity: number) =>
    setCart((lines) =>
      lines
        .map((l) => (l.product.id === id ? { ...l, quantity: Math.min(quantity, available(l.product)) } : l))
        .filter((l) => l.quantity > 0),
    )

  const total = cart.reduce((sum, l) => sum + priceTTC(l.product) * l.quantity, 0)
  const change = Number(received || 0) - Math.round(total)
  const needsPrescription = cart.some((l) => l.product.requires_prescription)

  const checkout = async () => {
    if (!cart.length || !locationId || saving) return
    if (needsPrescription && !confirm("Ce panier contient un médicament sur ordonnance. L'ordonnance a-t-elle été vérifiée ?")) return
    setSaving(true)
    const today = new Date().toLocaleDateString("en-CA")
    try {
      const res = await axiosInstance.post("/invoices", {
        status: "paid",
        due_at: today,
        echeance_at: today,
        payment_type: payment,
        auto_normalize: normalize,
        items: cart.map((l) => ({
          description: l.product.name,
          quantity: l.quantity,
          unit_price: Number(l.product.unit_price),
          vat_rate: Number(l.product.vat_rate),
          product_id: l.product.id,
          location_id: locationId,
        })),
      })
      const normalization = res.data.normalization
      toast({
        title: "Vente enregistrée",
        description: normalization && !normalization.success
          ? `Normalisation à refaire : ${normalization.message}`
          : res.data.data.invoice_number,
      })
      setCart([])
      setReceived("")
      loadProducts(search)
      await autoPrintReceipt(res.data.data.id)
      searchRef.current?.focus()
    } catch (error) {
      toast({ variant: "destructive", title: "Vente non enregistrée", description: getApiErrorMessage(error) })
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <Header title="Caisse" description="Scannez ou touchez un produit, puis encaissez" showNewInvoice={false} />
      <div className="flex flex-1 flex-col gap-4 overflow-auto p-4 lg:flex-row lg:overflow-hidden">
        <section className="flex min-h-0 flex-1 flex-col gap-3">
          <div className="flex flex-wrap gap-2">
            <form
              className="relative min-w-52 flex-1"
              onSubmit={(e) => {
                // Une douchette saisit le code puis "Entrée"
                e.preventDefault()
                if (search.trim()) scan(search.trim())
              }}
            >
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input ref={searchRef} autoFocus className="bg-card pl-9" placeholder="Nom, référence ou code-barres"
                value={search} onChange={(e) => setSearch(e.target.value)} />
            </form>
            <BarcodeScanner onScan={scan} />
            {locations.length > 1 && (
              <select aria-label="Emplacement" className="rounded-md border border-input bg-card px-3 text-sm"
                value={locationId ?? ""} onChange={(e) => { setLocationId(Number(e.target.value)); setCart([]) }}>
                {locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
              </select>
            )}
          </div>

          <div className="grid content-start gap-2 overflow-auto sm:grid-cols-2 xl:grid-cols-3">
            {products.map((p) => (
              <button key={p.id} onClick={() => add(p)} disabled={available(p) < 1}
                className="rounded-xl border bg-card p-3 text-left transition-colors hover:border-primary disabled:opacity-50">
                <span className="line-clamp-2 text-sm font-medium">{p.name}</span>
                <span className="tabular mt-2 flex items-baseline justify-between gap-2">
                  <span className="font-semibold text-primary">{money(priceTTC(p))}</span>
                  <span className="text-xs text-muted-foreground">{available(p)} en stock</span>
                </span>
                {p.requires_prescription && <span className="mt-1 block text-xs font-medium text-amber-700">Sur ordonnance</span>}
              </button>
            ))}
            {!products.length && <p className="col-span-full py-10 text-center text-sm text-muted-foreground">Aucun produit trouvé.</p>}
          </div>
        </section>

        <aside className="flex shrink-0 flex-col rounded-xl border bg-card lg:w-96">
          <h2 className="border-b px-4 py-3 text-sm font-semibold">Panier</h2>
          <ul className="min-h-24 flex-1 divide-y overflow-auto">
            {cart.map(({ product, quantity }) => (
              <li key={product.id} className="flex items-center gap-2 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{product.name}</p>
                  <p className="tabular text-xs text-muted-foreground">{money(priceTTC(product) * quantity)}</p>
                </div>
                <Button size="icon" variant="outline" aria-label="Retirer un" onClick={() => setQuantity(product.id, quantity - 1)}><Minus className="h-4 w-4" /></Button>
                <input aria-label={`Quantité de ${product.name}`} inputMode="numeric" className="tabular w-10 bg-transparent text-center text-sm"
                  value={quantity} onChange={(e) => setQuantity(product.id, Math.max(1, Number(e.target.value) || 1))} />
                <Button size="icon" variant="outline" aria-label="Ajouter un" onClick={() => add(product)}><Plus className="h-4 w-4" /></Button>
                <Button size="icon" variant="ghost" aria-label="Supprimer" onClick={() => setQuantity(product.id, 0)}><Trash2 className="h-4 w-4" /></Button>
              </li>
            ))}
            {!cart.length && <li className="px-4 py-8 text-center text-sm text-muted-foreground">Le panier est vide.</li>}
          </ul>

          <div className="space-y-3 border-t p-4">
            <div className="flex items-baseline justify-between">
              <span className="text-sm text-muted-foreground">Total à payer</span>
              <span className="tabular text-2xl font-bold">{money(total)}</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {PAYMENTS.map(([value, label]) => (
                <Button key={value} size="sm" variant={payment === value ? "default" : "outline"} onClick={() => setPayment(value)}>{label}</Button>
              ))}
            </div>
            {payment === "ESPECES" && (
              <div className="flex items-center gap-3">
                <Input type="number" min="0" placeholder="Montant reçu" value={received} onChange={(e) => setReceived(e.target.value)} />
                <span className="tabular whitespace-nowrap text-sm">Rendu : <b>{money(Math.max(0, change))}</b></span>
              </div>
            )}
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" className="h-4 w-4" checked={normalize} onChange={(e) => setNormalize(e.target.checked)} />
              Normaliser la facture (e-MECeF)
            </label>
            <Button className="h-12 w-full gap-2 text-base" disabled={!cart.length || saving || (payment === "ESPECES" && received !== "" && change < 0)} onClick={checkout}>
              {saving && <Loader className="h-4 w-4 animate-spin" />}
              Encaisser
            </Button>
          </div>
        </aside>
      </div>
    </>
  )
}

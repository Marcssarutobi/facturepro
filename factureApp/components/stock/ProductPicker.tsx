"use client"

// Sélecteur de produit pour une ligne de facture (module Stock & Vente).
// Recherche par nom/référence, scan code-barres, puis choix de l'emplacement
// d'où le produit sera décompté au moment de la vente.

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Search, Package, Loader } from "lucide-react"
import axiosInstance from "@/lib/axiosInstance"
import { BarcodeScanner } from "@/components/stock/BarcodeScanner"
import type { Location, Product } from "@/lib/stockTypes"

type ProductPickerProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSelect: (product: Product, locationId: number, availableStock: number) => void
}

export function ProductPicker({ open, onOpenChange, onSelect }: ProductPickerProps) {
  const [search, setSearch] = useState("")
  const [products, setProducts] = useState<Product[]>([])
  const [locations, setLocations] = useState<Location[]>([])
  const [selectedLocationId, setSelectedLocationId] = useState<string>("")
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!open) return
    axiosInstance.get("/locations").then((res) => {
      setLocations(res.data.data)
      const defaultLocation = res.data.data.find((l: Location) => l.is_default) ?? res.data.data[0]
      if (defaultLocation) setSelectedLocationId(String(defaultLocation.id))
    })
    fetchProducts("")
  }, [open])

  const fetchProducts = async (term: string) => {
    setLoading(true)
    try {
      const res = await axiosInstance.get("/products", { params: { search: term } })
      setProducts(res.data.data.data ?? res.data.data)
    } finally {
      setLoading(false)
    }
  }

  const stockAt = (product: Product, locationId: string) =>
    product.stocks?.find((s) => s.location_id === Number(locationId))?.quantity ?? 0

  const handlePick = (product: Product) => {
    if (!selectedLocationId) return
    onSelect(product, Number(selectedLocationId), stockAt(product, selectedLocationId))
    onOpenChange(false)
  }

  const handleScan = async (code: string) => {
    setSearch(code)
    await fetchProducts(code)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" /> Choisir un produit
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <div className="space-y-2">
            <label className="text-sm font-medium">Emplacement de vente</label>
            <Select value={selectedLocationId} onValueChange={setSelectedLocationId}>
              <SelectTrigger><SelectValue placeholder="Choisir un emplacement" /></SelectTrigger>
              <SelectContent>
                {locations.map((l) => (
                  <SelectItem key={l.id} value={String(l.id)}>{l.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="pl-9"
                placeholder="Nom, référence..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); fetchProducts(e.target.value) }}
              />
            </div>
            <BarcodeScanner onScan={handleScan} />
          </div>

          <div className="max-h-72 space-y-1 overflow-y-auto">
            {loading ? (
              <div className="flex justify-center py-8"><Loader className="h-5 w-5 animate-spin" /></div>
            ) : products.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">Aucun produit trouvé.</p>
            ) : (
              products.map((product) => {
                const stock = stockAt(product, selectedLocationId)
                return (
                  <button
                    key={product.id}
                    type="button"
                    disabled={!selectedLocationId}
                    onClick={() => handlePick(product)}
                    className="flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-sm hover:bg-muted disabled:opacity-50"
                  >
                    <div>
                      <div className="font-medium">{product.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {Number(product.unit_price).toLocaleString()} FCFA
                      </div>
                    </div>
                    <Badge variant={stock > 0 ? "secondary" : "destructive"}>
                      {stock} en stock
                    </Badge>
                  </button>
                )
              })
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

"use client"

import { useEffect, useState } from "react"
import { Header } from "@/components/dashboard/header"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent } from "@/components/ui/card"
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Plus, Search, Loader, Edit, Trash2, AlertTriangle, Barcode } from "lucide-react"
import axiosInstance from "@/lib/axiosInstance"
import { toast } from "@/hooks/use-toast"
import { getApiErrorMessage } from "@/lib/utils"
import { BarcodeScanner } from "@/components/stock/BarcodeScanner"
import type { Location, Product, ProductCategory } from "@/lib/stockTypes"

const emptyForm = {
  name: "", description: "", category_id: "", barcode: "", sku: "",
  purchase_price: "", unit_price: "", vat_rate: "0", low_stock_threshold: "5", tracks_expiry: false, requires_prescription: false,
}

const emptyEntry = { location_id: "", quantity: "", batch_number: "", expiry_date: "" }

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<ProductCategory[]>([])
  const [search, setSearch] = useState("")
  const [fetching, setFetching] = useState(false)
  const [loading, setLoading] = useState(false)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [selected, setSelected] = useState<Product | null>(null)
  const [formData, setFormData] = useState(emptyForm)

  const [locations, setLocations] = useState<Location[]>([])
  const [entryFor, setEntryFor] = useState<Product | null>(null)
  const [entry, setEntry] = useState(emptyEntry)

  const openEntry = (product: Product) => {
    setEntryFor(product)
    setEntry({ ...emptyEntry, location_id: String((locations.find((l) => l.is_default) ?? locations[0])?.id ?? "") })
  }

  const submitEntry = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!entryFor) return
    setLoading(true)
    try {
      await axiosInstance.post("/stock/in", {
        product_id: entryFor.id,
        location_id: entry.location_id,
        quantity: Number(entry.quantity),
        batch_number: entry.batch_number || null,
        expiry_date: entry.expiry_date || null,
      })
      toast({ title: "Stock ajouté", description: entryFor.name })
      setEntryFor(null)
      fetchProducts(search)
    } catch (error) {
      toast({ variant: "destructive", title: "Entrée refusée", description: getApiErrorMessage(error) })
    } finally {
      setLoading(false)
    }
  }

  const fetchProducts = async (searchTerm = "") => {
    setFetching(true)
    try {
      const res = await axiosInstance.get("/products", { params: { search: searchTerm } })
      setProducts(res.data.data.data ?? res.data.data)
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Chargement impossible",
        description: getApiErrorMessage(error, "Impossible de charger les produits."),
      })
    } finally {
      setFetching(false)
    }
  }

  const fetchCategories = async () => {
    try {
      const res = await axiosInstance.get("/product-categories")
      setCategories(res.data.data)
    } catch (error) {
      console.error(error)
    }
  }

  useEffect(() => {
    fetchProducts()
    fetchCategories()
    axiosInstance.get("/locations")
      .then((res) => setLocations(res.data.data))
      .catch((error) => toast({
        variant: "destructive",
        title: "Emplacements indisponibles",
        description: getApiErrorMessage(error),
      }))
  }, [])

  const openNewDialog = () => {
    setSelected(null)
    setFormData(emptyForm)
    setIsDialogOpen(true)
  }

  const openEditDialog = (product: Product) => {
    setSelected(product)
    setFormData({
      name: product.name,
      description: product.description || "",
      category_id: product.category_id ? String(product.category_id) : "",
      barcode: product.barcode || "",
      sku: product.sku || "",
      purchase_price: product.purchase_price || "",
      unit_price: product.unit_price,
      vat_rate: product.vat_rate,
      low_stock_threshold: String(product.low_stock_threshold),
      tracks_expiry: !!product.tracks_expiry,
      requires_prescription: !!product.requires_prescription,
    })
    setIsDialogOpen(true)
  }

  // Quand un scan est capté (douchette ou caméra) pendant que le formulaire
  // est ouvert : on remplit directement le champ code-barres.
  const handleScan = (code: string) => {
    setFormData((prev) => ({ ...prev, barcode: code }))
    toast({ title: "Code scanné", description: code })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    const payload = {
      ...formData,
      category_id: formData.category_id || null,
      purchase_price: formData.purchase_price || null,
    }
    try {
      if (selected) {
        const res = await axiosInstance.put(`/products/${selected.id}`, payload)
        setProducts((prev) => prev.map((p) => (p.id === selected.id ? res.data.data : p)))
        toast({ title: "Produit mis à jour" })
      } else {
        const res = await axiosInstance.post("/products", payload)
        setProducts((prev) => [res.data.data, ...prev])
        toast({ title: "Produit créé" })
      }
      setIsDialogOpen(false)
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erreur",
        description: getApiErrorMessage(error, "Impossible d'enregistrer le produit."),
      })
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (product: Product) => {
    if (!confirm(`Supprimer le produit "${product.name}" ?`)) return
    try {
      await axiosInstance.delete(`/products/${product.id}`)
      setProducts((prev) => prev.filter((p) => p.id !== product.id))
      toast({ title: "Produit supprimé" })
    } catch (error) {
      toast({ variant: "destructive", title: "Suppression impossible", description: getApiErrorMessage(error) })
    }
  }

  const totalStock = (product: Product) =>
    (product.stocks || []).reduce((sum, s) => sum + s.quantity, 0)

  return (
    <>
      <Header title="Produits" description="Votre catalogue et son stock" />
      <div className="flex-1 overflow-auto p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full max-w-sm">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Rechercher (nom, code-barres, référence)..."
              className="pl-9"
              value={search}
              onChange={(e) => { setSearch(e.target.value); fetchProducts(e.target.value) }}
            />
          </div>
          <div className="flex gap-2">
            <BarcodeScanner onScan={(code) => { setSearch(code); fetchProducts(code) }} />
            <Button onClick={openNewDialog} className="gap-2">
              <Plus className="h-4 w-4" /> Nouveau produit
            </Button>
          </div>
        </div>

        <Card className="border-border/50">
          <CardContent className="p-0">
            {fetching ? (
              <div className="flex justify-center py-12"><Loader className="h-6 w-6 animate-spin" /></div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Produit</TableHead>
                    <TableHead>Catégorie</TableHead>
                    <TableHead>Prix</TableHead>
                    <TableHead>Stock total</TableHead>
                    <TableHead className="w-[100px]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {products.map((product) => {
                    const stock = totalStock(product)
                    const isLow = stock <= product.low_stock_threshold
                    return (
                      <TableRow key={product.id}>
                        <TableCell>
                          <div className="font-medium">{product.name}</div>
                          {product.barcode && (
                            <div className="flex items-center gap-1 text-xs text-muted-foreground">
                              <Barcode className="h-3 w-3" /> {product.barcode}
                            </div>
                          )}
                        </TableCell>
                        <TableCell>{product.category?.name || "—"}</TableCell>
                        <TableCell>{Number(product.unit_price).toLocaleString()} FCFA</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {stock}
                            {isLow && (
                              <Badge variant="destructive" className="gap-1">
                                <AlertTriangle className="h-3 w-3" /> bas
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            <Button size="sm" variant="outline" onClick={() => openEntry(product)}>
                              <Plus className="h-4 w-4" /> Stock
                            </Button>
                            <Button size="sm" variant="ghost" aria-label="Modifier" onClick={() => openEditDialog(product)}>
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button size="sm" variant="ghost" className="text-destructive" onClick={() => handleDelete(product)}>
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                  {products.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={5} className="py-8 text-center text-sm text-muted-foreground">
                        Aucun produit pour l&apos;instant.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{selected ? "Modifier le produit" : "Nouveau produit"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>Nom</Label>
              <Input required value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Description (optionnel)</Label>
              <Input value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Catégorie</Label>
                <Select value={formData.category_id} onValueChange={(v) => setFormData({ ...formData, category_id: v })}>
                  <SelectTrigger><SelectValue placeholder="Aucune" /></SelectTrigger>
                  <SelectContent>
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Référence / SKU</Label>
                <Input value={formData.sku} onChange={(e) => setFormData({ ...formData, sku: e.target.value })} />
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Code-barres</Label>
                <BarcodeScanner onScan={handleScan} />
              </div>
              <Input
                value={formData.barcode}
                onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
                placeholder="Scannez ou saisissez manuellement"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Prix d&apos;achat (optionnel)</Label>
                <Input type="number" min="0" step="0.01" value={formData.purchase_price} onChange={(e) => setFormData({ ...formData, purchase_price: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Prix de vente</Label>
                <Input required type="number" min="0" step="0.01" value={formData.unit_price} onChange={(e) => setFormData({ ...formData, unit_price: e.target.value })} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>TVA %</Label>
                <Select value={formData.vat_rate} onValueChange={(v) => setFormData({ ...formData, vat_rate: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="0">0%</SelectItem>
                    <SelectItem value="0.05">5%</SelectItem>
                    <SelectItem value="0.10">10%</SelectItem>
                    <SelectItem value="0.18">18%</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Seuil d&apos;alerte stock bas</Label>
                <Input type="number" min="0" value={formData.low_stock_threshold} onChange={(e) => setFormData({ ...formData, low_stock_threshold: e.target.value })} />
              </div>
            </div>
            <div className="space-y-2 rounded-lg border p-3 text-sm">
              <label className="flex items-center gap-2">
                <input type="checkbox" className="h-4 w-4" checked={formData.tracks_expiry}
                  onChange={(e) => setFormData({ ...formData, tracks_expiry: e.target.checked })} />
                Suivre les lots et la date de péremption
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" className="h-4 w-4" checked={formData.requires_prescription}
                  onChange={(e) => setFormData({ ...formData, requires_prescription: e.target.checked })} />
                Délivré sur ordonnance
              </label>
            </div>
            <DialogFooter>
              <Button type="submit" disabled={loading} className="gap-2">
                {loading && <Loader className="h-4 w-4 animate-spin" />}
                Enregistrer
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!entryFor} onOpenChange={(open) => !open && setEntryFor(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Entrée de stock : {entryFor?.name}</DialogTitle>
          </DialogHeader>
          <form onSubmit={submitEntry} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="entry-location">Emplacement</Label>
              <select id="entry-location" required className="h-9 w-full rounded-md border border-input bg-card px-3 text-sm"
                value={entry.location_id} onChange={(e) => setEntry({ ...entry, location_id: e.target.value })}>
                {locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="entry-qty">Quantité reçue</Label>
              <Input id="entry-qty" required type="number" min="1" value={entry.quantity} onChange={(e) => setEntry({ ...entry, quantity: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="entry-batch">Numéro de lot</Label>
                <Input id="entry-batch" value={entry.batch_number} onChange={(e) => setEntry({ ...entry, batch_number: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="entry-expiry">Péremption</Label>
                <Input id="entry-expiry" type="date" required={entryFor?.tracks_expiry} value={entry.expiry_date}
                  onChange={(e) => setEntry({ ...entry, expiry_date: e.target.value })} />
              </div>
            </div>
            <DialogFooter>
              <Button type="submit" disabled={loading}>Ajouter au stock</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!entryFor} onOpenChange={(open) => !open && setEntryFor(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Entrée de stock : {entryFor?.name}</DialogTitle>
          </DialogHeader>
          <form onSubmit={submitEntry} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="entry-location">Emplacement</Label>
              <select id="entry-location" required className="h-9 w-full rounded-md border border-input bg-card px-3 text-sm"
                value={entry.location_id} onChange={(e) => setEntry({ ...entry, location_id: e.target.value })}>
                {locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="entry-qty">Quantité reçue</Label>
              <Input id="entry-qty" required type="number" min="1" value={entry.quantity} onChange={(e) => setEntry({ ...entry, quantity: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="entry-batch">Numéro de lot</Label>
                <Input id="entry-batch" value={entry.batch_number} onChange={(e) => setEntry({ ...entry, batch_number: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="entry-expiry">Péremption</Label>
                <Input id="entry-expiry" type="date" required={entryFor?.tracks_expiry} value={entry.expiry_date}
                  onChange={(e) => setEntry({ ...entry, expiry_date: e.target.value })} />
              </div>
            </div>
            <DialogFooter>
              <Button type="submit" disabled={loading}>Ajouter au stock</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}

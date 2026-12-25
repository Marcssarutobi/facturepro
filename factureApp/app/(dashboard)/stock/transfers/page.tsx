"use client"

import { useEffect, useState } from "react"
import { Header } from "@/components/dashboard/header"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { ArrowRightLeft, Loader, PackagePlus, PackageMinus } from "lucide-react"
import axiosInstance from "@/lib/axiosInstance"
import { toast } from "@/hooks/use-toast"
import { getApiErrorMessage } from "@/lib/utils"
import type { Location, Product, StockMovement } from "@/lib/stockTypes"

const MOVEMENT_LABELS: Record<string, { label: string; variant: "default" | "secondary" | "destructive" }> = {
  transfer: { label: "Transfert", variant: "default" },
  stock_in: { label: "Entrée", variant: "secondary" },
  stock_out: { label: "Sortie", variant: "destructive" },
  sale: { label: "Vente", variant: "secondary" },
}

export default function StockTransfersPage() {
  const [locations, setLocations] = useState<Location[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [movements, setMovements] = useState<StockMovement[]>([])
  const [fetching, setFetching] = useState(false)
  const [loading, setLoading] = useState(false)

  const [mode, setMode] = useState<"transfer" | "in" | "out">("transfer")
  const [form, setForm] = useState({
    product_id: "", from_location_id: "", to_location_id: "", location_id: "", quantity: "1", note: "",
  })

  const loadData = async () => {
    setFetching(true)
    try {
      const [locRes, prodRes, movRes] = await Promise.all([
        axiosInstance.get("/locations"),
        axiosInstance.get("/products"),
        axiosInstance.get("/stock/movements"),
      ])
      setLocations(locRes.data.data)
      setProducts(prodRes.data.data.data ?? prodRes.data.data)
      setMovements(movRes.data.data.data ?? movRes.data.data)
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Chargement impossible",
        description: getApiErrorMessage(error),
      })
    } finally {
      setFetching(false)
    }
  }

  const [batch, setBatch] = useState({ batch_number: "", expiry_date: "" })

  useEffect(() => { loadData() }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      if (mode === "transfer") {
        await axiosInstance.post("/stock/transfer", {
          product_id: form.product_id,
          from_location_id: form.from_location_id,
          to_location_id: form.to_location_id,
          quantity: form.quantity,
          note: form.note || null,
        })
        toast({ title: "Transfert effectué" })
      } else if (mode === "in") {
        await axiosInstance.post("/stock/in", {
          product_id: form.product_id,
          location_id: form.location_id,
          quantity: form.quantity,
          note: form.note || null,
          batch_number: batch.batch_number || null,
          expiry_date: batch.expiry_date || null,
        })
        setBatch({ batch_number: "", expiry_date: "" })
        toast({ title: "Entrée de stock enregistrée" })
      } else {
        await axiosInstance.post("/stock/out", {
          product_id: form.product_id,
          location_id: form.location_id,
          quantity: form.quantity,
          note: form.note || null,
        })
        toast({ title: "Sortie de stock enregistrée" })
      }
      setForm({ product_id: "", from_location_id: "", to_location_id: "", location_id: "", quantity: "1", note: "" })
      loadData()
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Opération impossible",
        description: getApiErrorMessage(error, "Vérifiez la quantité disponible."),
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <Header title="Transferts & mouvements de stock" description="Déplacez du stock entre boutique et magasin" />
      <div className="flex-1 overflow-auto p-6 space-y-6">
        <Card className="border-border/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <ArrowRightLeft className="h-5 w-5" /> Nouveau mouvement
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="mb-4 flex gap-2">
              <Button type="button" size="sm" variant={mode === "transfer" ? "default" : "outline"} onClick={() => setMode("transfer")} className="gap-2">
                <ArrowRightLeft className="h-4 w-4" /> Transfert
              </Button>
              <Button type="button" size="sm" variant={mode === "in" ? "default" : "outline"} onClick={() => setMode("in")} className="gap-2">
                <PackagePlus className="h-4 w-4" /> Entrée
              </Button>
              <Button type="button" size="sm" variant={mode === "out" ? "default" : "outline"} onClick={() => setMode("out")} className="gap-2">
                <PackageMinus className="h-4 w-4" /> Sortie
              </Button>
            </div>

            <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <Label>Produit</Label>
                <Select required value={form.product_id} onValueChange={(v) => setForm({ ...form, product_id: v })}>
                  <SelectTrigger><SelectValue placeholder="Choisir un produit" /></SelectTrigger>
                  <SelectContent>
                    {products.map((p) => (
                      <SelectItem key={p.id} value={String(p.id)}>{p.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {mode === "transfer" ? (
                <>
                  <div className="space-y-2">
                    <Label>Depuis</Label>
                    <Select required value={form.from_location_id} onValueChange={(v) => setForm({ ...form, from_location_id: v })}>
                      <SelectTrigger><SelectValue placeholder="Emplacement source" /></SelectTrigger>
                      <SelectContent>
                        {locations.map((l) => (
                          <SelectItem key={l.id} value={String(l.id)}>{l.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Vers</Label>
                    <Select required value={form.to_location_id} onValueChange={(v) => setForm({ ...form, to_location_id: v })}>
                      <SelectTrigger><SelectValue placeholder="Emplacement destination" /></SelectTrigger>
                      <SelectContent>
                        {locations.map((l) => (
                          <SelectItem key={l.id} value={String(l.id)}>{l.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </>
              ) : (
                <div className="space-y-2 sm:col-span-2">
                  <Label>Emplacement</Label>
                  <Select required value={form.location_id} onValueChange={(v) => setForm({ ...form, location_id: v })}>
                    <SelectTrigger><SelectValue placeholder="Choisir un emplacement" /></SelectTrigger>
                    <SelectContent>
                      {locations.map((l) => (
                        <SelectItem key={l.id} value={String(l.id)}>{l.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="space-y-2">
                <Label>Quantité</Label>
                <Input required type="number" min="1" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Note (optionnel)</Label>
                <Input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="Ex: réappro fournisseur" />
              </div>

              {mode === "in" && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="batch-number">Numéro de lot</Label>
                    <Input id="batch-number" value={batch.batch_number} onChange={(e) => setBatch({ ...batch, batch_number: e.target.value })} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="batch-expiry">Péremption</Label>
                    <Input id="batch-expiry" type="date" value={batch.expiry_date}
                      required={products.find((p) => String(p.id) === form.product_id)?.tracks_expiry}
                      onChange={(e) => setBatch({ ...batch, expiry_date: e.target.value })} />
                  </div>
                </>
              )}

              <div className="sm:col-span-2">
                <Button type="submit" disabled={loading} className="gap-2">
                  {loading && <Loader className="h-4 w-4 animate-spin" />}
                  Valider
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card className="border-border/50">
          <CardHeader><CardTitle className="text-lg">Historique des mouvements</CardTitle></CardHeader>
          <CardContent className="p-0">
            {fetching ? (
              <div className="flex justify-center py-12"><Loader className="h-6 w-6 animate-spin" /></div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Type</TableHead>
                    <TableHead>Produit</TableHead>
                    <TableHead>De</TableHead>
                    <TableHead>Vers</TableHead>
                    <TableHead>Quantité</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {movements.map((m) => (
                    <TableRow key={m.id}>
                      <TableCell>
                        <Badge variant={MOVEMENT_LABELS[m.type]?.variant ?? "default"}>
                          {MOVEMENT_LABELS[m.type]?.label ?? m.type}
                        </Badge>
                      </TableCell>
                      <TableCell>{m.product?.name ?? "—"}</TableCell>
                      <TableCell>{m.from_location?.name ?? "—"}</TableCell>
                      <TableCell>{m.to_location?.name ?? "—"}</TableCell>
                      <TableCell>{m.quantity}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {new Date(m.created_at).toLocaleString("fr-FR")}
                      </TableCell>
                    </TableRow>
                  ))}
                  {movements.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} className="py-8 text-center text-sm text-muted-foreground">
                        Aucun mouvement pour l&apos;instant.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  )
}

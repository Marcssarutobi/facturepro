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
import { Badge } from "@/components/ui/badge"
import { Plus, Tag, Loader, Edit, Trash2 } from "lucide-react"
import axiosInstance from "@/lib/axiosInstance"
import { toast } from "@/hooks/use-toast"
import { getApiErrorMessage } from "@/lib/utils"
import type { ProductCategory } from "@/lib/stockTypes"

export default function ProductCategoriesPage() {
  const [categories, setCategories] = useState<ProductCategory[]>([])
  const [fetching, setFetching] = useState(false)
  const [loading, setLoading] = useState(false)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [selected, setSelected] = useState<ProductCategory | null>(null)
  const [name, setName] = useState("")

  const fetchCategories = async () => {
    setFetching(true)
    try {
      const res = await axiosInstance.get("/product-categories")
      setCategories(res.data.data)
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Chargement impossible",
        description: getApiErrorMessage(error, "Impossible de charger les catégories."),
      })
    } finally {
      setFetching(false)
    }
  }

  useEffect(() => { fetchCategories() }, [])

  const openNewDialog = () => {
    setSelected(null)
    setName("")
    setIsDialogOpen(true)
  }

  const openEditDialog = (category: ProductCategory) => {
    setSelected(category)
    setName(category.name)
    setIsDialogOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      if (selected) {
        const res = await axiosInstance.put(`/product-categories/${selected.id}`, { name })
        setCategories((prev) => prev.map((c) => (c.id === selected.id ? res.data.data : c)))
        toast({ title: "Catégorie mise à jour" })
      } else {
        const res = await axiosInstance.post("/product-categories", { name })
        setCategories((prev) => [...prev, res.data.data])
        toast({ title: "Catégorie créée" })
      }
      setIsDialogOpen(false)
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erreur",
        description: getApiErrorMessage(error, "Impossible d'enregistrer la catégorie."),
      })
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (category: ProductCategory) => {
    if (!confirm(`Supprimer la catégorie "${category.name}" ?`)) return
    try {
      await axiosInstance.delete(`/product-categories/${category.id}`)
      setCategories((prev) => prev.filter((c) => c.id !== category.id))
      toast({ title: "Catégorie supprimée" })
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Suppression impossible",
        description: getApiErrorMessage(error),
      })
    }
  }

  return (
    <>
      <Header title="Catégories de produits" description="Organisez votre catalogue" />
      <div className="flex-1 overflow-auto p-6">
        <div className="mb-4 flex justify-end">
          <Button onClick={openNewDialog} className="gap-2">
            <Plus className="h-4 w-4" /> Nouvelle catégorie
          </Button>
        </div>

        {fetching ? (
          <div className="flex justify-center py-12"><Loader className="h-6 w-6 animate-spin" /></div>
        ) : (
          <Card className="border-border/50">
            <CardContent className="divide-y p-0">
              {categories.map((category) => (
                <div key={category.id} className="flex items-center justify-between px-4 py-3">
                  <div className="flex items-center gap-2">
                    <Tag className="h-4 w-4 text-muted-foreground" />
                    <span className="font-medium">{category.name}</span>
                    <Badge variant="secondary">{category.products_count ?? 0} produit(s)</Badge>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="ghost" onClick={() => openEditDialog(category)}>
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button size="sm" variant="ghost" className="text-destructive" onClick={() => handleDelete(category)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
              {categories.length === 0 && (
                <p className="px-4 py-8 text-center text-sm text-muted-foreground">
                  Aucune catégorie pour l&apos;instant.
                </p>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{selected ? "Modifier la catégorie" : "Nouvelle catégorie"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>Nom</Label>
              <Input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex: Boissons" />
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
    </>
  )
}

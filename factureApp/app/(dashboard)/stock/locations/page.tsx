"use client"

import { useEffect, useState } from "react"
import { Header } from "@/components/dashboard/header"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Plus, Store, Warehouse, Star, Loader, Edit, Trash2 } from "lucide-react"
import axiosInstance from "@/lib/axiosInstance"
import { toast } from "@/hooks/use-toast"
import { getApiErrorMessage } from "@/lib/utils"
import type { Location } from "@/lib/stockTypes"

const emptyForm = { name: "", type: "boutique" as "boutique" | "magasin", address: "", is_default: false }

export default function LocationsPage() {
  const [locations, setLocations] = useState<Location[]>([])
  const [fetching, setFetching] = useState(false)
  const [loading, setLoading] = useState(false)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [selected, setSelected] = useState<Location | null>(null)
  const [formData, setFormData] = useState(emptyForm)

  const fetchLocations = async () => {
    setFetching(true)
    try {
      const res = await axiosInstance.get("/locations")
      setLocations(res.data.data)
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Chargement impossible",
        description: getApiErrorMessage(error, "Impossible de charger les emplacements."),
      })
    } finally {
      setFetching(false)
    }
  }

  useEffect(() => { fetchLocations() }, [])

  const openNewDialog = () => {
    setSelected(null)
    setFormData(emptyForm)
    setIsDialogOpen(true)
  }

  const openEditDialog = (location: Location) => {
    setSelected(location)
    setFormData({
      name: location.name,
      type: location.type,
      address: location.address || "",
      is_default: location.is_default,
    })
    setIsDialogOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      if (selected) {
        const res = await axiosInstance.put(`/locations/${selected.id}`, formData)
        setLocations((prev) => prev.map((l) => (l.id === selected.id ? res.data.data : l)))
        toast({ title: "Emplacement mis à jour" })
      } else {
        const res = await axiosInstance.post("/locations", formData)
        setLocations((prev) => [...prev, res.data.data])
        toast({ title: "Emplacement créé" })
      }
      setIsDialogOpen(false)
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erreur",
        description: getApiErrorMessage(error, "Impossible d'enregistrer l'emplacement."),
      })
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (location: Location) => {
    if (!confirm(`Supprimer l'emplacement "${location.name}" ?`)) return
    try {
      await axiosInstance.delete(`/locations/${location.id}`)
      setLocations((prev) => prev.filter((l) => l.id !== location.id))
      toast({ title: "Emplacement supprimé" })
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Suppression impossible",
        description: getApiErrorMessage(error, "Ce point vaut la peine d'être vérifié."),
      })
    }
  }

  return (
    <>
      <Header title="Emplacements" description="Vos boutiques et magasins" />
      <div className="flex-1 overflow-auto p-6">
        <div className="mb-4 flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Une boutique est visible par vos clients, un magasin sert de réserve.
            Vous pouvez n&apos;utiliser qu&apos;un seul emplacement si vous le souhaitez.
          </p>
          <Button onClick={openNewDialog} className="gap-2">
            <Plus className="h-4 w-4" /> Nouvel emplacement
          </Button>
        </div>

        {fetching ? (
          <div className="flex justify-center py-12"><Loader className="h-6 w-6 animate-spin" /></div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {locations.map((location) => (
              <Card key={location.id} className="border-border/50">
                <CardHeader className="flex flex-row items-start justify-between space-y-0">
                  <div className="flex items-center gap-2">
                    {location.type === "boutique" ? (
                      <Store className="h-5 w-5 text-primary" />
                    ) : (
                      <Warehouse className="h-5 w-5 text-primary" />
                    )}
                    <CardTitle className="text-base">{location.name}</CardTitle>
                  </div>
                  {location.is_default && (
                    <Badge variant="secondary" className="gap-1">
                      <Star className="h-3 w-3" /> Défaut
                    </Badge>
                  )}
                </CardHeader>
                <CardContent>
                  <CardDescription>
                    {location.type === "boutique" ? "Boutique" : "Magasin"}
                    {location.address ? ` · ${location.address}` : ""}
                  </CardDescription>
                  <div className="mt-4 flex gap-2">
                    <Button size="sm" variant="outline" className="gap-2" onClick={() => openEditDialog(location)}>
                      <Edit className="h-3.5 w-3.5" /> Modifier
                    </Button>
                    <Button size="sm" variant="outline" className="gap-2 text-destructive" onClick={() => handleDelete(location)}>
                      <Trash2 className="h-3.5 w-3.5" /> Supprimer
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
            {locations.length === 0 && (
              <p className="col-span-full py-8 text-center text-sm text-muted-foreground">
                Aucun emplacement pour l&apos;instant. Créez votre première boutique ou magasin.
              </p>
            )}
          </div>
        )}
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{selected ? "Modifier l'emplacement" : "Nouvel emplacement"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>Nom</Label>
              <Input
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Ex: Boutique Cotonou Centre"
              />
            </div>
            <div className="space-y-2">
              <Label>Type</Label>
              <Select
                value={formData.type}
                onValueChange={(value) => setFormData({ ...formData, type: value as "boutique" | "magasin" })}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="boutique">Boutique (point de vente)</SelectItem>
                  <SelectItem value="magasin">Magasin (réserve)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Adresse (optionnel)</Label>
              <Input
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              />
            </div>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="is_default"
                checked={formData.is_default}
                onChange={(e) => setFormData({ ...formData, is_default: e.target.checked })}
              />
              <Label htmlFor="is_default" className="cursor-pointer font-normal">
                Utiliser comme emplacement par défaut
              </Label>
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

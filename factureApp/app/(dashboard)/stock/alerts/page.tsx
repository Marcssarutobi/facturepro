"use client"

import { useEffect, useState } from "react"
import { Header } from "@/components/dashboard/header"
import { toast } from "@/hooks/use-toast"
import axiosInstance from "@/lib/axiosInstance"
import { getApiErrorMessage } from "@/lib/utils"

type Alerts = {
  low_stock: { id: number; name: string; quantity: number; threshold: number }[]
  expiring: { id: number; batch_number: string; expiry_date: string; quantity: number; product: { name: string }; location: { name: string } }[]
}

export default function StockAlertsPage() {
  const [alerts, setAlerts] = useState<Alerts | null>(null)

  useEffect(() => {
    axiosInstance.get("/stock/alerts")
      .then((res) => setAlerts(res.data.data))
      .catch((error) => toast({ variant: "destructive", title: "Chargement impossible", description: getApiErrorMessage(error) }))
  }, [])

  const today = new Date().toLocaleDateString("en-CA")

  return (
    <>
      <Header title="Alertes de stock" description="Péremptions à 90 jours et produits à réapprovisionner" showNewInvoice={false} />
      <div className="grid flex-1 content-start gap-4 overflow-auto p-4 lg:grid-cols-2 lg:p-6">
        <section className="rounded-xl border bg-card">
          <h2 className="border-b px-4 py-3 font-semibold">Périmés ou bientôt périmés</h2>
          <ul className="divide-y">
            {alerts?.expiring.map((b) => (
              <li key={b.id} className="flex justify-between gap-3 px-4 py-3 text-sm">
                <div>
                  <p className="font-medium">{b.product.name}</p>
                  <p className="text-muted-foreground">Lot {b.batch_number || "sans numéro"} · {b.location.name} · {b.quantity} unité(s)</p>
                </div>
                <span className={b.expiry_date < today ? "font-semibold text-destructive" : "text-amber-700"}>
                  {b.expiry_date < today ? "Périmé le " : "Expire le "}
                  {new Date(b.expiry_date).toLocaleDateString("fr-FR")}
                </span>
              </li>
            ))}
            {alerts && !alerts.expiring.length && <li className="px-4 py-6 text-sm text-muted-foreground">Aucun lot à surveiller.</li>}
          </ul>
        </section>

        <section className="rounded-xl border bg-card">
          <h2 className="border-b px-4 py-3 font-semibold">Stock bas</h2>
          <ul className="divide-y">
            {alerts?.low_stock.map((p) => (
              <li key={p.id} className="flex justify-between gap-3 px-4 py-3 text-sm">
                <span className="font-medium">{p.name}</span>
                <span className="tabular text-muted-foreground">{p.quantity} restant(s), seuil {p.threshold}</span>
              </li>
            ))}
            {alerts && !alerts.low_stock.length && <li className="px-4 py-6 text-sm text-muted-foreground">Tous les produits sont au-dessus de leur seuil.</li>}
          </ul>
        </section>
      </div>
    </>
  )
}

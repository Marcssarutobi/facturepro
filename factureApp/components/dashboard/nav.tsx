"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import {
  ArrowLeftRight, Boxes, Building2, FileText, LayoutDashboard, LogOut,
  MapPin, ScanBarcode, Tags, TriangleAlert, UserCog, UserPen, Users,
} from "lucide-react"
import axiosInstance from "@/lib/axiosInstance"
import { clearStoredSession, getStoredUser, type StoredUser } from "@/lib/auth"
import { cn } from "@/lib/utils"

const ROLE_LABELS: Record<string, string> = { member: "Membre", admin: "Administrateur", superAdmin: "Super Admin" }

// Menu unique, partagé par la barre latérale (ordinateur) et le tiroir (mobile)
export function DashboardNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname()
  const router = useRouter()
  const [user, setUser] = useState<StoredUser | null>(null)
  const [hasStock, setHasStock] = useState(false)

  useEffect(() => {
    setUser(getStoredUser())
    axiosInstance
      .get("/organizations")
      .then((res) => setHasStock(res.data?.data?.[0]?.plan === "business"))
      .catch(() => setHasStock(false))
  }, [])

  const logout = async () => {
    try {
      await axiosInstance.post("/logout")
    } finally {
      clearStoredSession()
      router.replace("/login")
    }
  }

  const isAdmin = user?.role === "admin"
  const groups = [
    {
      title: "Vente",
      items: [
        { name: "Tableau de bord", href: "/dashboard", icon: LayoutDashboard },
        ...(hasStock ? [{ name: "Caisse", href: "/pos", icon: ScanBarcode }] : []),
        { name: "Factures", href: "/invoices", icon: FileText },
        { name: "Clients", href: "/customers", icon: Users },
      ],
    },
    ...(hasStock
      ? [{
          title: "Stock",
          items: [
            { name: "Produits", href: "/stock/products", icon: Boxes },
            { name: "Alertes", href: "/stock/alerts", icon: TriangleAlert },
            { name: "Catégories", href: "/stock/categories", icon: Tags },
            { name: "Emplacements", href: "/stock/locations", icon: MapPin },
            { name: "Transferts", href: "/stock/transfers", icon: ArrowLeftRight },
          ],
        }]
      : []),
    {
      title: "Gestion",
      items: [
        ...(isAdmin ? [{ name: "Organisation", href: "/organization", icon: Building2 }] : []),
        ...(isAdmin ? [{ name: "Membres", href: "/members", icon: UserCog }] : []),
        { name: "Mon profil", href: "/profile", icon: UserPen },
      ],
    },
  ]

  return (
    <div className="flex h-full min-h-0 flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex h-16 shrink-0 items-center gap-2.5 px-5">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sidebar-primary font-bold text-sidebar-primary-foreground">F</span>
        <span className="text-lg font-semibold tracking-tight">FacturaPro</span>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 pb-4">
        {groups.map((group) => (
          <div key={group.title} className="mt-4">
            <p className="px-3 pb-1 text-xs font-medium text-sidebar-foreground/55">{group.title}</p>
            {group.items.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`)
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                    active
                      ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
                      : "text-sidebar-foreground/75 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground",
                  )}
                >
                  <item.icon className={cn("h-[18px] w-[18px]", active && "text-sidebar-primary")} />
                  {item.name}
                </Link>
              )
            })}
          </div>
        ))}
      </nav>

      <div className="flex items-center gap-3 border-t border-sidebar-border p-4">
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-sidebar-accent text-sm font-semibold">
          {(user?.fullname ?? "?").split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{user?.fullname ?? "…"}</p>
          <p className="truncate text-xs text-sidebar-foreground/60">{ROLE_LABELS[user?.role ?? ""] ?? ""}</p>
        </div>
        <button onClick={logout} aria-label="Déconnexion" className="rounded-md p-2 hover:bg-sidebar-accent">
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}

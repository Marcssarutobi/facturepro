import Link from "next/link"
import { Button } from "@/components/ui/button"
import { MobileSidebar } from "./mobile-sidebar"
import { Plus } from "lucide-react"

interface HeaderProps {
  title: string
  description?: string
  showNewInvoice?: boolean
}

export function Header({ title, description, showNewInvoice = true }: HeaderProps) {
  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b bg-card px-4 lg:px-6">
      <div className="flex items-center gap-4">
        <MobileSidebar />
        <div>
          <h1 className="text-lg font-semibold leading-tight text-foreground">{title}</h1>
          {description && <p className="hidden text-xs text-muted-foreground sm:block">{description}</p>}
        </div>
      </div>

      <div className="flex items-center gap-3">
        {/* New Invoice Button */}
        {showNewInvoice && (
          <Button asChild className="gap-2">
            <Link href="/invoices/new">
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Nouvelle facture</span>
            </Link>
          </Button>
        )}
      </div>
    </header>
  )
}

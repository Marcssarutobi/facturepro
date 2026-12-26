"use client"

import { useEffect, useState, type ReactNode } from "react"
import Link from "next/link"
import { Analytics } from "@vercel/analytics/next"
import { Button } from "@/components/ui/button"

const KEY = "cookie-consent"
const OPEN_EVENT = "cookie-consent:open"
type Choice = "accepted" | "refused"

export function CookieSettingsButton({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <button type="button" className={className} onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))}>
      {children}
    </button>
  )
}

export function CookieConsent() {
  const [choice, setChoice] = useState<Choice | null>(null)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    let saved: string | null = null
    try {
      saved = localStorage.getItem(KEY)
    } catch {}
    if (saved === "accepted" || saved === "refused") setChoice(saved)
    else setOpen(true)

    const reopen = () => setOpen(true)
    window.addEventListener(OPEN_EVENT, reopen)
    return () => window.removeEventListener(OPEN_EVENT, reopen)
  }, [])

  function decide(value: Choice) {
    try {
      localStorage.setItem(KEY, value)
    } catch {}
    // Un script déjà chargé ne se retire qu'en rechargeant la page
    if (choice === "accepted" && value === "refused") window.location.reload()
    setChoice(value)
    setOpen(false)
  }

  return (
    <>
      {choice === "accepted" && process.env.NODE_ENV === "production" && <Analytics />}
      {open && (
        <div role="dialog" aria-label="Choix des cookies" className="fixed inset-x-3 bottom-3 z-[100] mx-auto max-w-2xl rounded-xl border bg-card p-5 text-card-foreground shadow-2xl">
          <p className="text-sm leading-6">
            FacturePro utilise le stockage nécessaire à votre connexion. Avec votre accord, nous mesurons aussi
            l&apos;audience du site. <Link href="/cookies" className="text-primary underline">En savoir plus</Link>
          </p>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <Button variant="outline" onClick={() => decide("refused")}>Refuser</Button>
            <Button variant="outline" onClick={() => decide("accepted")}>Accepter</Button>
          </div>
        </div>
      )}
    </>
  )
}

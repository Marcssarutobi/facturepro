import type { ReactNode } from "react"
import Image from "next/image"
import Link from "next/link"
import { ArrowLeft, Check } from "lucide-react"
import { Logo } from "@/components/logo"

const benefits = [
  "Caisse, factures et stock au même endroit",
  "Factures normalisées e-MECeF avec votre token DGI",
  "Lots et dates de péremption pour les pharmacies (plan Business)",
]

export function AuthShell({ title, subtitle, wide, children }: { title: string; subtitle: string; wide?: boolean; children: ReactNode }) {
  return (
    <div className="grid min-h-screen bg-card lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="hidden overflow-hidden bg-[#0f2e29] text-white lg:block">
        <div className="sticky top-0 flex h-screen flex-col p-12 xl:p-16">
          <Link href="/" className="self-start"><Logo className="text-2xl" /></Link>
          <div className="mt-auto">
            <p className="max-w-md text-balance text-4xl font-bold leading-tight tracking-tight">Gérez votre commerce sereinement</p>
            <ul className="mt-8 space-y-4">
              {benefits.map((benefit) => (
                <li key={benefit} className="flex gap-3 text-white/85">
                  <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-white/15">
                    <Check className="h-3.5 w-3.5" />
                  </span>
                  {benefit}
                </li>
              ))}
            </ul>
          </div>
          <Image src="/apercu-caisse.png" alt="" width={1600} height={1000} className="mt-10 h-auto w-full rounded-xl shadow-2xl ring-1 ring-white/10" />
        </div>
      </aside>

      <main className="flex min-w-0 flex-col px-5 py-6 sm:px-10">
        <div className="flex items-center justify-between">
          <Link href="/" className="lg:invisible"><Logo /></Link>
          <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-4 w-4" /> Accueil
          </Link>
        </div>
        <div className={`mx-auto flex w-full flex-1 flex-col justify-center py-10 ${wide ? "max-w-xl" : "max-w-sm"}`}>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">{title}</h1>
          <p className="mb-8 mt-2 text-muted-foreground">{subtitle}</p>
          {children}
        </div>
      </main>
    </div>
  )
}

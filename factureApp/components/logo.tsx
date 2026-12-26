import { cn } from "@/lib/utils"

// Symbole : un ticket de caisse validé
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={cn("h-8 w-8 shrink-0", className)} aria-hidden="true">
      <rect width="64" height="64" rx="15" fill="#0d6b56" />
      <path d="M18 13h28a2 2 0 0 1 2 2v37l-5.33-4-5.34 4L32 48l-5.33 4-5.34-4L16 52V15a2 2 0 0 1 2-2Z" fill="#fff" />
      <path d="m23 30 6.5 6.5L42 23" fill="none" stroke="#0d6b56" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5 text-xl font-bold tracking-tight", className)}>
      <LogoMark />
      <span>Facture<span className="opacity-60">Pro</span></span>
    </span>
  )
}

"use client"

// Scanner de code-barres à deux modes, comme demandé :
//
// 1. Douchette USB/Bluetooth : ces appareils se comportent comme un clavier
//    qui tape très vite le code puis appuie sur "Entrée". On capte donc
//    simplement les frappes sur un champ invisible : si elles arrivent trop
//    vite pour être humaines et se terminent par Entrée, on considère que
//    c'est un scan. Aucune librairie nécessaire pour ce mode.
//
// 2. Caméra du téléphone/tablette : utilise html5-qrcode pour lire un
//    code-barres/QR via la caméra arrière.

import { useEffect, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Camera, ScanBarcode, X } from "lucide-react"

type BarcodeScannerProps = {
  // Appelé dès qu'un code est capté, quel que soit le mode
  onScan: (code: string) => void
  // Désactive l'écoute clavier globale (utile si un champ de saisie a
  // besoin du focus clavier normal ailleurs sur la page)
  disabled?: boolean
}

const SCAN_KEYSTROKE_MAX_DELAY_MS = 50 // délai max entre 2 frappes pour être considéré comme un scan (pas une saisie humaine)

export function BarcodeScanner({ onScan, disabled }: BarcodeScannerProps) {
  const [cameraOpen, setCameraOpen] = useState(false)
  const bufferRef = useRef<string>("")
  const lastKeyTimeRef = useRef<number>(0)

  // ---- Mode 1 : douchette USB/Bluetooth (écoute clavier globale) ----
  useEffect(() => {
    if (disabled) return

    const handleKeyDown = (event: KeyboardEvent) => {
      // Ignore si l'utilisateur est en train de taper dans un champ texte normal
      const target = event.target as HTMLElement
      const isTypingField =
        target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable
      if (isTypingField) return

      const now = Date.now()
      const elapsed = now - lastKeyTimeRef.current
      lastKeyTimeRef.current = now

      if (event.key === "Enter") {
        if (bufferRef.current.length >= 4) {
          onScan(bufferRef.current)
        }
        bufferRef.current = ""
        return
      }

      if (event.key.length === 1) {
        // Si le délai entre deux frappes est trop long, on repart de zéro :
        // une vraie douchette tape très vite, contrairement à un humain.
        if (elapsed > SCAN_KEYSTROKE_MAX_DELAY_MS) {
          bufferRef.current = ""
        }
        bufferRef.current += event.key
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [onScan, disabled])

  // ---- Mode 2 : caméra ----
  useEffect(() => {
    if (!cameraOpen) return

    let html5QrCode: any
    let cancelled = false

    import("html5-qrcode").then(({ Html5Qrcode }) => {
      if (cancelled) return
      html5QrCode = new Html5Qrcode("barcode-camera-view")
      html5QrCode
        .start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 250, height: 150 } },
          (decodedText: string) => {
            onScan(decodedText)
            setCameraOpen(false)
          },
          () => {} // erreurs de frame ignorées (pas de code détecté sur cette image)
        )
        .catch(() => {
          // Caméra indisponible ou permission refusée
        })
    })

    return () => {
      cancelled = true
      if (html5QrCode) {
        html5QrCode.stop().catch(() => {})
      }
    }
  }, [cameraOpen, onScan])

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="gap-2"
        onClick={() => setCameraOpen(true)}
      >
        <Camera className="h-4 w-4" />
        Scanner
      </Button>

      <Dialog open={cameraOpen} onOpenChange={setCameraOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ScanBarcode className="h-5 w-5" />
              Scanner un code-barres
            </DialogTitle>
          </DialogHeader>
          <div id="barcode-camera-view" className="w-full overflow-hidden rounded-lg" />
          <p className="text-center text-xs text-muted-foreground">
            Placez le code-barres devant la caméra. Vous pouvez aussi utiliser une douchette
            USB/Bluetooth à tout moment, même sans ouvrir cette fenêtre.
          </p>
          <Button variant="ghost" size="sm" className="gap-2" onClick={() => setCameraOpen(false)}>
            <X className="h-4 w-4" />
            Fermer
          </Button>
        </DialogContent>
      </Dialog>
    </>
  )
}

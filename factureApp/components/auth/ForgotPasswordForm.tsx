"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Mail } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Field, FormError } from "@/components/auth/fields"
import axiosInstance from "@/lib/axiosInstance"
import { toast } from "@/hooks/use-toast"
import { getApiErrorMessage } from "@/lib/utils"

export default function ForgotPasswordForm() {
  const [email, setEmail] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const router = useRouter()

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    setError("")

    if (!email) {
      const message = "Veuillez entrer votre adresse e-mail."
      setError(message)
      toast({ variant: "destructive", title: "Email requis", description: message })
      return
    }

    setLoading(true)

    try {
      const res = await axiosInstance.post('/password/forgot', { email })
      toast({ title: 'Code envoyé', description: res.data.message })
      router.push('/reset-password')
    } catch (err: any) {
      const message = getApiErrorMessage(err, 'Impossible d\'envoyer le code de réinitialisation.')
      setError(message)
      toast({ variant: 'destructive', title: 'Erreur', description: message })
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <FormError message={error} />
      <Field id="email" label="E-mail" icon={Mail} type="email" autoComplete="email" placeholder="vous@exemple.com"
        value={email} onChange={(e) => setEmail(e.target.value)} required />
      <Button type="submit" className="h-11 w-full" disabled={loading}>
        {loading ? "Envoi en cours..." : "Recevoir le code"}
      </Button>
      <p className="text-center text-sm text-muted-foreground">
        Vous avez déjà le code ? <Link href="/reset-password" className="font-medium text-primary hover:underline">Réinitialiser</Link>
      </p>
    </form>
  )
}

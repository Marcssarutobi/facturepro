"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { KeyRound, Lock, Mail } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Field, FormError } from "@/components/auth/fields"
import axiosInstance from "@/lib/axiosInstance"
import { toast } from "@/hooks/use-toast"
import { getApiErrorMessage } from "@/lib/utils"

export default function ResetPasswordForm() {
  const [email, setEmail] = useState("")
  const [code, setCode] = useState("")
  const [password, setPassword] = useState("")
  const [passwordConfirm, setPasswordConfirm] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const router = useRouter()

  // Lien d'invitation : e-mail et code préremplis
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    setEmail(params.get("email") ?? "")
    setCode(params.get("code") ?? "")
  }, [])

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    setError("")

    if (!email || !code || !password || !passwordConfirm) {
      const message = "Tous les champs sont requis."
      setError(message)
      toast({ variant: "destructive", title: "Formulaire incomplet", description: message })
      return
    }

    if (password !== passwordConfirm) {
      const message = "Les mots de passe ne correspondent pas."
      setError(message)
      toast({ variant: "destructive", title: "Erreur", description: message })
      return
    }

    setLoading(true)

    try {
      const res = await axiosInstance.post('/password/reset', {
        email,
        code,
        password,
        password_confirmation: passwordConfirm,
      })

      toast({ title: 'Mot de passe mis à jour', description: res.data.message })
      router.push('/login')
    } catch (err: any) {
      const message = getApiErrorMessage(err, 'Impossible de réinitialiser le mot de passe.')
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
      <Field id="code" label="Code de vérification" icon={KeyRound} autoComplete="one-time-code" placeholder="Code reçu par e-mail"
        value={code} onChange={(e) => setCode(e.target.value)} required />
      <Field id="password" label="Nouveau mot de passe" icon={Lock} type="password" autoComplete="new-password"
        value={password} onChange={(e) => setPassword(e.target.value)} required />
      <Field id="passwordConfirm" label="Confirmer le mot de passe" icon={Lock} type="password" autoComplete="new-password"
        value={passwordConfirm} onChange={(e) => setPasswordConfirm(e.target.value)} required />
      <Button type="submit" className="h-11 w-full" disabled={loading}>
        {loading ? "Validation..." : "Réinitialiser le mot de passe"}
      </Button>
      <p className="text-center text-sm text-muted-foreground">
        Vous avez déjà un compte ? <Link href="/login" className="font-medium text-primary hover:underline">Se connecter</Link>
      </p>
    </form>
  )
}

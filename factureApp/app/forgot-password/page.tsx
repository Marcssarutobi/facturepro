import type { Metadata } from 'next'
import { AuthShell } from '@/components/auth/AuthShell'
import ForgotPasswordForm from '@/components/auth/ForgotPasswordForm'

export const metadata: Metadata = { title: 'Mot de passe oublié' }

export default function ForgotPasswordPage() {
  return (
    <AuthShell title="Mot de passe oublié" subtitle="Entrez votre e-mail pour recevoir un code de réinitialisation.">
      <ForgotPasswordForm />
    </AuthShell>
  )
}

import type { Metadata } from 'next'
import { AuthShell } from '@/components/auth/AuthShell'
import ResetPasswordForm from '@/components/auth/ResetPasswordForm'

export const metadata: Metadata = { title: 'Nouveau mot de passe' }

export default function ResetPasswordPage() {
  return (
    <AuthShell title="Nouveau mot de passe" subtitle="Saisissez votre e-mail, le code reçu et votre nouveau mot de passe.">
      <ResetPasswordForm />
    </AuthShell>
  )
}

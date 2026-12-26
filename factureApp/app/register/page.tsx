import { Suspense } from 'react';
import { AuthShell } from '@/components/auth/AuthShell';
import type { Metadata } from 'next';
import Script from 'next/script';
import RegisterForm from '@/components/auth/RegisterForm';

export const metadata: Metadata = {
  title: 'Créer un compte',
  alternates: { canonical: '/register' },
};

export default function RegisterPage() {
  return (
    <AuthShell wide title="Créez votre compte" subtitle="Quelques informations sur votre commerce et sur vous.">
      <Script src="https://cdn.fedapay.com/checkout.js?v=1.1.7" strategy="afterInteractive" />
      <Suspense fallback={<p className="text-sm text-muted-foreground">Chargement...</p>}>
        <RegisterForm />
      </Suspense>
    </AuthShell>
  );
}

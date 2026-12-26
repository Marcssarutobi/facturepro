import { site } from "@/lib/site"
import type { Metadata } from 'next'
import { CookieConsent } from '@/components/cookie-consent'
import { Toaster } from '@/components/ui/toaster'
import '@fontsource-variable/inter'
import './globals.css'

const siteUrl = site.url

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: 'FacturePro',
  title: {
    default: 'FacturePro - Logiciel de facturation en ligne',
    template: '%s | FacturePro',
  },
  description:
    'Logiciel SaaS pour créer, suivre et télécharger des factures professionnelles et des factures de vente normalisées.',
  keywords: [
    'logiciel de facturation',
    'facture en ligne',
    'facture de vente normalisée',
    'générateur de facture PDF',
    'gestion de factures',
    'FacturePro',
  ],
  authors: [{ name: 'FacturePro' }],
  creator: 'FacturePro',
  publisher: 'FacturePro',
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  icons: {
    icon: [
      {
        url: '/icon-light-32x32.png',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: '/icon-dark-32x32.png',
        media: '(prefers-color-scheme: dark)',
      },
      {
        url: '/icon.svg',
        type: 'image/svg+xml',
      },
    ],
    apple: '/apple-icon.png',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <body className={"font-sans antialiased"} suppressHydrationWarning>
        {children}
        <Toaster />
        <CookieConsent />
      </body>
    </html>
  )
}

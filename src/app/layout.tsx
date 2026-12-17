import type { Metadata, Viewport } from 'next'
import { Instrument_Sans, IBM_Plex_Mono } from 'next/font/google'
import { Toaster } from 'react-hot-toast'
import './globals.css'

/** Primary interface sans-serif typeface. */
const instrumentSans = Instrument_Sans({
  weight: ['400', '500', '600'],
  subsets: ['latin'],
  variable: '--font-sans',
})

/** Monospace typeface for scores, ELO figures, and match metadata. */
const ibmPlexMono = IBM_Plex_Mono({
  weight: ['400', '500'],
  subsets: ['latin'],
  variable: '--font-mono',
})

/** Default application metadata configuration. */
export const metadata: Metadata = {
  title: 'Baby-Ménil',
  description: 'Compteur de matchs de baby-foot, classement ELO et statistiques de Fanny',
  icons: {
    icon: '/favicon.svg',
  },
}

/** Viewport configuration matching the Warm Graphite page surface. */
export const viewport: Viewport = {
  themeColor: '#161513',
}

/**
 * Root layout Props definition.
 */
interface RootLayoutProps {
  children: React.ReactNode
}

/**
 * Renders the top-level HTML shell, font variables, and toast notification provider.
 *
 * @param {RootLayoutProps} props - Component properties containing the child route nodes.
 * @returns {JSX.Element} The rendered root HTML structure.
 */
export default function RootLayout({ children }: RootLayoutProps): JSX.Element {
  return (
    <html lang="fr" className={`${instrumentSans.variable} ${ibmPlexMono.variable}`}>
      <body className="min-h-screen bg-[#161513] text-[#efe9de] font-sans antialiased selection:bg-[#4cc38a]/25 selection:text-[#efe9de]">
        {children}
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: '#1c1a18',
              color: '#efe9de',
              border: '1px solid rgba(239, 233, 222, 0.12)',
              borderRadius: '12px',
              fontFamily: 'var(--font-sans), system-ui, sans-serif',
              fontSize: '14px',
            },
            success: { iconTheme: { primary: '#4cc38a', secondary: '#12110f' } },
            error: { iconTheme: { primary: '#e05a4f', secondary: '#12110f' } },
          }}
        />
      </body>
    </html>
  )
}

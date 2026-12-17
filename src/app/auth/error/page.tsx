import Link from 'next/link'
import { AlertTriangle } from 'lucide-react'

/** Default fallback error code when none is provided in the URL query string. */
const DEFAULT_ERROR_REASON = 'unknown'

/** Default fallback error description when none is provided in the URL query string. */
const DEFAULT_ERROR_MESSAGE = 'Erreur inconnue'

/** Icon size in pixels for the authentication error alert icon. */
const ERROR_ICON_SIZE_PX = 16

/** Icon stroke width for the authentication error alert icon. */
const ERROR_ICON_STROKE = 1.5

/**
 * Props for the AuthErrorPage component.
 */
interface AuthErrorPageProps {
  searchParams?: {
    reason?: string
    message?: string
  }
}

/**
 * Renders the authentication error diagnostic screen in the Warm Graphite tabletop layout.
 *
 * @param {AuthErrorPageProps} props - Route search parameters containing error details.
 * @returns {JSX.Element} The rendered authentication error page.
 */
export default function AuthErrorPage({ searchParams }: AuthErrorPageProps): JSX.Element {
  const errorReason: string = searchParams?.reason ?? DEFAULT_ERROR_REASON
  const errorMessage: string = searchParams?.message ?? DEFAULT_ERROR_MESSAGE

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8">
      <div className="surface-card p-6 sm:p-8 max-w-md w-full space-y-5">
        <div className="inline-flex items-center gap-2 rounded-md px-2.5 py-1 bg-[#e05a4f]/10 text-[#e05a4f] text-xs font-mono border border-[#e05a4f]/25">
          <AlertTriangle size={ERROR_ICON_SIZE_PX} strokeWidth={ERROR_ICON_STROKE} />
          <span>Authentification</span>
        </div>

        <div className="space-y-1">
          <h1 className="text-2xl font-medium tracking-[-0.02em] text-[#efe9de]">
            Erreur de connexion
          </h1>
          <p className="text-sm text-[#aaa398]">
            Une erreur est survenue lors de la validation de votre session
          </p>
        </div>

        <div className="text-left text-xs text-[#aaa398] bg-[#12110f] border border-[#efe9de]/[0.08] rounded-xl p-4 space-y-1.5 font-mono">
          <div className="text-[#e05a4f] font-medium mb-1">Détails techniques</div>
          <div>
            Code : <span className="text-[#efe9de]">{errorReason}</span>
          </div>
          <div>
            Message : <span className="text-[#efe9de]">{errorMessage}</span>
          </div>
        </div>

        <Link href="/auth/login" className="btn-primary w-full h-11">
          Réessayer la connexion
        </Link>
      </div>
    </div>
  )
}

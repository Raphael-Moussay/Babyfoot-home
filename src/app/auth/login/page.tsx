'use client'

import { createClient } from '@/lib/supabase/client'
import { useState } from 'react'
import Link from 'next/link'
import { X } from 'lucide-react'
import { BrandMark } from '@/components/brand/BrandMark'

/** Brand mark size in pixels on the login card. */
const LOGIN_BRAND_MARK_SIZE_PX = 28

/** Standard icon size in pixels for the close button. */
const CLOSE_ICON_SIZE_PX = 16

/** Standard icon stroke width for the close button. */
const CLOSE_ICON_STROKE = 1.5

/**
 * Renders the authentication login screen in the Warm Graphite tabletop layout.
 *
 * @returns {JSX.Element} The rendered login page.
 */
export default function LoginPage(): JSX.Element {
  const [isLoading, setIsLoading] = useState<boolean>(false)
  const supabase = createClient()

  /**
   * Initiates the Google OAuth sign-in flow with Supabase.
   *
   * @returns {Promise<void>}
   */
  async function handleGoogleLogin(): Promise<void> {
    setIsLoading(true)
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    })
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8">
      <div className="surface-card p-6 sm:p-8 w-full max-w-md space-y-6 animate-enter">
        <div className="flex items-center justify-between border-b border-[#efe9de]/[0.08] pb-4">
          <div className="flex items-center gap-3">
            <BrandMark size={LOGIN_BRAND_MARK_SIZE_PX} />
            <div>
              <h1 className="text-lg font-medium text-[#efe9de]">Baby-Ménil</h1>
              <p className="text-xs text-[#8a847a]">Accès joueur et classement ELO</p>
            </div>
          </div>
          <Link
            href="/"
            className="btn-ghost h-8 w-8 px-0"
            aria-label="Retour à l'accueil"
          >
            <X size={CLOSE_ICON_SIZE_PX} strokeWidth={CLOSE_ICON_STROKE} />
          </Link>
        </div>

        <div className="p-4 rounded-xl bg-[#12110f] border border-[#efe9de]/[0.08] space-y-1">
          <div className="text-sm font-medium text-[#efe9de]">Compte joueur</div>
          <p className="text-sm text-[#aaa398] leading-relaxed">
            Connectez-vous pour enregistrer vos matchs 1v1 et 2v2, suivre votre évolution ELO et apparaître au classement
          </p>
        </div>

        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={isLoading}
          className="btn-primary w-full h-11"
        >
          {isLoading ? (
            <div className="w-4 h-4 border-2 border-[#12110f]/30 border-t-[#12110f] rounded-full animate-spin" />
          ) : (
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
          )}
          <span>{isLoading ? 'Connexion' : 'Continuer avec Google'}</span>
        </button>

        <p className="text-xs text-[#8a847a] text-center">
          Seuls les joueurs inscrits peuvent saisir ou contester un match
        </p>
      </div>
    </div>
  )
}

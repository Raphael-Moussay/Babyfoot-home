'use client'

import { Suspense, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

/** Default redirect route after completing onboarding. */
const DEFAULT_NEXT_ROUTE = '/'

/**
 * Inner client component handling player display name onboarding.
 *
 * @returns {JSX.Element} The rendered onboarding form panel.
 */
function OnboardingClient(): JSX.Element {
  const router = useRouter()
  const searchParams = useSearchParams()
  const nextRoute: string = searchParams.get('next') ?? DEFAULT_NEXT_ROUTE
  const supabase = createClient()
  const [displayName, setDisplayName] = useState<string>('')
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false)
  const [validationError, setValidationError] = useState<string>('')

  useEffect(() => {
    let isMounted = true

    /**
     * Loads the current user's existing display name or initializes a fallback from metadata.
     *
     * @returns {Promise<void>}
     */
    async function loadExistingProfile(): Promise<void> {
      const { data: authData } = await supabase.auth.getUser()
      if (!authData.user) {
        router.replace('/auth/login')
        return
      }

      const { data: playerRecord } = await supabase
        .from('players')
        .select('display_name')
        .eq('auth_user_id', authData.user.id)
        .maybeSingle()

      if (isMounted) {
        const fallbackDisplayName: string =
          authData.user.user_metadata?.full_name ??
          authData.user.email?.split('@')[0] ??
          ''
        setDisplayName(playerRecord?.display_name ?? fallbackDisplayName)
      }
    }

    loadExistingProfile()

    return () => {
      isMounted = false
    }
  }, [router, supabase])

  /**
   * Validates and saves the chosen player display name to Supabase.
   *
   * @param {React.FormEvent<HTMLFormElement>} formEvent - Form submission event.
   * @returns {Promise<void>}
   */
  async function handleFormSubmit(
    formEvent: React.FormEvent<HTMLFormElement>
  ): Promise<void> {
    formEvent.preventDefault()
    setValidationError('')

    const trimmedDisplayName: string = displayName.trim()
    if (!trimmedDisplayName) {
      setValidationError('Saisissez un prénom ou pseudo')
      return
    }

    setIsSubmitting(true)
    const { data: authData } = await supabase.auth.getUser()
    if (!authData.user) {
      setIsSubmitting(false)
      router.replace('/auth/login')
      return
    }

    const { error: updateError } = await supabase
      .from('players')
      .update({ display_name: trimmedDisplayName })
      .eq('auth_user_id', authData.user.id)

    if (updateError) {
      setIsSubmitting(false)
      setValidationError('Impossible de mettre à jour le pseudo')
      return
    }

    router.push(nextRoute)
    router.refresh()
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8">
      <div className="surface-card p-6 sm:p-8 w-full max-w-md space-y-6 animate-enter">
        <div className="border-b border-[#efe9de]/[0.08] pb-4">
          <h1 className="text-2xl font-medium tracking-[-0.02em] text-[#efe9de]">
            Profil joueur
          </h1>
          <p className="mt-1 text-sm text-[#aaa398]">
            Identité affichée dans le classement et sur les feuilles de match
          </p>
        </div>

        <form onSubmit={handleFormSubmit} className="space-y-5">
          <div className="space-y-2">
            <label className="block text-sm font-medium text-[#efe9de]">
              Prénom ou pseudo
            </label>
            <input
              type="text"
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              className="field-input text-base"
              placeholder="Votre prénom ou pseudo"
              autoComplete="given-name"
            />
          </div>

          {validationError && (
            <div className="p-3 rounded-lg bg-[#e05a4f]/10 border border-[#e05a4f]/25 text-[#e05a4f] text-sm">
              {validationError}
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="btn-primary w-full h-11"
          >
            {isSubmitting ? 'Enregistrement' : 'Valider et continuer'}
          </button>
        </form>
      </div>
    </div>
  )
}

/**
 * Renders the onboarding page wrapped in a React Suspense boundary.
 *
 * @returns {JSX.Element} The rendered onboarding page.
 */
export default function OnboardingPage(): JSX.Element {
  return (
    <Suspense fallback={null}>
      <OnboardingClient />
    </Suspense>
  )
}

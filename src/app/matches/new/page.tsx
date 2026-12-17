import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { NewMatchForm } from '@/components/match/NewMatchForm'
import { Navbar } from '@/components/layout/Navbar'
import type { Player } from '@/types'

/**
 * Renders the New Match creation page in the Warm Graphite tabletop layout.
 *
 * @returns {Promise<JSX.Element>} The rendered new match page.
 */
export default async function NewMatchPage(): Promise<JSX.Element> {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/auth/login')

  const { data: currentPlayerRecord } = await supabase
    .from('players')
    .select('*')
    .eq('auth_user_id', user.id)
    .single()

  const { data: allPlayersRecords } = await supabase
    .from('players')
    .select('id, display_name, avatar_url, email')
    .order('display_name')

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        <div className="surface-card p-5 sm:p-6">
          <div className="border-b border-[#efe9de]/[0.08] pb-4 mb-6">
            <h1 className="text-2xl sm:text-3xl font-medium tracking-[-0.02em] text-[#efe9de]">
              Nouveau match
            </h1>
            <p className="mt-1 text-sm text-[#aaa398]">
              Enregistrement des manches et calcul ELO automatique
            </p>
          </div>

          <NewMatchForm
            currentPlayer={(currentPlayerRecord as Player | null) ?? null}
            allPlayers={allPlayersRecords ?? []}
          />
        </div>
      </main>
    </div>
  )
}

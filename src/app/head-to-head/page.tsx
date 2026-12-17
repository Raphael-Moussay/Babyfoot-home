import { createClient } from '@/lib/supabase/server'
import { Navbar } from '@/components/layout/Navbar'
import { HeadToHeadClient } from '@/components/match/HeadToHeadClient'

/**
 * Renders the Head-to-Head comparison page in the Warm Graphite tabletop layout.
 *
 * @returns {Promise<JSX.Element>} The rendered Head-to-Head page.
 */
export default async function HeadToHeadPage(): Promise<JSX.Element> {
  const supabase = createClient()

  const { data: playersRecords } = await supabase
    .from('players')
    .select('id, display_name, avatar_url')
    .order('display_name')

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-medium tracking-[-0.02em] text-[#efe9de]">
            Face-à-face
          </h1>
          <p className="mt-1 text-sm text-[#aaa398]">
            Historique des duels directs et statistiques comparées
          </p>
        </div>

        <HeadToHeadClient players={playersRecords ?? []} />
      </main>
    </div>
  )
}

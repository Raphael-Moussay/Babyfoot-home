import { createClient } from '@/lib/supabase/server'
import { Navbar } from '@/components/layout/Navbar'
import { notFound } from 'next/navigation'
import Image from 'next/image'
import { formatDate, eloDeltaColor, eloDeltaLabel } from '@/lib/utils'
import { Flag, Flame, TrendingDown, TrendingUp } from 'lucide-react'
import type { Player, PlayerStats } from '@/types'

/** Default initial ELO rating when no player_stats row exists yet. */
const DEFAULT_INITIAL_ELO = 1000

/** Maximum number of recent ELO history entries fetched for the profile view. */
const RECENT_HISTORY_LIMIT = 10

/** Multiplier for converting ratios to percentages. */
const PERCENTAGE_MULTIPLIER = 100

/** Fallback zero value for uninitialized numerical statistics. */
const DEFAULT_ZERO_STAT = 0

/** Profile header avatar dimension in pixels. */
const PROFILE_AVATAR_SIZE_PX = 72

/** Standard icon size in pixels across profile stat badges. */
const PROFILE_ICON_SIZE_PX = 16

/** Standard icon stroke width across profile stat badges. */
const PROFILE_ICON_STROKE = 1.5

/**
 * Route parameters for the PlayerProfilePage component.
 */
interface PlayerProfilePageProps {
  params: {
    id: string
  }
}

/**
 * ELO history entry joined with basic match metadata.
 */
interface ProfileEloHistoryItem {
  id: string
  created_at: string
  elo_before: number
  elo_after: number
  delta: number
  matches: {
    created_at: string
    team_a_score: number
    team_b_score: number
    match_type: string
  } | null
}

/**
 * Summary stat card item displayed on the player profile.
 */
interface ProfileStatCardItem {
  label: string
  value: number | string
  colorClass: string
}

/**
 * Renders an individual player's profile page with ELO rating, stats, Fanny counters, and history.
 *
 * @param {PlayerProfilePageProps} props - Route parameters containing the player ID.
 * @returns {Promise<JSX.Element>} The rendered player profile page.
 */
export default async function PlayerProfilePage({
  params,
}: PlayerProfilePageProps): Promise<JSX.Element> {
  const supabase = createClient()

  const { data: rawPlayer } = await supabase
    .from('players')
    .select('*')
    .eq('id', params.id)
    .single()
  if (!rawPlayer) notFound()
  const player = rawPlayer as Player

  const { data: rawStats } = await supabase
    .from('player_stats')
    .select('*')
    .eq('player_id', params.id)
    .single()
  const playerStats = (rawStats as PlayerStats | null) ?? null

  const { data: rawRecentHistory } = await supabase
    .from('elo_history')
    .select('*, matches(created_at, team_a_score, team_b_score, match_type)')
    .eq('player_id', params.id)
    .order('created_at', { ascending: false })
    .limit(RECENT_HISTORY_LIMIT)

  const recentHistoryList: ProfileEloHistoryItem[] =
    (rawRecentHistory ?? []) as unknown as ProfileEloHistoryItem[]

  const winRatePercent: number = playerStats?.match_count
    ? Math.round((playerStats.wins / playerStats.match_count) * PERCENTAGE_MULTIPLIER)
    : DEFAULT_ZERO_STAT

  const goalAverage: number =
    (playerStats?.goals_for ?? DEFAULT_ZERO_STAT) -
    (playerStats?.goals_against ?? DEFAULT_ZERO_STAT)

  const currentStreak: number = playerStats?.current_streak ?? DEFAULT_ZERO_STAT
  const fannyGivenCount: number = playerStats?.fanny_given ?? DEFAULT_ZERO_STAT
  const fannyTakenCount: number = playerStats?.fanny_taken ?? DEFAULT_ZERO_STAT

  const summaryStatCards: ProfileStatCardItem[] = [
    {
      label: 'Victoires',
      value: playerStats?.wins ?? DEFAULT_ZERO_STAT,
      colorClass: 'text-[#4cc38a]',
    },
    {
      label: 'Défaites',
      value: playerStats?.losses ?? DEFAULT_ZERO_STAT,
      colorClass: 'text-[#e05a4f]',
    },
    {
      label: 'Taux de victoire',
      value: `${winRatePercent}%`,
      colorClass: 'text-[#efe9de]',
    },
    {
      label: 'Diff. buts',
      value: goalAverage > DEFAULT_ZERO_STAT ? `+${goalAverage}` : goalAverage,
      colorClass:
        goalAverage > DEFAULT_ZERO_STAT
          ? 'text-[#4cc38a]'
          : goalAverage < DEFAULT_ZERO_STAT
            ? 'text-[#e05a4f]'
            : 'text-[#aaa398]',
    },
  ]

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-6 space-y-5">
        {/* Profile Header Panel */}
        <div className="surface-card p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex items-center gap-4 min-w-0">
            {player.avatar_url ? (
              <Image
                src={player.avatar_url}
                alt={player.display_name}
                width={PROFILE_AVATAR_SIZE_PX}
                height={PROFILE_AVATAR_SIZE_PX}
                className="w-16 h-16 sm:w-18 sm:h-18 rounded-xl border border-[#efe9de]/10 shrink-0"
              />
            ) : (
              <div className="w-16 h-16 rounded-xl bg-[#262421] border border-[#efe9de]/10 flex items-center justify-center font-mono text-2xl font-medium text-[#efe9de] shrink-0">
                {player.display_name[0]}
              </div>
            )}

            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2 min-w-0">
                <h1 className="text-2xl sm:text-3xl font-medium tracking-[-0.02em] text-[#efe9de] truncate">
                  {player.display_name}
                </h1>
                {playerStats?.last_3_wins && (
                  <span
                    className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-mono bg-[#4cc38a]/10 text-[#4cc38a] border border-[#4cc38a]/25 shrink-0"
                    title="3 victoires consécutives"
                  >
                    <Flame size={12} strokeWidth={PROFILE_ICON_STROKE} />
                    <span>3 victoires</span>
                  </span>
                )}
              </div>
              <div className="flex items-baseline gap-2">
                <span className="tabular-score font-medium text-3xl text-[#efe9de]">
                  {playerStats?.elo ?? DEFAULT_INITIAL_ELO}
                </span>
                <span className="text-xs font-mono text-[#8a847a]">ELO</span>
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-[#12110f] border border-[#efe9de]/[0.08] px-4 py-3 flex sm:block items-center justify-between w-full sm:w-auto text-left sm:text-right shrink-0">
            <div className="text-xs text-[#8a847a] sm:mb-1">Série actuelle</div>
            {currentStreak > DEFAULT_ZERO_STAT ? (
              <div className="inline-flex items-center gap-1.5 text-[#4cc38a] font-mono text-sm font-medium tabular-score">
                <TrendingUp size={PROFILE_ICON_SIZE_PX} strokeWidth={PROFILE_ICON_STROKE} />
                <span>{currentStreak}V</span>
              </div>
            ) : currentStreak < DEFAULT_ZERO_STAT ? (
              <div className="inline-flex items-center gap-1.5 text-[#e05a4f] font-mono text-sm font-medium tabular-score">
                <TrendingDown size={PROFILE_ICON_SIZE_PX} strokeWidth={PROFILE_ICON_STROKE} />
                <span>{Math.abs(currentStreak)}D</span>
              </div>
            ) : (
              <span className="font-mono text-sm text-[#8a847a]">—</span>
            )}
          </div>
        </div>

        {/* Summary Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {summaryStatCards.map((statCard: ProfileStatCardItem) => (
            <div key={statCard.label} className="surface-card p-4 space-y-2">
              <div className="text-xs text-[#8a847a]">{statCard.label}</div>
              <div className={`tabular-score text-2xl sm:text-3xl font-medium ${statCard.colorClass}`}>
                {statCard.value}
              </div>
            </div>
          ))}
        </div>

        {/* Fanny Statistics Panel */}
        {(fannyGivenCount > DEFAULT_ZERO_STAT || fannyTakenCount > DEFAULT_ZERO_STAT) && (
          <div className="surface-card p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-medium text-[#efe9de]">Bilan des Fanny</h2>
              <span className="text-xs font-mono text-[#8a847a]">10-0</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-4 rounded-xl bg-[#12110f] border border-[#efe9de]/[0.08] flex items-center justify-between">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2 text-sm font-medium text-[#d4a24c]">
                    <Flag size={PROFILE_ICON_SIZE_PX} strokeWidth={PROFILE_ICON_STROKE} />
                    <span>Fanny infligées</span>
                  </div>
                  <div className="text-xs text-[#8a847a]">Victoires 10 à 0</div>
                </div>
                <div className="tabular-score font-medium text-3xl text-[#d4a24c]">
                  {fannyGivenCount}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#12110f] border border-[#efe9de]/[0.08] flex items-center justify-between">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2 text-sm font-medium text-[#e05a4f]">
                    <Flag size={PROFILE_ICON_SIZE_PX} strokeWidth={PROFILE_ICON_STROKE} />
                    <span>Fanny subies</span>
                  </div>
                  <div className="text-xs text-[#8a847a]">Défaites 0 à 10</div>
                </div>
                <div className="tabular-score font-medium text-3xl text-[#e05a4f]">
                  {fannyTakenCount}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Recent ELO History Panel */}
        {recentHistoryList.length > DEFAULT_ZERO_STAT && (
          <div className="surface-card p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-medium text-[#efe9de]">Historique ELO récent</h2>
              <span className="text-xs font-mono text-[#8a847a]">
                {recentHistoryList.length} derniers matchs
              </span>
            </div>

            <div className="space-y-2">
              {recentHistoryList.map((historyEntry: ProfileEloHistoryItem) => (
                <div
                  key={historyEntry.id}
                  className="surface-row px-4 py-3 flex items-center justify-between gap-3"
                >
                  <div className="text-xs font-mono text-[#8a847a] tabular-score">
                    {formatDate(historyEntry.matches?.created_at ?? historyEntry.created_at)}
                  </div>
                  <div className="flex items-center gap-2 sm:gap-3 text-sm tabular-score">
                    <span className="text-[#8a847a]">{historyEntry.elo_before}</span>
                    <span className="text-[#8a847a]">→</span>
                    <span className="font-medium text-[#efe9de]">{historyEntry.elo_after}</span>
                    <span
                      className={`font-medium w-12 text-right ${eloDeltaColor(
                        historyEntry.delta
                      )}`}
                    >
                      {eloDeltaLabel(historyEntry.delta)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  )
}

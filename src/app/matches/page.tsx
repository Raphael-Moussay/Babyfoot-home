import { createClient } from '@/lib/supabase/server'
import { Navbar } from '@/components/layout/Navbar'
import Link from 'next/link'
import { AlertTriangle, ChevronRight, Plus } from 'lucide-react'
import { formatDate } from '@/lib/utils'
import type { MatchStatus, MatchType, TeamSide } from '@/types'

/** Next.js ISR revalidation interval in seconds. */
export const revalidate = 60

/** Maximum number of recent matches fetched for the history list. */
const MAX_MATCHES_FETCH_LIMIT = 50

/** Standard icon size in pixels across match list controls. */
const LIST_ICON_SIZE_PX = 16

/** Standard icon stroke width across match list controls. */
const LIST_ICON_STROKE = 1.5

/**
 * Nested player relation returned by Supabase for a match participant.
 */
interface MatchParticipantRecord {
  role: string
  players: {
    id: string
    display_name: string
    avatar_url: string | null
  } | null
}

/**
 * Nested team relation returned by Supabase for a match.
 */
interface MatchTeamRecord {
  team: TeamSide
  match_players: MatchParticipantRecord[]
}

/**
 * Match row structure returned by the matches history query.
 */
interface MatchHistoryRecord {
  id: string
  created_at: string
  match_type: MatchType
  team_a_score: number
  team_b_score: number
  status: MatchStatus
  match_teams: MatchTeamRecord[]
}

/**
 * Renders the chronological match history page with responsive match rows.
 *
 * @returns {Promise<JSX.Element>} The rendered match history page.
 */
export default async function MatchesPage(): Promise<JSX.Element> {
  const supabase = createClient()

  const { data: matchRecords } = await supabase
    .from('matches')
    .select(`
      id, created_at, match_type, team_a_score, team_b_score, status,
      match_teams (
        team,
        match_players (
          role,
          players ( id, display_name, avatar_url )
        )
      )
    `)
    .order('created_at', { ascending: false })
    .limit(MAX_MATCHES_FETCH_LIMIT)

  const matchesList: MatchHistoryRecord[] = (matchRecords ?? []) as unknown as MatchHistoryRecord[]

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-2xl sm:text-3xl font-medium tracking-[-0.02em] text-[#efe9de] truncate">
              Historique des matchs
            </h1>
            <p className="mt-1 text-sm text-[#aaa398]">
              Journal des rencontres 1v1 et 2v2
            </p>
          </div>
          <Link href="/matches/new" className="btn-primary w-full sm:w-auto shrink-0">
            <Plus size={LIST_ICON_SIZE_PX} strokeWidth={LIST_ICON_STROKE} />
            <span>Nouveau match</span>
          </Link>
        </div>

        {/* Matches List Panel */}
        <div className="surface-card p-4 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-[#aaa398]">Derniers matchs</span>
            <span className="text-xs font-mono text-[#8a847a] tabular-score">
              {matchesList.length} affichés
            </span>
          </div>

          {matchesList.length > 0 ? (
            <div className="space-y-2">
              {matchesList.map((matchItem: MatchHistoryRecord) => {
                const teamARecord: MatchTeamRecord | undefined = matchItem.match_teams?.find(
                  (teamEntry: MatchTeamRecord) => teamEntry.team === 'A'
                )
                const teamBRecord: MatchTeamRecord | undefined = matchItem.match_teams?.find(
                  (teamEntry: MatchTeamRecord) => teamEntry.team === 'B'
                )
                const teamAPlayerNames: string[] =
                  teamARecord?.match_players
                    ?.map((participant: MatchParticipantRecord) => participant.players?.display_name)
                    .filter((name): name is string => Boolean(name)) ?? []
                const teamBPlayerNames: string[] =
                  teamBRecord?.match_players
                    ?.map((participant: MatchParticipantRecord) => participant.players?.display_name)
                    .filter((name): name is string => Boolean(name)) ?? []
                const didTeamAWin: boolean = matchItem.team_a_score > matchItem.team_b_score

                return (
                  <Link
                    key={matchItem.id}
                    href={`/matches/${matchItem.id}`}
                    className="surface-row p-3 sm:p-4 flex items-center justify-between gap-3 hover:border-[#efe9de]/[0.16] hover:bg-[#262421] transition-colors duration-150 ease-craft group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4cc38a]/70"
                  >
                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="meta-badge">{matchItem.match_type}</span>
                        <span className="text-xs font-mono text-[#8a847a] tabular-score">
                          {formatDate(matchItem.created_at)}
                        </span>
                        {matchItem.status === 'disputed' && (
                          <span className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-mono bg-[#e05a4f]/10 text-[#e05a4f] border border-[#e05a4f]/25">
                            <AlertTriangle size={12} strokeWidth={LIST_ICON_STROKE} />
                            <span>Litige</span>
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-[1fr,auto,1fr] items-center gap-3">
                        <span
                          className={`text-sm sm:text-base font-medium truncate text-right min-w-0 ${
                            didTeamAWin ? 'text-[#efe9de]' : 'text-[#8a847a]'
                          }`}
                        >
                          {teamAPlayerNames.join(' & ')}
                        </span>

                        <div className="rounded-lg bg-[#12110f] border border-[#efe9de]/[0.08] px-3 py-1 flex items-center gap-2 shrink-0 tabular-score text-base sm:text-lg font-medium">
                          <span className={didTeamAWin ? 'text-[#4cc38a]' : 'text-[#8a847a]'}>
                            {matchItem.team_a_score}
                          </span>
                          <span className="text-[#8a847a]">:</span>
                          <span className={!didTeamAWin ? 'text-[#e05a4f]' : 'text-[#8a847a]'}>
                            {matchItem.team_b_score}
                          </span>
                        </div>

                        <span
                          className={`text-sm sm:text-base font-medium truncate text-left min-w-0 ${
                            !didTeamAWin ? 'text-[#efe9de]' : 'text-[#8a847a]'
                          }`}
                        >
                          {teamBPlayerNames.join(' & ')}
                        </span>
                      </div>
                    </div>

                    <ChevronRight
                      size={LIST_ICON_SIZE_PX}
                      strokeWidth={LIST_ICON_STROKE}
                      className="text-[#8a847a] group-hover:text-[#efe9de] transition-colors duration-150 ease-craft shrink-0"
                    />
                  </Link>
                )
              })}
            </div>
          ) : (
            <div className="text-center py-12 space-y-4">
              <p className="text-sm text-[#8a847a]">
                Aucun match enregistré pour le moment
              </p>
              <Link href="/matches/new" className="btn-primary">
                <Plus size={LIST_ICON_SIZE_PX} strokeWidth={LIST_ICON_STROKE} />
                <span>Enregistrer un match</span>
              </Link>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}

import { createClient } from '@/lib/supabase/server'
import { Navbar } from '@/components/layout/Navbar'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { AlertTriangle, ArrowLeft, Flag, Shield, Swords } from 'lucide-react'
import { formatDate, eloDeltaColor, eloDeltaLabel } from '@/lib/utils'
import { DisputeButton } from '@/components/match/DisputeButton'
import { ScoreBeads } from '@/components/match/ScoreBeads'
import type { MatchStatus, MatchType, PlayerRole, TeamSide } from '@/types'

/** Minimum count of Fanny sets to display the Fanny highlight banner. */
const MIN_FANNY_BANNER_COUNT = 1

/** Threshold for singular vs plural French Fanny label. */
const SINGULAR_COUNT = 1

/** One-based offset for rendering human-readable set numbers. */
const ONE_BASED_SET_OFFSET = 1

/** Standard icon size in pixels across match detail panels. */
const DETAIL_ICON_SIZE_PX = 16

/** Small role icon size in pixels inside player tags. */
const ROLE_ICON_SIZE_PX = 13

/** Standard icon stroke width across match detail panels. */
const DETAIL_ICON_STROKE = 1.5

/**
 * Route parameters for the MatchDetailPage component.
 */
interface MatchDetailPageProps {
  params: {
    id: string
  }
}

/**
 * Participant record nested inside a match team.
 */
interface DetailedMatchPlayer {
  role: PlayerRole
  players: {
    id: string
    display_name: string
    avatar_url: string | null
  }
}

/**
 * Team record nested inside a detailed match.
 */
interface DetailedMatchTeam {
  id: string
  team: TeamSide
  match_players: DetailedMatchPlayer[]
}

/**
 * Individual set score record in a match.
 */
interface DetailedMatchSet {
  id: string
  set_index: number
  team_a_goals: number
  team_b_goals: number
  winner_team: TeamSide
  is_fanny: boolean
}

/**
 * Detailed match record returned from Supabase.
 */
interface DetailedMatchRecord {
  id: string
  created_at: string
  created_by: string
  match_type: MatchType
  team_a_score: number
  team_b_score: number
  status: MatchStatus
  created_by_player: {
    id: string
    display_name: string
  } | null
  match_teams: DetailedMatchTeam[]
  match_sets: DetailedMatchSet[]
}

/**
 * ELO history entry with joined player display name.
 */
interface MatchEloHistoryRecord {
  id: string
  player_id: string
  elo_before: number
  elo_after: number
  delta: number
  players: {
    display_name: string
  } | null
}

/**
 * Renders the list of players for a given team with role line icons.
 *
 * @param {DetailedMatchTeam | undefined} teamRecord - The team record to render.
 * @returns {JSX.Element | null} Rendered list of team players.
 */
function renderTeamPlayersList(teamRecord: DetailedMatchTeam | undefined): JSX.Element | null {
  if (!teamRecord?.match_players) return null
  return (
    <div className="space-y-2">
      {teamRecord.match_players.map((participant: DetailedMatchPlayer) => (
        <div key={participant.players.id} className="flex items-center justify-center gap-2 min-w-0">
          <Link
            href={`/profile/${participant.players.id}`}
            className="text-base sm:text-lg font-medium text-[#efe9de] hover:text-[#4cc38a] transition-colors duration-150 ease-craft truncate"
          >
            {participant.players.display_name}
          </Link>
          {participant.role !== 'solo' && (
            <span
              className="inline-flex items-center justify-center rounded-md p-1 bg-[#262421] border border-[#efe9de]/[0.08] text-[#aaa398] shrink-0"
              title={participant.role === 'attacker' ? 'Attaquant' : 'Défenseur'}
              aria-label={participant.role === 'attacker' ? 'Attaquant' : 'Défenseur'}
            >
              {participant.role === 'attacker' ? (
                <Swords size={ROLE_ICON_SIZE_PX} strokeWidth={DETAIL_ICON_STROKE} />
              ) : (
                <Shield size={ROLE_ICON_SIZE_PX} strokeWidth={DETAIL_ICON_STROKE} />
              )}
            </span>
          )}
        </div>
      ))}
    </div>
  )
}

/**
 * Renders the detailed scoreboard, set breakdown with bead rails, and ELO variations for a match.
 *
 * @param {MatchDetailPageProps} props - Route parameters containing the match ID.
 * @returns {Promise<JSX.Element>} The rendered match detail page.
 */
export default async function MatchDetailPage({
  params,
}: MatchDetailPageProps): Promise<JSX.Element> {
  const supabase = createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  const { data: currentPlayer } = user
    ? await supabase.from('players').select('id').eq('auth_user_id', user.id).single()
    : { data: null }

  const { data: rawMatch } = await supabase
    .from('matches')
    .select(`
      *,
      created_by_player:players!matches_created_by_fkey(id, display_name),
      match_teams (
        id, team,
        match_players (
          role,
          players ( id, display_name, avatar_url )
        )
      ),
      match_sets ( id, set_index, team_a_goals, team_b_goals, winner_team, is_fanny )
    `)
    .eq('id', params.id)
    .single()

  if (!rawMatch) notFound()

  const matchRecord = rawMatch as unknown as DetailedMatchRecord
  const canEditMatch: boolean = currentPlayer?.id === matchRecord.created_by

  const { data: rawEloHistory } = await supabase
    .from('elo_history')
    .select('*, players(display_name)')
    .eq('match_id', params.id)

  const eloHistoryList: MatchEloHistoryRecord[] =
    (rawEloHistory ?? []) as unknown as MatchEloHistoryRecord[]

  const teamARecord: DetailedMatchTeam | undefined = matchRecord.match_teams?.find(
    (teamEntry: DetailedMatchTeam) => teamEntry.team === 'A'
  )
  const teamBRecord: DetailedMatchTeam | undefined = matchRecord.match_teams?.find(
    (teamEntry: DetailedMatchTeam) => teamEntry.team === 'B'
  )
  const sortedSets: DetailedMatchSet[] = [...(matchRecord.match_sets ?? [])].sort(
    (setA: DetailedMatchSet, setB: DetailedMatchSet) => setA.set_index - setB.set_index
  )
  const didTeamAWin: boolean = matchRecord.team_a_score > matchRecord.team_b_score
  const totalFannySets: number = sortedSets.filter((matchSet: DetailedMatchSet) => matchSet.is_fanny).length

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-6 space-y-5">
        {/* Top Action Bar */}
        <div className="flex items-center justify-between gap-2">
          <Link href="/matches" className="btn-ghost">
            <ArrowLeft size={DETAIL_ICON_SIZE_PX} strokeWidth={DETAIL_ICON_STROKE} />
            <span>Retour</span>
          </Link>
          {canEditMatch && (
            <Link href={`/matches/${matchRecord.id}/edit`} className="btn-secondary h-8 px-3 text-xs sm:text-sm">
              Modifier
            </Link>
          )}
        </div>

        {/* Main Scoreboard Panel */}
        <div className="surface-card p-5 sm:p-6 text-center space-y-6">
          <div className="flex items-center gap-2 justify-center flex-wrap">
            <span className="meta-badge">Format {matchRecord.match_type}</span>
            <span className="text-xs font-mono text-[#8a847a] tabular-score">
              {formatDate(matchRecord.created_at)}
            </span>
            {matchRecord.status === 'disputed' && (
              <span className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-mono bg-[#e05a4f]/10 text-[#e05a4f] border border-[#e05a4f]/25">
                <AlertTriangle size={12} strokeWidth={DETAIL_ICON_STROKE} />
                <span>Litige en cours</span>
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
            <div
              className={`rounded-xl p-4 border ${
                didTeamAWin
                  ? 'bg-[#262421] border-[#4cc38a]/40'
                  : 'bg-[#12110f] border-[#efe9de]/[0.08] opacity-80'
              }`}
            >
              <div className="flex items-center justify-center gap-2 text-xs text-[#8a847a] mb-2">
                <span className="w-2 h-2 rounded-full bg-[#4cc38a]" />
                <span>{didTeamAWin ? 'Équipe A · Vainqueur' : 'Équipe A'}</span>
              </div>
              {renderTeamPlayersList(teamARecord)}
            </div>

            <div className="py-1">
              <div className="inline-flex items-center gap-3 px-5 py-3 rounded-xl bg-[#12110f] border border-[#efe9de]/[0.08] tabular-score text-4xl font-medium">
                <span className={didTeamAWin ? 'text-[#4cc38a]' : 'text-[#8a847a]'}>
                  {matchRecord.team_a_score}
                </span>
                <span className="text-[#8a847a] text-2xl">:</span>
                <span className={!didTeamAWin ? 'text-[#e05a4f]' : 'text-[#8a847a]'}>
                  {matchRecord.team_b_score}
                </span>
              </div>
            </div>

            <div
              className={`rounded-xl p-4 border ${
                !didTeamAWin
                  ? 'bg-[#262421] border-[#e05a4f]/40'
                  : 'bg-[#12110f] border-[#efe9de]/[0.08] opacity-80'
              }`}
            >
              <div className="flex items-center justify-center gap-2 text-xs text-[#8a847a] mb-2">
                <span className="w-2 h-2 rounded-full bg-[#e05a4f]" />
                <span>{!didTeamAWin ? 'Équipe B · Vainqueur' : 'Équipe B'}</span>
              </div>
              {renderTeamPlayersList(teamBRecord)}
            </div>
          </div>

          {totalFannySets >= MIN_FANNY_BANNER_COUNT && (
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#d4a24c]/10 border border-[#d4a24c]/25 text-[#d4a24c] text-xs font-mono">
              <Flag size={14} strokeWidth={DETAIL_ICON_STROKE} />
              <span>
                {totalFannySets}{' '}
                {totalFannySets === SINGULAR_COUNT ? 'Fanny infligée' : 'Fanny infligées'} durant ce match
              </span>
            </div>
          )}
        </div>

        {/* Sets Breakdown Panel */}
        <div className="surface-card p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium text-[#efe9de]">Détail des manches</h2>
            <span className="text-xs font-mono text-[#8a847a]">
              {sortedSets.length} {sortedSets.length <= SINGULAR_COUNT ? 'manche' : 'manches'}
            </span>
          </div>

          <div className="space-y-2">
            {sortedSets.map((matchSet: DetailedMatchSet, setIndex: number) => (
              <div
                key={matchSet.id}
                className="surface-row px-4 py-3 flex items-center justify-between gap-3"
              >
                <span className="text-xs font-mono text-[#8a847a] w-20 shrink-0">
                  Manche {setIndex + ONE_BASED_SET_OFFSET}
                </span>

                <div className="hidden sm:flex items-center">
                  <ScoreBeads
                    teamAGoals={matchSet.team_a_goals}
                    teamBGoals={matchSet.team_b_goals}
                  />
                </div>

                <div className="flex items-center gap-2 tabular-score text-lg font-medium">
                  <span
                    className={
                      matchSet.winner_team === 'A' ? 'text-[#4cc38a]' : 'text-[#8a847a]'
                    }
                  >
                    {matchSet.team_a_goals}
                  </span>
                  <span className="text-[#8a847a]">-</span>
                  <span
                    className={
                      matchSet.winner_team === 'B' ? 'text-[#e05a4f]' : 'text-[#8a847a]'
                    }
                  >
                    {matchSet.team_b_goals}
                  </span>
                </div>

                <div className="w-20 text-right shrink-0">
                  {matchSet.is_fanny ? (
                    <span className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-mono bg-[#d4a24c]/10 text-[#d4a24c] border border-[#d4a24c]/25">
                      <Flag size={11} strokeWidth={DETAIL_ICON_STROKE} />
                      <span>Fanny</span>
                    </span>
                  ) : (
                    <span className="text-xs font-mono text-[#8a847a]">
                      Équipe {matchSet.winner_team}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ELO Variations Panel */}
        {eloHistoryList.length > 0 && (
          <div className="surface-card p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-medium text-[#efe9de]">Variation ELO</h2>
              <span className="text-xs font-mono text-[#8a847a]">Points classés</span>
            </div>

            <div className="space-y-2">
              {eloHistoryList.map((historyItem: MatchEloHistoryRecord) => (
                <div
                  key={historyItem.id}
                  className="surface-row px-4 py-3 flex items-center justify-between gap-3"
                >
                  <Link
                    href={`/profile/${historyItem.player_id}`}
                    className="text-sm sm:text-base font-medium text-[#efe9de] hover:text-[#4cc38a] transition-colors duration-150 ease-craft truncate min-w-0"
                  >
                    {historyItem.players?.display_name}
                  </Link>
                  <div className="flex items-center gap-2 sm:gap-3 text-sm tabular-score shrink-0">
                    <span className="text-[#8a847a]">{historyItem.elo_before}</span>
                    <span className="text-[#8a847a]">→</span>
                    <span className="font-medium text-[#efe9de]">{historyItem.elo_after}</span>
                    <span
                      className={`font-medium w-12 text-right ${eloDeltaColor(historyItem.delta)}`}
                    >
                      {eloDeltaLabel(historyItem.delta)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Footer Metadata & Dispute Trigger */}
        <div className="surface-card px-4 py-3 sm:px-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-[#8a847a]">
          <span>
            Enregistré par{' '}
            <span className="font-medium text-[#efe9de]">
              {matchRecord.created_by_player?.display_name ?? 'Joueur'}
            </span>
          </span>
          <div className="flex items-center gap-3">
            <DisputeButton matchId={matchRecord.id} />
          </div>
        </div>
      </main>
    </div>
  )
}

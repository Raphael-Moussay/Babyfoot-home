import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import {
  ArrowRight,
  BarChart2,
  LogIn,
  Plus,
  Swords,
  Trophy,
} from 'lucide-react'
import { BrandMark } from '@/components/brand/BrandMark'
import { ScoreBeads } from '@/components/match/ScoreBeads'
import { formatDate } from '@/lib/utils'
import type { LeaderboardEntry, MatchType, TeamSide } from '@/types'

/** Fallback count when no database records are available. */
const DEFAULT_EMPTY_COUNT = 0

/** Standard ELO K-factor displayed in the league summary bar. */
const DISPLAY_ELO_K_FACTOR = 'K=32'

/** Standard Fanny score threshold displayed in the league summary bar. */
const DISPLAY_FANNY_SCORE = '10-0'

/** Maximum number of top players displayed in the home preview card. */
const HOME_TOP_PLAYERS_LIMIT = 3

/** Rank index corresponding to first place in the top-3 preview. */
const FIRST_RANK_INDEX = 0

/** Standard icon size in pixels for navigation and action buttons. */
const STANDARD_ICON_SIZE_PX = 16

/** Standard icon stroke width across the home page. */
const STANDARD_ICON_STROKE = 1.5

/** Brand mark size in pixels inside the home header. */
const HOME_BRAND_MARK_SIZE_PX = 24

/** One-based index offset for rank numbers. */
const RANK_ONE_BASED_OFFSET = 1

/**
 * Participant record nested inside a home preview match team.
 */
interface HomeMatchParticipant {
  players: {
    display_name: string
  } | null
}

/**
 * Team record nested inside the latest match preview.
 */
interface HomeMatchTeam {
  team: TeamSide
  match_players: HomeMatchParticipant[]
}

/**
 * Set record nested inside the latest match preview.
 */
interface HomeMatchSet {
  set_index: number
  team_a_goals: number
  team_b_goals: number
}

/**
 * Latest match summary shape fetched for the home scoreboard preview.
 */
interface LatestMatchSummary {
  id: string
  created_at: string
  match_type: MatchType
  team_a_score: number
  team_b_score: number
  match_teams: HomeMatchTeam[]
  match_sets: HomeMatchSet[]
}

/**
 * Compact leaderboard row subset displayed in the home preview card.
 */
type HomeTopPlayer = Pick<LeaderboardEntry, 'id' | 'display_name' | 'elo' | 'wins' | 'losses'>

/**
 * Renders the main Baby-Ménil landing page with an asymmetric tabletop scoreboard hero and modules.
 *
 * @returns {Promise<JSX.Element>} The rendered home page.
 */
export default async function HomePage(): Promise<JSX.Element> {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const [
    { count: totalMatchCount },
    { count: totalPlayerCount },
    { data: topPlayersData },
    { data: latestMatchData },
  ] = await Promise.all([
    supabase.from('matches').select('*', { count: 'exact', head: true }),
    supabase.from('players').select('*', { count: 'exact', head: true }),
    supabase
      .from('leaderboard')
      .select('id, display_name, elo, wins, losses')
      .order('elo', { ascending: false })
      .limit(HOME_TOP_PLAYERS_LIMIT),
    supabase
      .from('matches')
      .select(
        `
        id, created_at, match_type, team_a_score, team_b_score,
        match_teams (
          team,
          match_players (
            players ( display_name )
          )
        ),
        match_sets ( set_index, team_a_goals, team_b_goals )
      `
      )
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
  ])

  const topPlayers: HomeTopPlayer[] = (topPlayersData ?? []) as HomeTopPlayer[]
  const latestMatch = (latestMatchData as unknown as LatestMatchSummary | null) ?? null

  const latestTeamANames: string[] =
    latestMatch?.match_teams
      ?.find((teamEntry: HomeMatchTeam) => teamEntry.team === 'A')
      ?.match_players?.map((participant: HomeMatchParticipant) => participant.players?.display_name)
      .filter((name): name is string => Boolean(name)) ?? []

  const latestTeamBNames: string[] =
    latestMatch?.match_teams
      ?.find((teamEntry: HomeMatchTeam) => teamEntry.team === 'B')
      ?.match_players?.map((participant: HomeMatchParticipant) => participant.players?.display_name)
      .filter((name): name is string => Boolean(name)) ?? []

  const sortedLatestSets: HomeMatchSet[] = [...(latestMatch?.match_sets ?? [])].sort(
    (setA: HomeMatchSet, setB: HomeMatchSet) => setA.set_index - setB.set_index
  )
  const didLatestTeamAWin: boolean = latestMatch
    ? latestMatch.team_a_score > latestMatch.team_b_score
    : false

  return (
    <div className="min-h-screen bg-[#161513]">
      {/* Quiet Top Bar */}
      <header className="border-b border-[#efe9de]/[0.08] bg-[#161513]">
        <nav
          aria-label="Navigation d'accueil"
          className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4"
        >
          <div className="inline-flex items-center gap-2 min-w-0">
            <BrandMark size={HOME_BRAND_MARK_SIZE_PX} />
            <span className="text-base sm:text-lg font-medium text-[#efe9de] truncate">
              Baby-Ménil
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link href="/leaderboard" className="btn-ghost">
              Classement
            </Link>
            <Link href="/matches" className="btn-ghost hidden sm:inline-flex">
              Matchs
            </Link>
            {user ? (
              <Link href="/profile" className="btn-secondary h-8 px-3 text-xs sm:text-sm">
                Mon profil
              </Link>
            ) : (
              <Link href="/auth/login" className="btn-primary h-8 px-3 text-xs sm:text-sm">
                Connexion
              </Link>
            )}
          </div>
        </nav>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-12">
        {/* Asymmetric Hero Section */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center animate-enter">
          <div className="lg:col-span-6 space-y-6">
            <div className="space-y-4">
              <h1 className="text-3xl sm:text-5xl font-medium tracking-[-0.025em] leading-[1.08] text-[#efe9de]">
                Les scores de baby-foot à Ménil, manche par manche
              </h1>
              <p className="text-base text-[#aaa398] max-w-lg leading-relaxed">
                Enregistrez vos parties 1v1 et 2v2, suivez le classement ELO en direct et gardez le compte des Fanny
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {user ? (
                <>
                  <Link href="/matches/new" className="btn-primary h-11 px-5">
                    <Plus size={STANDARD_ICON_SIZE_PX} strokeWidth={STANDARD_ICON_STROKE} />
                    <span>Nouveau match</span>
                  </Link>
                  <Link href="/leaderboard" className="btn-secondary h-11 px-5">
                    <Trophy size={STANDARD_ICON_SIZE_PX} strokeWidth={STANDARD_ICON_STROKE} />
                    <span>Voir le classement</span>
                  </Link>
                </>
              ) : (
                <>
                  <Link href="/leaderboard" className="btn-primary h-11 px-5">
                    <Trophy size={STANDARD_ICON_SIZE_PX} strokeWidth={STANDARD_ICON_STROKE} />
                    <span>Voir le classement</span>
                  </Link>
                  <Link href="/auth/login" className="btn-secondary h-11 px-5">
                    <LogIn size={STANDARD_ICON_SIZE_PX} strokeWidth={STANDARD_ICON_STROKE} />
                    <span>Se connecter</span>
                  </Link>
                </>
              )}
            </div>

            {/* Quiet League Counters */}
            <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-[#efe9de]/[0.08]">
              <div>
                <dt className="text-xs text-[#8a847a]">Matchs joués</dt>
                <dd className="mt-1 text-xl font-medium tabular-score text-[#efe9de]">
                  {totalMatchCount ?? DEFAULT_EMPTY_COUNT}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#8a847a]">Joueurs inscrits</dt>
                <dd className="mt-1 text-xl font-medium tabular-score text-[#efe9de]">
                  {totalPlayerCount ?? DEFAULT_EMPTY_COUNT}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#8a847a]">Système ELO</dt>
                <dd className="mt-1 text-xl font-medium tabular-score text-[#4cc38a]">
                  {DISPLAY_ELO_K_FACTOR}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#8a847a]">Règle Fanny</dt>
                <dd className="mt-1 text-xl font-medium tabular-score text-[#d4a24c]">
                  {DISPLAY_FANNY_SCORE}
                </dd>
              </div>
            </dl>
          </div>

          {/* Live Tabletop Preview Card */}
          <div className="lg:col-span-6">
            <div className="surface-card p-5 space-y-5">
              {/* Latest Match with Bead Rail */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-[#8a847a]">Dernier match enregistré</span>
                  {latestMatch && (
                    <Link
                      href={`/matches/${latestMatch.id}`}
                      className="inline-flex items-center gap-1 text-xs font-mono text-[#aaa398] hover:text-[#efe9de] transition-colors duration-150 ease-craft"
                    >
                      <span>{latestMatch.match_type}</span>
                      <ArrowRight size={14} strokeWidth={STANDARD_ICON_STROKE} />
                    </Link>
                  )}
                </div>

                {latestMatch ? (
                  <Link
                    href={`/matches/${latestMatch.id}`}
                    className="block rounded-xl bg-[#12110f] border border-[#efe9de]/[0.08] p-4 space-y-3 hover:border-[#efe9de]/[0.16] transition-colors duration-150 ease-craft"
                  >
                    <div className="grid grid-cols-[1fr,auto,1fr] items-center gap-3">
                      <span
                        className={`text-sm font-medium truncate text-right ${
                          didLatestTeamAWin ? 'text-[#efe9de]' : 'text-[#8a847a]'
                        }`}
                      >
                        {latestTeamANames.join(' & ')}
                      </span>
                      <div className="rounded-lg bg-[#1c1a18] border border-[#efe9de]/[0.08] px-3 py-1 tabular-score text-lg font-medium flex items-center gap-2 shrink-0">
                        <span className={didLatestTeamAWin ? 'text-[#4cc38a]' : 'text-[#8a847a]'}>
                          {latestMatch.team_a_score}
                        </span>
                        <span className="text-[#8a847a]">:</span>
                        <span className={!didLatestTeamAWin ? 'text-[#e05a4f]' : 'text-[#8a847a]'}>
                          {latestMatch.team_b_score}
                        </span>
                      </div>
                      <span
                        className={`text-sm font-medium truncate text-left ${
                          !didLatestTeamAWin ? 'text-[#efe9de]' : 'text-[#8a847a]'
                        }`}
                      >
                        {latestTeamBNames.join(' & ')}
                      </span>
                    </div>

                    {sortedLatestSets.length > DEFAULT_EMPTY_COUNT && (
                      <div className="pt-2 border-t border-[#efe9de]/[0.06] space-y-2">
                        {sortedLatestSets.map((matchSet: HomeMatchSet) => (
                          <div
                            key={matchSet.set_index}
                            className="flex items-center justify-between gap-2"
                          >
                            <span className="text-xs font-mono text-[#8a847a] w-16 shrink-0">
                              Manche {matchSet.set_index + RANK_ONE_BASED_OFFSET}
                            </span>
                            <ScoreBeads
                              teamAGoals={matchSet.team_a_goals}
                              teamBGoals={matchSet.team_b_goals}
                              compact
                            />
                            <span className="text-xs font-mono tabular-score text-[#aaa398] w-10 text-right shrink-0">
                              {matchSet.team_a_goals}-{matchSet.team_b_goals}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="text-xs font-mono text-[#8a847a]">
                      {formatDate(latestMatch.created_at)}
                    </div>
                  </Link>
                ) : (
                  <div className="rounded-xl bg-[#12110f] border border-[#efe9de]/[0.08] p-4 text-sm text-[#8a847a]">
                    Aucun match enregistré pour le moment
                  </div>
                )}
              </div>

              {/* Top 3 Standings Snapshot */}
              <div className="pt-4 border-t border-[#efe9de]/[0.08] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[#8a847a]">Top 3 ELO</span>
                  <Link
                    href="/leaderboard"
                    className="text-xs text-[#aaa398] hover:text-[#efe9de] transition-colors duration-150 ease-craft"
                  >
                    Classement complet
                  </Link>
                </div>

                {topPlayers.length > DEFAULT_EMPTY_COUNT ? (
                  <div className="divide-y divide-[#efe9de]/[0.06]">
                    {topPlayers.map((playerItem: HomeTopPlayer, index: number) => (
                      <Link
                        key={playerItem.id}
                        href={`/profile/${playerItem.id}`}
                        className="py-2 flex items-center justify-between gap-3 hover:text-[#4cc38a] transition-colors duration-150 ease-craft"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`text-xs font-mono w-5 shrink-0 ${
                              index === FIRST_RANK_INDEX ? 'text-[#d4a24c]' : 'text-[#8a847a]'
                            }`}
                          >
                            #{index + RANK_ONE_BASED_OFFSET}
                          </span>
                          <span className="text-sm font-medium text-[#efe9de] truncate">
                            {playerItem.display_name}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 shrink-0 font-mono tabular-score">
                          <span className="text-xs text-[#8a847a]">
                            {playerItem.wins}V {playerItem.losses}D
                          </span>
                          <span
                            className={`text-sm font-medium w-12 text-right ${
                              index === FIRST_RANK_INDEX ? 'text-[#d4a24c]' : 'text-[#efe9de]'
                            }`}
                          >
                            {playerItem.elo}
                          </span>
                        </div>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-[#8a847a] py-2">
                    Aucun joueur classé pour le moment
                  </p>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Feature Navigation Modules */}
        <section className="space-y-4">
          <h2 className="text-sm font-medium text-[#aaa398]">Explorer la ligue</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Link
              href="/leaderboard"
              className="surface-card p-5 space-y-2 hover:border-[#efe9de]/[0.16] transition-colors duration-150 ease-craft group"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-base font-medium text-[#efe9de]">
                  <Trophy
                    size={STANDARD_ICON_SIZE_PX}
                    strokeWidth={STANDARD_ICON_STROKE}
                    className="text-[#aaa398] shrink-0"
                  />
                  <span>Classement ELO</span>
                </div>
                <ArrowRight
                  size={STANDARD_ICON_SIZE_PX}
                  strokeWidth={STANDARD_ICON_STROKE}
                  className="text-[#8a847a] group-hover:text-[#efe9de] transition-colors duration-150 ease-craft"
                />
              </div>
              <p className="text-sm text-[#aaa398] leading-relaxed">
                Podium, séries de victoires, différence de buts et bilan des Fanny
              </p>
            </Link>

            <Link
              href="/matches"
              className="surface-card p-5 space-y-2 hover:border-[#efe9de]/[0.16] transition-colors duration-150 ease-craft group"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-base font-medium text-[#efe9de]">
                  <BarChart2
                    size={STANDARD_ICON_SIZE_PX}
                    strokeWidth={STANDARD_ICON_STROKE}
                    className="text-[#aaa398] shrink-0"
                  />
                  <span>Historique</span>
                </div>
                <ArrowRight
                  size={STANDARD_ICON_SIZE_PX}
                  strokeWidth={STANDARD_ICON_STROKE}
                  className="text-[#8a847a] group-hover:text-[#efe9de] transition-colors duration-150 ease-craft"
                />
              </div>
              <p className="text-sm text-[#aaa398] leading-relaxed">
                Journal des rencontres 1v1 et 2v2 avec détail manche par manche
              </p>
            </Link>

            <Link
              href="/head-to-head"
              className="surface-card p-5 space-y-2 hover:border-[#efe9de]/[0.16] transition-colors duration-150 ease-craft group"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-base font-medium text-[#efe9de]">
                  <Swords
                    size={STANDARD_ICON_SIZE_PX}
                    strokeWidth={STANDARD_ICON_STROKE}
                    className="text-[#aaa398] shrink-0"
                  />
                  <span>Face-à-face</span>
                </div>
                <ArrowRight
                  size={STANDARD_ICON_SIZE_PX}
                  strokeWidth={STANDARD_ICON_STROKE}
                  className="text-[#8a847a] group-hover:text-[#efe9de] transition-colors duration-150 ease-craft"
                />
              </div>
              <p className="text-sm text-[#aaa398] leading-relaxed">
                Confrontations directes, ratios de victoires et Fanny infligées
              </p>
            </Link>
          </div>
        </section>
      </main>
    </div>
  )
}

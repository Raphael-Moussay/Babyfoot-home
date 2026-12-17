import { createClient } from '@/lib/supabase/server'
import { Flame, TrendingDown, TrendingUp, Trophy } from 'lucide-react'
import Link from 'next/link'
import Image from 'next/image'
import type { LeaderboardEntry } from '@/types'
import { Navbar } from '@/components/layout/Navbar'

/** Next.js ISR revalidation interval in seconds. */
export const revalidate = 60

/** Minimum number of players required to display the top-3 podium. */
const MIN_PODIUM_PLAYERS = 3

/** Index of the first-place player in the sorted leaderboard array. */
const FIRST_PLACE_INDEX = 0

/** Index of the second-place player in the sorted leaderboard array. */
const SECOND_PLACE_INDEX = 1

/** Index of the third-place player in the sorted leaderboard array. */
const THIRD_PLACE_INDEX = 2

/** One-based offset for rendering rank numbers. */
const ONE_BASED_RANK_OFFSET = 1

/** Threshold for singular French player label. */
const SINGULAR_PLAYER_COUNT = 1

/** Avatar size in pixels for podium cards. */
const PODIUM_AVATAR_SIZE_PX = 40

/** Avatar size in pixels for leaderboard table rows. */
const TABLE_AVATAR_SIZE_PX = 28

/** Standard icon size in pixels for header and indicators. */
const STANDARD_ICON_SIZE_PX = 16

/** Small icon size in pixels for streak and trend indicators. */
const COMPACT_ICON_SIZE_PX = 14

/** Standard icon stroke width across the leaderboard page. */
const STANDARD_ICON_STROKE = 1.5

/** Neutral threshold for goal average and streak comparisons. */
const ZERO_THRESHOLD = 0

/**
 * Configuration for each podium slot (2nd, 1st, 3rd).
 */
interface PodiumSlotConfig {
  player: LeaderboardEntry
  rankLabel: string
  heightClass: string
  cardStyleClass: string
  rankColorClass: string
  scoreColorClass: string
}

/**
 * Renders the ELO Leaderboard page with a disciplined podium and standings table.
 *
 * @returns {Promise<JSX.Element>} The rendered leaderboard page.
 */
export default async function LeaderboardPage(): Promise<JSX.Element> {
  const supabase = createClient()

  const { data: leaderboardRecords } = await supabase
    .from('leaderboard')
    .select('*')
    .order('elo', { ascending: false })

  const rankedPlayers: LeaderboardEntry[] = (leaderboardRecords ?? []) as LeaderboardEntry[]

  const podiumSlots: PodiumSlotConfig[] =
    rankedPlayers.length >= MIN_PODIUM_PLAYERS
      ? [
          {
            player: rankedPlayers[SECOND_PLACE_INDEX],
            rankLabel: '#2',
            heightClass: 'min-h-[144px] sm:min-h-[160px]',
            cardStyleClass: 'bg-[#1c1a18] border-[#efe9de]/[0.1]',
            rankColorClass: 'text-[#aaa398]',
            scoreColorClass: 'text-[#efe9de]',
          },
          {
            player: rankedPlayers[FIRST_PLACE_INDEX],
            rankLabel: '#1',
            heightClass: 'min-h-[164px] sm:min-h-[184px]',
            cardStyleClass: 'bg-[#262421] border-[#d4a24c]/35',
            rankColorClass: 'text-[#d4a24c]',
            scoreColorClass: 'text-[#d4a24c]',
          },
          {
            player: rankedPlayers[THIRD_PLACE_INDEX],
            rankLabel: '#3',
            heightClass: 'min-h-[132px] sm:min-h-[148px]',
            cardStyleClass: 'bg-[#1c1a18] border-[#efe9de]/[0.08]',
            rankColorClass: 'text-[#8a847a]',
            scoreColorClass: 'text-[#efe9de]',
          },
        ]
      : []

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#1c1a18] border border-[#efe9de]/[0.08] flex items-center justify-center text-[#aaa398] shrink-0">
              <Trophy size={STANDARD_ICON_SIZE_PX} strokeWidth={STANDARD_ICON_STROKE} />
            </div>
            <div className="min-w-0">
              <h1 className="text-2xl sm:text-3xl font-medium tracking-[-0.02em] text-[#efe9de] truncate">
                Classement ELO
              </h1>
              <p className="text-sm text-[#aaa398]">
                Points classés, ratios de victoires et Fanny
              </p>
            </div>
          </div>
          <span className="text-xs font-mono text-[#8a847a] tabular-score shrink-0">
            {rankedPlayers.length}{' '}
            {rankedPlayers.length <= SINGULAR_PLAYER_COUNT ? 'joueur actif' : 'joueurs actifs'}
          </span>
        </div>

        {/* Podium Top 3 */}
        {podiumSlots.length === MIN_PODIUM_PLAYERS && (
          <div className="grid grid-cols-3 gap-3 sm:gap-4 items-end">
            {podiumSlots.map((slot: PodiumSlotConfig) => (
              <Link
                key={slot.player.id}
                href={`/profile/${slot.player.id}`}
                className={`rounded-2xl p-3 sm:p-5 text-center flex flex-col items-center justify-between min-w-0 border transition-[background-color,border-color] duration-150 ease-craft hover:bg-[#262421] hover:border-[#efe9de]/[0.16] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4cc38a]/70 ${slot.heightClass} ${slot.cardStyleClass}`}
              >
                <span className={`text-xs font-mono font-medium ${slot.rankColorClass}`}>
                  {slot.rankLabel}
                </span>

                <div className="my-2 flex flex-col items-center w-full min-w-0">
                  {slot.player.avatar_url ? (
                    <Image
                      src={slot.player.avatar_url}
                      alt={slot.player.display_name}
                      width={PODIUM_AVATAR_SIZE_PX}
                      height={PODIUM_AVATAR_SIZE_PX}
                      className="w-10 h-10 rounded-xl border border-[#efe9de]/10 mb-2"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-xl bg-[#12110f] border border-[#efe9de]/10 flex items-center justify-center font-mono text-sm font-medium text-[#efe9de] mb-2">
                      {slot.player.display_name[0]}
                    </div>
                  )}
                  <div className="text-xs sm:text-sm font-medium text-[#efe9de] w-full truncate">
                    {slot.player.display_name}
                  </div>
                </div>

                <div className="flex items-center justify-center gap-1.5">
                  <span
                    className={`text-lg sm:text-2xl font-medium tabular-score ${slot.scoreColorClass}`}
                  >
                    {slot.player.elo}
                  </span>
                  {slot.player.last_3_wins && (
                    <span title="3 victoires consécutives" className="text-[#4cc38a]">
                      <Flame size={COMPACT_ICON_SIZE_PX} strokeWidth={STANDARD_ICON_STROKE} />
                    </span>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}

        {/* Full Leaderboard Table */}
        <div className="surface-card overflow-hidden">
          <div className="px-4 sm:px-6 py-4 border-b border-[#efe9de]/[0.08] flex items-center justify-between">
            <h2 className="text-sm font-medium text-[#efe9de]">Classement général</h2>
            <span className="text-xs font-mono text-[#8a847a]">Trié par ELO</span>
          </div>

          {rankedPlayers.length > ZERO_THRESHOLD ? (
            <div className="board-scroll-container">
              <table className="w-full min-w-[640px] border-collapse">
                <thead>
                  <tr className="border-b border-[#efe9de]/[0.08] text-xs font-normal text-[#8a847a]">
                    <th className="py-3 pl-4 sm:pl-6 pr-3 text-left font-normal w-12">#</th>
                    <th className="py-3 px-3 text-left font-normal">Joueur</th>
                    <th className="py-3 px-3 text-right font-normal">ELO</th>
                    <th className="py-3 px-3 text-right font-normal">V / D</th>
                    <th className="py-3 px-3 text-right font-normal">Taux</th>
                    <th className="py-3 px-3 text-right font-normal">Diff. buts</th>
                    <th className="py-3 px-3 text-right font-normal">Fanny</th>
                    <th className="py-3 pl-3 pr-4 sm:pr-6 text-right font-normal">Série</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#efe9de]/[0.06]">
                  {rankedPlayers.map((playerEntry: LeaderboardEntry, rowIndex: number) => {
                    const isFirstPlace: boolean = rowIndex === FIRST_PLACE_INDEX

                    return (
                      <tr
                        key={playerEntry.id}
                        className="hover:bg-[#262421]/60 transition-colors duration-150 ease-craft"
                      >
                        <td
                          className={`py-3 pl-4 sm:pl-6 pr-3 font-mono text-xs tabular-score whitespace-nowrap ${
                            isFirstPlace ? 'text-[#d4a24c]' : 'text-[#8a847a]'
                          }`}
                        >
                          {rowIndex + ONE_BASED_RANK_OFFSET}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <Link
                            href={`/profile/${playerEntry.id}`}
                            className="inline-flex items-center gap-3 text-sm font-medium text-[#efe9de] hover:text-[#4cc38a] transition-colors duration-150 ease-craft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4cc38a]/70 rounded-md"
                          >
                            {playerEntry.avatar_url ? (
                              <Image
                                src={playerEntry.avatar_url}
                                alt={playerEntry.display_name}
                                width={TABLE_AVATAR_SIZE_PX}
                                height={TABLE_AVATAR_SIZE_PX}
                                className="rounded-lg border border-[#efe9de]/10 shrink-0"
                              />
                            ) : (
                              <div className="w-7 h-7 rounded-lg bg-[#262421] border border-[#efe9de]/10 flex items-center justify-center font-mono text-xs text-[#efe9de] shrink-0">
                                {playerEntry.display_name[0]}
                              </div>
                            )}
                            <span>{playerEntry.display_name}</span>
                            {playerEntry.last_3_wins && (
                              <span
                                className="text-[#4cc38a]"
                                title="3 victoires consécutives"
                                aria-label="3 victoires consécutives"
                              >
                                <Flame size={COMPACT_ICON_SIZE_PX} strokeWidth={STANDARD_ICON_STROKE} />
                              </span>
                            )}
                          </Link>
                        </td>
                        <td className="py-3 px-3 text-right tabular-score text-sm font-medium text-[#efe9de] whitespace-nowrap">
                          {playerEntry.elo}
                        </td>
                        <td className="py-3 px-3 text-right tabular-score text-xs text-[#aaa398] whitespace-nowrap">
                          <span className="text-[#4cc38a]">{playerEntry.wins}V</span>
                          <span className="text-[#8a847a] mx-1">/</span>
                          <span className="text-[#e05a4f]">{playerEntry.losses}D</span>
                        </td>
                        <td className="py-3 px-3 text-right tabular-score text-sm text-[#aaa398] whitespace-nowrap">
                          {playerEntry.win_rate}%
                        </td>
                        <td className="py-3 px-3 text-right tabular-score text-sm whitespace-nowrap">
                          <span
                            className={
                              playerEntry.goal_average > ZERO_THRESHOLD
                                ? 'text-[#4cc38a]'
                                : playerEntry.goal_average < ZERO_THRESHOLD
                                  ? 'text-[#e05a4f]'
                                  : 'text-[#8a847a]'
                            }
                          >
                            {playerEntry.goal_average > ZERO_THRESHOLD ? '+' : ''}
                            {playerEntry.goal_average}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right tabular-score text-xs text-[#aaa398] whitespace-nowrap">
                          <span title="Fanny infligées" className="text-[#d4a24c]">
                            {playerEntry.fanny_given}
                          </span>
                          <span className="text-[#8a847a] mx-1">/</span>
                          <span title="Fanny subies" className="text-[#e05a4f]">
                            {playerEntry.fanny_taken}
                          </span>
                        </td>
                        <td className="py-3 pl-3 pr-4 sm:pr-6 text-right tabular-score text-xs whitespace-nowrap">
                          {playerEntry.current_streak > ZERO_THRESHOLD ? (
                            <span className="inline-flex items-center justify-end gap-1 text-[#4cc38a]">
                              <TrendingUp
                                size={COMPACT_ICON_SIZE_PX}
                                strokeWidth={STANDARD_ICON_STROKE}
                              />
                              <span>{playerEntry.current_streak}</span>
                            </span>
                          ) : playerEntry.current_streak < ZERO_THRESHOLD ? (
                            <span className="inline-flex items-center justify-end gap-1 text-[#e05a4f]">
                              <TrendingDown
                                size={COMPACT_ICON_SIZE_PX}
                                strokeWidth={STANDARD_ICON_STROKE}
                              />
                              <span>{Math.abs(playerEntry.current_streak)}</span>
                            </span>
                          ) : (
                            <span className="text-[#8a847a]">—</span>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-12 text-sm text-[#8a847a]">
              Aucun joueur classé pour le moment
            </div>
          )}
        </div>
      </main>
    </div>
  )
}

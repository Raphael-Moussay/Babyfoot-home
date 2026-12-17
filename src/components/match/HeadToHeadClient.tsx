'use client'

import { useState } from 'react'
import type { Player } from '@/types'
import { cn } from '@/lib/utils'
import { Swords } from 'lucide-react'

/** Multiplier used to compute win percentages. */
const PERCENTAGE_MULTIPLIER = 100

/** Default fallback percentage when no matches have been played. */
const DEFAULT_ZERO_PERCENT = 0

/** Threshold for singular French match count label. */
const SINGULAR_MATCH_COUNT = 1

/** Icon size in pixels for the central swords separator. */
const SWORDS_ICON_SIZE_PX = 16

/** Standard icon stroke width for comparison controls. */
const COMPARISON_ICON_STROKE = 1.5

/** Locale string for French date formatting. */
const FRENCH_DATE_LOCALE = 'fr-FR'

/**
 * Props for the HeadToHeadClient component.
 */
interface HeadToHeadClientProps {
  players: Pick<Player, 'id' | 'display_name' | 'avatar_url'>[]
}

/**
 * Statistical comparison payload returned by the Head-to-Head API endpoint.
 */
interface HeadToHeadStatsPayload {
  playerAWins: number
  playerBWins: number
  total: number
  setsWonA: number
  setsWonB: number
  bestSetDiffA: number
  bestSetDiffB: number
  fannyGivenA: number
  fannyGivenB: number
  recentMatches: {
    date: string
    teamAScore: number
    teamBScore: number
    sets: { a: number; b: number }[]
  }[]
}

/**
 * Descriptor for a head-to-head comparison row.
 */
interface ComparisonStatRow {
  label: string
  valueA: number | string
  valueB: number | string
  numericA: number
  numericB: number
}

/**
 * Renders the interactive Head-to-Head player selector and comparison results.
 *
 * @param {HeadToHeadClientProps} props - Component properties containing the list of players.
 * @returns {JSX.Element} The rendered Head-to-Head client interface.
 */
export function HeadToHeadClient({ players }: HeadToHeadClientProps): JSX.Element {
  const [selectedPlayerAId, setSelectedPlayerAId] = useState<string>('')
  const [selectedPlayerBId, setSelectedPlayerBId] = useState<string>('')
  const [comparisonStats, setComparisonStats] = useState<HeadToHeadStatsPayload | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  /**
   * Fetches Head-to-Head statistics between the two selected players.
   *
   * @returns {Promise<void>}
   */
  async function fetchHeadToHeadStats(): Promise<void> {
    if (!selectedPlayerAId || !selectedPlayerBId || selectedPlayerAId === selectedPlayerBId) {
      setErrorMessage('Sélectionnez deux joueurs différents')
      return
    }
    setIsLoading(true)
    setErrorMessage(null)
    try {
      const response: Response = await fetch(
        `/api/head-to-head?a=${selectedPlayerAId}&b=${selectedPlayerBId}`
      )
      const responsePayload = await response.json()
      if (!response.ok) throw new Error(responsePayload.error ?? 'Erreur lors du chargement')
      setComparisonStats(responsePayload as HeadToHeadStatsPayload)
    } catch (fetchError: unknown) {
      const message: string =
        fetchError instanceof Error ? fetchError.message : 'Erreur inattendue'
      setErrorMessage(message)
    } finally {
      setIsLoading(false)
    }
  }

  const playerAName: string =
    players.find((playerItem) => playerItem.id === selectedPlayerAId)?.display_name ?? 'Joueur A'
  const playerBName: string =
    players.find((playerItem) => playerItem.id === selectedPlayerBId)?.display_name ?? 'Joueur B'

  const winPercentageA: number =
    comparisonStats && comparisonStats.total > 0
      ? Math.round((comparisonStats.playerAWins / comparisonStats.total) * PERCENTAGE_MULTIPLIER)
      : DEFAULT_ZERO_PERCENT
  const winPercentageB: number =
    comparisonStats && comparisonStats.total > 0
      ? PERCENTAGE_MULTIPLIER - winPercentageA
      : DEFAULT_ZERO_PERCENT

  const comparisonStatRows: ComparisonStatRow[] = comparisonStats
    ? [
        {
          label: 'Manches gagnées',
          valueA: comparisonStats.setsWonA,
          valueB: comparisonStats.setsWonB,
          numericA: comparisonStats.setsWonA,
          numericB: comparisonStats.setsWonB,
        },
        {
          label: 'Meilleur écart de manche',
          valueA: `+${comparisonStats.bestSetDiffA}`,
          valueB: `+${comparisonStats.bestSetDiffB}`,
          numericA: comparisonStats.bestSetDiffA,
          numericB: comparisonStats.bestSetDiffB,
        },
        {
          label: 'Fanny infligées',
          valueA: comparisonStats.fannyGivenA,
          valueB: comparisonStats.fannyGivenB,
          numericA: comparisonStats.fannyGivenA,
          numericB: comparisonStats.fannyGivenB,
        },
      ]
    : []

  return (
    <div className="space-y-6">
      {/* Player Selection Panel */}
      <div className="surface-card p-5 sm:p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-[1fr,auto,1fr] gap-4 items-end">
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-[#efe9de]">
              <span className="w-2 h-2 rounded-full bg-[#4cc38a]" />
              <span>Joueur A</span>
            </label>
            <select
              value={selectedPlayerAId}
              onChange={(event) => setSelectedPlayerAId(event.target.value)}
              className="field-select"
            >
              <option value="">Sélectionner un joueur</option>
              {players
                .filter((playerItem) => playerItem.id !== selectedPlayerBId)
                .map((playerItem) => (
                  <option key={playerItem.id} value={playerItem.id}>
                    {playerItem.display_name}
                  </option>
                ))}
            </select>
          </div>

          <div className="hidden sm:flex pb-1 items-center justify-center">
            <div className="w-9 h-9 rounded-lg bg-[#262421] border border-[#efe9de]/[0.08] flex items-center justify-center text-[#8a847a]">
              <Swords size={SWORDS_ICON_SIZE_PX} strokeWidth={COMPARISON_ICON_STROKE} />
            </div>
          </div>

          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-[#efe9de]">
              <span className="w-2 h-2 rounded-full bg-[#e05a4f]" />
              <span>Joueur B</span>
            </label>
            <select
              value={selectedPlayerBId}
              onChange={(event) => setSelectedPlayerBId(event.target.value)}
              className="field-select"
            >
              <option value="">Sélectionner un joueur</option>
              {players
                .filter((playerItem) => playerItem.id !== selectedPlayerAId)
                .map((playerItem) => (
                  <option key={playerItem.id} value={playerItem.id}>
                    {playerItem.display_name}
                  </option>
                ))}
            </select>
          </div>
        </div>

        <button
          type="button"
          onClick={fetchHeadToHeadStats}
          disabled={isLoading || !selectedPlayerAId || !selectedPlayerBId}
          className="btn-primary w-full h-11"
        >
          {isLoading ? 'Analyse en cours' : 'Comparer les joueurs'}
        </button>

        {errorMessage && (
          <p className="text-[#e05a4f] text-sm text-center">{errorMessage}</p>
        )}
      </div>

      {/* Comparison Results */}
      {comparisonStats && (
        <div className="space-y-5 animate-enter">
          {comparisonStats.total === 0 ? (
            <div className="surface-card p-8 text-center text-sm text-[#8a847a]">
              Ces joueurs ne se sont jamais affrontés en duel
            </div>
          ) : (
            <>
              {/* Win Ratio Progress Panel */}
              <div className="surface-card p-5 sm:p-6 space-y-3">
                <div className="flex justify-between items-center text-sm font-medium">
                  <span className="text-[#4cc38a]">{playerAName}</span>
                  <span className="meta-badge">
                    {comparisonStats.total}{' '}
                    {comparisonStats.total > SINGULAR_MATCH_COUNT ? 'matchs' : 'match'}
                  </span>
                  <span className="text-[#e05a4f]">{playerBName}</span>
                </div>

                <div className="flex rounded-lg overflow-hidden h-9 bg-[#12110f] border border-[#efe9de]/[0.08] p-1 gap-1">
                  {winPercentageA > 0 && (
                    <div
                      className="bg-[#4cc38a] rounded-md flex items-center justify-center text-[#12110f] font-mono text-xs font-medium tabular-score"
                      style={{ width: `${winPercentageA}%` }}
                    >
                      {comparisonStats.playerAWins}V
                    </div>
                  )}
                  {winPercentageB > 0 && (
                    <div
                      className="bg-[#e05a4f] rounded-md flex items-center justify-center text-[#12110f] font-mono text-xs font-medium tabular-score"
                      style={{ width: `${winPercentageB}%` }}
                    >
                      {comparisonStats.playerBWins}V
                    </div>
                  )}
                </div>

                <div className="flex justify-between text-xs text-[#8a847a] tabular-score">
                  <span>{winPercentageA}%</span>
                  <span>{winPercentageB}%</span>
                </div>
              </div>

              {/* Detailed Comparison Rows */}
              <div className="surface-card p-5 sm:p-6 space-y-3">
                <h2 className="text-sm font-medium text-[#efe9de]">Statistiques comparées</h2>
                <div className="space-y-2">
                  {comparisonStatRows.map((statRow: ComparisonStatRow) => (
                    <div
                      key={statRow.label}
                      className="surface-row px-4 py-3 flex items-center justify-between gap-3"
                    >
                      <span
                        className={cn(
                          'tabular-score text-xl font-medium w-16 text-left',
                          statRow.numericA > statRow.numericB
                            ? 'text-[#4cc38a]'
                            : 'text-[#8a847a]'
                        )}
                      >
                        {statRow.valueA}
                      </span>
                      <span className="text-xs sm:text-sm text-[#aaa398] text-center">
                        {statRow.label}
                      </span>
                      <span
                        className={cn(
                          'tabular-score text-xl font-medium w-16 text-right',
                          statRow.numericB > statRow.numericA
                            ? 'text-[#e05a4f]'
                            : 'text-[#8a847a]'
                        )}
                      >
                        {statRow.valueB}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Recent Direct Matches */}
              {comparisonStats.recentMatches.length > 0 && (
                <div className="surface-card p-5 sm:p-6 space-y-3">
                  <h2 className="text-sm font-medium text-[#efe9de]">Confrontations récentes</h2>
                  <div className="space-y-2">
                    {comparisonStats.recentMatches.map((recentMatch, matchIndex: number) => {
                      const didPlayerAWin: boolean =
                        recentMatch.teamAScore > recentMatch.teamBScore
                      return (
                        <div
                          key={matchIndex}
                          className="surface-row px-4 py-3 flex items-center justify-between gap-3"
                        >
                          <span className="text-xs font-mono text-[#8a847a] tabular-score">
                            {new Date(recentMatch.date).toLocaleDateString(FRENCH_DATE_LOCALE)}
                          </span>
                          <div className="tabular-score font-medium text-base">
                            <span
                              className={didPlayerAWin ? 'text-[#4cc38a]' : 'text-[#8a847a]'}
                            >
                              {recentMatch.teamAScore}
                            </span>
                            <span className="text-[#8a847a] mx-2">:</span>
                            <span
                              className={!didPlayerAWin ? 'text-[#e05a4f]' : 'text-[#8a847a]'}
                            >
                              {recentMatch.teamBScore}
                            </span>
                          </div>
                          <div className="text-xs font-mono text-[#aaa398] tabular-score">
                            {recentMatch.sets
                              .map((setItem) => `${setItem.a}-${setItem.b}`)
                              .join(', ')}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}

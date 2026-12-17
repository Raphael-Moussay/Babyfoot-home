'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import { Flag, X } from 'lucide-react'
import type { Player, MatchType, PlayerRole, SetInput } from '@/types'
import { cn } from '@/lib/utils'
import {
  MAX_GOALS_PER_SET,
  MIN_GOALS_PER_SET,
  MIN_COMPLETED_SETS_COUNT,
  initializeSetsForForm,
  isSetComplete,
  isSetEmpty,
  removeSetFromList,
  updateSetGoalInList,
  validateMatchSets,
} from '@/lib/matchSets'
import { ScoreBeads } from '@/components/match/ScoreBeads'

/** Index of the primary player slot in Team A. */
const PRIMARY_SLOT_INDEX = 0

/** Offset from array length to identify the final set row. */
const LAST_SET_INDEX_OFFSET = 1

/** One-based offset for rendering human-readable set numbers. */
const ONE_BASED_SET_OFFSET = 1

/** Minimum number of completed sets to use plural French label. */
const PLURAL_SETS_THRESHOLD = 1

/** Standard icon size in pixels inside form controls. */
const FORM_ICON_SIZE_PX = 16

/** Standard icon stroke width inside form controls. */
const FORM_ICON_STROKE = 1.5

/** Supported match types in the selector. */
const AVAILABLE_MATCH_TYPES: readonly MatchType[] = ['1v1', '2v2']

/** Supported team identifiers. */
const TEAM_IDENTIFIERS = ['A', 'B'] as const

/**
 * Represents a player slot within a team in the match form.
 */
interface TeamPlayerSlot {
  player_id: string
  role: PlayerRole
}

/**
 * Props for the NewMatchForm component.
 */
interface NewMatchFormProps {
  currentPlayer: Player | null
  allPlayers: Pick<Player, 'id' | 'display_name' | 'avatar_url' | 'email'>[]
  mode?: 'create' | 'edit'
  matchId?: string
  initialData?: {
    match_type: MatchType
    sets: { team_a_goals: number; team_b_goals: number }[]
    team_a: TeamPlayerSlot[]
    team_b: TeamPlayerSlot[]
  }
}

/**
 * Score preview accumulator tracking completed sets won by Team A and Team B.
 */
interface MatchScorePreview {
  teamAWins: number
  teamBWins: number
  completedCount: number
}

/**
 * Renders the interactive form for creating or editing a match with automatic set appending.
 *
 * @param {NewMatchFormProps} props - Component properties including player lists and optional edit state.
 * @returns {JSX.Element} The rendered match creation or edition form.
 */
export function NewMatchForm({
  currentPlayer,
  allPlayers,
  mode = 'create',
  matchId,
  initialData,
}: NewMatchFormProps): JSX.Element {
  const router = useRouter()
  const initialMatchType: MatchType = initialData?.match_type ?? '1v1'
  const [matchType, setMatchType] = useState<MatchType>(initialMatchType)
  const [sets, setSets] = useState<SetInput[]>(() => initializeSetsForForm(initialData?.sets))
  const [teamAPlayers, setTeamAPlayers] = useState<TeamPlayerSlot[]>(
    initialData?.team_a?.length
      ? initialData.team_a
      : initialMatchType === '2v2'
        ? [
            { player_id: currentPlayer?.id ?? '', role: 'attacker' },
            { player_id: '', role: 'defender' },
          ]
        : [{ player_id: currentPlayer?.id ?? '', role: 'solo' }]
  )
  const [teamBPlayers, setTeamBPlayers] = useState<TeamPlayerSlot[]>(
    initialData?.team_b?.length
      ? initialData.team_b
      : initialMatchType === '2v2'
        ? [
            { player_id: '', role: 'attacker' },
            { player_id: '', role: 'defender' },
          ]
        : [{ player_id: '', role: 'solo' }]
  )
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false)

  /**
   * Switches between 1v1 and 2v2 match formats and resets team slots accordingly.
   *
   * @param {MatchType} nextMatchType - The selected match format.
   * @returns {void}
   */
  function switchMatchType(nextMatchType: MatchType): void {
    setMatchType(nextMatchType)
    const defaultFirstPlayerId: string = mode === 'create' ? currentPlayer?.id ?? '' : ''
    if (nextMatchType === '1v1') {
      setTeamAPlayers([{ player_id: defaultFirstPlayerId, role: 'solo' }])
      setTeamBPlayers([{ player_id: '', role: 'solo' }])
    } else {
      setTeamAPlayers([
        { player_id: defaultFirstPlayerId, role: 'attacker' },
        { player_id: '', role: 'defender' },
      ])
      setTeamBPlayers([
        { player_id: '', role: 'attacker' },
        { player_id: '', role: 'defender' },
      ])
    }
  }

  /**
   * Removes a set row by index and normalizes the remaining rows.
   *
   * @param {number} targetSetIndex - Index of the set row to remove.
   * @returns {void}
   */
  function handleRemoveSet(targetSetIndex: number): void {
    if (sets.length <= MIN_COMPLETED_SETS_COUNT) return
    setSets((previousSets: SetInput[]) => removeSetFromList(previousSets, targetSetIndex))
  }

  /**
   * Updates the goal count for a given set and team, automatically appending a new optional
   * set row once the current last set is completed.
   *
   * @param {number} targetSetIndex - Index of the set being updated.
   * @param {'team_a_goals' | 'team_b_goals'} goalField - Target team goal field.
   * @param {string} rawInputValue - Raw input value from the number field.
   * @returns {void}
   */
  function handleSetGoalChange(
    targetSetIndex: number,
    goalField: 'team_a_goals' | 'team_b_goals',
    rawInputValue: string
  ): void {
    setSets((previousSets: SetInput[]) =>
      updateSetGoalInList(previousSets, targetSetIndex, goalField, rawInputValue)
    )
  }

  /**
   * Updates a player's ID or role within Team A or Team B.
   *
   * @param {'A' | 'B'} teamIdentifier - Team identifier ('A' or 'B').
   * @param {number} slotIndex - Slot index within the team.
   * @param {keyof TeamPlayerSlot} fieldName - Property to update ('player_id' or 'role').
   * @param {string} fieldValue - New value to assign.
   * @returns {void}
   */
  function updateTeamPlayerSlot(
    teamIdentifier: 'A' | 'B',
    slotIndex: number,
    fieldName: keyof TeamPlayerSlot,
    fieldValue: string
  ): void {
    if (teamIdentifier === 'A') {
      setTeamAPlayers((previousTeam: TeamPlayerSlot[]) =>
        previousTeam.map((slot: TeamPlayerSlot, index: number) =>
          index === slotIndex ? { ...slot, [fieldName]: fieldValue } : slot
        )
      )
    } else {
      setTeamBPlayers((previousTeam: TeamPlayerSlot[]) =>
        previousTeam.map((slot: TeamPlayerSlot, index: number) =>
          index === slotIndex ? { ...slot, [fieldName]: fieldValue } : slot
        )
      )
    }
  }

  const scorePreview: MatchScorePreview = sets.reduce<MatchScorePreview>(
    (accumulator: MatchScorePreview, currentSet: SetInput) => {
      if (!isSetComplete(currentSet)) return accumulator
      const teamAGoals = Number(currentSet.team_a_goals)
      const teamBGoals = Number(currentSet.team_b_goals)
      if (teamAGoals > teamBGoals) accumulator.teamAWins += 1
      else accumulator.teamBWins += 1
      accumulator.completedCount += 1
      return accumulator
    },
    { teamAWins: 0, teamBWins: 0, completedCount: 0 }
  )

  /**
   * Validates team selection and submits completed sets to the API endpoint,
   * ignoring any trailing optional empty set.
   *
   * @returns {Promise<void>}
   */
  async function handleSubmitMatch(): Promise<void> {
    const combinedSlots: TeamPlayerSlot[] = [...teamAPlayers, ...teamBPlayers]
    const areAllPlayersSelected: boolean = combinedSlots.every((slot: TeamPlayerSlot) =>
      Boolean(slot.player_id)
    )
    if (!areAllPlayersSelected) {
      toast.error('Sélectionnez tous les joueurs')
      return
    }

    const selectedPlayerIds: string[] = combinedSlots.map(
      (slot: TeamPlayerSlot) => slot.player_id
    )
    if (new Set(selectedPlayerIds).size !== selectedPlayerIds.length) {
      toast.error('Un joueur ne peut pas être dans les deux équipes')
      return
    }

    const { validSets, errorMessage } = validateMatchSets(sets)
    if (errorMessage || !validSets) {
      toast.error(errorMessage ?? 'Scores de manches invalides')
      return
    }

    setIsSubmitting(true)
    try {
      const requestPayload = {
        match_type: matchType,
        sets: validSets,
        team_a: teamAPlayers,
        team_b: teamBPlayers,
      }

      const apiEndpoint: string =
        mode === 'edit' && matchId ? `/api/matches/${matchId}` : '/api/matches'

      const response: Response = await fetch(apiEndpoint, {
        method: mode === 'edit' ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestPayload),
      })

      const responseData = await response.json()
      if (!response.ok) throw new Error(responseData.error ?? 'Erreur serveur')

      toast.success(mode === 'edit' ? 'Match mis à jour' : 'Match enregistré')
      const destinationMatchId: string =
        mode === 'edit' && matchId ? matchId : responseData.matchId
      router.push(`/matches/${destinationMatchId}`)
    } catch (submissionError: unknown) {
      const submissionMessage: string =
        submissionError instanceof Error ? submissionError.message : 'Erreur inattendue'
      toast.error(submissionMessage)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-6 animate-enter">
      {/* Match Format Selector */}
      <div className="space-y-2">
        <label className="block text-sm font-medium text-[#efe9de]">Format</label>
        <div className="grid grid-cols-2 gap-3">
          {AVAILABLE_MATCH_TYPES.map((typeOption: MatchType) => {
            const isSelected: boolean = matchType === typeOption
            return (
              <button
                key={typeOption}
                type="button"
                onClick={() => switchMatchType(typeOption)}
                className={cn(
                  'h-11 rounded-lg font-mono text-sm font-medium border transition-[background-color,border-color,color,transform] duration-150 ease-craft active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4cc38a]/70',
                  isSelected
                    ? 'bg-[#262421] border-[#4cc38a]/60 text-[#efe9de] shadow-[inset_0_1px_0_rgba(239,233,222,0.08)]'
                    : 'bg-[#12110f] border-[#efe9de]/[0.08] text-[#8a847a] hover:text-[#efe9de] hover:border-[#efe9de]/[0.14]'
                )}
              >
                {typeOption}
              </button>
            )
          })}
        </div>
      </div>

      {/* Teams Configuration */}
      <div className="space-y-2">
        <label className="block text-sm font-medium text-[#efe9de]">Équipes</label>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {TEAM_IDENTIFIERS.map((teamSide: 'A' | 'B') => {
            const teamSlots: TeamPlayerSlot[] =
              teamSide === 'A' ? teamAPlayers : teamBPlayers
            const isTeamA: boolean = teamSide === 'A'

            return (
              <div
                key={teamSide}
                className="p-4 rounded-xl bg-[#12110f] border border-[#efe9de]/[0.08] space-y-3"
              >
                <div className="flex items-center gap-2 text-sm font-medium text-[#efe9de]">
                  <span
                    className={cn(
                      'w-2 h-2 rounded-full shrink-0',
                      isTeamA ? 'bg-[#4cc38a]' : 'bg-[#e05a4f]'
                    )}
                  />
                  <span>Équipe {teamSide}</span>
                </div>

                <div className="space-y-3">
                  {teamSlots.map((slotItem: TeamPlayerSlot, slotIndex: number) => (
                    <div key={slotIndex} className="space-y-2">
                      <select
                        value={slotItem.player_id}
                        onChange={(event) =>
                          updateTeamPlayerSlot(
                            teamSide,
                            slotIndex,
                            'player_id',
                            event.target.value
                          )
                        }
                        className="field-select"
                        disabled={
                          mode === 'create' &&
                          isTeamA &&
                          slotIndex === PRIMARY_SLOT_INDEX &&
                          Boolean(currentPlayer)
                        }
                      >
                        <option value="">Choisir un joueur</option>
                        {isTeamA && slotIndex === PRIMARY_SLOT_INDEX && currentPlayer && (
                          <option value={currentPlayer.id}>
                            {currentPlayer.display_name} (vous)
                          </option>
                        )}
                        {(() => {
                          const allSelectedIds: string[] = [...teamAPlayers, ...teamBPlayers]
                            .map((teamPlayer: TeamPlayerSlot) => teamPlayer.player_id)
                            .filter(Boolean)
                          const otherUsedIds: string[] = allSelectedIds.filter(
                            (id: string) => id !== slotItem.player_id
                          )
                          return allPlayers
                            .filter((candidatePlayer) => {
                              if (isTeamA && slotIndex === PRIMARY_SLOT_INDEX && currentPlayer) {
                                return false
                              }
                              return !otherUsedIds.includes(candidatePlayer.id)
                            })
                            .map((candidatePlayer) => (
                              <option key={candidatePlayer.id} value={candidatePlayer.id}>
                                {candidatePlayer.display_name}
                              </option>
                            ))
                        })()}
                      </select>

                      {matchType === '2v2' && (
                        <select
                          value={slotItem.role}
                          onChange={(event) =>
                            updateTeamPlayerSlot(
                              teamSide,
                              slotIndex,
                              'role',
                              event.target.value
                            )
                          }
                          className="field-select h-9 text-xs text-[#aaa398]"
                        >
                          <option value="attacker">Attaquant</option>
                          <option value="defender">Défenseur</option>
                        </select>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Sets Score Input with Auto-Append */}
      <div className="space-y-3">
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <label className="block text-sm font-medium text-[#efe9de]">Manches</label>
            <span className="text-xs font-mono text-[#8a847a]">Max {MAX_GOALS_PER_SET} buts</span>
          </div>
          <p className="text-xs text-[#8a847a]">
            Une nouvelle manche s&apos;ajoute automatiquement dès que la précédente est complète
          </p>
        </div>

        <div className="space-y-2">
          {sets.map((matchSet: SetInput, setIndex: number) => {
            const teamAGoals: number | null =
              matchSet.team_a_goals === '' ? null : Number(matchSet.team_a_goals)
            const teamBGoals: number | null =
              matchSet.team_b_goals === '' ? null : Number(matchSet.team_b_goals)
            const didTeamAWinSet: boolean =
              teamAGoals !== null && teamBGoals !== null && teamAGoals > teamBGoals
            const didTeamBWinSet: boolean =
              teamAGoals !== null && teamBGoals !== null && teamBGoals > teamAGoals
            const isFannySet: boolean =
              (teamAGoals === MAX_GOALS_PER_SET && teamBGoals === MIN_GOALS_PER_SET) ||
              (teamAGoals === MIN_GOALS_PER_SET && teamBGoals === MAX_GOALS_PER_SET)
            const isTrailingOptionalRow: boolean =
              sets.length > MIN_COMPLETED_SETS_COUNT &&
              setIndex === sets.length - LAST_SET_INDEX_OFFSET &&
              isSetEmpty(matchSet)

            return (
              <div
                key={setIndex}
                className={cn(
                  'px-3 py-3 rounded-lg border flex items-center justify-between gap-3 transition-colors duration-150 ease-craft',
                  isTrailingOptionalRow
                    ? 'bg-transparent border-dashed border-[#efe9de]/[0.1]'
                    : 'bg-[#262421]/60 border-[#efe9de]/[0.08]'
                )}
              >
                <span className="text-xs font-mono text-[#8a847a] w-7 shrink-0">
                  M{setIndex + ONE_BASED_SET_OFFSET}
                </span>

                <div className="flex items-center gap-2 sm:gap-3 flex-1 justify-center">
                  <input
                    type="number"
                    inputMode="numeric"
                    min={MIN_GOALS_PER_SET}
                    max={MAX_GOALS_PER_SET}
                    value={matchSet.team_a_goals}
                    onChange={(event) =>
                      handleSetGoalChange(setIndex, 'team_a_goals', event.target.value)
                    }
                    aria-label={`Manche ${setIndex + ONE_BASED_SET_OFFSET} équipe A`}
                    className={cn(
                      'field-input text-center w-16 px-2 text-base font-medium tabular-score',
                      didTeamAWinSet && 'border-[#4cc38a]/50 text-[#4cc38a]'
                    )}
                    placeholder="0"
                  />
                  <span className="font-mono text-[#8a847a]">:</span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={MIN_GOALS_PER_SET}
                    max={MAX_GOALS_PER_SET}
                    value={matchSet.team_b_goals}
                    onChange={(event) =>
                      handleSetGoalChange(setIndex, 'team_b_goals', event.target.value)
                    }
                    aria-label={`Manche ${setIndex + ONE_BASED_SET_OFFSET} équipe B`}
                    className={cn(
                      'field-input text-center w-16 px-2 text-base font-medium tabular-score',
                      didTeamBWinSet && 'border-[#e05a4f]/50 text-[#e05a4f]'
                    )}
                    placeholder="0"
                  />
                </div>

                {teamAGoals !== null && teamBGoals !== null && (
                  <div className="hidden sm:flex items-center shrink-0">
                    <ScoreBeads teamAGoals={teamAGoals} teamBGoals={teamBGoals} compact />
                  </div>
                )}

                <div className="flex items-center justify-end gap-2 min-w-[76px] shrink-0">
                  {isFannySet && (
                    <span
                      title="Fanny 10-0"
                      className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-mono bg-[#d4a24c]/10 text-[#d4a24c] border border-[#d4a24c]/25"
                    >
                      <Flag size={12} strokeWidth={FORM_ICON_STROKE} />
                      <span>Fanny</span>
                    </span>
                  )}

                  {isTrailingOptionalRow ? (
                    <span className="text-xs text-[#8a847a]">Optionnelle</span>
                  ) : (
                    sets.length > MIN_COMPLETED_SETS_COUNT && (
                      <button
                        type="button"
                        onClick={() => handleRemoveSet(setIndex)}
                        className="btn-ghost h-8 w-8 px-0 text-[#8a847a] hover:text-[#e05a4f]"
                        title="Supprimer cette manche"
                        aria-label={`Supprimer la manche ${setIndex + ONE_BASED_SET_OFFSET}`}
                      >
                        <X size={FORM_ICON_SIZE_PX} strokeWidth={FORM_ICON_STROKE} />
                      </button>
                    )
                  )}
                </div>
              </div>
            )
          })}
        </div>

        {/* Live Match Score Preview */}
        {scorePreview.completedCount > 0 && (
          <div className="p-4 rounded-xl bg-[#12110f] border border-[#efe9de]/[0.08] flex items-center justify-between">
            <div className="space-y-0.5">
              <div className="text-sm font-medium text-[#efe9de]">Score prévisionnel</div>
              <div className="text-xs font-mono text-[#8a847a]">
                {scorePreview.completedCount}{' '}
                {scorePreview.completedCount > PLURAL_SETS_THRESHOLD
                  ? 'manches complètes'
                  : 'manche complète'}
              </div>
            </div>
            <div className="text-2xl font-medium tabular-score flex items-center gap-2">
              <span className="text-[#4cc38a]">{scorePreview.teamAWins}</span>
              <span className="text-[#8a847a]">-</span>
              <span className="text-[#e05a4f]">{scorePreview.teamBWins}</span>
            </div>
          </div>
        )}
      </div>

      {/* Submit Button */}
      <button
        type="button"
        onClick={handleSubmitMatch}
        disabled={isSubmitting}
        className="btn-primary w-full h-11 text-sm sm:text-base"
      >
        {isSubmitting
          ? 'Enregistrement en cours'
          : mode === 'edit'
            ? 'Mettre à jour le match'
            : 'Enregistrer le match'}
      </button>
    </div>
  )
}

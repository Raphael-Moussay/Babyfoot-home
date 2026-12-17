import type { SetInput } from '@/types'

/** Maximum number of goals allowed for a team in a single set. */
export const MAX_GOALS_PER_SET = 10

/** Minimum number of goals allowed for a team in a single set. */
export const MIN_GOALS_PER_SET = 0

/** Minimum number of completed sets required to save a match. */
export const MIN_COMPLETED_SETS_COUNT = 1

/** Minimum number of sets needed to check for redundant trailing empty rows. */
const MIN_SETS_FOR_TRAILING_TRIM = 2

/** Radix used when parsing numeric goal strings from form inputs. */
const DECIMAL_RADIX = 10

/** Index offset from array length to obtain the last element. */
const LAST_ELEMENT_OFFSET = 1

/** Index offset from array length to obtain the second-to-last element. */
const SECOND_LAST_ELEMENT_OFFSET = 2

/** One-based offset applied to array indices in user-facing error messages. */
const ONE_BASED_INDEX_OFFSET = 1

/** Shared template representing an empty set input row. */
export const EMPTY_SET_INPUT: Readonly<SetInput> = {
  team_a_goals: '',
  team_b_goals: '',
}

/**
 * Validated numeric set payload ready for API submission.
 */
export interface ValidatedSetPayload {
  team_a_goals: number
  team_b_goals: number
}

/**
 * Result returned by match set validation.
 */
export interface SetValidationResult {
  validSets: ValidatedSetPayload[] | null
  errorMessage: string | null
}

/**
 * Creates a fresh empty set input object.
 *
 * @returns {SetInput} A new empty set input row.
 */
export function createEmptySet(): SetInput {
  return {
    team_a_goals: EMPTY_SET_INPUT.team_a_goals,
    team_b_goals: EMPTY_SET_INPUT.team_b_goals,
  }
}

/**
 * Checks whether both goal fields of a set input are currently empty.
 *
 * @param {SetInput} matchSet - The set row to inspect.
 * @returns {boolean} True when neither team has a goal score entered.
 */
export function isSetEmpty(matchSet: SetInput): boolean {
  return matchSet.team_a_goals === '' && matchSet.team_b_goals === ''
}

/**
 * Checks whether a set row has a complete, valid score (no tie, at least one team at 10 goals).
 *
 * @param {SetInput} matchSet - The set row to inspect.
 * @returns {boolean} True when the set is complete and eligible to trigger a trailing empty row.
 */
export function isSetComplete(matchSet: SetInput): boolean {
  if (matchSet.team_a_goals === '' || matchSet.team_b_goals === '') {
    return false
  }
  if (matchSet.team_a_goals === matchSet.team_b_goals) {
    return false
  }
  return (
    matchSet.team_a_goals === MAX_GOALS_PER_SET ||
    matchSet.team_b_goals === MAX_GOALS_PER_SET
  )
}

/**
 * Parses and clamps a raw string goal input into either a valid integer in [0, 10] or empty string.
 *
 * @param {string} rawInputValue - Raw string value from the score input field.
 * @returns {number | ''} Clamped integer goal count, or empty string if blank or non-numeric.
 */
export function parseGoalInputValue(rawInputValue: string): number | '' {
  if (rawInputValue.trim() === '') {
    return ''
  }
  const parsedNumber: number = Number.parseInt(rawInputValue, DECIMAL_RADIX)
  if (Number.isNaN(parsedNumber)) {
    return ''
  }
  return Math.min(MAX_GOALS_PER_SET, Math.max(MIN_GOALS_PER_SET, parsedNumber))
}

/**
 * Normalizes a list of set inputs so there is at most one trailing empty set and a new empty set
 * is automatically appended whenever the last set is complete.
 *
 * @param {SetInput[]} sets - Current array of set rows.
 * @returns {SetInput[]} Normalized array of set rows.
 */
export function normalizeSetsForForm(sets: SetInput[]): SetInput[] {
  if (sets.length === 0) {
    return [createEmptySet()]
  }

  const normalizedSets: SetInput[] = sets.map((matchSet: SetInput) => ({ ...matchSet }))

  while (
    normalizedSets.length >= MIN_SETS_FOR_TRAILING_TRIM &&
    isSetEmpty(normalizedSets[normalizedSets.length - LAST_ELEMENT_OFFSET]) &&
    isSetEmpty(normalizedSets[normalizedSets.length - SECOND_LAST_ELEMENT_OFFSET])
  ) {
    normalizedSets.pop()
  }

  const lastSet: SetInput = normalizedSets[normalizedSets.length - LAST_ELEMENT_OFFSET]
  if (isSetComplete(lastSet)) {
    normalizedSets.push(createEmptySet())
  }

  return normalizedSets
}

/**
 * Initializes the match form set list from optional persisted sets, ensuring a trailing empty
 * optional set is present when the initial sets are already complete.
 *
 * @param {ValidatedSetPayload[] | undefined} initialSets - Existing sets when editing a match.
 * @returns {SetInput[]} Normalized initial set inputs for the form.
 */
export function initializeSetsForForm(initialSets?: ValidatedSetPayload[]): SetInput[] {
  if (!initialSets || initialSets.length === 0) {
    return [createEmptySet()]
  }
  const mappedSets: SetInput[] = initialSets.map((matchSet: ValidatedSetPayload) => ({
    team_a_goals: matchSet.team_a_goals,
    team_b_goals: matchSet.team_b_goals,
  }))
  return normalizeSetsForForm(mappedSets)
}

/**
 * Updates a single goal field on a target set row and normalizes the list to auto-append or trim
 * trailing empty rows.
 *
 * @param {SetInput[]} sets - Current array of set rows.
 * @param {number} targetSetIndex - Zero-based index of the set to update.
 * @param {'team_a_goals' | 'team_b_goals'} goalField - Target team goal property.
 * @param {string} rawInputValue - Raw string input entered by the user.
 * @returns {SetInput[]} Updated and normalized set array.
 */
export function updateSetGoalInList(
  sets: SetInput[],
  targetSetIndex: number,
  goalField: 'team_a_goals' | 'team_b_goals',
  rawInputValue: string
): SetInput[] {
  const parsedGoal: number | '' = parseGoalInputValue(rawInputValue)
  const updatedSets: SetInput[] = sets.map((matchSet: SetInput, setIndex: number) =>
    setIndex === targetSetIndex ? { ...matchSet, [goalField]: parsedGoal } : matchSet
  )
  return normalizeSetsForForm(updatedSets)
}

/**
 * Removes a set row at the specified index and normalizes the remaining set list.
 *
 * @param {SetInput[]} sets - Current array of set rows.
 * @param {number} targetSetIndex - Zero-based index of the set to remove.
 * @returns {SetInput[]} Normalized set list after removal.
 */
export function removeSetFromList(sets: SetInput[], targetSetIndex: number): SetInput[] {
  const filteredSets: SetInput[] = sets.filter(
    (_: SetInput, setIndex: number) => setIndex !== targetSetIndex
  )
  return normalizeSetsForForm(filteredSets)
}

/**
 * Returns only the set rows where at least one team goal value has been entered.
 *
 * @param {SetInput[]} sets - Current array of set rows.
 * @returns {SetInput[]} Non-empty set rows.
 */
export function extractNonEmptySets(sets: SetInput[]): SetInput[] {
  return sets.filter((matchSet: SetInput) => !isSetEmpty(matchSet))
}

/**
 * Validates form set rows for match submission, ignoring completely empty trailing optional sets.
 *
 * @param {SetInput[]} sets - Current array of set rows from the form.
 * @returns {SetValidationResult} Validated numeric sets or a French validation error message.
 */
export function validateMatchSets(sets: SetInput[]): SetValidationResult {
  const nonEmptySets: SetInput[] = extractNonEmptySets(sets)
  if (nonEmptySets.length < MIN_COMPLETED_SETS_COUNT) {
    return {
      validSets: null,
      errorMessage: 'Renseignez au moins une manche complète',
    }
  }

  const validSets: ValidatedSetPayload[] = []

  for (let setIndex = 0; setIndex < sets.length; setIndex += ONE_BASED_INDEX_OFFSET) {
    const matchSet: SetInput = sets[setIndex]
    if (isSetEmpty(matchSet)) {
      continue
    }

    if (matchSet.team_a_goals === '' || matchSet.team_b_goals === '') {
      return {
        validSets: null,
        errorMessage: `Complétez ou videz la manche ${setIndex + ONE_BASED_INDEX_OFFSET}`,
      }
    }

    if (matchSet.team_a_goals === matchSet.team_b_goals) {
      return {
        validSets: null,
        errorMessage: "Un match nul par manche n'est pas possible",
      }
    }

    if (
      matchSet.team_a_goals !== MAX_GOALS_PER_SET &&
      matchSet.team_b_goals !== MAX_GOALS_PER_SET
    ) {
      return {
        validSets: null,
        errorMessage: 'Au moins une équipe doit atteindre 10 buts par manche',
      }
    }

    validSets.push({
      team_a_goals: Number(matchSet.team_a_goals),
      team_b_goals: Number(matchSet.team_b_goals),
    })
  }

  return { validSets, errorMessage: null }
}

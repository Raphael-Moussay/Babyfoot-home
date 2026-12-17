import { cn } from '@/lib/utils'

/** Total number of scoring beads per team on a standard foosball rail. */
const TOTAL_BEADS_PER_TEAM = 10

/** Minimum goal value clamped for bead rendering. */
const MIN_BEAD_GOALS = 0

/** Array of indices from 0 to 9 representing the 10 scoring beads. */
const BEAD_INDICES: readonly number[] = Array.from(
  { length: TOTAL_BEADS_PER_TEAM },
  (_: unknown, beadIndex: number) => beadIndex
)

/**
 * Props for the ScoreBeads component.
 */
interface ScoreBeadsProps {
  teamAGoals: number
  teamBGoals: number
  compact?: boolean
  className?: string
}

/**
 * Clamps a raw goal count within the valid [0, 10] bead range.
 *
 * @param {number} goalCount - Raw number of goals scored.
 * @returns {number} Clamped goal count between 0 and 10.
 */
function clampBeadCount(goalCount: number): number {
  return Math.min(TOTAL_BEADS_PER_TEAM, Math.max(MIN_BEAD_GOALS, goalCount))
}

/**
 * Renders a tactile 10-bead foosball scoring rail comparing Team A and Team B goals for a set.
 *
 * @param {ScoreBeadsProps} props - Goal counts for both teams and optional compact layout toggle.
 * @returns {JSX.Element} The rendered scoring bead rail.
 */
export function ScoreBeads({
  teamAGoals,
  teamBGoals,
  compact = false,
  className,
}: ScoreBeadsProps): JSX.Element {
  const clampedTeamAGoals: number = clampBeadCount(teamAGoals)
  const clampedTeamBGoals: number = clampBeadCount(teamBGoals)
  const beadSizeClass: string = compact ? 'w-1.5 h-2.5' : 'w-2 h-3'
  const beadGapClass: string = compact ? 'gap-0.5' : 'gap-1'

  return (
    <div
      className={cn('inline-flex items-center gap-2', className)}
      aria-label={`Boulier ${clampedTeamAGoals} à ${clampedTeamBGoals}`}
    >
      {/* Team A bead rail (fills from center outward to the left) */}
      <div className={cn('relative flex items-center flex-row-reverse', beadGapClass)}>
        <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-px bg-[#efe9de]/10" />
        {BEAD_INDICES.map((beadIndex: number) => {
          const isBeadActive: boolean = beadIndex < clampedTeamAGoals
          return (
            <span
              key={`a-${beadIndex}`}
              className={cn(
                'relative rounded-sm transition-colors duration-150 ease-craft',
                beadSizeClass,
                isBeadActive
                  ? 'bg-[#4cc38a]'
                  : 'bg-[#262421] border border-[#efe9de]/[0.08]'
              )}
            />
          )
        })}
      </div>

      <span className="h-3.5 w-px bg-[#efe9de]/15 shrink-0" aria-hidden="true" />

      {/* Team B bead rail (fills from center outward to the right) */}
      <div className={cn('relative flex items-center', beadGapClass)}>
        <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-px bg-[#efe9de]/10" />
        {BEAD_INDICES.map((beadIndex: number) => {
          const isBeadActive: boolean = beadIndex < clampedTeamBGoals
          return (
            <span
              key={`b-${beadIndex}`}
              className={cn(
                'relative rounded-sm transition-colors duration-150 ease-craft',
                beadSizeClass,
                isBeadActive
                  ? 'bg-[#e05a4f]'
                  : 'bg-[#262421] border border-[#efe9de]/[0.08]'
              )}
            />
          )
        })}
      </div>
    </div>
  )
}

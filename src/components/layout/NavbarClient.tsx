'use client'

import Link from 'next/link'
import Image from 'next/image'
import { createClient } from '@/lib/supabase/client'
import { usePathname, useRouter } from 'next/navigation'
import { LogOut, Plus } from 'lucide-react'
import { BrandMark } from '@/components/brand/BrandMark'
import type { Player } from '@/types'

/** Dimension in pixels for the navbar player avatar image. */
const NAVBAR_AVATAR_SIZE_PX = 24

/** Maximum character length for the compact player label in the navbar. */
const NAVBAR_INITIALS_MAX_LENGTH = 3

/** Standard icon size in pixels across navigation controls. */
const NAV_ICON_SIZE_PX = 16

/** Standard icon stroke width across navigation controls. */
const NAV_ICON_STROKE = 1.5

/** Size in pixels for the navigation brand mark. */
const BRAND_MARK_NAV_SIZE_PX = 24

/** Route path for the leaderboard page. */
const ROUTE_LEADERBOARD = '/leaderboard'

/** Route path for the matches history page. */
const ROUTE_MATCHES = '/matches'

/** Route path for the head-to-head comparison page. */
const ROUTE_HEAD_TO_HEAD = '/head-to-head'

/** Route path for the new match creation page. */
const ROUTE_NEW_MATCH = '/matches/new'

/**
 * Props for the NavbarClient component.
 */
interface NavbarClientProps {
  player: Player | null
}

/**
 * Renders the sticky top navigation bar, hiding the link corresponding to the active route.
 *
 * @param {NavbarClientProps} props - Component properties including the active player profile.
 * @returns {JSX.Element} Rendered sticky navigation header.
 */
export function NavbarClient({ player }: NavbarClientProps): JSX.Element {
  const router = useRouter()
  const currentPathname: string = usePathname()
  const supabase = createClient()

  /**
   * Signs out the current user and redirects to the home page.
   *
   * @returns {Promise<void>}
   */
  async function handleSignOut(): Promise<void> {
    await supabase.auth.signOut()
    router.push('/')
    router.refresh()
  }

  const playerShortLabel: string = player
    ? player.display_name.slice(0, NAVBAR_INITIALS_MAX_LENGTH)
    : ''

  const isOnLeaderboardPage: boolean = currentPathname === ROUTE_LEADERBOARD
  const isOnMatchesPage: boolean = currentPathname === ROUTE_MATCHES
  const isOnHeadToHeadPage: boolean = currentPathname === ROUTE_HEAD_TO_HEAD
  const isOnNewMatchPage: boolean = currentPathname === ROUTE_NEW_MATCH

  return (
    <header className="border-b border-[#efe9de]/[0.08] bg-[#161513]/95 sticky top-0 z-50">
      <nav
        aria-label="Navigation principale"
        className="max-w-5xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-3"
      >
        <Link
          href="/"
          className="inline-flex items-center gap-2 shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4cc38a]/70"
        >
          <BrandMark size={BRAND_MARK_NAV_SIZE_PX} />
          <span className="text-base sm:text-lg font-medium text-[#efe9de]">
            Baby-Ménil
          </span>
        </Link>

        <div className="flex items-center gap-1 sm:gap-2 overflow-x-auto py-1">
          {!isOnLeaderboardPage && (
            <Link href={ROUTE_LEADERBOARD} className="btn-ghost shrink-0">
              <span className="sm:hidden">Class.</span>
              <span className="hidden sm:inline">Classement</span>
            </Link>
          )}
          {!isOnMatchesPage && (
            <Link href={ROUTE_MATCHES} className="btn-ghost shrink-0">
              Matchs
            </Link>
          )}
          {!isOnHeadToHeadPage && (
            <Link href={ROUTE_HEAD_TO_HEAD} className="btn-ghost shrink-0">
              Face-à-face
            </Link>
          )}

          {player ? (
            <>
              {!isOnNewMatchPage && (
                <Link
                  href={ROUTE_NEW_MATCH}
                  className="btn-primary h-8 px-3 text-xs sm:text-sm shrink-0"
                >
                  <Plus size={NAV_ICON_SIZE_PX} strokeWidth={NAV_ICON_STROKE} />
                  <span className="hidden sm:inline">Nouveau match</span>
                  <span className="sm:hidden">Match</span>
                </Link>
              )}
              <Link
                href={`/profile/${player.id}`}
                className="inline-flex items-center gap-2 rounded-lg bg-[#262421] hover:bg-[#2e2b27] border border-[#efe9de]/[0.08] px-2 h-8 text-sm text-[#efe9de] transition-colors duration-150 ease-craft shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4cc38a]/70"
                title={player.display_name}
              >
                {player.avatar_url ? (
                  <Image
                    src={player.avatar_url}
                    alt={player.display_name}
                    width={NAVBAR_AVATAR_SIZE_PX}
                    height={NAVBAR_AVATAR_SIZE_PX}
                    className="rounded-md border border-[#efe9de]/10"
                  />
                ) : (
                  <span className="w-6 h-6 rounded-md bg-[#1c1a18] border border-[#efe9de]/10 flex items-center justify-center text-xs font-mono text-[#efe9de]">
                    {player.display_name[0]}
                  </span>
                )}
                <span className="hidden md:inline text-xs font-mono text-[#aaa398]">
                  {playerShortLabel}
                </span>
              </Link>
              <button
                type="button"
                onClick={handleSignOut}
                className="btn-ghost h-8 w-8 px-0 text-[#8a847a] hover:text-[#e05a4f] shrink-0"
                title="Se déconnecter"
                aria-label="Se déconnecter"
              >
                <LogOut size={NAV_ICON_SIZE_PX} strokeWidth={NAV_ICON_STROKE} />
              </button>
            </>
          ) : (
            <Link
              href="/auth/login"
              className="btn-primary h-8 px-3 text-xs sm:text-sm shrink-0"
            >
              Connexion
            </Link>
          )}
        </div>
      </nav>
    </header>
  )
}

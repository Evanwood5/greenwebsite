'use client'

import Link from 'next/link'
import Image from 'next/image'
import { usePathname, useRouter } from 'next/navigation'
import { useState, useRef, useEffect, useSyncExternalStore } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { supabase } from '@/lib/db/supabase'
import { TermsGate } from './TermsGate'
import { ResumeComingSoonModal } from './ResumeComingSoonModal'
import { needsTermsAcceptance } from '@/lib/utils/terms'
import { useResource } from '@/lib/utils/dataCache'
import { markViewed, useLastViewed } from '@/lib/utils/lastViewed'
import { preloadDashboard, trackedMatchesResource } from '@/lib/services/dashboardData'
import {
  readDashboardTheme,
  setDashboardTheme,
  subscribeDashboardTheme,
  type DashboardTheme,
} from '@/lib/utils/dashboardTheme'

// Sidebar pages that show an "unseen jobs" badge.
// '/resume' is temporarily excluded while resume matching is locked (see app/(dashboard)/resume/page.tsx).
const BADGE_PAGES = ['/tracking']

const badgeStyle: React.CSSProperties = {
  minWidth: '20px',
  height: '20px',
  borderRadius: '5px',
  background: 'var(--surface-active)',
  color: 'var(--text-secondary)',
  border: '1px solid var(--border-default)',
  fontSize: '11px',
  fontWeight: 600,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '0 6px',
  lineHeight: 1,
  fontVariantNumeric: 'tabular-nums',
}

function BriefcaseIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="7" width="20" height="14" rx="2"/>
      <path d="M16 7V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2"/>
    </svg>
  )
}

function TrendingUpIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/>
      <polyline points="17 6 23 6 23 12"/>
    </svg>
  )
}

function FileTextIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/>
      <polyline points="14 2 14 8 20 8"/>
      <line x1="16" y1="13" x2="8" y2="13"/>
      <line x1="16" y1="17" x2="8" y2="17"/>
    </svg>
  )
}

function BellIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9"/>
      <path d="M13.73 21a2 2 0 01-3.46 0"/>
    </svg>
  )
}

function BookmarkIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z"/>
    </svg>
  )
}

function SearchIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8"/>
      <line x1="21" y1="21" x2="16.65" y2="16.65"/>
    </svg>
  )
}

function ChevronsLeftIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="11 17 6 12 11 7"/>
      <polyline points="18 17 13 12 18 7"/>
    </svg>
  )
}

function ChevronsRightIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="13 17 18 12 13 7"/>
      <polyline points="6 17 11 12 6 7"/>
    </svg>
  )
}

function UserIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/>
      <circle cx="12" cy="7" r="4"/>
    </svg>
  )
}

function ChevronDownIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="6 9 12 15 18 9"/>
    </svg>
  )
}

function SunIcon({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="4"/>
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>
    </svg>
  )
}

function MoonIcon({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/>
    </svg>
  )
}

const HEADER_HEIGHT = 56

const navSections = [
  {
    header: 'Main',
    items: [
      { label: 'Jobs', href: '/jobs', icon: BriefcaseIcon },
      { label: 'Analytics', href: '/analytics', icon: TrendingUpIcon },
      { label: 'Updates', href: '/updates', icon: BellIcon },
    ],
  },
  {
    header: 'Custom',
    items: [
      { label: 'Resume', href: '/resume', icon: FileTextIcon },
      { label: 'Tracking', href: '/tracking', icon: SearchIcon },
      { label: 'Saved', href: '/saved', icon: BookmarkIcon },
    ],
  },
  {
    header: 'Settings',
    items: [
      { label: 'Account', href: '/account', icon: UserIcon },
    ],
  },
]

interface AppShellProps {
  children: React.ReactNode
}

export default function AppShell({ children }: AppShellProps) {
  const pathname = usePathname()
  const { user, signOut } = useAuth()
  const router = useRouter()
  const [collapsed, setCollapsed] = useState(false)
  const [profileMenuOpen, setProfileMenuOpen] = useState(false)
  const [showTermsGate, setShowTermsGate] = useState(false)
  // Resume matching is locked: the sidebar link shows a popup over the current
  // page instead of navigating, so closing it leaves the user where they were.
  const [showResumeSoon, setShowResumeSoon] = useState(false)
  const profileMenuRef = useRef<HTMLDivElement>(null)

  // Badges show how many jobs on the Resume / Tracking pages the user hasn't
  // seen yet: jobs in that page's list matched after their last visit. They
  // read the same cached lists the pages display, so they never exceed them.
  const trackedMatches = useResource(user?.id ? trackedMatchesResource(user.id) : null)
  const trackingLastViewed = useLastViewed(user?.id, '/tracking')
  const countUnseen = (jobs: { matched_at: string }[] | undefined, lastViewed: string | null) => {
    const seenUntil = lastViewed ? Date.parse(lastViewed) : -Infinity
    return jobs?.filter(j => Date.parse(j.matched_at) > seenUntil).length
  }
  const badges: Record<string, number | undefined> = {
    '/tracking': countUnseen(trackedMatches.data, trackingLastViewed),
  }

  // Opening Resume or Tracking marks its jobs as seen (badge resets to 0). We
  // mark again on leaving, so jobs that arrive while the page is open count as
  // seen too.
  useEffect(() => {
    const userId = user?.id
    if (!userId || !BADGE_PAGES.includes(pathname)) return
    markViewed(userId, pathname)
    return () => markViewed(userId, pathname)
  }, [user?.id, pathname])

  // Load Resume/Tracking/Saved data up front so those tabs open fully drawn.
  useEffect(() => {
    if (user?.id) preloadDashboard(user.id)
  }, [user?.id])

  useEffect(() => {
    if (!user?.id) return
    supabase
      .from('profiles')
      .select('terms_accepted_at')
      .eq('user_id', user.id)
      .single()
      .then(({ data }) => {
        if (needsTermsAcceptance(data?.terms_accepted_at ?? null)) {
          setShowTermsGate(true)
        }
      })
  }, [user?.id])

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false)
      }
    }
    if (profileMenuOpen) document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [profileMenuOpen])

  async function handleSignOut() {
    await signOut()
    router.push('/')
  }

  // Server render and first client render use 'dark'; the real value (set by the
  // inline script in app/layout.tsx) is picked up right after hydration.
  const theme = useSyncExternalStore<DashboardTheme>(subscribeDashboardTheme, readDashboardTheme, () => 'dark')
  const nextTheme: DashboardTheme = theme === 'dark' ? 'light' : 'dark'

  const sidebarWidth = collapsed ? 60 : 200

  return (
    <div className="theme-dashboard" style={{ display: 'flex', flexDirection: 'column', height: '100vh', overflow: 'hidden', background: 'var(--surface-app)' }}>
      {showTermsGate && user?.id && (
        <TermsGate userId={user.id} onAccepted={() => setShowTermsGate(false)} />
      )}
      {showResumeSoon && (
        <ResumeComingSoonModal onClose={() => setShowResumeSoon(false)} />
      )}

      {/* Full-width top navbar */}
      <header style={{
        height: HEADER_HEIGHT,
        background: 'rgb(var(--surface-app-rgb) / 0.85)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        display: 'flex',
        alignItems: 'center',
        flexShrink: 0,
        borderBottom: '1px solid var(--border-subtle)',
        zIndex: 50,
        padding: '0 20px',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: '8px', textDecoration: 'none', position: 'relative' }}>
            <div style={{
              position: 'absolute',
              width: '32px',
              height: '32px',
              background: 'rgb(var(--palette-green-500-rgb) / 0.15)',
              filter: 'blur(12px)',
              borderRadius: '50%',
              left: '-4px',
              top: '-4px',
              zIndex: -1
            }} />
            <Image
              src="/finally.png"
              alt="Greenify logo"
              width={26}
              height={37}
              style={{ display: 'block' }}
            />
            <span style={{
              color: 'var(--text-strong)',
              fontWeight: 700,
              fontSize: '17px',
              letterSpacing: '-0.02em',
              lineHeight: '1',
              display: collapsed ? 'none' : 'block'
            }}>
              Greenify
            </span>
          </Link>

          {!collapsed && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{ width: '1px', height: '16px', background: 'rgb(var(--ink-rgb) / 0.1)' }} />
              <span style={{
                color: 'rgb(var(--ink-rgb) / 0.45)',
                fontWeight: 500,
                fontSize: '14px',
                letterSpacing: '0.12em',
                textTransform: 'uppercase',
                fontFamily: "'ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', monospace",
              }}>
                Dashboard
              </span><span style={{ fontSize: '10px', fontWeight: 800, letterSpacing: '0.08em', color: 'var(--palette-orange-500)', border: '1.5px solid var(--palette-orange-500)', borderRadius: '5px', padding: '1px 5px', marginLeft: '6px', verticalAlign: 'middle' }}>BETA</span>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => setDashboardTheme(nextTheme)}
          aria-label={`Switch to ${nextTheme} mode`}
          title={`Switch to ${nextTheme} mode`}
          style={{
            marginLeft: 'auto',
            width: '34px',
            height: '34px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'var(--surface-hover)',
            backgroundClip: 'padding-box',
            border: '1px solid var(--border-strong)',
            borderRadius: '8px',
            color: 'var(--text-secondary)',
            cursor: 'pointer',
            transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
          }}
          onMouseOver={(e) => {
            e.currentTarget.style.background = 'var(--surface-active)'
            e.currentTarget.style.borderColor = 'rgb(var(--ink-rgb) / 0.3)'
          }}
          onMouseOut={(e) => {
            e.currentTarget.style.background = 'var(--surface-hover)'
            e.currentTarget.style.borderColor = 'var(--border-strong)'
          }}
        >
          {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
        </button>

        <div style={{ marginLeft: '8px', position: 'relative' }} ref={profileMenuRef}>
          <button
            onClick={() => setProfileMenuOpen(o => !o)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '4px 8px 4px 12px',
              background: profileMenuOpen ? 'rgb(var(--ink-rgb) / 0.07)' : 'rgb(var(--ink-rgb) / 0.03)',
              backgroundClip: 'padding-box',
              border: `1px solid ${profileMenuOpen ? 'rgb(var(--ink-rgb) / 0.3)' : 'var(--border-strong)'}`,
              borderRadius: '8px',
              cursor: 'pointer',
              transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
            }}
            onMouseOver={(e) => {
              if (!profileMenuOpen) {
                e.currentTarget.style.background = 'rgb(var(--ink-rgb) / 0.07)'
                e.currentTarget.style.borderColor = 'rgb(var(--ink-rgb) / 0.3)'
              }
            }}
            onMouseOut={(e) => {
              if (!profileMenuOpen) {
                e.currentTarget.style.background = 'rgb(var(--ink-rgb) / 0.03)'
                e.currentTarget.style.borderColor = 'var(--border-strong)'
              }
            }}
          >
            {user?.email && (
              <span style={{
                color: 'rgb(var(--ink-rgb) / 0.7)',
                fontSize: '12px',
                fontWeight: 500,
                letterSpacing: '0.01em',
              }}>
                {user.email.split('@')[0]}
              </span>
            )}
            <div style={{
              width: '26px',
              height: '26px',
              borderRadius: '6px',
              background: 'var(--surface-active)',
              border: '1px solid var(--border-strong)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'rgb(var(--ink-rgb) / 0.75)',
            }}>
              <UserIcon size={13} />
            </div>
            <div style={{ color: 'rgb(var(--ink-rgb) / 0.2)', marginRight: '2px' }}>
              <ChevronDownIcon size={11} />
            </div>
          </button>

          {profileMenuOpen && (
            <div style={{
              position: 'absolute',
              top: '42px',
              right: 0,
              background: 'rgb(var(--surface-raised-rgb) / 0.95)',
              backdropFilter: 'blur(16px)',
              border: '1px solid rgb(var(--ink-rgb) / 0.1)',
              borderRadius: '12px',
              overflow: 'hidden',
              minWidth: '180px',
              boxShadow: '0 12px 32px rgb(var(--shadow-rgb) / 0.4)',
              zIndex: 100,
              animation: 'fadeIn 0.2s ease-out',
            }}>
              <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border-subtle)' }}>
                <p style={{ color: 'var(--text-strong)', fontSize: '12px', fontWeight: 600, marginBottom: '2px' }}>{user?.email?.split('@')[0]}</p>
                <p style={{ color: 'rgb(var(--ink-rgb) / 0.4)', fontSize: '11px', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user?.email}</p>
              </div>
              <Link
                href="/account"
                onClick={() => setProfileMenuOpen(false)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '10px 16px',
                  color: 'var(--text-secondary)',
                  fontSize: '13px',
                  textDecoration: 'none',
                }}
                onMouseOver={(e) => (e.currentTarget.style.background = 'rgb(var(--ink-rgb) / 0.05)')}
                onMouseOut={(e) => (e.currentTarget.style.background = 'transparent')}
              >
                <UserIcon size={14} />
                Account
              </Link>
              <button
                onClick={handleSignOut}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  width: '100%',
                  padding: '10px 16px',
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--text-danger)',
                  fontSize: '13px',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
                onMouseOver={(e) => (e.currentTarget.style.background = 'rgb(var(--palette-red-400-rgb) / 0.07)')}
                onMouseOut={(e) => (e.currentTarget.style.background = 'transparent')}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/>
                  <polyline points="16 17 21 12 16 7"/>
                  <line x1="21" y1="12" x2="9" y2="12"/>
                </svg>
                Sign Out
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Body row */}
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>

        {/* Sidebar */}
        <aside style={{
          width: sidebarWidth,
          minWidth: sidebarWidth,
          height: '100%',
          background: 'var(--surface-panel)',
          borderRight: '1px solid var(--border-subtle)',
          display: 'flex',
          flexDirection: 'column',
          transition: 'width 200ms ease, min-width 200ms ease',
          overflow: 'hidden',
          flexShrink: 0,
        }}>

          <nav style={{ flex: 1, padding: '12px 8px', overflowY: 'auto', minHeight: 0 }}>
            {navSections.map((section, sIdx) => (
              <div key={section.header} style={{ marginBottom: sIdx < navSections.length - 1 ? '8px' : 0 }}>
                {!collapsed && (
                  <div style={{
                    color: 'var(--text-muted)',
                    fontSize: '10px',
                    fontWeight: 600,
                    letterSpacing: '0.08em',
                    textTransform: 'capitalize',
                    padding: '6px 12px 4px',
                  }}>
                    {section.header}
                  </div>
                )}
                {section.items.map((item) => {
              const Icon = item.icon
              const isActive = pathname === item.href
              const hasBadge = badges[item.href] !== undefined  // hidden until first count arrives
              const badgeCount = badges[item.href] ?? 0
              const badgeText = badgeCount > 99 ? '99+' : String(badgeCount)

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={item.href === '/resume' ? (e) => { e.preventDefault(); setShowResumeSoon(true) } : undefined}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '8px 12px',
                    borderRadius: '4px',
                    marginBottom: '2px',
                    background: isActive ? 'var(--surface-active)' : 'transparent',
                    color: isActive ? 'var(--text-strong)' : 'var(--text-tertiary)',
                    textDecoration: 'none',
                    fontSize: '13px',
                    fontWeight: isActive ? 500 : 400,
                    transition: 'background 150ms, color 150ms',
                    whiteSpace: 'nowrap',
                    overflow: 'visible',
                    cursor: 'pointer',
                    position: 'relative',
                  }}
                  onMouseOver={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.background = 'var(--surface-hover)'
                      e.currentTarget.style.color = 'var(--text-secondary)'
                    }
                  }}
                  onMouseOut={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.background = 'transparent'
                      e.currentTarget.style.color = 'var(--text-tertiary)'
                    }
                  }}
                >
                  <div style={{ flexShrink: 0, position: 'relative' }}>
                    <Icon size={18} />
                    {collapsed && hasBadge && (
                      <span style={{
                        ...badgeStyle,
                        position: 'absolute',
                        top: '-6px',
                        right: '-8px',
                        minWidth: '15px',
                        height: '15px',
                        borderRadius: '4px',
                        fontSize: '9px',
                        padding: '0 3px',
                        boxShadow: '0 0 0 1.5px var(--surface-panel)',
                      }}>
                        {badgeText}
                      </span>
                    )}
                  </div>

                  {!collapsed && item.label}

                  {!collapsed && hasBadge && (
                    <span style={{ ...badgeStyle, marginLeft: 'auto' }}>
                      {badgeText}
                    </span>
                  )}
                </Link>
              )
                })}
              </div>
            ))}
          </nav>

          <div style={{ padding: '10px 12px', borderTop: '1px solid rgb(var(--ink-rgb) / 0.05)' }}>
            <button
              onClick={() => setCollapsed(!collapsed)}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: collapsed ? 'center' : 'space-between',
                width: '100%',
                padding: '8px 10px',
                borderRadius: '7px',
                background: 'transparent',
                border: 'none',
                color: 'rgb(var(--ink-rgb) / 0.35)',
                fontSize: '13px',
                fontWeight: 500,
                cursor: 'pointer',
                transition: 'color 150ms',
              }}
              onMouseOver={(e) => { e.currentTarget.style.color = 'rgb(var(--ink-rgb) / 0.7)' }}
              onMouseOut={(e) => { e.currentTarget.style.color = 'rgb(var(--ink-rgb) / 0.35)' }}
            >
              {!collapsed && <span>Collapse</span>}
              {collapsed ? <ChevronsRightIcon /> : <ChevronsLeftIcon />}
            </button>
          </div>
        </aside>

        {/* Main content */}
        <main style={{ flex: 1, overflowY: 'auto', padding: '20px 28px', background: 'var(--surface-panel)' }}>
          {children}
        </main>

      </div>

    </div>
  )
}

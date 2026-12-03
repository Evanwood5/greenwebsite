'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { sectionHeadingStyle, sectionSubStyle } from '@/lib/utils/settings'
import { getUserOrgName } from '@/lib/services/profile'
import { ProfileCard, NotificationsCard } from './components'

export default function AccountPage() {
  const { user, signOut } = useAuth()
  const router = useRouter()
  const [university, setUniversity] = useState('—')

  useEffect(() => {
    if (!user?.id) return
    let cancelled = false
    getUserOrgName(user.id)
      .then((name) => { if (!cancelled) setUniversity(name ?? '—') })
      .catch(() => { if (!cancelled) setUniversity('—') })
    return () => { cancelled = true }
  }, [user?.id])

  async function handleSignOut() { await signOut(); router.push('/') }

  return (
    <>
      <div style={{ maxWidth: '980px', margin: '0 auto' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '16px' }}>
          <div>
            <h1 style={{ color: 'var(--text-strong)', fontSize: '18px', fontWeight: 600, marginBottom: '2px', letterSpacing: '-0.02em' }}>Account</h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '12px' }}>Manage your account and notifications</p>
          </div>
          <button onClick={handleSignOut} style={{ display: 'flex', alignItems: 'center', gap: '7px', padding: '8px 14px', background: 'transparent', border: '1px solid rgb(var(--palette-red-400-rgb) / 0.3)', borderRadius: '4px', color: 'var(--text-danger)', fontSize: '13px', fontWeight: 500, cursor: 'pointer', flexShrink: 0 }}
            onMouseOver={(e) => (e.currentTarget.style.background = 'rgb(var(--palette-red-400-rgb) / 0.07)')}
            onMouseOut={(e) => (e.currentTarget.style.background = 'transparent')}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>
            </svg>
            Sign Out
          </button>
        </div>

        <ProfileCard email={user?.email} university={university} />

        <h2 style={sectionHeadingStyle}>Custom Notifications</h2>
        <p style={sectionSubStyle}>Job alerts and updates — coming soon</p>

        <NotificationsCard email={user?.email} />
      </div>
    </>
  )
}
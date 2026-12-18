'use client'

import { useState, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { supabase } from '@/lib/db/supabase'
import { authFetch } from '@/lib/utils/authFetch'
import Navbar from '@/components/layout/Navbar'
import { panelCardStyle } from '@/lib/utils/auth'
import { ConfirmPanel, OtpInput, ResendLink } from './components'

function ConfirmContent() {
  const params = useSearchParams()
  const email = params.get('email') ?? ''
  const router = useRouter()

  const [code, setCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (code.length !== 6) {
      setError('Enter the full 6-digit code.')
      return
    }
    setLoading(true)
    setError('')

    const { error: verifyError } = await supabase.auth.verifyOtp({
      email,
      token: code,
      type: 'signup',
    })

    if (verifyError) {
      setError(verifyError.message)
      setLoading(false)
    } else {
      // Recorded on the server. If this fails, the terms gate asks again on the next page.
      await authFetch('/api/profile/accept-terms', { method: 'POST' }).catch(() => {})
      router.push('/jobs')
    }
  }

  return (
    <ConfirmPanel>
      <h1 style={{ color: 'var(--text-primary)', fontSize: '22px', fontWeight: 700, marginBottom: '6px' }}>
        Check your email
      </h1>
      <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '24px' }}>
        We sent a confirmation code to <strong>{email}</strong>.
      </p>

      <div style={{ background: '#FFF4E5', border: '1px solid #F5C28B', borderRadius: '8px', color: '#7A4A12', fontSize: '13px', padding: '10px 12px', marginTop: '-8px', marginBottom: '20px' }}>
        The code may go to your junk or spam folder.
      </div>

      <form onSubmit={handleSubmit}>
        <OtpInput value={code} onChange={setCode} disabled={loading} />

        {error && (
          <p style={{
            color: 'var(--palette-rust-600)',
            fontSize: '13px',
            marginBottom: '12px',
            padding: '10px 14px',
            background: 'rgb(var(--palette-rust-600-rgb, 180 40 40) / 0.08)',
            borderRadius: '10px',
          }}>
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading || code.length !== 6}
          style={{
            width: '100%',
            padding: '13px',
            borderRadius: '12px',
            border: 'none',
            background: 'var(--palette-forest-700)',
            color: 'var(--palette-white)',
            fontSize: '15px',
            fontWeight: 700,
            cursor: loading || code.length !== 6 ? 'default' : 'pointer',
            opacity: loading || code.length !== 6 ? 0.5 : 1,
          }}
        >
          {loading ? 'Verifying...' : 'Confirm Email'}
        </button>
      </form>

      <ResendLink email={email} disabled={loading} />
    </ConfirmPanel>
  )
}

export default function ConfirmPage() {
  return (
    <div
      className="theme-auth"
      style={{ minHeight: '100vh', background: 'var(--surface-app)', display: 'flex', flexDirection: 'column' }}
    >
      <Navbar />
      <main
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '30px 20px',
        }}
      >
        <Suspense fallback={null}>
          <ConfirmContent />
        </Suspense>
      </main>
    </div>
  )
}

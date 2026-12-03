'use client'

import { useEffect, useRef } from 'react'

// "Coming soon" popup for Resume Matching while the feature is locked.
// Used by the sidebar (opens over the current page) and by /resume itself
// (for direct visits). It never renders the real resume page.
export function ResumeComingSoonModal({
  onClose,
  closeLabel = 'Got it',
  dismissible = true,
}: {
  onClose: () => void
  closeLabel?: string
  // When true, Escape and clicking the backdrop also close the popup.
  dismissible?: boolean
}) {
  const backdropRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => { buttonRef.current?.focus() }, [])

  useEffect(() => {
    if (!dismissible) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [dismissible, onClose])

  return (
    <div
      ref={backdropRef}
      onClick={(e) => { if (dismissible && e.target === backdropRef.current) onClose() }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="resume-coming-soon-title"
      style={{
        position: 'fixed', inset: 0, zIndex: 9000,
        background: 'rgb(var(--palette-black-rgb) / 0.6)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: '20px',
      }}
    >
      <div style={{
        background: 'var(--surface-raised)',
        border: '1px solid rgb(var(--ink-rgb) / 0.14)',
        borderRadius: '4px',
        padding: '28px',
        maxWidth: '420px',
        width: '100%',
        textAlign: 'center',
        boxShadow: '0 24px 64px rgb(var(--shadow-rgb) / 0.55), inset 0 1px 0 rgb(var(--ink-rgb) / 0.08)',
      }}>
        <div style={{
          width: '44px', height: '44px', margin: '0 auto 14px',
          borderRadius: '4px', background: 'rgb(var(--ink-rgb) / 0.05)', border: '1px solid rgb(var(--ink-rgb) / 0.08)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: 'var(--text-tertiary)',
        }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>
          </svg>
        </div>
        <h2 id="resume-coming-soon-title" style={{ color: 'var(--text-strong)', fontSize: '17px', fontWeight: 600, marginBottom: '8px', letterSpacing: '-0.01em' }}>
          Resume Matching is coming soon
        </h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '13px', lineHeight: 1.6, marginBottom: '22px' }}>
          We&apos;re putting the finishing touches on matching your resume to live jobs. This feature will be available shortly. In the meantime, browse jobs or set up tracking to get matched listings.
        </p>
        <button
          ref={buttonRef}
          onClick={onClose}
          style={{
            width: '100%', padding: '10px 14px', borderRadius: '4px', border: 'none',
            background: 'var(--accent)', color: 'var(--accent-contrast)',
            fontSize: '13px', fontWeight: 600, cursor: 'pointer',
          }}
          onMouseOver={(e) => (e.currentTarget.style.background = 'var(--accent-hover)')}
          onMouseOut={(e) => (e.currentTarget.style.background = 'var(--accent)')}
        >
          {closeLabel}
        </button>
      </div>
    </div>
  )
}

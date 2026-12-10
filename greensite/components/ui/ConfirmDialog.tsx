'use client'

import { useEffect, useRef, useState } from 'react'

// Generic "are you sure?" popup. Styled to match ResumeComingSoonModal.
// onConfirm may be async: the buttons are disabled while it runs, the dialog
// closes on success, and an error message is shown inside it on failure.
export function ConfirmDialog({
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  danger = false,
  onConfirm,
  onCancel,
}: {
  title: string
  message?: React.ReactNode
  confirmLabel?: string
  cancelLabel?: string
  danger?: boolean
  onConfirm: () => void | Promise<void>
  onCancel: () => void
}) {
  const backdropRef = useRef<HTMLDivElement>(null)
  const cancelRef = useRef<HTMLButtonElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Focus Cancel, not the destructive action, so a stray Enter doesn't confirm.
  useEffect(() => { cancelRef.current?.focus() }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !busy) onCancel() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [busy, onCancel])

  const handleConfirm = async () => {
    setBusy(true)
    setError(null)
    try {
      await onConfirm()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
      setBusy(false)
    }
  }

  const confirmBg = danger ? 'var(--palette-red-500)' : 'var(--accent)'

  return (
    <div
      ref={backdropRef}
      onClick={(e) => { if (!busy && e.target === backdropRef.current) onCancel() }}
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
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
        padding: '24px',
        maxWidth: '400px',
        width: '100%',
        boxShadow: '0 24px 64px rgb(var(--shadow-rgb) / 0.55), inset 0 1px 0 rgb(var(--ink-rgb) / 0.08)',
      }}>
        <h2 id="confirm-dialog-title" style={{ color: 'var(--text-strong)', fontSize: '16px', fontWeight: 600, marginBottom: '8px', letterSpacing: '-0.01em' }}>
          {title}
        </h2>
        {message && (
          <div style={{ color: 'var(--text-soft)', fontSize: '13px', lineHeight: 1.6, marginBottom: '20px' }}>
            {message}
          </div>
        )}
        {error && (
          <div style={{ color: 'var(--text-danger-soft)', fontSize: '12px', marginBottom: '14px' }}>{error}</div>
        )}
        <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
          <button
            ref={cancelRef}
            onClick={onCancel}
            disabled={busy}
            style={{
              padding: '8px 14px', borderRadius: '4px',
              border: '1px solid var(--border-strong)', background: 'rgb(var(--ink-rgb) / 0.05)',
              color: 'var(--text-soft)', fontSize: '13px', fontWeight: 500,
              cursor: busy ? 'not-allowed' : 'pointer', opacity: busy ? 0.6 : 1,
            }}
          >
            {cancelLabel}
          </button>
          <button
            onClick={handleConfirm}
            disabled={busy}
            style={{
              padding: '8px 14px', borderRadius: '4px', border: 'none',
              background: confirmBg, color: danger ? 'var(--palette-white)' : 'var(--accent-contrast)',
              fontSize: '13px', fontWeight: 600,
              cursor: busy ? 'not-allowed' : 'pointer', opacity: busy ? 0.6 : 1,
            }}
          >
            {busy ? 'Working…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}

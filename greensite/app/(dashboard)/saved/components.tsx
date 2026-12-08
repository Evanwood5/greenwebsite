'use client'

import { useState, useCallback } from 'react'
import { updateJobStatus, updateJobNotes } from '@/lib/services/savedJobs'
import { useAuth } from '@/contexts/AuthContext'
import { setResource } from '@/lib/utils/dataCache'
import { savedJobsResource } from '@/lib/services/dashboardData'
import { JobStatus, SavedJob, STATUS_OPTIONS, STATUS_STYLE, formatDate } from '@/lib/types/saved'
import LinkedInButton from '@/components/ui/LinkedInButton'

export function StatCard({ label, count }: { label: string; count: number }) {
  return (
    <div style={{
      backgroundColor: 'rgb(var(--ink-rgb) / 0.03)',
      backgroundClip: 'padding-box',
      border: '1px solid var(--border-strong)',
      borderRadius: '4px',
      padding: '12px 14px',
      minWidth: 0,
    }}>
      <p style={{ color: 'var(--text-soft)', fontSize: '11px', fontWeight: 600, letterSpacing: '0.08em', marginBottom: '6px', textTransform: 'uppercase' }}>
        {label}
      </p>
      <p style={{ color: 'var(--text-secondary)', fontSize: '24px', fontWeight: 700, lineHeight: 1 }}>{count}</p>
    </div>
  )
}

export function StatusDropdown({
  savedJobId,
  current,
  onChange,
}: {
  savedJobId: number
  current: JobStatus
  onChange: (id: number, status: JobStatus) => void
}) {
  const [loading, setLoading] = useState(false)
  const style = STATUS_STYLE[current]

  const handleChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const next = e.target.value as JobStatus
    setLoading(true)
    try {
      await updateJobStatus(savedJobId, next)
      onChange(savedJobId, next)
    } finally {
      setLoading(false)
    }
  }

  return (
    <select
      value={current}
      onChange={handleChange}
      disabled={loading}
      style={{
        backgroundColor: style.background,
        color: style.color,
        backgroundClip: 'padding-box',
        border: `1px solid ${style.border}`,
        borderRadius: '4px',
        padding: '4px 8px',
        fontSize: '12px',
        fontWeight: 600,
        cursor: 'pointer',
        outline: 'none',
        opacity: loading ? 0.6 : 1,
      }}
    >
      {STATUS_OPTIONS.map(s => (
        <option key={s} value={s} style={{ background: 'var(--surface-elevated)', color: 'var(--text-primary)' }}>{s}</option>
      ))}
    </select>
  )
}

export function NotesCell({ savedJobId, initial }: { savedJobId: number; initial: string | null }) {
  const userId = useAuth().user?.id
  const [value, setValue] = useState(initial ?? '')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  const save = useCallback(async (text: string) => {
    setSaving(true)
    setSaved(false)
    await updateJobNotes(savedJobId, text)
    // Keep the cached saved-jobs list in sync so the note is still there when
    // you come back to this tab.
    if (userId) {
      setResource(savedJobsResource(userId), prev =>
        (prev ?? []).map(j => j.saved_job_id === savedJobId ? { ...j, notes: text } : j))
    }
    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 1500)
  }, [savedJobId, userId])

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      save(value)
      ;(e.target as HTMLTextAreaElement).blur()
    }
  }

  const borderColor = saved ? 'rgb(var(--palette-green-400-rgb) / 0.3)' : 'var(--border-strong)'

  return (
    <textarea
      value={value}
      onChange={e => setValue(e.target.value)}
      onBlur={() => save(value)}
      onKeyDown={handleKeyDown}
      placeholder="Add a note... (Enter to save)"
      rows={2}
      style={{
        background: 'var(--surface-panel)',
        border: `1px solid ${borderColor}`,
        borderRadius: '4px',
        color: 'var(--text-soft)',
        fontSize: '12px',
        padding: '6px 8px',
        width: '100%',
        resize: 'vertical',
        outline: 'none',
        lineHeight: '1.4',
        fontFamily: 'inherit',
        boxSizing: 'border-box',
        transition: 'border-color 0.2s',
      }}
    />
  )
}

export function JobsTable({
  jobs,
  onStatusChange,
  onDelete,
}: {
  jobs: SavedJob[]
  onStatusChange: (id: number, status: JobStatus) => void
  onDelete: (id: number) => void
}) {

  
  return (
    <div style={{ backgroundColor: 'var(--surface-raised)', backgroundClip: 'padding-box', border: '1px solid var(--border-strong)', borderRadius: '4px', overflow: 'hidden' }}>
      {/* Column headers */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '2fr 110px 130px 1.2fr 80px',
        gap: '12px',
        padding: '10px 16px',
        borderBottom: '1px solid var(--border-strong)',
      }}>
        {['Job', 'Saved', 'Status', 'Notes', ''].map(h => (
          <span key={h} style={{ color: 'var(--text-soft)', fontSize: '9px', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase' }}>{h}</span>
        ))}
      </div>

      {/* Rows */}
      {jobs.map((job, i) => (
        <div
          key={job.saved_job_id}
          style={{
            display: 'grid',
            gridTemplateColumns: '2fr 110px 130px 1.2fr 80px',
            gap: '12px',
            padding: '12px 16px',
            alignItems: 'start',
            borderBottom: i < jobs.length - 1 ? '1px solid rgb(var(--ink-rgb) / 0.05)' : 'none',
          }}
        >
          {/* Job title + company */}
          <div style={{ minWidth: 0, paddingTop: '2px' }}>
            <a
              href={job.job_href ?? '#'}
              target="_blank"
              rel="noreferrer"
              style={{ color: 'var(--text-secondary)', fontSize: '13px', fontWeight: 500, textDecoration: 'none', display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
            >
              {job.job_title ?? 'Untitled'}
            </a>
            <span style={{ color: 'var(--text-soft)', fontSize: '11px' }}>
              {[job.company_name, job.locations?.length ? job.locations.join(', ') : null, job.is_remote ? 'Remote' : null].filter(Boolean).join(' · ')}
            </span>
          </div>

          {/* Date saved */}
          <span style={{ color: 'var(--text-soft)', fontSize: '12px', paddingTop: '4px' }}>{formatDate(job.saved_at)}</span>

          {/* Status dropdown */}
          <div style={{ paddingTop: '2px' }}>
            <StatusDropdown savedJobId={job.saved_job_id} current={job.status} onChange={onStatusChange} />
          </div>

          {/* Notes */}
          <NotesCell savedJobId={job.saved_job_id} initial={job.notes} />

          {/* Actions */}
          <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end', paddingTop: '2px' }}>
            <LinkedInButton companyName={job.company_name} />
            <button
              onClick={() => onDelete(job.saved_job_id)}
              title="Remove"
              style={{ background: 'none', border: '1px solid var(--border-strong)', borderRadius: '4px', color: 'var(--text-soft)', fontSize: '14px', cursor: 'pointer', padding: '2px 7px', lineHeight: 1 }}
            >
              ×
            </button>
          </div>
        </div>
      ))}
    </div>
  )
}

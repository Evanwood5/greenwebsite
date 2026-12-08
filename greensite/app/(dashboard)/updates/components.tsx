'use client'

import { useState } from 'react'
import { CompanyRow, CurrentUpdate, FutureGoal, GoalStatus } from '@/lib/types/updates'
import { companyInitials, formatUpdateDate } from '@/lib/utils/updates'

const cardStyle: React.CSSProperties = {
  backgroundColor: 'var(--surface-raised)',
  backgroundClip: 'padding-box',
  borderRadius: 4,
  border: '1px solid var(--border-strong)',
  color: 'var(--text-secondary)',
  overflow: 'hidden',
}

const cardHeaderStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 12,
  padding: '14px 16px',
  borderBottom: '1px solid var(--border-strong)',
}

const cardTitleStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  fontSize: 13,
  fontWeight: 600,
  color: 'var(--text-strong)',
}

const cardMetaStyle: React.CSSProperties = { fontSize: 11, color: 'var(--text-soft)', whiteSpace: 'nowrap' }

const rowDivider = '1px solid rgb(var(--ink-rgb) / 0.05)'

function Dot({ color }: { color: string }) {
  return <span style={{ width: 7, height: 7, borderRadius: '50%', background: color, flexShrink: 0 }} />
}

export function UpdatesHeader() {
  return (
    <div style={{ marginBottom: 20 }}>
      <h1 style={{ fontSize: 20, fontWeight: 600, color: 'var(--text-strong)', marginBottom: 4 }}>Updates</h1>
      <p style={{ fontSize: 13, color: 'var(--text-soft)' }}>
        Companies Greenify pulls jobs from, and what&apos;s new in the app
      </p>
    </div>
  )
}

export function TrackedCompaniesCard({
  companies,
  loading,
  error,
}: {
  companies: CompanyRow[]
  loading: boolean
  error: boolean
}) {
  const [query, setQuery] = useState('')
  // Names are stored display-ready ("RTX", "Rolls-Royce"), so show them as-is.
  const named = companies.map(c => ({ key: c.company_name, name: c.company_name.trim() }))
  const q = query.trim().toLowerCase()
  const visible = q ? named.filter(c => c.name.toLowerCase().includes(q)) : named

  return (
    <div style={cardStyle}>
      <div style={cardHeaderStyle}>
        <div style={cardTitleStyle}>Companies Greenify tracks</div>
        {!loading && !error && (
          <div style={cardMetaStyle}>
            {companies.length} {companies.length === 1 ? 'company' : 'companies'}
          </div>
        )}
      </div>

      {!loading && !error && companies.length > 0 && (
        <div style={{ padding: '12px 16px 4px' }}>
          <input
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search companies..."
            aria-label="Search tracked companies"
            style={{
              width: '100%',
              padding: '7px 10px',
              fontSize: 12,
              borderRadius: 4,
              border: '1px solid var(--border-strong)',
              backgroundColor: 'rgb(var(--ink-rgb) / 0.03)',
              backgroundClip: 'padding-box',
              color: 'var(--text-strong)',
              outline: 'none',
            }}
          />
        </div>
      )}

      <div style={{ padding: '4px 16px 8px' }}>
        {loading ? (
          <EmptyRow text="Loading..." />
        ) : error ? (
          <EmptyRow text="Couldn't load companies" danger />
        ) : companies.length === 0 ? (
          <EmptyRow text="No companies yet" />
        ) : visible.length === 0 ? (
          <EmptyRow text={`No tracked company matches "${query.trim()}"`} />
        ) : (
          visible.map((company, i) => (
            <div
              key={company.key}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: '9px 0',
                borderBottom: i < visible.length - 1 ? rowDivider : 'none',
              }}
            >
              <div
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 4,
                  background: 'rgb(var(--ink-rgb) / 0.07)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 10,
                  fontWeight: 700,
                  color: 'var(--text-strong)',
                  flexShrink: 0,
                }}
              >
                {companyInitials(company.name)}
              </div>
              <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-strong)' }}>{company.name}</div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}

function EmptyRow({ text, danger }: { text: string; danger?: boolean }) {
  return (
    <div style={{ padding: '24px 0', textAlign: 'center', fontSize: 12, color: danger ? 'var(--text-danger)' : 'var(--text-soft)' }}>
      {text}
    </div>
  )
}

function ItemRow({ title, description, right, last }: { title: string; description: string; right: React.ReactNode; last: boolean }) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, padding: '12px 0', borderBottom: last ? 'none' : rowDivider }}>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-strong)', marginBottom: 3 }}>{title}</div>
        {description && <div style={{ fontSize: 12, color: 'var(--text-soft)', lineHeight: 1.45 }}>{description}</div>}
      </div>
      <div style={{ flexShrink: 0 }}>{right}</div>
    </div>
  )
}

export function CurrentUpdatesCard({ updates }: { updates: CurrentUpdate[] }) {
  return (
    <div style={cardStyle}>
      <div style={cardHeaderStyle}>
        <div style={cardTitleStyle}>
          <Dot color="var(--text-success)" />
          Current updates
        </div>
        <div style={cardMetaStyle}>Just shipped</div>
      </div>
      <div style={{ padding: '0 16px' }}>
        {updates.length === 0 ? (
          <EmptyRow text="Nothing shipped yet" />
        ) : (
          updates.map((u, i) => (
            <ItemRow
              key={`${u.title}-${i}`}
              title={u.title}
              description={u.description}
              last={i === updates.length - 1}
              right={<span style={cardMetaStyle}>{formatUpdateDate(u.date)}</span>}
            />
          ))
        )}
      </div>
    </div>
  )
}

const STATUS_STYLES: Record<GoalStatus, { label: string; color: string; channel: string }> = {
  'in-progress': { label: 'In progress', color: 'var(--text-warning)', channel: 'var(--goal-in-progress-rgb)' },
  planned: { label: 'Planned', color: 'var(--text-soft)', channel: 'var(--goal-planned-rgb)' },
  exploring: { label: 'Exploring', color: 'var(--text-violet)', channel: 'var(--goal-exploring-rgb)' },
}

function StatusPill({ status }: { status: GoalStatus }) {
  const s = STATUS_STYLES[status]
  return (
    <span
      style={{
        display: 'inline-block',
        padding: '2px 8px',
        borderRadius: 999,
        fontSize: 10,
        fontWeight: 600,
        color: s.color,
        background: `rgb(${s.channel} / 0.12)`,
        border: `1px solid rgb(${s.channel} / 0.2)`,
        whiteSpace: 'nowrap',
      }}
    >
      {s.label}
    </span>
  )
}

export function FutureGoalsCard({ goals }: { goals: FutureGoal[] }) {
  return (
    <div style={cardStyle}>
      <div style={cardHeaderStyle}>
        <div style={cardTitleStyle}>
          <Dot color="var(--roadmap-dot)" />
          Future goals
        </div>
        <div style={cardMetaStyle}>Roadmap</div>
      </div>
      <div style={{ padding: '0 16px' }}>
        {goals.length === 0 ? (
          <EmptyRow text="No goals listed" />
        ) : (
          goals.map((g, i) => (
            <ItemRow
              key={`${g.title}-${i}`}
              title={g.title}
              description={g.description}
              last={i === goals.length - 1}
              right={<StatusPill status={g.status} />}
            />
          ))
        )}
      </div>
    </div>
  )
}

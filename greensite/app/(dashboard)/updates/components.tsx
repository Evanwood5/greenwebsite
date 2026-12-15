'use client'

import Image from 'next/image'
import { CurrentUpdate, FutureGoal, GoalStatus } from '@/lib/types/updates'
import { DISCORD_URL, formatUpdateDate } from '@/lib/utils/updates'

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

const rowDivider = '1px solid var(--border-strong)'

const sectionGap = 16

function Dot({ color }: { color: string }) {
  return <span style={{ width: 7, height: 7, borderRadius: '50%', background: color, flexShrink: 0 }} />
}

export function UpdatesHeader() {
  return (
    <div style={{ marginBottom: 20 }}>
      <h1 style={{ fontSize: 20, fontWeight: 600, color: 'var(--text-strong)', marginBottom: 4 }}>Updates</h1>
      <p style={{ fontSize: 13, color: 'var(--text-soft)' }}>
        What&apos;s new in Greenify and what&apos;s coming next
      </p>
    </div>
  )
}

function EmptyRow({ text }: { text: string }) {
  return (
    <div style={{ padding: '24px 0', textAlign: 'center', fontSize: 12, color: 'var(--text-soft)' }}>
      {text}
    </div>
  )
}

// "Just shipped": a label row, then one small card per update, side by side.
export function JustShipped({ updates }: { updates: CurrentUpdate[] }) {
  return (
    <section style={{ marginBottom: sectionGap }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 10 }}>
        <h2 style={cardTitleStyle}>
          <Dot color="var(--text-success)" />
          Just shipped
        </h2>
        {updates.length > 0 && (
          <span style={cardMetaStyle}>{updates.length} {updates.length === 1 ? 'update' : 'updates'}</span>
        )}
      </div>
      {updates.length === 0 ? (
        <div style={cardStyle}><EmptyRow text="Nothing shipped yet" /></div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12 }}>
          {updates.map((u, i) => (
            <div key={`${u.title}-${i}`} style={{ ...cardStyle, padding: '14px 16px' }}>
              {u.date && <div style={{ ...cardMetaStyle, marginBottom: 6 }}>{formatUpdateDate(u.date)}</div>}
              <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-strong)', marginBottom: 3 }}>{u.title}</div>
              {u.description && <div style={{ fontSize: 12, color: 'var(--text-soft)', lineHeight: 1.45 }}>{u.description}</div>}
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

const STATUS_STYLES: Record<GoalStatus, { label: string; color: string; channel: string }> = {
  'in-progress': { label: 'In progress', color: 'var(--text-warning)', channel: 'var(--goal-in-progress-rgb)' },
  planned: { label: 'Planned', color: 'var(--text-soft)', channel: 'var(--goal-planned-rgb)' },
  exploring: { label: 'Exploring', color: 'var(--text-violet)', channel: 'var(--goal-exploring-rgb)' },
  later: { label: 'Later', color: 'var(--text-soft)', channel: 'var(--goal-planned-rgb)' },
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

// One roadmap column ("Short term" / "Long term"): header, then a row per goal.
export function RoadmapCard({ title, meta, dotColor, goals }: { title: string; meta: string; dotColor: string; goals: FutureGoal[] }) {
  return (
    <div style={cardStyle}>
      <div style={cardHeaderStyle}>
        <div style={cardTitleStyle}>
          <Dot color={dotColor} />
          {title}
        </div>
        <div style={cardMetaStyle}>{meta}</div>
      </div>
      {goals.length === 0 ? (
        <EmptyRow text="Nothing here yet" />
      ) : (
        goals.map((g, i) => (
          <div
            key={`${g.title}-${i}`}
            style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, padding: '12px 16px', borderBottom: i < goals.length - 1 ? rowDivider : 'none' }}
          >
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-strong)', marginBottom: 3 }}>{g.title}</div>
              {g.description && <div style={{ fontSize: 12, color: 'var(--text-soft)', lineHeight: 1.45 }}>{g.description}</div>}
            </div>
            <div style={{ flexShrink: 0 }}><StatusPill status={g.status} /></div>
          </div>
        ))
      )}
    </div>
  )
}

export function DiscordCard() {
  return (
    <div style={{ ...cardStyle, display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 16, padding: '18px 20px', marginTop: sectionGap }}>
      <div
        style={{
          width: 44,
          height: 44,
          borderRadius: 8,
          background: 'rgb(var(--palette-discord-500-rgb) / 0.12)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        <Image src="/disc.png" alt="" width={22} height={16} />
      </div>
      <div style={{ flex: '1 1 260px', minWidth: 0 }}>
        <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-strong)', marginBottom: 3 }}>Talk to the devs directly</div>
        <div style={{ fontSize: 12, color: 'var(--text-soft)', lineHeight: 1.45 }}>
          Join the Greenify Discord to share feedback, suggest features, or connect with other job seekers.
        </div>
      </div>
      <a
        href={DISCORD_URL}
        target="_blank"
        rel="noopener noreferrer"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 8,
          height: 34,
          padding: '0 14px',
          borderRadius: 4,
          border: '1px solid var(--border-strong)',
          background: 'rgb(var(--ink-rgb) / 0.05)',
          color: 'var(--text-strong)',
          fontSize: 13,
          fontWeight: 600,
          textDecoration: 'none',
          whiteSpace: 'nowrap',
          flexShrink: 0,
          transition: 'background 150ms',
        }}
        onMouseEnter={e => { e.currentTarget.style.background = 'rgb(var(--ink-rgb) / 0.1)' }}
        onMouseLeave={e => { e.currentTarget.style.background = 'rgb(var(--ink-rgb) / 0.05)' }}
      >
        Join Discord
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6" />
          <polyline points="15 3 21 3 21 9" />
          <line x1="10" y1="14" x2="21" y2="3" />
        </svg>
      </a>
    </div>
  )
}

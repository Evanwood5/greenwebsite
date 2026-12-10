'use client'

// Green "Apply" icon button that opens the job posting in a new tab.
// Shared by the Jobs table and the Saved Jobs table so they look the same.
export default function ApplyButton({ href, size = 28 }: { href: string | null | undefined; size?: number }) {
  if (!href) return <span style={{ color: 'var(--text-subtle)', fontSize: '12px', width: size, textAlign: 'center' }}>—</span>

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Apply for job"
      title="Apply"
      style={{
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
        width: size, height: size, background: 'rgb(var(--palette-green-500-rgb) / 0.1)',
        color: 'var(--text-brand)', borderRadius: '5px',
        textDecoration: 'none', border: '1px solid rgb(var(--palette-green-500-rgb) / 0.2)',
        transition: 'background 150ms', flexShrink: 0,
      }}
      onMouseEnter={(e) => (e.currentTarget.style.background = 'rgb(var(--palette-green-500-rgb) / 0.18)')}
      onMouseLeave={(e) => (e.currentTarget.style.background = 'rgb(var(--palette-green-500-rgb) / 0.1)')}
    >
      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6" />
        <polyline points="15 3 21 3 21 9" />
        <line x1="10" y1="14" x2="21" y2="3" />
      </svg>
    </a>
  )
}

'use client'

import { useState, useEffect, useRef } from 'react'
import { FilterOptions } from '@/lib/types/jobs'
import { fetchSubfields } from '@/lib/services/fields'

interface DropdownOption { label: string; value: string; icon?: React.ReactNode; iconColor?: string }

// When nothing is picked the button shows `placeholder` (e.g. "Category"); the
// menu's first option (e.g. "All Categories") clears the choice.
function DropdownSelect({ value, onChange, options, disabled, placeholder, ariaLabel }: { value: string; onChange: (v: string) => void; options: DropdownOption[]; disabled?: boolean; placeholder?: string; ariaLabel?: string }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const selected = options.find(o => o.value === value) ?? options[0]
  const hasValue = Boolean(value)

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    if (open) document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [open])

  return (
    <div ref={ref} style={{ position: 'relative', width: '100%', opacity: disabled ? 0.45 : 1 }}>
      <button
        type="button"
        aria-label={ariaLabel}
        aria-expanded={open}
        disabled={disabled}
        onClick={() => setOpen(o => !o)}
        style={{
          width: '100%',
          height: '34px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 10px',
          borderRadius: '4px',
          border: hasValue
            ? '1px solid rgb(var(--ink-rgb) / 0.18)'
            : `1px solid ${open ? 'rgb(var(--ink-rgb) / 0.3)' : 'var(--border-strong)'}`,
          background: hasValue
            ? 'rgb(var(--ink-rgb) / 0.07)'
            : open ? 'rgb(var(--ink-rgb) / 0.06)' : 'rgb(var(--ink-rgb) / 0.03)',
          color: hasValue ? 'var(--text-secondary)' : open ? 'var(--text-secondary)' : 'var(--text-soft)',
          fontSize: '13px',
          cursor: disabled ? 'not-allowed' : 'pointer',
          textAlign: 'left',
          transition: 'border-color 150ms, background 150ms, color 150ms',
          gap: '6px',
        }}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0, overflow: 'hidden' }}>
          {selected.icon && (
            <span style={{ flexShrink: 0, color: hasValue ? 'var(--text-secondary)' : selected.iconColor ?? 'var(--text-soft)', display: 'flex', alignItems: 'center' }}>
              {selected.icon}
            </span>
          )}
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{hasValue || !placeholder ? selected.label : placeholder}</span>
        </span>
        <svg
          width="11" height="11" viewBox="0 0 24 24" fill="none"
          stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
          style={{ flexShrink: 0, color: hasValue ? 'var(--text-soft)' : 'var(--text-soft)', transition: 'transform 150ms', transform: open ? 'rotate(180deg)' : 'rotate(0deg)' }}
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {open && (
        <div style={{
          position: 'absolute',
          top: 'calc(100% + 4px)',
          left: 0,
          minWidth: '100%',
          width: 'max-content',
          maxWidth: '260px',
          background: 'var(--surface-panel)',
          border: '1px solid rgb(var(--ink-rgb) / 0.12)',
          borderRadius: '4px',
          boxShadow: '0 8px 24px rgb(var(--shadow-rgb) / 0.5)',
          zIndex: 100,
          overflow: 'hidden',
          maxHeight: '260px',
          overflowY: 'auto',
        }}>
          {options.map(opt => {
            const isActive = opt.value === value
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => { onChange(opt.value); setOpen(false) }}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  textAlign: 'left',
                  padding: '8px 10px',
                  fontSize: '12px',
                  background: isActive ? 'rgb(var(--ink-rgb) / 0.08)' : 'transparent',
                  color: isActive ? 'var(--text-strong)' : 'var(--text-soft)',
                  border: 'none',
                  cursor: 'pointer',
                  transition: 'background 100ms',
                }}
                onMouseEnter={e => { if (!isActive) (e.currentTarget as HTMLButtonElement).style.background = 'rgb(var(--ink-rgb) / 0.05)' }}
                onMouseLeave={e => { if (!isActive) (e.currentTarget as HTMLButtonElement).style.background = 'transparent' }}
              >
                {opt.icon && (
                  <span style={{ flexShrink: 0, color: opt.iconColor ?? 'var(--text-soft)', display: 'flex', alignItems: 'center' }}>
                    {opt.icon}
                  </span>
                )}
                {opt.label}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

const CATEGORY_OPTIONS: DropdownOption[] = [
  { label: 'All Categories', value: '' },
  {
    label: 'Tech', value: 'Tech', iconColor: 'var(--text-info)',
    icon: <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>,
  },
  {
    label: 'Engineering', value: 'Engineering', iconColor: 'var(--palette-orange-500)',
    icon: <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/></svg>,
  },
  {
    label: 'Health', value: 'Health', iconColor: 'var(--palette-rose-500)',
    icon: <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>,
  },
  {
    label: 'Business', value: 'Business', iconColor: 'var(--text-violet)',
    icon: <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>,
  },
  {
    label: 'Science', value: 'Science', iconColor: 'var(--palette-green-500)',
    icon: <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 2h6M10 2v4l-4 7a4 4 0 004 4h4a4 4 0 004-4l-4-7V2"/></svg>,
  },
]

// Each control grows to share the row; the row wraps on narrow screens.
const controlCell: React.CSSProperties = { flex: '1 1 110px', minWidth: 0 }

export interface JobStat { label: string; value: string }

// Stats line + every filter in one bar across the top of the job list. It sits
// in a sticky wrapper so it follows the user down the page.
export function FilterBar({
  stats,
  companyCount,
  filters,
  searchInput,
  onSearchInputChange,
  onFilterChange,
  onClear,
  michiganCities,
}: {
  stats: JobStat[]
  companyCount: number | null
  filters: FilterOptions
  searchInput: string
  onSearchInputChange: (v: string) => void
  onFilterChange: (key: keyof FilterOptions, value: string) => void
  onClear: () => void
  michiganCities: string[]
}) {
  const activeFilterCount = [filters.category, filters.subCategory, filters.level, filters.jobType, filters.isRemote, filters.location, filters.searchTerm].filter(Boolean).length

  // Sub-categories are stored with the category they belong to, so a stale list
  // is never shown after the category changes.
  const [loadedSubfields, setLoadedSubfields] = useState<{ category: string; list: string[] }>({ category: '', list: [] })
  useEffect(() => {
    const category = filters.category
    if (!category) return
    let cancelled = false
    fetchSubfields(category)
      .then(list => { if (!cancelled) setLoadedSubfields({ category, list }) })
      .catch(() => { if (!cancelled) setLoadedSubfields({ category, list: [] }) })
    return () => { cancelled = true }
  }, [filters.category])
  const subfields = filters.category && loadedSubfields.category === filters.category ? loadedSubfields.list : []

  return (
    <div style={{
      backgroundColor: 'var(--surface-raised)',
      backgroundClip: 'padding-box',
      borderRadius: '4px',
      border: '1px solid var(--border-strong)',
      padding: '12px 14px',
      boxShadow: '0 6px 16px -10px rgb(var(--shadow-rgb) / 0.5)',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px 18px', marginBottom: '10px', fontSize: '13px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 18px' }}>
          {stats.map(s => (
            <span key={s.label} style={{ color: 'var(--text-soft)', whiteSpace: 'nowrap' }}>
              <span style={{ color: 'var(--text-strong)', fontWeight: 700 }}>{s.value}</span> {s.label}
            </span>
          ))}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={onClear}
              style={{ background: 'none', border: 'none', color: 'var(--text-soft)', fontSize: '12px', cursor: 'pointer', padding: 0, textDecoration: 'underline', textUnderlineOffset: '2px' }}
            >
              Clear filters ({activeFilterCount})
            </button>
          )}
          {companyCount !== null && (
            <span style={{ color: 'var(--text-soft)', whiteSpace: 'nowrap' }}>
              Greenify monitors <span style={{ color: 'var(--text-brand)', fontWeight: 700 }}>{companyCount}</span> {companyCount === 1 ? 'company' : 'companies'}
            </span>
          )}
        </div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
        <div style={{ position: 'relative', flex: '1.6 1 180px', minWidth: 0 }}>
          <svg
            width="13" height="13" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
            style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-soft)', pointerEvents: 'none' }}
          >
            <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="text"
            placeholder="Title or company"
            aria-label="Search by title or company"
            value={searchInput}
            onChange={(e) => onSearchInputChange(e.target.value)}
            style={{
              width: '100%',
              height: '34px',
              padding: '0 28px 0 30px',
              borderRadius: '4px',
              border: '1px solid var(--border-strong)',
              background: 'rgb(var(--ink-rgb) / 0.03)',
              color: 'var(--text-secondary)',
              fontSize: '13px',
              outline: 'none',
              boxSizing: 'border-box',
            }}
          />
          {searchInput && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => onSearchInputChange('')}
              style={{ position: 'absolute', right: '8px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--text-soft)', cursor: 'pointer', padding: '0', lineHeight: 1, fontSize: '14px' }}
            >
              ×
            </button>
          )}
        </div>

        <div style={controlCell}>
          <DropdownSelect
            placeholder="Category"
            ariaLabel="Category"
            value={filters.category}
            onChange={(v) => onFilterChange('category', v)}
            options={CATEGORY_OPTIONS}
          />
        </div>

        <div style={controlCell}>
          <DropdownSelect
            placeholder="Sub-category"
            ariaLabel="Sub-category"
            value={filters.subCategory}
            onChange={(v) => onFilterChange('subCategory', v)}
            disabled={!filters.category}
            options={[
              { label: 'All Sub-categories', value: '' },
              ...subfields.map(s => ({ label: s, value: s })),
            ]}
          />
        </div>

        <div style={controlCell}>
          <DropdownSelect
            placeholder="Level"
            ariaLabel="Level"
            value={filters.level}
            onChange={(v) => onFilterChange('level', v)}
            options={[
              { label: 'All Levels', value: '' },
              { label: 'Moderate', value: 'moderate' },
              { label: 'Advanced', value: 'advanced' },
            ]}
          />
        </div>

        <div style={controlCell}>
          <DropdownSelect
            placeholder="Job type"
            ariaLabel="Job type"
            value={filters.jobType}
            onChange={(v) => onFilterChange('jobType', v)}
            options={[
              { label: 'All Types', value: '' },
              { label: 'Full Time', value: 'Full Time' },
              { label: 'Part Time', value: 'Part Time' },
              { label: 'Internship', value: 'Internship' },
            ]}
          />
        </div>

        <div style={controlCell}>
          <DropdownSelect
            placeholder="City"
            ariaLabel="City"
            value={filters.location}
            onChange={(v) => onFilterChange('location', v)}
            options={[
              { label: 'All Cities', value: '' },
              ...michiganCities.map(c => ({ label: c, value: c })),
            ]}
          />
        </div>

        <div style={controlCell}>
          <DropdownSelect
            placeholder="Remote"
            ariaLabel="Remote"
            value={filters.isRemote}
            onChange={(v) => onFilterChange('isRemote', v)}
            options={[
              { label: 'All', value: '' },
              { label: 'Remote Only', value: 'remote' },
              { label: 'On-site Only', value: 'onsite' },
            ]}
          />
        </div>
      </div>
    </div>
  )
}

export function ErrorBanner({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div style={{ background: 'rgb(var(--palette-red-500-rgb) / 0.08)', border: '1px solid rgb(var(--palette-red-500-rgb) / 0.2)', borderRadius: '4px', padding: '12px 14px', marginBottom: '20px', color: 'var(--text-danger-soft)', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px' }}>
      {message}
      <button onClick={onRetry} style={{ marginLeft: 'auto', color: 'var(--text-danger)', background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline', fontSize: '12px' }}>
        Try again
      </button>
    </div>
  )
}

// Page numbers to show, 0-indexed, with 'gap' for an ellipsis.
// Always shows first, last, and current ±1, e.g. 1 … 4 5 [6] 7 8 … 25.
function pageWindow(current: number, total: number): (number | 'gap')[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i)
  const pages = new Set([0, total - 1, current - 1, current, current + 1])
  // Near either end, widen so the row keeps a consistent length.
  if (current <= 2) [1, 2, 3].forEach(p => pages.add(p))
  if (current >= total - 3) [total - 4, total - 3, total - 2].forEach(p => pages.add(p))
  const sorted = [...pages].filter(p => p >= 0 && p < total).sort((a, b) => a - b)
  const out: (number | 'gap')[] = []
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push('gap')
    out.push(p)
  })
  return out
}

// "Go to page" box. Typed numbers are 1-indexed; out-of-range values are
// clamped to the first/last page, and non-numbers are ignored.
function GoToPage({ currentPage, totalPages, disabled, onPageChange, buttonStyle }: { currentPage: number; totalPages: number; disabled?: boolean; onPageChange: (page: number) => void; buttonStyle: React.CSSProperties }) {
  const [value, setValue] = useState('')

  const submit = () => {
    const n = parseInt(value, 10)
    if (Number.isNaN(n)) return
    const target = Math.min(Math.max(n, 1), totalPages) - 1
    setValue('')
    if (target !== currentPage) onPageChange(target)
  }

  return (
    <form
      onSubmit={e => { e.preventDefault(); submit() }}
      style={{ display: 'flex', alignItems: 'center', gap: '6px', marginLeft: '12px' }}
    >
      <label htmlFor="jobs-go-to-page" style={{ fontSize: '12px', color: 'var(--text-soft)', whiteSpace: 'nowrap' }}>Go to</label>
      <input
        id="jobs-go-to-page"
        type="text"
        inputMode="numeric"
        placeholder={`1–${totalPages}`}
        value={value}
        onChange={e => setValue(e.target.value.replace(/\D/g, ''))}
        disabled={disabled}
        style={{
          width: '64px', height: '30px', padding: '0 8px',
          background: 'rgb(var(--ink-rgb) / 0.03)', color: 'var(--text-primary)',
          border: '1px solid var(--border-strong)', borderRadius: '4px',
          fontSize: '12px', outline: 'none',
        }}
      />
      <button
        type="submit"
        disabled={disabled || !value}
        style={{ ...buttonStyle, ...(disabled || !value ? { opacity: 0.4, cursor: 'not-allowed' } : {}) }}
      >
        Go
      </button>
    </form>
  )
}

export function Pagination({ currentPage, totalPages, disabled, onPageChange }: { currentPage: number; totalPages: number; disabled?: boolean; onPageChange: (page: number) => void }) {
  if (totalPages <= 1) return null

  const baseBtn: React.CSSProperties = {
    minWidth: '30px', height: '30px', padding: '0 10px',
    background: 'rgb(var(--ink-rgb) / 0.05)', color: 'var(--text-soft)',
    border: '1px solid var(--border-strong)', borderRadius: '4px',
    fontWeight: 500, fontSize: '12px', cursor: 'pointer',
  }
  const activeBtn: React.CSSProperties = {
    ...baseBtn,
    background: 'rgb(var(--ink-rgb) / 0.14)', color: 'var(--text-primary)', fontWeight: 700, cursor: 'default',
  }
  const disabledStyle = (isDisabled: boolean): React.CSSProperties =>
    isDisabled ? { opacity: 0.4, cursor: 'not-allowed' } : {}

  const prevDisabled = disabled || currentPage === 0
  const nextDisabled = disabled || currentPage >= totalPages - 1

  return (
    <nav aria-label="Job pages" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '6px', margin: '16px 0' }}>
      <button onClick={() => onPageChange(currentPage - 1)} disabled={prevDisabled} style={{ ...baseBtn, ...disabledStyle(prevDisabled) }}>
        Prev
      </button>
      {pageWindow(currentPage, totalPages).map((p, i) =>
        p === 'gap' ? (
          <span key={`gap-${i}`} style={{ color: 'var(--text-soft)', fontSize: '12px', padding: '0 2px' }}>…</span>
        ) : (
          <button
            key={p}
            onClick={() => onPageChange(p)}
            disabled={disabled || p === currentPage}
            aria-current={p === currentPage ? 'page' : undefined}
            style={p === currentPage ? activeBtn : { ...baseBtn, ...disabledStyle(!!disabled) }}
          >
            {p + 1}
          </button>
        )
      )}
      <button onClick={() => onPageChange(currentPage + 1)} disabled={nextDisabled} style={{ ...baseBtn, ...disabledStyle(nextDisabled) }}>
        Next
      </button>
      <GoToPage currentPage={currentPage} totalPages={totalPages} disabled={disabled} onPageChange={onPageChange} buttonStyle={baseBtn} />
    </nav>
  )
}
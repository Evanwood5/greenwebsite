'use client'

import { createContext, useContext, useState, useEffect, useRef } from 'react'
import { FILTER_GROUPS, FacetCounts, FilterGroup, FilterOptions, JOB_CATEGORIES, PLACE_GROUPS, PlaceGroup } from '@/lib/types/jobs'

interface FilterOption { label: string; value: string; icon?: React.ReactNode }

const FILTER_LABELS: Record<FilterGroup, string> = {
  category: 'Category',
  subCategory: 'Sub-category',
  level: 'Level',
  jobType: 'Job type',
  region: 'Region',
  county: 'County',
  location: 'City',
  isRemote: 'Remote',
}

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  Tech: <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>,
  Engineering: <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/></svg>,
  Health: <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>,
  Business: <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>,
  Science: <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 2h6M10 2v4l-4 7a4 4 0 004 4h4a4 4 0 004-4l-4-7V2"/></svg>,
}

const toOption = (value: string): FilterOption => ({ label: value, value })

const CATEGORY_OPTIONS: FilterOption[] = JOB_CATEGORIES.map(c => ({ ...toOption(c), icon: CATEGORY_ICONS[c] }))
const LEVEL_OPTIONS: FilterOption[] = [
  { label: 'Moderate', value: 'moderate' },
  { label: 'Advanced', value: 'advanced' },
]
const JOB_TYPE_OPTIONS: FilterOption[] = ['Full Time', 'Part Time', 'Internship'].map(toOption)
const REMOTE_OPTIONS: FilterOption[] = [
  { label: 'Remote', value: 'remote' },
  { label: 'On-site', value: 'onsite' },
]

const MENU_WIDTH = 240
const FLYOUT_GAP = 6

const countBadge: React.CSSProperties = {
  flexShrink: 0, minWidth: '18px', height: '18px', padding: '0 5px', borderRadius: '9px',
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
  background: 'var(--palette-neutral-200)', color: 'var(--palette-neutral-950)',
  boxShadow: '0 0 0 1px rgb(var(--ink-rgb) / 0.2)',   // keeps it visible on light-mode buttons
  fontSize: '11px', fontWeight: 700, lineHeight: 1,
}

const menuPanel: React.CSSProperties = {
  background: 'var(--surface-panel)', border: '1px solid rgb(var(--ink-rgb) / 0.12)', borderRadius: '6px',
  boxShadow: '0 8px 24px rgb(var(--shadow-rgb) / 0.5)', zIndex: 100,
}

const menuHeader: React.CSSProperties = {
  padding: '9px 12px', borderBottom: '1px solid var(--border-default)', color: 'var(--text-soft)',
  fontSize: '10px', fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase',
}

// What a menu tells its content: how to close it, and whether a side list fits
// to its left.
const MenuContext = createContext<{ close: () => void; roomLeft: boolean }>({ close: () => {}, roomLeft: false })

// A filter button and the menu it opens. The button shows `label` plus how many
// values are picked, or, when `shown` is given, that pick's icon and name plus
// "+N" for the rest. The menu content is unmounted while closed.
function FilterMenu({ label, selectedCount, shown, disabled, children }: {
  label: string
  selectedCount: number
  shown?: FilterOption
  disabled?: boolean
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(false)
  const [menuShift, setMenuShift] = useState(0)
  const [roomLeft, setRoomLeft] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)

  const active = selectedCount > 0
  const badge = shown ? (selectedCount > 1 ? `+${selectedCount - 1}` : null) : active ? String(selectedCount) : null

  useEffect(() => {
    if (!open) return
    const handleClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      buttonRef.current?.focus()
    }
    document.addEventListener('mousedown', handleClick)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleClick)
      document.removeEventListener('keydown', handleKey)
    }
  }, [open])

  const toggleOpen = () => {
    // Shift the menu left when it would run off the right edge of the window.
    const left = ref.current?.getBoundingClientRect().left ?? 0
    const shift = Math.min(0, window.innerWidth - 16 - MENU_WIDTH - left)
    setMenuShift(shift)
    // <main> scrolls, so anything past its left edge (the sidebar) is cut off.
    const mainLeft = ref.current?.closest('main')?.getBoundingClientRect().left ?? 0
    setRoomLeft(left + shift - mainLeft >= MENU_WIDTH + FLYOUT_GAP)
    setOpen(o => !o)
  }

  const close = () => {
    setOpen(false)
    buttonRef.current?.focus()
  }

  const border = shown
    ? 'var(--text-info)'
    : open ? 'rgb(var(--ink-rgb) / 0.3)' : active ? 'rgb(var(--ink-rgb) / 0.18)' : 'var(--border-strong)'
  const background = shown
    ? 'rgb(var(--palette-blue-400-rgb) / 0.12)'
    : active ? 'rgb(var(--ink-rgb) / 0.07)' : open ? 'rgb(var(--ink-rgb) / 0.06)' : 'rgb(var(--ink-rgb) / 0.03)'

  return (
    <div ref={ref} style={{ position: 'relative', width: '100%', opacity: disabled ? 0.45 : 1 }}>
      <button
        ref={buttonRef}
        type="button"
        aria-label={active ? `${label}, ${selectedCount} selected` : label}
        aria-expanded={open}
        disabled={disabled}
        onClick={toggleOpen}
        style={{
          width: '100%',
          height: '34px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 10px',
          borderRadius: '4px',
          border: `1px solid ${border}`,
          background,
          color: active || open ? 'var(--text-secondary)' : 'var(--text-soft)',
          fontSize: '13px',
          cursor: disabled ? 'not-allowed' : 'pointer',
          textAlign: 'left',
          transition: 'border-color 150ms, background 150ms, color 150ms',
          gap: '6px',
        }}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0 }}>
          {shown?.icon && <span style={{ flexShrink: 0, color: 'var(--text-info)', display: 'flex' }}>{shown.icon}</span>}
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{shown?.label ?? label}</span>
          {badge && <span style={countBadge}>{badge}</span>}
        </span>
        <svg
          width="11" height="11" viewBox="0 0 24 24" fill="none"
          stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
          style={{ flexShrink: 0, color: 'var(--text-soft)', transition: 'transform 150ms', transform: open ? 'rotate(180deg)' : 'rotate(0deg)' }}
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {open && (
        <div
          role="group"
          aria-label={`${label} options`}
          style={{
            position: 'absolute',
            top: 'calc(100% + 4px)',
            left: menuShift,
            width: `${MENU_WIDTH}px`,
            ...menuPanel,
          }}
        >
          <MenuContext.Provider value={{ close, roomLeft }}>{children}</MenuContext.Provider>
        </div>
      )}
    </div>
  )
}

function MenuFooter({ active, onClear }: { active: boolean; onClear: () => void }) {
  const { close } = useContext(MenuContext)
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', borderTop: '1px solid var(--border-default)' }}>
      <button
        type="button"
        disabled={!active}
        onClick={onClear}
        style={{ background: 'none', border: 'none', padding: '4px 0', color: 'var(--text-soft)', fontSize: '12px', cursor: active ? 'pointer' : 'default', opacity: active ? 1 : 0.5 }}
      >
        Clear
      </button>
      <button
        type="button"
        onClick={close}
        style={{ background: 'var(--text-secondary)', color: 'var(--text-inverse)', border: 'none', borderRadius: '4px', padding: '6px 14px', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}
      >
        Done
      </button>
    </div>
  )
}

// Checkbox list. Picks apply right away.
function OptionList({ options, selected, counts, onChange, emptyText = 'No options' }: {
  options: FilterOption[]
  selected: string[]
  counts?: Record<string, number>
  onChange: (values: string[]) => void
  emptyText?: string
}) {
  const toggleValue = (value: string) =>
    onChange(selected.includes(value) ? selected.filter(v => v !== value) : [...selected, value])

  return (
    <div style={{ maxHeight: '280px', overflowY: 'auto', padding: '4px' }}>
      {options.length === 0 && (
        <div style={{ padding: '8px', color: 'var(--text-soft)', fontSize: '12px' }}>{emptyText}</div>
      )}
      {options.map(opt => {
        const checked = selected.includes(opt.value)
        return (
          <label
            key={opt.value}
            className={checked ? undefined : 'hover:bg-[var(--surface-hover)]'}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '7px 8px',
              borderRadius: '4px',
              fontSize: '12px',
              background: checked ? 'rgb(var(--ink-rgb) / 0.08)' : undefined,
              color: checked ? 'var(--text-strong)' : 'var(--text-secondary)',
              cursor: 'pointer',
            }}
          >
            <input
              type="checkbox"
              checked={checked}
              onChange={() => toggleValue(opt.value)}
              style={{ flexShrink: 0, width: '13px', height: '13px', margin: 0, accentColor: 'var(--palette-neutral-500)', cursor: 'pointer' }}
            />
            {opt.icon && <span style={{ flexShrink: 0, color: 'var(--text-soft)', display: 'flex' }}>{opt.icon}</span>}
            <span style={{ flex: 1, minWidth: 0 }}>{opt.label}</span>
            {counts && (
              <span style={{ flexShrink: 0, color: 'var(--text-soft)', fontSize: '11px', fontVariantNumeric: 'tabular-nums' }}>
                {(counts[opt.value] ?? 0).toLocaleString()}
              </span>
            )}
          </label>
        )
      })}
    </div>
  )
}

// With `showSelection` (Category) the button shows the first pick instead of a count.
function MultiSelect({ label, options, selected, counts, onChange, disabled, showSelection }: {
  label: string
  options: FilterOption[]
  selected: string[]
  counts?: Record<string, number>
  onChange: (values: string[]) => void
  disabled?: boolean
  showSelection?: boolean
}) {
  return (
    <FilterMenu
      label={label}
      selectedCount={selected.length}
      shown={showSelection ? options.find(o => o.value === selected[0]) : undefined}
      disabled={disabled}
    >
      <div style={menuHeader}>Select one or more</div>
      <OptionList options={options} selected={selected} counts={counts} onChange={onChange} />
      <MenuFooter active={selected.length > 0} onClear={() => onChange([])} />
    </FilterMenu>
  )
}

const PLACE_PLURALS: Record<PlaceGroup, string> = { region: 'regions', county: 'counties', location: 'cities' }

interface PlaceSelectProps {
  options: Record<PlaceGroup, FilterOption[]>
  filters: FilterOptions
  counts?: FacetCounts
  onChange: (group: PlaceGroup, values: string[]) => void
}

// Searchable checkbox list of one kind of place.
function PlaceList({ group, options, filters, counts, onChange, focusSearch }: PlaceSelectProps & { group: PlaceGroup; focusSearch: boolean }) {
  const [search, setSearch] = useState('')
  const term = search.trim().toLowerCase()
  const matching = options[group].filter(o => o.label.toLowerCase().includes(term))

  return (
    <>
      <div style={{ padding: '8px 8px 4px' }}>
        <input
          type="text"
          autoFocus={focusSearch}
          placeholder={`Search ${PLACE_PLURALS[group]}`}
          aria-label={`Search ${PLACE_PLURALS[group]}`}
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{ width: '100%', height: '30px', padding: '0 10px', borderRadius: '4px', border: '1px solid var(--border-strong)', background: 'rgb(var(--ink-rgb) / 0.03)', color: 'var(--text-secondary)', fontSize: '12px', outline: 'none', boxSizing: 'border-box' }}
        />
      </div>
      <OptionList
        options={matching}
        selected={filters[group]}
        counts={counts?.[group]}
        onChange={values => onChange(group, values)}
        emptyText={term ? 'No matches' : undefined}
      />
      <MenuFooter active={filters[group].length > 0} onClear={() => onChange(group, [])} />
    </>
  )
}

const ChevronLeft = () => (
  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, color: 'var(--text-soft)' }}>
    <polyline points="15 6 9 12 15 18" />
  </svg>
)

const ChevronRight = () => (
  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, color: 'var(--text-soft)' }}>
    <polyline points="9 6 15 12 9 18" />
  </svg>
)

// Pick how to filter (region, county or city). Hovering or clicking an option
// opens its list to the left, slightly lower. Without room there (phones), a
// tap swaps the list in instead, with a back button.
function PlaceMenu(props: PlaceSelectProps) {
  const { filters, onChange } = props
  const { roomLeft } = useContext(MenuContext)
  const [group, setGroup] = useState<PlaceGroup | null>(null)
  const [focusSearch, setFocusSearch] = useState(false)
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => () => clearTimeout(hoverTimer.current), [])

  const show = (next: PlaceGroup, focus: boolean) => {
    clearTimeout(hoverTimer.current)
    setFocusSearch(focus)
    setGroup(next)
  }

  // Once a list is open, wait briefly before switching, so crossing another
  // option on the way to the list doesn't swap it.
  const handleHover = (next: PlaceGroup) => {
    clearTimeout(hoverTimer.current)
    if (!roomLeft || next === group) return
    if (group) hoverTimer.current = setTimeout(() => show(next, false), 150)
    else show(next, false)
  }

  if (group && !roomLeft) {
    return (
      <>
        <button
          type="button"
          aria-label="Back to region, county or city"
          onClick={() => setGroup(null)}
          style={{ ...menuHeader, width: '100%', display: 'flex', alignItems: 'center', gap: '6px', background: 'none', borderTop: 'none', borderLeft: 'none', borderRight: 'none', cursor: 'pointer' }}
        >
          <ChevronLeft />
          {FILTER_LABELS[group]}
        </button>
        <PlaceList {...props} group={group} focusSearch={focusSearch} />
      </>
    )
  }

  return (
    <>
      <div style={menuHeader}>Filter by</div>
      <div style={{ padding: '4px' }}>
        {PLACE_GROUPS.map(g => (
          <button
            key={g}
            type="button"
            aria-expanded={roomLeft ? g === group : undefined}
            onPointerEnter={e => { if (e.pointerType === 'mouse') handleHover(g) }}
            onPointerLeave={() => clearTimeout(hoverTimer.current)}
            onClick={() => show(g, true)}
            className={g === group ? undefined : 'hover:bg-[var(--surface-hover)]'}
            style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '8px', padding: '8px', border: 'none', borderRadius: '4px', background: g === group ? 'rgb(var(--ink-rgb) / 0.08)' : undefined, color: g === group ? 'var(--text-strong)' : 'var(--text-secondary)', fontSize: '12px', textAlign: 'left', cursor: 'pointer' }}
          >
            {roomLeft && <ChevronLeft />}
            <span style={{ flex: 1 }}>{FILTER_LABELS[g]}</span>
            {filters[g].length > 0 && <span style={countBadge}>{filters[g].length}</span>}
            {!roomLeft && <ChevronRight />}
          </button>
        ))}
      </div>
      <MenuFooter
        active={PLACE_GROUPS.some(g => filters[g].length > 0)}
        onClear={() => PLACE_GROUPS.forEach(g => onChange(g, []))}
      />
      {group && (
        <div
          role="group"
          aria-label={`${FILTER_LABELS[group]} options`}
          style={{ ...menuPanel, position: 'absolute', top: '28px', right: `calc(100% + ${FLYOUT_GAP}px)`, width: `${MENU_WIDTH}px` }}
        >
          <div style={menuHeader}>{FILTER_LABELS[group]}</div>
          {/* Keyed so each list starts with an empty search. */}
          <PlaceList key={`${group}:${focusSearch}`} {...props} group={group} focusSearch={focusSearch} />
        </div>
      )}
    </>
  )
}

function PlaceSelect(props: PlaceSelectProps) {
  return (
    <FilterMenu label={FILTER_LABELS.location} selectedCount={PLACE_GROUPS.reduce((n, g) => n + props.filters[g].length, 0)}>
      <PlaceMenu {...props} />
    </FilterMenu>
  )
}

interface ChipColors { color: string; background: string; border: string }

const tint = (rgb: string, color: string): ChipColors => ({
  color,
  background: `rgb(var(${rgb}) / 0.12)`,
  border: `1px solid rgb(var(${rgb}) / 0.35)`,
})
const BLUE_CHIP = tint('--palette-blue-400-rgb', 'var(--text-info)')
const PINK_CHIP = tint('--palette-pink-500-rgb', 'var(--text-pink)')
const YELLOW_CHIP = tint('--palette-amber-400-rgb', 'var(--text-warning)')
const GREY_CHIP: ChipColors = {
  color: 'var(--text-secondary)',
  background: 'rgb(var(--ink-rgb) / 0.08)',
  border: '1px solid rgb(var(--ink-rgb) / 0.18)',
}

function chipColors(group: FilterGroup, value: string): ChipColors {
  if (group === 'category') return BLUE_CHIP
  if (group === 'level') return PINK_CHIP
  // Full Time matches its blue tag in the job table.
  if (group === 'jobType') return value === 'Full Time' ? BLUE_CHIP : YELLOW_CHIP
  return GREY_CHIP
}

function FilterChip({ group, option, onRemove }: { group: FilterGroup; option: FilterOption; onRemove: () => void }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', height: '24px', padding: option.icon ? '0 8px 0 3px' : '0 8px 0 10px', borderRadius: '12px', fontSize: '12px', whiteSpace: 'nowrap', ...chipColors(group, option.value) }}>
      {option.icon && (
        <span style={{ width: '18px', height: '18px', borderRadius: '50%', background: 'var(--palette-blue-600)', color: 'var(--accent-contrast)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {option.icon}
        </span>
      )}
      <span>{FILTER_LABELS[group]}: <span style={{ fontWeight: 700 }}>{option.label}</span></span>
      <button
        type="button"
        aria-label={`Remove ${FILTER_LABELS[group]}: ${option.label}`}
        onClick={onRemove}
        style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', padding: '0 2px', fontSize: '14px', lineHeight: 1 }}
      >
        ×
      </button>
    </span>
  )
}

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
  subCategories,
  places,
  counts,
}: {
  stats: JobStat[]
  companyCount: number | null
  filters: FilterOptions
  searchInput: string
  onSearchInputChange: (v: string) => void
  onFilterChange: (group: FilterGroup, values: string[]) => void
  onClear: () => void
  subCategories: string[]
  places: Record<PlaceGroup, string[]>
  counts?: FacetCounts   // undefined until loaded
}) {
  const options: Record<FilterGroup, FilterOption[]> = {
    category: CATEGORY_OPTIONS,
    subCategory: subCategories.map(toOption),
    level: LEVEL_OPTIONS,
    jobType: JOB_TYPE_OPTIONS,
    region: places.region.map(toOption),
    county: places.county.map(toOption),
    location: places.location.map(toOption),
    isRemote: REMOTE_OPTIONS,
  }

  const chips = FILTER_GROUPS.flatMap(group => filters[group].map(value => ({
    group,
    // Options may still be loading, or a saved city may have no jobs anymore.
    option: options[group].find(o => o.value === value) ?? toOption(value),
  })))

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
        {companyCount !== null && (
          <span style={{ color: 'var(--text-soft)', whiteSpace: 'nowrap' }}>
            Greenify monitors <span style={{ color: 'var(--text-brand)', fontWeight: 700 }}>{companyCount}</span> {companyCount === 1 ? 'company' : 'companies'}
          </span>
        )}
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

        {FILTER_GROUPS.filter(g => g !== 'region' && g !== 'county').map(group => (
          <div key={group} style={controlCell}>
            {group === 'location' ? (
              <PlaceSelect options={options} filters={filters} counts={counts} onChange={onFilterChange} />
            ) : (
              <MultiSelect
                label={FILTER_LABELS[group]}
                options={options[group]}
                selected={filters[group]}
                counts={counts?.[group]}
                onChange={values => onFilterChange(group, values)}
                disabled={group === 'subCategory' && filters.category.length === 0}
                showSelection={group === 'category'}
              />
            )}
          </div>
        ))}
      </div>

      {/* Capped height: the bar is sticky, so many chips must not cover the list. */}
      {chips.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px', marginTop: '10px', maxHeight: '84px', overflowY: 'auto' }}>
          <span style={{ color: 'var(--text-soft)', fontSize: '12px', marginRight: '2px' }}>Filtered by:</span>
          {chips.map(({ group, option }) => (
            <FilterChip
              key={`${group}:${option.value}`}
              group={group}
              option={option}
              onRemove={() => onFilterChange(group, filters[group].filter(v => v !== option.value))}
            />
          ))}
          <button
            type="button"
            onClick={onClear}
            style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', fontSize: '12px', cursor: 'pointer', padding: '0 4px', textDecoration: 'underline', textUnderlineOffset: '2px' }}
          >
            Clear all
          </button>
        </div>
      )}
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
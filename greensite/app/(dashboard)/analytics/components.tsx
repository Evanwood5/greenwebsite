'use client'

import { useState, useRef, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, LabelList, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import LawIcon from '@/components/ui/LawIcon'
import { Field, City, Company, CityOption, SubcategoryCount } from '@/lib/types/analytics'

const FIELDS: { id: Field; label: string; icon: React.ReactNode }[] = [
  {
    id: 'business',
    label: 'Business',
    icon: (
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="7" width="20" height="14" rx="2"/>
        <path d="M16 7V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2"/>
      </svg>
    ),
  },
  {
    id: 'engineering',
    label: 'Engineering',
    icon: (
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="4" y="4" width="16" height="16" rx="2"/>
        <rect x="9" y="9" width="6" height="6"/>
        <line x1="9" y1="2" x2="9" y2="4"/>
        <line x1="15" y1="2" x2="15" y2="4"/>
        <line x1="9" y1="20" x2="9" y2="22"/>
        <line x1="15" y1="20" x2="15" y2="22"/>
        <line x1="20" y1="9" x2="22" y2="9"/>
        <line x1="20" y1="14" x2="22" y2="14"/>
        <line x1="2" y1="9" x2="4" y2="9"/>
        <line x1="2" y1="14" x2="4" y2="14"/>
      </svg>
    ),
  },
  {
    id: 'health',
    label: 'Health',
    icon: (
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/>
      </svg>
    ),
  },
  {
    id: 'tech',
    label: 'Tech',
    icon: (
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="16 18 22 12 16 6"/>
        <polyline points="8 6 2 12 8 18"/>
      </svg>
    ),
  },
  {
    id: 'science',
    label: 'Science',
    icon: (
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        {/* Same flask as the job cards; spans y 3–21 so it's vertically centered like the other icons. */}
        <path d="M9 3h6"/><path d="M10 3v6L4.5 18.5A1.7 1.7 0 006 21h12a1.7 1.7 0 001.5-2.5L14 9V3"/><path d="M7.5 15h9"/>
      </svg>
    ),
  },
  { id: 'law', label: 'Law', icon: <LawIcon size={14} /> },
]

export function FieldSelector({ value, onChange }: { value: Field; onChange: (field: Field) => void }) {
  return (
    <div style={{ marginBottom: 20 }}>
      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          backgroundColor: "rgb(var(--ink-rgb) / 0.03)",
          backgroundClip: "padding-box",
          border: "1px solid var(--border-strong)",
          borderRadius: 4,
          padding: 3,
          gap: 2,
        }}
      >
        {FIELDS.map(({ id, label, icon }) => {
          const isActive = value === id;
          return (
            <button
              key={id}
              onClick={() => onChange(id)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                padding: "6px 14px",
                borderRadius: 4,
                border: isActive ? "1px solid var(--border-strong)" : "1px solid transparent",
                background: isActive ? "rgb(var(--ink-rgb) / 0.08)" : "transparent",
                color: isActive ? "var(--text-strong)" : "var(--text-soft)",
                fontSize: 12,
                fontWeight: isActive ? 600 : 400,
                cursor: "pointer",
                letterSpacing: "0.01em",
                transition: "all 180ms ease",
                whiteSpace: "nowrap",
                userSelect: "none",
              }}
              onMouseEnter={(e) => {
                if (!isActive) {
                  e.currentTarget.style.color = "var(--text-soft)";
                  e.currentTarget.style.background = "rgb(var(--ink-rgb) / 0.04)";
                }
              }}
              onMouseLeave={(e) => {
                if (!isActive) {
                  e.currentTarget.style.color = "var(--text-soft)";
                  e.currentTarget.style.background = "transparent";
                }
              }}
            >
              <span style={{ opacity: isActive ? 1 : 0.6, display: "flex", alignItems: "center" }}>
                {icon}
              </span>
              {label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function LocationFilter({
  value,
  onChange,
  cities,
}: {
  value: string
  onChange: (value: string) => void
  cities: CityOption[]
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const selected = cities.find((c) => c.value === value) ?? cities[0];

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    if (open) document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [open]);

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <label
        style={{
          fontSize: 12,
          fontWeight: 600,
          color: "var(--text-soft)",
          letterSpacing: "0.01em",
          whiteSpace: "nowrap",
        }}
      >
        Location
      </label>
      <div ref={ref} style={{ position: "relative", width: 180 }}>
        <button
          onClick={() => setOpen((o) => !o)}
          style={{
            width: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "7px 10px",
            borderRadius: "4px",
            border: `1px solid ${open ? "rgb(var(--ink-rgb) / 0.3)" : "var(--border-strong)"}`,
            background: open
              ? "rgb(var(--ink-rgb) / 0.06)"
              : "rgb(var(--ink-rgb) / 0.03)",
            color: "var(--text-secondary)",
            fontSize: "12px",
            cursor: "pointer",
            textAlign: "left",
            transition: "border-color 150ms, background 150ms",
            gap: "6px",
          }}
        >
          <span
            style={{
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {selected.label}
          </span>
          <svg
            width="11"
            height="11"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{
              flexShrink: 0,
              color: "var(--text-soft)",
              transition: "transform 150ms",
              transform: open ? "rotate(180deg)" : "rotate(0deg)",
            }}
          >
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </button>

      {open && (
        <div
          style={{
            position: "absolute",
            top: "calc(100% + 4px)",
            left: 0,
            right: 0,
            background: "var(--surface-raised)",
            border: "1px solid rgb(var(--ink-rgb) / 0.12)",
            borderRadius: "4px",
            boxShadow: "0 8px 24px rgb(var(--shadow-rgb) / 0.5)",
            zIndex: 100,
            overflow: "hidden",
            maxHeight: "200px",
            overflowY: "auto",
          }}
        >
          {cities.map((city) => {
            const isActive = city.value === value;
            return (
              <button
                key={city.value}
                onClick={() => {
                  onChange(city.value);
                  setOpen(false);
                }}
                style={{
                  width: "100%",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  textAlign: "left",
                  padding: "8px 10px",
                  fontSize: "12px",
                  background: isActive
                    ? "rgb(var(--ink-rgb) / 0.08)"
                    : "transparent",
                  color: isActive ? "var(--text-strong)" : "var(--text-soft)",
                  border: "none",
                  cursor: "pointer",
                  transition: "background 100ms",
                }}
                onMouseEnter={(e) => {
                  if (!isActive)
                    e.currentTarget.style.background =
                      "rgb(var(--ink-rgb) / 0.05)";
                }}
                onMouseLeave={(e) => {
                  if (!isActive) e.currentTarget.style.background = "transparent";
                }}
              >
                {city.label}
              </button>
            );
          })}
        </div>
      )}
      </div>
    </div>
  );
}

export function TimeframeFilter({
  value,
  onChange,
  options,
}: {
  value: string
  onChange: (value: string) => void
  options: { value: string; label: string }[]
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const selected = options.find((t) => t.value === value) ?? options[options.length - 1];

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    if (open) document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [open]);

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <label
        style={{
          fontSize: 12,
          fontWeight: 600,
          color: "var(--text-soft)",
          letterSpacing: "0.01em",
          whiteSpace: "nowrap",
        }}
      >
        Timeframe
      </label>
      <div ref={ref} style={{ position: "relative", width: 160 }}>
        <button
          onClick={() => setOpen((o) => !o)}
          style={{
            width: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "7px 10px",
            borderRadius: "4px",
            border: `1px solid ${open ? "rgb(var(--ink-rgb) / 0.3)" : "var(--border-strong)"}`,
            background: open
              ? "rgb(var(--ink-rgb) / 0.06)"
              : "rgb(var(--ink-rgb) / 0.03)",
            color: "var(--text-secondary)",
            fontSize: "12px",
            cursor: "pointer",
            textAlign: "left",
            transition: "border-color 150ms, background 150ms",
            gap: "6px",
          }}
        >
          <span
            style={{
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {selected.label}
          </span>
          <svg
            width="11"
            height="11"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{
              flexShrink: 0,
              color: "var(--text-soft)",
              transition: "transform 150ms",
              transform: open ? "rotate(180deg)" : "rotate(0deg)",
            }}
          >
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </button>

      {open && (
        <div
          style={{
            position: "absolute",
            top: "calc(100% + 4px)",
            left: 0,
            right: 0,
            background: "var(--surface-raised)",
            border: "1px solid rgb(var(--ink-rgb) / 0.12)",
            borderRadius: "4px",
            boxShadow: "0 8px 24px rgb(var(--shadow-rgb) / 0.5)",
            zIndex: 100,
            overflow: "hidden",
            maxHeight: "200px",
            overflowY: "auto",
          }}
        >
          {options.map((tf) => {
            const isActive = tf.value === value;
            return (
              <button
                key={tf.value}
                onClick={() => {
                  onChange(tf.value);
                  setOpen(false);
                }}
                style={{
                  width: "100%",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  textAlign: "left",
                  padding: "8px 10px",
                  fontSize: "12px",
                  background: isActive
                    ? "rgb(var(--ink-rgb) / 0.08)"
                    : "transparent",
                  color: isActive ? "var(--text-strong)" : "var(--text-soft)",
                  border: "none",
                  cursor: "pointer",
                  transition: "background 100ms",
                }}
                onMouseEnter={(e) => {
                  if (!isActive)
                    e.currentTarget.style.background =
                      "rgb(var(--ink-rgb) / 0.05)";
                }}
                onMouseLeave={(e) => {
                  if (!isActive) e.currentTarget.style.background = "transparent";
                }}
              >
                {tf.label}
              </button>
            );
          })}
        </div>
      )}
      </div>
    </div>
  );
}

function formatCompanyName(name: string): string {
  return name
    .split('_')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

function Modal({ open, onClose, title, children }: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const previouslyFocused = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;

    previouslyFocused.current = document.activeElement as HTMLElement | null;

    const main = document.querySelector('main');
    const previousOverflow = main ? main.style.overflowY : null;
    if (main) main.style.overflowY = 'hidden';

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (e.key !== 'Tab' || !boxRef.current) return;

      const focusable = boxRef.current.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
      );
      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      if (main && previousOverflow !== null) main.style.overflowY = previousOverflow;
      previouslyFocused.current?.focus?.();
    };
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    // Portaled to <body>, outside AppShell, so re-apply the dashboard theme scope.
    <div
      ref={backdropRef}
      className="theme-dashboard"
      onClick={(e) => {
        if (e.target === backdropRef.current) onClose();
      }}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgb(var(--palette-black-rgb) / 0.6)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
        zIndex: 1000,
      }}
    >
      <div
        ref={boxRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        style={{
          backgroundColor: 'var(--surface-raised)',
          backgroundClip: 'padding-box',
          border: '1px solid var(--border-strong)',
          borderRadius: 4,
          width: '100%',
          maxWidth: 560,
          maxHeight: '70vh',
          display: 'flex',
          flexDirection: 'column',
          color: 'var(--text-secondary)',
          boxShadow: '0 24px 64px rgb(var(--shadow-rgb) / 0.55), inset 0 1px 0 rgb(var(--ink-rgb) / 0.08)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16,
            padding: 16,
            borderBottom: '1px solid var(--border-strong)',
            flexShrink: 0,
          }}
        >
          <p style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-soft)' }}>
            {title}
          </p>
          <button
            onClick={onClose}
            aria-label="Close"
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--text-soft)',
              fontSize: 20,
              lineHeight: 1,
              cursor: 'pointer',
              padding: 0,
              flexShrink: 0,
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--text-secondary)')}
            onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-soft)')}
          >
            ×
          </button>
        </div>

        <div style={{ flex: 1, minHeight: 0, padding: 16, overflowY: 'auto' }}>
          {children}
        </div>
      </div>
    </div>,
    document.body,
  );
}

export function TopHiringCompaniesList({ data, title }: { data: Company[]; title: string }) {
  const fullList = data;
  const initialCount = 5;
  const canExpand = fullList.length > initialCount;

  const [modalOpen, setModalOpen] = useState(false);

  const visibleData = fullList.slice(0, initialCount);
  const totalJobs = visibleData.reduce((sum, company) => sum + company.jobCount, 0);

  const renderRows = (rows: Company[]) => (
    <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
      {rows.map((company, index) => {
        const percentage = ((company.jobCount / totalJobs) * 100).toFixed(0);
        const displayName = formatCompanyName(company.company);
        const showDivider = index < rows.length - 1;

        return (
          <div
            key={company.company}
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              padding: "7px 0",
              borderBottom: showDivider ? "1px solid rgb(var(--ink-rgb) / 0.05)" : "none",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div
                style={{
                  width: 28,
                  height: 28,
                  background: "rgb(var(--ink-rgb) / 0.07)",
                  borderRadius: 4,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 10,
                  fontWeight: 700,
                  color: "var(--text-strong)",
                }}
              >
                {displayName.substring(0, 2).toUpperCase()}
              </div>

              <div>
                <div style={{ fontSize: 12, fontWeight: 500 }}>
                  {displayName}
                </div>
              </div>
            </div>

            <div style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
            }}>
              <div style={{
                fontSize: 13,
                fontWeight: 700,
              }}>
                {company.jobCount}
              </div>
              <div style={{ fontSize: 11, color: "var(--text-success)", fontWeight: 600 }}>
                {percentage}%
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );

  return (
    <div
      style={{
        backgroundColor: "var(--surface-raised)",
        backgroundClip: "padding-box",
        borderRadius: 4, border: "1px solid var(--border-strong)",
        padding: 16,
        color: "var(--text-secondary)",
        height: "100%",
      }}
    >
      <div style={{ 
        display: "flex", 
        justifyContent: "space-between", 
        alignItems: "center",
        marginBottom: 12,
      }}>
        <p style={{ fontSize: 9, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--text-soft)" }}>
          {title}
        </p>
        {canExpand && (
          <button
            onClick={() => setModalOpen(true)}
            style={{
              backgroundColor: "rgb(var(--ink-rgb) / 0.06)",
              backgroundClip: "padding-box",
              border: "1px solid var(--border-strong)",
              borderRadius: 4,
              color: "var(--text-soft)",
              fontSize: 11,
              fontWeight: 600,
              cursor: "pointer",
              padding: "4px 10px",
              transition: "background 150ms",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = "rgb(var(--ink-rgb) / 0.14)")}
            onMouseLeave={(e) => (e.currentTarget.style.background = "rgb(var(--ink-rgb) / 0.06)")}
          >
            View More
          </button>
        )}
      </div>

      {renderRows(visibleData)}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={title}>
        {renderRows(fullList)}
      </Modal>
    </div>
  );
}

function formatCityName(name: string): string {
  return name
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

export function TopCitiesChart({ data, title }: { data: City[]; title: string }) {
  const fullList = data;
  const initialCount = 4;
  const canExpand = fullList.length > initialCount;

  const [modalOpen, setModalOpen] = useState(false);

  const visibleData = fullList.slice(0, initialCount);
  const maxJobs = Math.max(...fullList.map(city => city.jobCount), 1);
  const countDigits = String(maxJobs).length;

  const renderRows = (rows: City[]) => (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      {rows.map((city) => {
        const barWidth = (city.jobCount / maxJobs) * 100;
        const displayName = formatCityName(city.name);

        return (
          <div
            key={city.name}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
            }}
          >
            <div style={{
              width: 100,
              fontSize: 12,
              color: "var(--text-secondary)",
              textAlign: "right",
            }}>
              {displayName}
            </div>

            <div style={{
              flex: 1,
              minWidth: 0,
              height: 32,
              display: "flex",
              alignItems: "center",
            }}>
              <div
                style={{
                  width: `${barWidth}%`,
                  height: "100%",
                  background: "rgb(var(--palette-blue-500-rgb) / 0.55)",
                  borderRadius: 2,
                  transition: "width 0.3s ease",
                }}
              />
            </div>

            {/* Count sits in its own column so even the longest bar stops before it.
                The column is exactly as wide as the largest count (tabular digits are
                1ch each), so the bar-to-number gap matches the 12px name-to-bar gap. */}
            <div style={{
              width: `${countDigits}ch`,
              flexShrink: 0,
              textAlign: "right",
              fontVariantNumeric: "tabular-nums",
              fontSize: 13,
              fontWeight: 600,
              color: "var(--text-strong)",
            }}>
              {city.jobCount}
            </div>
          </div>
        );
      })}
    </div>
  );

  return (
    <div
      style={{
        backgroundColor: "var(--surface-raised)",
        backgroundClip: "padding-box",
        borderRadius: 4, border: "1px solid var(--border-strong)",
        padding: 16,
        color: "var(--text-secondary)",
        height: "100%",
      }}
    >
      <div style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 14,
      }}>
        <p style={{ fontSize: 9, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--text-soft)" }}>
          {title}
        </p>
        {canExpand && (
          <button
            onClick={() => setModalOpen(true)}
            style={{
              backgroundColor: "rgb(var(--ink-rgb) / 0.06)",
              backgroundClip: "padding-box",
              border: "1px solid var(--border-strong)",
              borderRadius: 4,
              color: "var(--text-soft)",
              fontSize: 11,
              fontWeight: 600,
              cursor: "pointer",
              padding: "4px 10px",
              transition: "background 150ms",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = "rgb(var(--ink-rgb) / 0.14)")}
            onMouseLeave={(e) => (e.currentTarget.style.background = "rgb(var(--ink-rgb) / 0.06)")}
          >
            View More
          </button>
        )}
      </div>

      {renderRows(visibleData)}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={title}>
        {renderRows(fullList)}
      </Modal>
    </div>
  );
}

// ResponsiveContainer starts at -1×-1 until it measures its parent, which makes
// recharts log a "width(-1) and height(-1)" warning on every mount in dev.
// A tiny positive starting size avoids that; the real size replaces it right away.
const CHART_INITIAL_SIZE = { width: 1, height: 1 }

const COLORS = [
  "var(--palette-green-500)",
  "var(--palette-amber-500)",
  "var(--palette-blue-500)",
  "var(--palette-red-500)",
  "var(--palette-violet-500)",
  "var(--palette-pink-500)",
  "var(--palette-cyan-500)",
  "var(--palette-orange-500)",
  "var(--palette-teal-500)",
  "var(--palette-purple-500)",
];

interface TooltipEntry {
  name?: string | number
  value?: number
  color?: string
}

function CustomTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean
  payload?: TooltipEntry[]
  label?: string | number
}) {
  if (!active || !payload?.length) return null
  const filtered = payload.filter((entry) => (entry.value ?? 0) > 0)
  if (!filtered.length) return null
  return (
    <div style={{
      background: 'var(--surface-panel)',
      border: '1px solid var(--chart-tooltip-border)',
      borderRadius: 8,
      padding: '10px 14px',
      boxShadow: '0 8px 32px rgb(var(--shadow-rgb) / 0.95)',
      pointerEvents: 'none',
      minWidth: 180,
    }}>
      <p style={{ color: 'var(--chart-axis)', fontSize: 11, marginBottom: 8, fontWeight: 600 }}>{label}</p>
      {filtered.map((entry) => (
        <p key={String(entry.name)} style={{ color: entry.color, fontSize: 12, margin: '3px 0' }}>
          {entry.name}: <span style={{ color: 'var(--text-strong)', fontWeight: 600 }}>{entry.value}</span>
        </p>
      ))}
    </div>
  )
}

export function SubcategoryTrendChart({
  title,
  trendData,
  topSubcategories,
  loading,
}: {
  title: string
  trendData: Record<string, string | number>[]
  topSubcategories: SubcategoryCount[]
  loading: boolean
}) {
  const subcategories = topSubcategories.slice(0, 8).map((s) => s.subcategory)

  if (loading) {
    return (
      <div style={{
        height: "100%",
        backgroundColor: "var(--surface-raised)",
        borderRadius: 16,
        padding: 16,
        color: "var(--text-strong)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        backgroundClip: "padding-box",
        border: "1px solid var(--border-strong)",
        boxShadow: "0 0 0 1px rgb(var(--ink-rgb) / 0.04) inset",
      }}>
        Loading trends...
      </div>
    );
  }

  return (
    <div style={{ height: "100%", background: "var(--surface-raised)", borderRadius: 16, padding: 16, color: "var(--text-strong)" }}>
      <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 12 }}>{title}</h3>

      <ResponsiveContainer width="100%" height="85%" initialDimension={CHART_INITIAL_SIZE}>
        <LineChart data={trendData}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
          <XAxis dataKey="date" stroke="var(--chart-axis)" tick={{ fill: 'var(--chart-axis)', fontSize: 11 }} interval={4} />
          <YAxis stroke="var(--chart-axis)" tick={{ fill: 'var(--chart-axis)' }} />
          <Tooltip content={<CustomTooltip />} cursor={{ stroke: 'rgb(var(--ink-rgb) / 0.15)', strokeWidth: 1 }} />
          <Legend wrapperStyle={{ paddingTop: '10px' }} iconType="line" />
          {subcategories.map((subcategory, index) => (
            <Line
              key={subcategory}
              type="monotone"
              dataKey={subcategory}
              stroke={COLORS[index % COLORS.length]}
              strokeWidth={2}
              dot={false}
              name={subcategory}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

// ── Breakdown charts (job type pie, experience level bars) ────────────────

interface BreakdownSlice {
  key: string
  label: string
  value: number
  color: string
}

// Normalizes DB values like "Full Time", "full-time", "FULL_TIME" to "full time".
function normalizeKey(raw: string): string {
  return raw.toLowerCase().replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim()
}

function buildSlices(
  counts: Record<string, number> | undefined,
  defs: { key: string; label: string; color: string }[],
): BreakdownSlice[] {
  const totals: Record<string, number> = {}
  Object.entries(counts ?? {}).forEach(([raw, count]) => {
    const key = normalizeKey(raw)
    totals[key] = (totals[key] || 0) + count
  })
  return defs.map((d) => ({ ...d, value: totals[d.key] || 0 }))
}

const JOB_TYPE_DEFS = [
  { key: 'full time', label: 'Full-time', color: 'var(--palette-green-500)' },
  { key: 'part time', label: 'Part-time', color: 'var(--palette-blue-500)' },
  { key: 'internship', label: 'Internship', color: 'var(--palette-amber-500)' },
]

const EXPERIENCE_DEFS = [
  // Same reds as the level badges on the main dashboard (components/jobs/JobList.tsx).
  { key: 'moderate', label: 'Moderate', color: 'var(--palette-red-300)' },
  { key: 'advanced', label: 'Advanced', color: 'var(--palette-red-500)' },
]

const cardStyle: React.CSSProperties = {
  backgroundColor: 'var(--surface-raised)',
  backgroundClip: 'padding-box',
  borderRadius: 4,
  border: '1px solid var(--border-strong)',
  padding: 16,
  color: 'var(--text-secondary)',
  height: '100%',
  display: 'flex',
  flexDirection: 'column',
}

const cardTitleStyle: React.CSSProperties = {
  fontSize: 9,
  fontWeight: 700,
  letterSpacing: '0.1em',
  textTransform: 'uppercase',
  color: 'var(--text-soft)',
  marginBottom: 12,
}

function BreakdownTooltip({
  active,
  payload,
  total,
}: {
  active?: boolean
  payload?: { payload: BreakdownSlice }[]
  total: number
}) {
  if (!active || !payload?.length) return null
  const slice = payload[0].payload
  const pct = total > 0 ? Math.round((slice.value / total) * 100) : 0
  return (
    <div style={{
      background: 'var(--surface-panel)',
      border: '1px solid var(--chart-tooltip-border)',
      borderRadius: 6,
      padding: '8px 12px',
      boxShadow: '0 8px 32px rgb(var(--shadow-rgb) / 0.5)',
      pointerEvents: 'none',
      fontSize: 12,
    }}>
      <span style={{ color: slice.color, fontWeight: 600 }}>{slice.label}</span>
      <span style={{ color: 'var(--text-strong)', fontWeight: 600, marginLeft: 8 }}>{slice.value}</span>
      <span style={{ color: 'var(--text-soft)', marginLeft: 6 }}>{pct}%</span>
    </div>
  )
}

function EmptyChart() {
  return (
    <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, color: 'var(--text-soft)', minHeight: 160 }}>
      No data for this selection
    </div>
  )
}

export function JobTypePieChart({ jobTypes, title }: { jobTypes: Record<string, number>; title: string }) {
  const slices = buildSlices(jobTypes, JOB_TYPE_DEFS)
  const total = slices.reduce((sum, s) => sum + s.value, 0)
  const visible = slices.filter((s) => s.value > 0)

  return (
    <div style={cardStyle}>
      <p style={cardTitleStyle}>{title}</p>
      {total === 0 ? <EmptyChart /> : (
        <div style={{ flex: 1, display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 16, minHeight: 180 }}>
          <div style={{ flex: '1 1 140px', minWidth: 0, height: 180 }}>
            <ResponsiveContainer width="100%" height="100%" initialDimension={CHART_INITIAL_SIZE}>
              <PieChart>
                <Pie
                  data={visible}
                  dataKey="value"
                  nameKey="label"
                  innerRadius="55%"
                  outerRadius="90%"
                  paddingAngle={visible.length > 1 ? 2 : 0}
                  stroke="var(--surface-raised)"
                  strokeWidth={2}
                  isAnimationActive={false}
                >
                  {visible.map((s) => <Cell key={s.key} fill={s.color} />)}
                </Pie>
                <Tooltip content={<BreakdownTooltip total={total} />} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, flexShrink: 0 }}>
            {slices.map((s) => (
              <div key={s.key} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
                <span style={{ width: 8, height: 8, borderRadius: 2, background: s.color, flexShrink: 0 }} />
                <span style={{ color: 'var(--text-secondary)', minWidth: 64 }}>{s.label}</span>
                <span style={{ color: 'var(--text-strong)', fontWeight: 700, minWidth: 24, textAlign: 'right' }}>{s.value}</span>
                <span style={{ color: 'var(--text-soft)', fontSize: 11, minWidth: 30, textAlign: 'right' }}>
                  {Math.round((s.value / total) * 100)}%
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export function ExperienceLevelChart({ experienceLevels, title }: { experienceLevels: Record<string, number>; title: string }) {
  const slices = buildSlices(experienceLevels, EXPERIENCE_DEFS)
  const total = slices.reduce((sum, s) => sum + s.value, 0)

  return (
    <div style={cardStyle}>
      <p style={cardTitleStyle}>{title}</p>
      {total === 0 ? <EmptyChart /> : (
        <div style={{ flex: 1, minHeight: 200 }}>
          <ResponsiveContainer width="100%" height="100%" initialDimension={CHART_INITIAL_SIZE}>
            <BarChart data={slices} margin={{ top: 20, right: 8, left: 8, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
              <XAxis dataKey="label" stroke="var(--chart-axis)" tick={{ fill: 'var(--chart-axis)', fontSize: 11 }} tickLine={false} />
              <YAxis hide allowDecimals={false} />
              <Tooltip content={<BreakdownTooltip total={total} />} cursor={{ fill: 'rgb(var(--ink-rgb) / 0.04)' }} />
              <Bar dataKey="value" radius={[3, 3, 0, 0]} maxBarSize={72} isAnimationActive={false}>
                {slices.map((s) => <Cell key={s.key} fill={s.color} />)}
                <LabelList dataKey="value" position="top" style={{ fill: 'var(--text-strong)', fontSize: 12, fontWeight: 700 }} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  )
}

// Scales of justice, for the Law field. Takes its color from the parent.
export default function LawIcon({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round">
      {/* beam and pan strings */}
      <path d="M9.6 2.8C7.6 3 6.2 4.2 4.55 5.6M14.4 2.8c2 .2 3.4 1.4 5.05 2.8" />
      <path d="M2.1 14.1L4.55 5.6 7 14.1M17 14.1l2.45-8.5 2.45 8.5" />
      <path d="M10.9 7.8h2.2" />
      <g fill="currentColor" stroke="none">
        <circle cx="12" cy="2.7" r="1.4" />
        <circle cx="4.55" cy="5.6" r="0.95" />
        <circle cx="19.45" cy="5.6" r="0.95" />
        {/* pans */}
        <path d="M1 15.1h7.1a3.55 3.4 0 01-7.1 0zM15.9 15.1H23a3.55 3.4 0 01-7.1 0z" />
        {/* pillar and base */}
        <path d="M11.4 4.5h1.2v2.6h-1.2zM11.4 8.6h1.2l.35 3.3.95 1.3v5.7h-3.8v-5.7l.95-1.3z" />
        <path d="M7.6 21.3c.5-1.2 2.3-1.9 4.4-1.9s3.9.7 4.4 1.9zM7.6 21.9h8.8v1H7.6z" />
      </g>
    </svg>
  )
}

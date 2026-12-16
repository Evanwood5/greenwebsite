'use client'

import { updatesContent } from '@/lib/utils/updates'
import { UpdatesHeader, JustShipped, RoadmapCard, DiscordCard } from './components'

// Two roadmap columns that stack once the page is too narrow for both.
const rowStyle: React.CSSProperties = { display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'flex-start' }
const colStyle: React.CSSProperties = { flex: '1 1 380px', minWidth: 0 }

export default function UpdatesPage() {
  const { currentUpdates, futureGoals } = updatesContent
  const shortTerm = futureGoals.filter(g => g.term === 'short')
  const longTerm = futureGoals.filter(g => g.term === 'long')

  return (
    <div style={{ maxWidth: 1300, margin: '0 auto' }}>
      <UpdatesHeader />
      <JustShipped updates={currentUpdates} />
      <div style={rowStyle}>
        <div style={colStyle}>
          <RoadmapCard title="Short term" meta="Next few weeks" dotColor="var(--roadmap-dot)" goals={shortTerm} />
        </div>
        <div style={colStyle}>
          <RoadmapCard title="Long term" meta="Roadmap" dotColor="var(--text-violet)" goals={longTerm} />
        </div>
      </div>
      <DiscordCard />
    </div>
  )
}

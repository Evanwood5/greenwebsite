'use client'

import { useEffect, useState } from 'react'
import { fetchTrackedCompanies } from '@/lib/services/companies'
import { CompanyRow } from '@/lib/types/updates'
import { updatesContent } from '@/lib/utils/updates'
import { UpdatesHeader, TrackedCompaniesCard, CurrentUpdatesCard, FutureGoalsCard } from './components'

// Two columns that stack once the page is too narrow for both.
const rowStyle: React.CSSProperties = { display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'flex-start' }
const colStyle: React.CSSProperties = { flex: '1 1 380px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 14 }

export default function UpdatesPage() {
  const [companies, setCompanies] = useState<CompanyRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    let cancelled = false
    fetchTrackedCompanies()
      .then(rows => { if (!cancelled) setCompanies(rows) })
      .catch(err => {
        console.error('Failed to load companies:', err)
        if (!cancelled) setError(true)
      })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [])

  return (
    <div style={{ maxWidth: 1300, margin: '0 auto' }}>
      <UpdatesHeader />
      <div style={rowStyle}>
        <div style={colStyle}>
          <TrackedCompaniesCard companies={companies} loading={loading} error={error} />
        </div>
        <div style={colStyle}>
          <CurrentUpdatesCard updates={updatesContent.currentUpdates} />
          <FutureGoalsCard goals={updatesContent.futureGoals} />
        </div>
      </div>
    </div>
  )
}

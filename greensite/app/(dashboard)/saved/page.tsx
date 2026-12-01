'use client'

import { useAuth } from '@/contexts/AuthContext'
import { deleteSavedJob } from '@/lib/services/savedJobs'
import { useResource, setResource } from '@/lib/utils/dataCache'
import { savedJobsResource } from '@/lib/services/dashboardData'
import { SavedJob, JobStatus } from '@/lib/types/saved'
import { StatCard, JobsTable } from './components'


export default function SavedJobsPage() 
{

  // declaring state (page memory)
  //---------------------------------------------------------------
  const { user } = useAuth()

  // Saved jobs are cached between tab switches (see lib/utils/dataCache.ts):
  // returning to this page shows the last-loaded list immediately while a fresh
  // copy loads in the background. `loading` is only true on the very first load.
  //---------------------------------------------------------------
  const savedRes = user?.id ? savedJobsResource(user.id) : null
  const saved = useResource(savedRes)
  const jobs: SavedJob[] = saved.data ?? []
  const loading = !saved.loaded
  const error = saved.error
    ? ((saved.error as { message?: string }).message ?? 'Failed to load saved jobs')
    : null

  // for handling status changes and deletions of saved jobs, updating the state accordingly (called in jobs table)
  //---------------------------------------------------------------

  const handleStatusChange = (savedJobId: number, status: JobStatus) => {
    if (savedRes) setResource(savedRes, prev => (prev ?? []).map(j => j.saved_job_id === savedJobId ? { ...j, status } : j))
  }

  const handleDelete = async (savedJobId: number) => {
    await deleteSavedJob(savedJobId)
    if (savedRes) setResource(savedRes, prev => (prev ?? []).filter(j => j.saved_job_id !== savedJobId))
  }


// defining the different counts for the stat cards, based on the jobs state
//---------------------------------------------------------------
  const counts = {
    total:     jobs.length,
    applied:   jobs.filter(j => j.status === 'Applied').length,
    interview: jobs.filter(j => j.status === 'Interview').length,
    offer:     jobs.filter(j => j.status === 'Offer').length,
  }


  // actual display of the page, including header, stat cards, error message, and jobs table (or loading state / empty state)
  //---------------------------------------------------------------
  return (
    <>
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>

        {/* Header */}
        <div style={{ marginBottom: '20px' }}>
          <h1 style={{ color: 'var(--text-strong)', fontSize: '18px', fontWeight: 600, marginBottom: '2px', letterSpacing: '-0.02em' }}>Saved Jobs</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '12px' }}>
            {loading ? 'Loading...' : `${counts.total} job${counts.total !== 1 ? 's' : ''} saved`}
          </p>
        </div>

        {/* Stat cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px', marginBottom: '16px' }}>
          <StatCard label="Total Saved" count={counts.total}     color="var(--text-soft)" />
          <StatCard label="Applied"     count={counts.applied}   color="var(--text-info)" />
          <StatCard label="Interview"   count={counts.interview} color="var(--palette-orange-400)" />
          <StatCard label="Offer"       count={counts.offer}     color="var(--text-success)" />
        </div>

        {error && (
          <div style={{ background: 'rgb(var(--palette-red-400-rgb) / 0.06)', border: '1px solid rgb(var(--palette-red-400-rgb) / 0.2)', borderRadius: '4px', padding: '14px', marginBottom: '16px', color: 'var(--text-danger-soft)', fontSize: '13px' }}>
            {error}
          </div>
        )}

        {/* Table */}
        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {[...Array(5)].map((_, i) => (
              <div key={i} style={{ background: 'var(--surface-raised)', borderRadius: '4px', height: '52px', border: '1px solid rgb(var(--ink-rgb) / 0.06)' }} />
            ))}
          </div>
        ) : jobs.length === 0 ? (
          <div style={{ background: 'var(--surface-raised)', borderRadius: '4px', padding: '60px 20px', textAlign: 'center', border: '1px solid rgb(var(--ink-rgb) / 0.06)' }}>
            <p style={{ color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500, marginBottom: '6px' }}>No saved jobs yet</p>
            <p style={{ color: 'var(--text-muted)', fontSize: '12px' }}>Hit the bookmark on any job to save it here.</p>
          </div>
        ) : (
          <JobsTable jobs={jobs} onStatusChange={handleStatusChange} onDelete={handleDelete} />
        )}

      </div>
    </>
  )
}

//shape definitions
export type JobStatus = 'Saved' | 'Applied' | 'Interview' | 'Offer'
import { Database } from '@/lib/supabase'

type JobRow = Database['public']['Tables']['job_postings_ingest']['Row']
export type SavedJobRow = Database['public']['Tables']['saved_jobs']['Row'] & {
  job_postings_ingest: Pick<JobRow, 'job_id' | 'company_name' | 'job_title' | 'job_href' | 'job_type' | 'locations' | 'is_remote'> | null
}

export interface SavedJob {
  saved_job_id: number
  job_id: string
  saved_at: string
  status: JobStatus
  notes: string | null
  company_name: string | null
  job_title: string | null
  job_href: string | null
  job_type: string | null
  locations: string[]
  
  is_remote: boolean | null
}

export const STATUS_OPTIONS: JobStatus[] = ['Saved', 'Applied', 'Interview', 'Offer']

export const STATUS_STYLE: Record<JobStatus, { color: string; background: string; border: string }> = {
  // Tinted pills (same style as the job-type badges) so they adapt to light and dark mode.
  Saved:     { color: 'var(--text-soft)',          background: 'rgb(var(--ink-rgb) / 0.05)',               border: 'var(--border-strong)' },
  Applied:   { color: 'var(--text-info)',          background: 'rgb(var(--palette-blue-400-rgb) / 0.1)',   border: 'rgb(var(--palette-blue-400-rgb) / 0.3)' },
  Interview: { color: 'var(--palette-orange-500)', background: 'rgb(var(--palette-orange-500-rgb) / 0.1)', border: 'rgb(var(--palette-orange-500-rgb) / 0.3)' },
  Offer:     { color: 'var(--text-success)',       background: 'rgb(var(--palette-green-500-rgb) / 0.1)',  border: 'rgb(var(--palette-green-500-rgb) / 0.3)' },
}

export function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

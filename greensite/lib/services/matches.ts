import { supabase } from '@/lib/db/supabase'
import { MATCH_EXPIRY_DAYS, MatchRow, MatchedJob } from '@/lib/types/matches'
import { fetchJobsByIds } from '@/lib/services/jobs'
import { mergeMatchedJobs } from '@/lib/utils/resume'
// All database calls related to the user_job_matches table (resume-based
// matches for custom jobs). Matches expire after MATCH_EXPIRY_DAYS.

export async function getRecentMatchRows(userId: string): Promise<MatchRow[]> {
  const cutoff = new Date()
  cutoff.setDate(cutoff.getDate() - MATCH_EXPIRY_DAYS)

  const { data, error } = await supabase
    .from('user_job_matches')
    .select('job_id, created_at')
    .eq('user_id', userId)
    .gte('created_at', cutoff.toISOString())
    .order('created_at', { ascending: false })

  if (error) throw error
  return (data ?? []) 
}

// The matched jobs listed on the Resume page (also counted by the sidebar badge).
export async function getRecentMatchedJobs(userId: string): Promise<MatchedJob[]> {
  const rows = await getRecentMatchRows(userId)
  const jobs = await fetchJobsByIds(rows.map(r => r.job_id))
  return mergeMatchedJobs(rows, jobs)
}

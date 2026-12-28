import { supabase } from '@/lib/db/supabase'
import { IRRELEVANT_FIELD_ID, FieldMaps, FilterOptions, Job, JobFacetRow, JobPage, jobsListingCutoff } from '@/lib/types/jobs'

// All database calls related to fetching and filtering job postings,
// resolving field ids, and saved-job membership.

export async function getFieldMaps(): Promise<FieldMaps> {
  const { data } = await supabase
    .from('job_field_counts')
    .select('id, category, subcategory')

  const category: Record<number, string> = {}
  const subCategory: Record<number, string> = {}
  data?.forEach(r => {
    category[r.id] = r.category.toLowerCase()
    subCategory[r.id] = r.subcategory
  })
  return { category, subCategory }
}

// Field ids in any of the given categories, narrowed to the given sub-categories
// when there are some.
export async function resolveFieldIds(categories: string[], subCategories: string[]): Promise<number[]> {
  if (categories.length === 0) return []
  let query = supabase
    .from('job_field_counts')
    .select('id')
    .in('category', categories)
  if (subCategories.length > 0) query = query.in('subcategory', subCategories)
  const { data, error } = await query
  if (error) throw error
  return data?.map(r => r.id) ?? []
}

// `locations` is a jsonb array, so "any of these cities" is an OR of contains
// checks. Each value is quoted for PostgREST because it holds quotes itself.
function anyCityFilter(cities: string[]): string {
  return cities
    .map(city => JSON.stringify([city]).replace(/[\\"]/g, '\\$&'))
    .map(value => `locations.cs."${value}"`)
    .join(',')
}

// Postings since `since` that match every filter, with an exact count.
// computeFacetCounts (lib/utils/jobs.ts) mirrors these rules; keep them in sync.
function filteredJobsQuery(filters: FilterOptions, fieldIds: number[], since: Date, head = false) {
  let query = supabase
    .from('job_postings_ingest')
    .select('*', { count: 'exact', head })
    .gte('created_at', since.toISOString())
    .neq('job_field_id', IRRELEVANT_FIELD_ID)
    .eq('is_initial_load', false)

  if (filters.searchTerm) query = query.or(`job_title.ilike.%${filters.searchTerm}%,company_name.ilike.%${filters.searchTerm}%`)
  // No matching field ids means no job can match; -1 is never a real id.
  if (filters.category.length > 0) query = query.in('job_field_id', fieldIds.length > 0 ? fieldIds : [-1])
  if (filters.level.length > 0) query = query.in('experience_level', filters.level)
  if (filters.jobType.length > 0) query = query.in('job_type', filters.jobType)
  if (filters.location.length > 0) query = query.or(anyCityFilter(filters.location))
  if (filters.isRemote.length > 0) query = query.in('is_remote', filters.isRemote.map(v => v === 'remote'))

  return query
}

export async function fetchJobs(filters: FilterOptions, fieldIds: number[], from: number, to: number): Promise<JobPage> {
  const { data, error, count } = await filteredJobsQuery(filters, fieldIds, jobsListingCutoff())
    .order('created_at', { ascending: false })
    // Tiebreaker: batch-ingested jobs share created_at, so without a unique
    // secondary key Postgres can return ties in a different order per request,
    // causing jobs to repeat or vanish across pages.
    .order('job_id', { ascending: false })
    .range(from, to)
  if (error) throw error

  return {
    data: data ?? [],
    count: count || 0,
    hasMore: count ? (to + 1) < count : false,
  }
}

// Every job the Jobs page can list, with only the columns the filters look at.
// The option counts are computed from these in the browser, so they update
// instantly instead of costing one query per option.
export async function fetchJobFacetRows(): Promise<JobFacetRow[]> {
  const since = jobsListingCutoff().toISOString()
  const fetchChunk = async (from: number) => {
    const { data, error, count } = await supabase
      .from('job_postings_ingest')
      .select('job_title, company_name, job_field_id, experience_level, job_type, is_remote, locations', { count: 'exact' })
      .gte('created_at', since)
      .neq('job_field_id', IRRELEVANT_FIELD_ID)
      .eq('is_initial_load', false)
      .order('job_id', { ascending: true })
      .range(from, from + 999)
    if (error) throw error
    return { rows: data ?? [], total: count ?? 0 }
  }

  const first = await fetchChunk(0)
  // Supabase caps rows per request, so step by however many it actually returned.
  const step = first.rows.length
  if (step === 0 || step >= first.total) return first.rows
  const offsets = Array.from({ length: Math.ceil(first.total / step) - 1 }, (_, i) => (i + 1) * step)
  const rest = await Promise.all(offsets.map(fetchChunk))
  // Trim to `step` so chunks can't overlap.
  return [first, ...rest].flatMap(chunk => chunk.rows.slice(0, step))
}

export async function fetchJobsByIds(ids: string[]): Promise<Job[]> {
  if (ids.length === 0) return []
  const { data, error } = await supabase
    .from('job_postings_ingest')
    .select('*')
    .in('job_id', ids)
    // Newest postings first (smallest "Posted Xd ago" at the top).
    .order('created_at', { ascending: false })
  if (error) throw error
  return data ?? []
}

export async function countJobsSince(filters: FilterOptions, fieldIds: number[], date: Date): Promise<number> {
  const { error, count } = await filteredJobsQuery(filters, fieldIds, date, true)
  if (error) throw error
  return count || 0
}

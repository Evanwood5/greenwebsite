import { Database } from '@/lib/supabase'
// Stable IDs that never change — avoids async race condition on first load
// Other/Irrelevant field id from job_field_counts

export const IRRELEVANT_FIELD_ID = 61

export const JOBS_PER_PAGE = 20

// The Jobs page lists postings from the last N days. Shared with the Jobs city
// dropdown (/api/cities?scope=listed) so it only offers cities with listed jobs.
export const JOBS_LISTING_WINDOW_DAYS = 30

export function jobsListingCutoff(): Date {
  return new Date(Date.now() - JOBS_LISTING_WINDOW_DAYS * 24 * 60 * 60 * 1000)
}

export type Job = Database['public']['Tables']['job_postings_ingest']['Row']

// Filters that hold a list of picked values. Picks are OR'd within a filter and
// AND'd across filters; an empty list means the filter is off.
export interface MultiFilters {
  category: string[]
  subCategory: string[]
  level: string[]
  jobType: string[]
  location: string[]
  isRemote: string[]   // 'remote' | 'onsite'
}

export type FilterGroup = keyof MultiFilters

// Display order of the dropdowns and the "Filtered by" chips.
export const FILTER_GROUPS: FilterGroup[] = ['category', 'subCategory', 'level', 'jobType', 'location', 'isRemote']

export const JOB_CATEGORIES = ['Tech', 'Engineering', 'Health', 'Business', 'Science']

export interface FilterOptions extends MultiFilters {
  searchTerm: string
}

export const EMPTY_FILTERS: FilterOptions = {
  category: [],
  subCategory: [],
  level: [],
  jobType: [],
  location: [],
  isRemote: [],
  searchTerm: '',
}

// The columns needed to count how many listed jobs match each filter option.
export type JobFacetRow = Pick<Job, 'job_title' | 'company_name' | 'job_field_id' | 'experience_level' | 'job_type' | 'is_remote' | 'locations'>

export interface FieldMaps {
  category: Record<number, string>      // field id -> lowercase category
  subCategory: Record<number, string>   // field id -> sub-category
}

// Jobs per option value, for each filter.
export type FacetCounts = Record<FilterGroup, Record<string, number>>

export interface JobPage {
  data: Job[]
  count: number
  hasMore: boolean
}

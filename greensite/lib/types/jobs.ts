import type { ReactNode } from 'react'
import { Database } from '@/lib/supabase'
// Stable IDs that never change — avoids async race condition on first load
// Other/Irrelevant field id from job_field_counts

export const IRRELEVANT_FIELD_ID = 61

export const JOBS_PER_PAGE = 20

// The Jobs page lists postings from the last N days. Shared with the Jobs city
// dropdown (/api/cities?scope=places) so it only offers cities with listed jobs.
export const JOBS_LISTING_WINDOW_DAYS = 30

export function jobsListingCutoff(): Date {
  return new Date(Date.now() - JOBS_LISTING_WINDOW_DAYS * 24 * 60 * 60 * 1000)
}

export type Job = Database['public']['Tables']['job_postings_ingest']['Row']

// Filters that hold a list of picked values. Picks are OR'd within a filter and
// AND'd across filters; an empty list means the filter is off. Region, county and
// location (city) act as one filter: a job in any picked place matches.
export interface MultiFilters {
  category: string[]   // at most one; sub-categories belong to it
  subCategory: string[]
  level: string[]
  jobType: string[]
  region: string[]
  county: string[]
  location: string[]   // cities
  isRemote: string[]   // 'remote' | 'onsite'
}

export type FilterGroup = keyof MultiFilters

// Display order of the dropdowns and the "Filtered by" chips. The place groups
// share one dropdown.
export const FILTER_GROUPS: FilterGroup[] = ['category', 'subCategory', 'level', 'jobType', 'region', 'county', 'location', 'isRemote']

export type PlaceGroup = 'region' | 'county' | 'location'
export const PLACE_GROUPS: PlaceGroup[] = ['region', 'county', 'location']

// A city with listed jobs. County and region are null for cities missing from
// the michigan_cities table.
export interface JobPlace {
  city: string
  county: string | null
  region: string | null
}

export const JOB_CATEGORIES = ['Tech', 'Engineering', 'Health', 'Business', 'Science', 'Law']

export interface FilterOptions extends MultiFilters {
  searchTerm: string
}

export const EMPTY_FILTERS: FilterOptions = {
  category: [],
  subCategory: [],
  level: [],
  jobType: [],
  region: [],
  county: [],
  location: [],
  isRemote: [],
  searchTerm: '',
}

// Filters plus what they resolve to in job_postings_ingest.
export interface JobQuery {
  filters: FilterOptions
  fieldIds: number[]        // for the picked categories / sub-categories
  cities: string[] | null   // for the picked places; null when none are picked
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

// ---- Filter bar UI ----

// Colors of one filter value. All are CSS variables; `rgb` is a channel token
// for tints: rgb(${rgb} / 0.12).
export interface FilterColor {
  text: string
  rgb: string
  solid: string   // fill for dots, checkboxes and icon circles
}

export interface FilterOption {
  label: string
  value: string
  icon?: ReactNode
  color?: FilterColor
}

export interface ChipColors {
  color: string
  background: string
  border: string
}

export interface PlaceSelectProps {
  options: Record<PlaceGroup, FilterOption[]>
  filters: FilterOptions
  counts?: FacetCounts
  onChange: (group: PlaceGroup, values: string[]) => void
}

export interface JobStat {
  label: string
  value: string
}

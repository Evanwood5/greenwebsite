import { EMPTY_FILTERS, FILTER_GROUPS, FacetCounts, FieldMaps, FilterGroup, FilterOptions, JOB_CATEGORIES, JobFacetRow } from '@/lib/types/jobs'

// Pure helpers for the Jobs page filters.

/** Filters saved in localStorage. Older versions stored one string per filter. */
export function parseSavedFilters(raw: string | null): FilterOptions {
  const filters = { ...EMPTY_FILTERS }
  let saved: unknown
  try { saved = JSON.parse(raw ?? 'null') } catch { return filters }
  if (!saved || typeof saved !== 'object') return filters

  const values = saved as Record<string, unknown>
  for (const group of FILTER_GROUPS) {
    const value = values[group]
    const list = Array.isArray(value) ? value : [value]
    filters[group] = [...new Set(list.filter((v): v is string => typeof v === 'string' && v !== ''))]
  }
  // A sub-category only applies within a category.
  if (filters.category.length === 0) filters.subCategory = []
  if (typeof values.searchTerm === 'string') filters.searchTerm = values.searchTerm
  return filters
}

/** Sub-categories belonging to any of the given categories, sorted by name. */
export function subCategoriesOf(categories: string[], maps: FieldMaps): string[] {
  const wanted = new Set(categories.map(c => c.toLowerCase()))
  const names = Object.keys(maps.category)
    .map(Number)
    .filter(id => wanted.has(maps.category[id]))
    .map(id => maps.subCategory[id])
  return [...new Set(names)].sort((a, b) => a.localeCompare(b))
}

function facetValues(row: JobFacetRow, maps: FieldMaps): Record<FilterGroup, string[]> {
  const fieldId = row.job_field_id
  const category = fieldId == null ? undefined : JOB_CATEGORIES.find(c => c.toLowerCase() === maps.category[fieldId])
  const subCategory = fieldId == null ? undefined : maps.subCategory[fieldId]
  return {
    category: category ? [category] : [],
    subCategory: subCategory ? [subCategory] : [],
    level: row.experience_level ? [row.experience_level] : [],
    jobType: row.job_type ? [row.job_type] : [],
    location: Array.isArray(row.locations) ? [...new Set(row.locations as string[])] : [],
    isRemote: row.is_remote == null ? [] : [row.is_remote ? 'remote' : 'onsite'],
  }
}

/**
 * How many jobs each option has, given the search and the *other* filters.
 * A filter's own picks are ignored, since checking another box in it adds jobs.
 * Mirrors filteredJobsQuery (lib/services/jobs.ts).
 */
export function computeFacetCounts(rows: JobFacetRow[], maps: FieldMaps, filters: FilterOptions): FacetCounts {
  const counts: FacetCounts = { category: {}, subCategory: {}, level: {}, jobType: {}, location: {}, isRemote: {} }
  const term = filters.searchTerm.toLowerCase()

  for (const row of rows) {
    if (term && !row.job_title?.toLowerCase().includes(term) && !row.company_name?.toLowerCase().includes(term)) continue

    const values = facetValues(row, maps)
    const failed = FILTER_GROUPS.filter(g => filters[g].length > 0 && !values[g].some(v => filters[g].includes(v)))

    for (const group of FILTER_GROUPS) {
      // Sub-categories depend on the category, so they don't limit its counts.
      const counted = failed.every(f => f === group || (group === 'category' && f === 'subCategory'))
      if (!counted) continue
      for (const value of values[group]) counts[group][value] = (counts[group][value] ?? 0) + 1
    }
  }
  return counts
}

import { EMPTY_FILTERS, FILTER_GROUPS, FacetCounts, FieldMaps, FilterGroup, FilterOptions, JOB_CATEGORIES, JobFacetRow, JobPlace, PLACE_GROUPS, PlaceGroup } from '@/lib/types/jobs'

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
  // Only one category can be picked, and sub-categories belong to it. Older
  // versions allowed several, so keep the first and drop the mixed sub-categories.
  if (filters.category.length !== 1) filters.subCategory = []
  filters.category = filters.category.slice(0, 1)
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

/** Normalized city name, for matching job cities to the michigan_cities table. */
export const cityKey = (city: string) => city.trim().toLowerCase()

/** Regions, counties and cities that have listed jobs, sorted by name. */
export function placeOptions(places: JobPlace[]): Record<PlaceGroup, string[]> {
  const names = (values: (string | null)[]) =>
    [...new Set(values.filter((v): v is string => Boolean(v)))].sort((a, b) => a.localeCompare(b))
  return {
    region: names(places.map(p => p.region)),
    county: names(places.map(p => p.county)),
    location: names(places.map(p => p.city)),
  }
}

export const hasPlaceFilter = (filters: FilterOptions) => PLACE_GROUPS.some(g => filters[g].length > 0)

/** Every city covered by the picked regions, counties and cities. */
export function citiesInPickedPlaces(filters: FilterOptions, places: JobPlace[]): string[] {
  const covered = places.filter(p =>
    (p.region !== null && filters.region.includes(p.region)) || (p.county !== null && filters.county.includes(p.county)),
  )
  return [...new Set([...filters.location, ...covered.map(p => p.city)])]
}

function facetValues(row: JobFacetRow, maps: FieldMaps, placeByCity: Map<string, JobPlace>): Record<FilterGroup, string[]> {
  const fieldId = row.job_field_id
  const category = fieldId == null ? undefined : JOB_CATEGORIES.find(c => c.toLowerCase() === maps.category[fieldId])
  const subCategory = fieldId == null ? undefined : maps.subCategory[fieldId]
  const cities = Array.isArray(row.locations) ? [...new Set(row.locations as string[])] : []
  const rowPlaces = cities.map(city => placeByCity.get(cityKey(city)))
  return {
    category: category ? [category] : [],
    subCategory: subCategory ? [subCategory] : [],
    level: row.experience_level ? [row.experience_level] : [],
    jobType: row.job_type ? [row.job_type] : [],
    region: [...new Set(rowPlaces.flatMap(p => p?.region ?? []))],
    county: [...new Set(rowPlaces.flatMap(p => p?.county ?? []))],
    location: cities,
    isRemote: row.is_remote == null ? [] : [row.is_remote ? 'remote' : 'onsite'],
  }
}

/**
 * How many jobs each option has, given the search and the *other* filters.
 * A filter's own picks are ignored, since checking another box in it adds jobs.
 * Mirrors filteredJobsQuery (lib/services/jobs.ts).
 */
export function computeFacetCounts(rows: JobFacetRow[], maps: FieldMaps, places: JobPlace[], filters: FilterOptions): FacetCounts {
  const counts: FacetCounts = { category: {}, subCategory: {}, level: {}, jobType: {}, region: {}, county: {}, location: {}, isRemote: {} }
  const term = filters.searchTerm.toLowerCase()
  const placeByCity = new Map(places.map(p => [cityKey(p.city), p]))
  const placePicked = hasPlaceFilter(filters)
  const isPlace = (group: FilterGroup) => (PLACE_GROUPS as FilterGroup[]).includes(group)

  for (const row of rows) {
    if (term && !row.job_title?.toLowerCase().includes(term) && !row.company_name?.toLowerCase().includes(term)) continue

    const values = facetValues(row, maps, placeByCity)
    const matches = (g: FilterGroup) => values[g].some(v => filters[g].includes(v))
    const placeFailed = placePicked && !PLACE_GROUPS.some(matches)
    const failed = FILTER_GROUPS.filter(g => !isPlace(g) && filters[g].length > 0 && !matches(g))

    for (const group of FILTER_GROUPS) {
      // Sub-categories depend on the category, so they don't limit its counts.
      const counted = failed.every(f => f === group || (group === 'category' && f === 'subCategory'))
      if (!counted || (placeFailed && !isPlace(group))) continue
      for (const value of values[group]) counts[group][value] = (counts[group][value] ?? 0) + 1
    }
  }
  return counts
}

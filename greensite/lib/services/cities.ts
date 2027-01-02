// Client-side helpers for the city dropdowns. Unlike a bare fetch, these throw
// when the API fails, so a broken endpoint surfaces as an error instead of an
// empty dropdown.

import type { Field } from '@/lib/types/analytics'
import type { JobPlace } from '@/lib/types/jobs'
import { authFetch } from '@/lib/utils/authFetch'

async function getList<T>(url: string, key: 'cities' | 'places'): Promise<T[]> {
  const res = await authFetch(url)
  const body = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(`${url} failed (${res.status}): ${body?.error ?? 'unknown error'}`)
  }
  return Array.isArray(body[key]) ? body[key] : []
}

const getCities = (url: string) => getList<string>(url, 'cities')

/** Cities with postings in the given Analytics field and timeframe. */
export function fetchAnalyticsCities(field: Field, timeframe: string): Promise<string[]> {
  const params = new URLSearchParams({ category: field, timeframe })
  return getCities(`/api/cities?${params}`)
}

/** Cities with postings the Jobs page lists (recent, not initial load, relevant field), with their county and region. */
export function fetchListedJobPlaces(): Promise<JobPlace[]> {
  return getList<JobPlace>('/api/cities?scope=places', 'places')
}

/** Every Michigan city, including ones with no postings yet (resume matching preferences). */
export function fetchAllMichiganCities(): Promise<string[]> {
  return getCities('/api/cities?scope=all')
}

/** Cities where one company has job postings (Tracking). */
export function fetchCompanyCities(company: string): Promise<string[]> {
  return getCities(`/api/companies/locations?company=${encodeURIComponent(company)}`)
}

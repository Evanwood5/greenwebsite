import { CompanyRow } from '@/lib/types/updates'
import { authFetch } from '@/lib/utils/authFetch'

// Calls related to the companies Greenify watches for postings. The
// `companies` table isn't readable with the anon key, so this goes through
// the server route, which reads it with the service role.

export async function fetchTrackedCompanies(): Promise<CompanyRow[]> {
  const res = await authFetch('/api/companies/tracked')
  if (!res.ok) throw new Error(`GET /api/companies/tracked failed: ${res.status}`)
  const data = await res.json()
  return Array.isArray(data?.companies)
    ? (data.companies as unknown[])
        .filter((c): c is string => typeof c === 'string')
        .map(company_name => ({ company_name }))
    : []
}

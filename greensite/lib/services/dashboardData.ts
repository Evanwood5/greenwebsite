import { defineResource, loadResource } from '@/lib/utils/dataCache'
import { getResumeStatus, getPreferences } from '@/lib/services/profile'
import { getRecentMatchedJobs } from '@/lib/services/matches'
import { listTrackedCompanies, getMatchedJobs } from '@/lib/services/tracking'
import { getSavedJobs } from '@/lib/services/savedJobs'
import { fetchAllMichiganCities } from '@/lib/services/cities'

// Every piece of dashboard data that's cached between tab switches. Keys include
// the user id so one user's data is never shown to another.

export const resumeUploadedResource = (userId: string) =>
  defineResource(`resumeUploaded:${userId}`, async () => (await getResumeStatus(userId)).resumeUploaded)

export const preferencesResource = (userId: string) =>
  defineResource(`preferences:${userId}`, () => getPreferences(userId))

export const resumeMatchesResource = (userId: string) =>
  defineResource(`resumeMatches:${userId}`, () => getRecentMatchedJobs(userId))

export const trackedCompaniesResource = (userId: string) =>
  defineResource(`trackedCompanies:${userId}`, () => listTrackedCompanies(userId))

// The Tracking page's job list depends on which companies are tracked.
export const trackedMatchesResource = (userId: string) =>
  defineResource(`trackedMatches:${userId}`, async () =>
    getMatchedJobs(userId, await loadResource(trackedCompaniesResource(userId))),
  )

export const savedJobsResource = (userId: string) =>
  defineResource(`savedJobs:${userId}`, () => getSavedJobs(userId))

export const michiganCitiesResource = defineResource('michiganCities', fetchAllMichiganCities)

export const companyOptionsResource = defineResource('companyOptions', async () => {
  const res = await fetch('/api/companies/list')
  const data = await res.json()
  return Array.isArray(data?.companies)
    ? (data.companies as unknown[]).filter((c): c is string => typeof c === 'string')
    : []
})

// Called once when the dashboard opens, so Resume/Tracking/Saved are usually
// already loaded by the time the user clicks them.
export function preloadDashboard(userId: string) {
  const all = [
    resumeUploadedResource(userId),
    preferencesResource(userId),
    resumeMatchesResource(userId),
    trackedCompaniesResource(userId),
    trackedMatchesResource(userId),
    savedJobsResource(userId),
    michiganCitiesResource,
    companyOptionsResource,
  ]
  for (const r of all) loadResource<unknown>(r).catch(err => console.error(`Preload of ${r.key} failed:`, err))
}

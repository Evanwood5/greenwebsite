import { defineResource, loadResource } from '@/lib/utils/dataCache'
import { getResumeStatus, getPreferences } from '@/lib/services/profile'
import { getRecentMatchedJobs } from '@/lib/services/matches'
import { listTrackedCompanies, getMatchedJobs } from '@/lib/services/tracking'
import { getSavedJobs } from '@/lib/services/savedJobs'
import { fetchAllMichiganCities } from '@/lib/services/cities'
import { fetchTrackedCompanies } from '@/lib/services/companies'
import { fetchJobFacetRows, getFieldMaps } from '@/lib/services/jobs'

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

// Field id -> category / subcategory, for job card icons and subcategory tags.
export const fieldMapsResource = defineResource('fieldMaps', getFieldMaps)

// Filter columns of every listed job, for the option counts on the Jobs page.
export const jobFacetsResource = defineResource('jobFacets', fetchJobFacetRows)

export const michiganCitiesResource = defineResource('michiganCities', fetchAllMichiganCities)

// Companies Greenify watches (the `companies` table), offered in Tracking's lookup.
export const companyOptionsResource = defineResource('companyOptions', async () =>
  (await fetchTrackedCompanies()).map(c => c.company_name),
)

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

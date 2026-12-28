'use client'

import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import JobList from '@/components/jobs/JobList'
import { getFieldMaps, resolveFieldIds, fetchJobs, countJobsSince } from '@/lib/services/jobs'
import { getSavedJobIds, toggleJobSaved } from '@/lib/services/savedJobs'
import { loadResource, useResource } from '@/lib/utils/dataCache'
import { savedJobsResource, companyOptionsResource, jobFacetsResource } from '@/lib/services/dashboardData'
import { fetchListedJobPlaces } from '@/lib/services/cities'
import { JOBS_PER_PAGE, Job, FieldMaps, FilterGroup, FilterOptions, JobPlace, JobQuery, EMPTY_FILTERS } from '@/lib/types/jobs'
import { citiesInPickedPlaces, computeFacetCounts, hasPlaceFilter, parseSavedFilters, placeOptions, subCategoriesOf } from '@/lib/utils/jobs'
import { FilterBar, ErrorBanner, Pagination } from './components'

function loadFiltersFromStorage(): FilterOptions {
  if (typeof window === 'undefined') return { ...EMPTY_FILTERS }
  try {
    return parseSavedFilters(localStorage.getItem('jobFilters'))
  } catch { return { ...EMPTY_FILTERS } }
}

// The current page is remembered per filter set, so coming back to the Jobs tab
// returns to the same page, while changing any filter starts again at page 1.
// sessionStorage: survives tab switches and reloads, resets in a new session.
const PAGE_STORAGE_KEY = 'jobPage'

function loadSavedPage(filters: FilterOptions): number {
  if (typeof window === 'undefined') return 0
  try {
    const saved = JSON.parse(sessionStorage.getItem(PAGE_STORAGE_KEY) ?? 'null')
    if (saved && saved.filters === JSON.stringify(filters) && Number.isInteger(saved.page) && saved.page > 0) return saved.page
  } catch {}
  return 0
}

function savePage(page: number, filters: FilterOptions) {
  try {
    sessionStorage.setItem(PAGE_STORAGE_KEY, JSON.stringify({ page, filters: JSON.stringify(filters) }))
  } catch {}
}

export default function JobsPage() {
  const { user, loading: authLoading } = useAuth()
  const [savedJobIds, setSavedJobIds] = useState<Set<string>>(new Set())
  const [jobs, setJobs] = useState<Job[]>([])
  const [loading, setLoading] = useState(true)
  const [changingPage, setChangingPage] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [currentPage, setCurrentPage] = useState(0)
  const [totalCount, setTotalCount] = useState(0)
  const [newThisMonthCount, setNewThisMonthCount] = useState(0)
  const [newThisWeekCount, setNewThisWeekCount] = useState(0)
  const [newTodayCount, setNewTodayCount] = useState(0)
  const [companyCount, setCompanyCount] = useState<number | null>(null)
  const [jobPlaces, setJobPlaces] = useState<JobPlace[]>([])
  const [filters, setFilters] = useState<FilterOptions>(loadFiltersFromStorage)
  const [searchInput, setSearchInput] = useState(filters.searchTerm)
  const [fieldMaps, setFieldMaps] = useState<FieldMaps>({ category: {}, subCategory: {} })
  const { data: facetRows } = useResource(jobFacetsResource)
  const requestRef = useRef(0)
  const fieldIdCacheRef = useRef(new Map<string, number[]>())
  const placesRef = useRef<Promise<JobPlace[]> | null>(null)
  const topRef = useRef<HTMLDivElement>(null)
  const scrollAfterRenderRef = useRef(false)

  // Loaded once and shared; a failed load is retried on the next call.
  const getPlaces = useCallback((): Promise<JobPlace[]> => {
    placesRef.current ??= fetchListedJobPlaces().catch(err => {
      placesRef.current = null
      throw err
    })
    return placesRef.current
  }, [])

  useEffect(() => {
    getPlaces()
      .then(setJobPlaces)
      .catch(err => console.error('Failed to load cities:', err))
  }, [getPlaces])

  useEffect(() => {
    loadResource(companyOptionsResource)
      .then(names => setCompanyCount(names.length))
      .catch(err => console.error('Failed to load company count:', err))
  }, [])

  useEffect(() => {
    localStorage.setItem('jobFilters', JSON.stringify(filters))
  }, [filters])

  useEffect(() => {
    if (!user?.id) return
    getSavedJobIds(user.id)
      .then(ids => setSavedJobIds(new Set(ids)))
      .catch(() => {})
  }, [user?.id])

  const handleSaveToggle = async (jobId: string, willBeSaved: boolean) => {
    if (!user?.id) return
    setSavedJobIds(prev => {
      const next = new Set(prev)
      if (willBeSaved) next.add(jobId)
      else next.delete(jobId)
      return next
    })
    try {
      await toggleJobSaved(user.id, jobId, willBeSaved)
      // Refresh the cached Saved list so the Saved tab is already up to date.
      loadResource(savedJobsResource(user.id)).catch(() => {})
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to update saved job')
    }
  }

  // Field id -> category / sub-category, for job icons, the sub-category filter and its counts
  useEffect(() => {
    getFieldMaps().then(setFieldMaps)
  }, [])

  const resolveFieldIdsCached = useCallback(async (categories: string[], subCategories: string[]): Promise<number[]> => {
    if (categories.length === 0) return []
    const key = JSON.stringify([categories, subCategories])
    const cached = fieldIdCacheRef.current.get(key)
    if (cached) return cached
    const ids = await resolveFieldIds(categories, subCategories)
    fieldIdCacheRef.current.set(key, ids)
    return ids
  }, [])

  // Turn the picked names into the field ids and cities stored on job postings.
  const resolveQuery = useCallback(async (): Promise<JobQuery> => {
    const needsPlaces = filters.region.length > 0 || filters.county.length > 0
    const [fieldIds, places] = await Promise.all([
      resolveFieldIdsCached(filters.category, filters.subCategory),
      needsPlaces ? getPlaces() : [],
    ])
    return { filters, fieldIds, cities: hasPlaceFilter(filters) ? citiesInPickedPlaces(filters, places) : null }
  }, [filters, resolveFieldIdsCached, getPlaces])

  const refreshAll = useCallback(async () => {
    const requestId = ++requestRef.current
    setLoading(true)
    setError(null)
    try {
      const query = await resolveQuery()
      const monthStart = new Date(Date.now() - 30 * 86400000)
      const weekStart = new Date(Date.now() - 7 * 86400000)
      const dayStart = new Date(Date.now() - 86400000)

      let page = loadSavedPage(filters)

      const [firstResult, monthResult, weekResult, dayResult] = await Promise.all([
        fetchJobs(query, page * JOBS_PER_PAGE, (page + 1) * JOBS_PER_PAGE - 1),
        countJobsSince(query, monthStart),
        countJobsSince(query, weekStart),
        countJobsSince(query, dayStart),
      ])

      let jobsResult = firstResult
      // The saved page may no longer exist if listings dropped off; fall back to the last page.
      if (page > 0 && jobsResult.data.length === 0) {
        page = Math.max(Math.ceil(jobsResult.count / JOBS_PER_PAGE) - 1, 0)
        jobsResult = await fetchJobs(query, page * JOBS_PER_PAGE, (page + 1) * JOBS_PER_PAGE - 1)
      }

      if (requestId !== requestRef.current) return

      setJobs(jobsResult.data)
      setTotalCount(jobsResult.count)
      setCurrentPage(page)
      savePage(page, filters)
      setNewThisMonthCount(monthResult)
      setNewThisWeekCount(weekResult)
      setNewTodayCount(dayResult)
    } catch (err: unknown) {
      if (requestId !== requestRef.current) return
      setError(err instanceof Error ? err.message : 'Failed to fetch jobs')
    } finally {
      if (requestId === requestRef.current) {
        setLoading(false)
        // A filter change can supersede an in-flight page change; clear its flag.
        setChangingPage(false)
      }
    }
  }, [filters, resolveQuery])

  const goToPage = useCallback(async (page: number) => {
    const requestId = ++requestRef.current
    // Keep the current rows on screen (dimmed) instead of the skeleton, so the
    // page height doesn't collapse mid-scroll.
    setChangingPage(true)
    setError(null)
    try {
      const query = await resolveQuery()
      const result = await fetchJobs(query, page * JOBS_PER_PAGE, (page + 1) * JOBS_PER_PAGE - 1)

      if (requestId !== requestRef.current) return

      scrollAfterRenderRef.current = true
      setJobs(result.data)
      setTotalCount(result.count)
      setCurrentPage(page)
      savePage(page, filters)
    } catch (err: unknown) {
      if (requestId !== requestRef.current) return
      setError(err instanceof Error ? err.message : 'Failed to fetch jobs')
    } finally {
      if (requestId === requestRef.current) setChangingPage(false)
    }
  }, [filters, resolveQuery])

  // Scroll only once the new page has rendered and the layout is final.
  useEffect(() => {
    if (!scrollAfterRenderRef.current) return
    scrollAfterRenderRef.current = false
    topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [jobs])

  useEffect(() => { refreshAll() }, [refreshAll])

  useEffect(() => {
    const timer = setTimeout(() => {
      if (filters.searchTerm !== searchInput) {
        setFilters(prev => ({ ...prev, searchTerm: searchInput }))
        setJobs([])
      }
    }, 300)
    return () => clearTimeout(timer)
  }, [searchInput, filters.searchTerm])

  const subCategories = useMemo(() => subCategoriesOf(filters.category, fieldMaps), [filters.category, fieldMaps])
  const places = useMemo(() => placeOptions(jobPlaces), [jobPlaces])
  const facetCounts = useMemo(
    () => facetRows && computeFacetCounts(facetRows, fieldMaps, jobPlaces, filters),
    [facetRows, fieldMaps, jobPlaces, filters],
  )

  const handleFilterChange = (group: FilterGroup, values: string[]) => {
    setFilters(prev => {
      const next = { ...prev, [group]: values }
      if (group === 'category') {
        // Drop sub-categories whose category is no longer picked.
        const available = subCategoriesOf(values, fieldMaps)
        next.subCategory = prev.subCategory.filter(s => available.includes(s))
      }
      return next
    })
    setJobs([])
  }

  const handleClearFilters = () => {
    setFilters({ ...EMPTY_FILTERS })
    setSearchInput('')
    localStorage.setItem('jobFilters', JSON.stringify(EMPTY_FILTERS))
  }

  const totalPages = Math.ceil(totalCount / JOBS_PER_PAGE)

  const stats = [
    { label: 'past 24 hours', value: loading ? '...' : newTodayCount.toLocaleString() },
    { label: 'past 7 days',   value: loading ? '...' : newThisWeekCount.toLocaleString() },
    { label: 'past 30 days',  value: loading ? '...' : newThisMonthCount.toLocaleString() },
  ]

  if (authLoading) {
    return (
      <>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '200px', color: 'var(--palette-neutral-450)' }}>
          Loading...
        </div>
      </>
    )
  }

  return (
    <div style={{ maxWidth: '1300px', margin: '0 auto' }}>
      {/* Scroll anchor: after a page change, scroll back to the top of the list. */}
      <div ref={topRef} style={{ scrollMarginTop: '20px' }} />

      {/* Sticky so the filters follow the user down the page. Sticky `top` is
          measured from inside <main>'s 20px padding, so -28px = -20px to reach
          the header edge, then 8px more so the backing strip tucks under it and
          the card rides 12px below the header. The panel-colored backing (its
          20px top padding) hides jobs scrolling beneath the bar. At the top of
          the page the bar sits in its normal spot and doesn't overlap the list. */}
      <div style={{ position: 'sticky', top: '-28px', zIndex: 20, margin: '-20px 0 0', padding: '20px 0 12px', background: 'var(--surface-panel)' }}>
        <FilterBar
          stats={stats}
          companyCount={companyCount}
          filters={filters}
          searchInput={searchInput}
          onSearchInputChange={setSearchInput}
          onFilterChange={handleFilterChange}
          onClear={handleClearFilters}
          subCategories={subCategories}
          places={places}
          counts={facetCounts}
        />
      </div>

      {error && <ErrorBanner message={error} onRetry={refreshAll} />}

      <div style={{ opacity: changingPage ? 0.5 : 1, transition: 'opacity 120ms', pointerEvents: changingPage ? 'none' : undefined }}>
        <JobList
          jobs={jobs}
          loading={loading}
          fieldCategoryMap={fieldMaps.category}
          fieldSubCategoryMap={fieldMaps.subCategory}
          savedJobIds={[...savedJobIds]}
          onSaveToggle={handleSaveToggle}
        />
      </div>

      <Pagination currentPage={currentPage} totalPages={totalPages} disabled={loading || changingPage} onPageChange={goToPage} />
    </div>
  )
}

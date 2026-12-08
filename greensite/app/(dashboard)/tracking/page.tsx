'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useResource, loadResource, setResource } from '@/lib/utils/dataCache'
import {
  trackedCompaniesResource,
  trackedMatchesResource,
  companyOptionsResource,
  fieldMapsResource,
} from '@/lib/services/dashboardData'
import { fetchSubfields } from '@/lib/services/fields'
import { fetchCompanyCities } from '@/lib/services/cities'
import {
  createTrackedCompany,
  deleteTrackedCompany,
} from '@/lib/services/tracking'
import {
  MAX_TRACKED,
  TrackedCompany,
  TrackingFilters,
  EMPTY_FILTERS,
  DropdownOption,
} from '@/lib/types/tracking'
import {
  TrackCompanyCard,
  TrackedList,
  MatchedJobsPanel,
  CapNotice,
  SearchIcon,
} from './components'

export default function TrackingPage() {
  const { user } = useAuth()
  const [company, setCompany] = useState('')
  const [companyValid, setCompanyValid] = useState(false)
  const [filters, setFilters] = useState<TrackingFilters>(EMPTY_FILTERS)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [companyCities, setCompanyCities] = useState<string[]>([])

  // Cached between tab switches (see lib/utils/dataCache.ts), so returning to
  // this page shows the last-loaded data immediately.
  const trackedRes = user?.id ? trackedCompaniesResource(user.id) : null
  const matchesRes = user?.id ? trackedMatchesResource(user.id) : null
  const trackedState = useResource(trackedRes)
  const matchesState = useResource(matchesRes)
  const companyOptionsState = useResource(companyOptionsResource)
  const fieldMaps = useResource(fieldMapsResource).data

  const tracked: TrackedCompany[] = trackedState.data ?? []
  const matchedJobs = matchesState.data ?? []
  const companyOptions = companyOptionsState.data ?? []
  const companyLoading = !companyOptionsState.loaded

  // Re-fetch the job list after the set of tracked companies changes.
  const refreshMatches = () => {
    if (matchesRes) loadResource(matchesRes).catch(err => console.error('Error loading matched jobs:', err))
  }

  useEffect(() => {
    if (!companyValid || !company) {
      setCompanyCities([])
      setFilters(EMPTY_FILTERS)
      return
    }
    let cancelled = false
    fetchCompanyCities(company)
      .then(cities => { if (!cancelled) setCompanyCities(cities) })
      .catch(err => {
        console.error('Failed to load company cities:', err)
        if (!cancelled) setCompanyCities([])
      })
    return () => { cancelled = true }
  }, [company, companyValid])

  const atLimit = tracked.length >= MAX_TRACKED
  const activeFilterCount = [filters.category, filters.level, filters.jobType, filters.location, ...filters.city, ...filters.subcategories].filter(Boolean).length
  const canTrack = companyValid && !atLimit
  // Cities come only from the selected company's postings; nothing until a company is picked.
  const cityOptions: DropdownOption[] = companyValid
    ? [{ label: 'All Cities', value: '' }, ...companyCities.map(c => ({ label: c, value: c }))]
    : []
  const [subcategoryList, setSubcategoryList] = useState<string[]>([])
  useEffect(() => {
    if (!filters.category) { setSubcategoryList([]); return }
    fetchSubfields(filters.category).then(setSubcategoryList).catch(() => setSubcategoryList([]))
  }, [filters.category])

  const handleCompanyChange = (v: string) => { setCompany(v); setCompanyValid(false); setError('') }
  const handleCompanySelect = (v: string) => { setCompany(v); setCompanyValid(true); setError('') }

  const handleFilterChange = (update: Partial<TrackingFilters>) => {
    setFilters(f => ({ ...f, ...update }))
  }

  const handleCategoryChange = (v: string) => {
    setFilters(f => ({ ...f, category: v, subcategories: [] }))
  }

  const handleSubcategoryToggle = (sub: string) => {
    setFilters(f => ({
      ...f,
      subcategories: f.subcategories.includes(sub)
        ? f.subcategories.filter(s => s !== sub)
        : [...f.subcategories, sub],
    }))
  }

  const handleClearFilters = () => setFilters(EMPTY_FILTERS)

  async function handleTrack() {
    if (!user?.id) return
    if (atLimit) { setError(`You can track up to ${MAX_TRACKED} companies.`); return }
    const name = company.trim()
    if (!name) { setError('Please enter a company name.'); return }
    if (tracked.some(t => t.company_name.toLowerCase() === name.toLowerCase())) {
      setError('You are already tracking this company.'); return
    }
    setSaving(true)
    try {
      const created = await createTrackedCompany(user.id, name, filters)
      if (trackedRes) setResource(trackedRes, prev => [created, ...(prev ?? [])])
      refreshMatches()
      setCompany('')
      setCompanyValid(false)
      setFilters(EMPTY_FILTERS)
      setError('')
    } catch (err) { console.error('Error saving tracking:', err); setError('Failed to save. Please try again.') }
    finally { setSaving(false) }
  }

  async function handleRemove(id: string) {
    if (!user?.id) return
    try {
      await deleteTrackedCompany(user.id, id)
      if (trackedRes) setResource(trackedRes, prev => (prev ?? []).filter(t => t.id !== id))
      refreshMatches()
    } catch (err) { console.error('Error removing tracking:', err) }
  }

  return (
    <>
      <div style={{ maxWidth: '1100px', margin: '0 auto' }}>

        {/* Header */}
        <div style={{ marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ width: '34px', height: '34px', borderRadius: '4px', backgroundColor: 'rgb(var(--ink-rgb) / 0.05)', backgroundClip: 'padding-box', border: '1px solid var(--border-strong)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-soft)', flexShrink: 0 }}>
            <SearchIcon size={16} />
          </div>
          <div>
            <h1 style={{ color: 'var(--text-strong)', fontSize: '18px', fontWeight: 600, marginBottom: '1px', letterSpacing: '-0.02em' }}>Company Tracking</h1>
            <p style={{ color: 'var(--text-soft)', fontSize: '12px' }}>Follow specific companies and filter the roles you care about. New matching jobs are delivered daily.</p>
          </div>
        </div>

        <CapNotice max={MAX_TRACKED} />

        <div style={{ display: 'grid', gridTemplateColumns: '340px 1fr', gap: '14px', alignItems: 'start' }}>

          {/* Left — setup + tracked list */}
          <div>
            {!atLimit && (
              <TrackCompanyCard
                company={company}
                companyOptions={companyOptions}
                companyValid={companyValid}
                companyLoading={companyLoading}
                error={error}
                filters={filters}
                activeFilterCount={activeFilterCount}
                cityOptions={cityOptions}
                subcategoryList={subcategoryList}
                canTrack={canTrack}
                saving={saving}
                onCompanyChange={handleCompanyChange}
                onCompanySelect={handleCompanySelect}
                onFilterChange={handleFilterChange}
                onCategoryChange={handleCategoryChange}
                onSubcategoryToggle={handleSubcategoryToggle}
                onClearFilters={handleClearFilters}
                onTrack={handleTrack}
              />
            )}

            <TrackedList tracked={tracked} loading={!trackedState.loaded} max={MAX_TRACKED} onRemove={handleRemove} />
          </div>

          {/* Right — matched jobs */}
          <MatchedJobsPanel jobs={matchedJobs} loading={!trackedState.loaded || !matchesState.loaded} trackedCount={tracked.length} fieldMaps={fieldMaps} />

        </div>
      </div>
    </>
  )
}
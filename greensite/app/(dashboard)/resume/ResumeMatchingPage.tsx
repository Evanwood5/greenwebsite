'use client'

import { useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import {
  removeResume,
  upsertPreference,
  deletePreference,
  getAccessToken,
} from '@/lib/services/profile'
import { useResource, loadResource, setResource } from '@/lib/utils/dataCache'
import {
  resumeUploadedResource,
  preferencesResource,
  resumeMatchesResource,
  michiganCitiesResource,
  fieldMapsResource,
} from '@/lib/services/dashboardData'
import {
  emptyPref,
  Preference,
  PreferenceId,
} from '@/lib/types/settings'
import {
  PageHeader,
  ResumeCard,
  PreferenceCard,
  MatchedJobsPanel,
} from './components'

export default function ResumePage() {
  const { user } = useAuth()

  // Cached between tab switches (see lib/utils/dataCache.ts), so returning to
  // this page shows the last-loaded data immediately.
  const statusRes = user?.id ? resumeUploadedResource(user.id) : null
  const prefsRes = user?.id ? preferencesResource(user.id) : null
  const matchesRes = user?.id ? resumeMatchesResource(user.id) : null
  const status = useResource(statusRes)
  const prefs = useResource(prefsRes)
  const matches = useResource(matchesRes)
  const michiganCities = useResource(michiganCitiesResource).data ?? []
  const fieldMaps = useResource(fieldMapsResource).data

  const resumeUploaded = status.data ?? false
  const pref1 = prefs.data?.[1] ?? emptyPref
  const pref2 = prefs.data?.[2] ?? emptyPref
  const matchedJobs = matches.data ?? []
  // Don't draw the "no resume / no preferences" state until we actually know.
  const leftReady = status.loaded && prefs.loaded

  const [uploading, setUploading] = useState(false)
  const [removing, setRemoving] = useState(false)

  const [editingPref, setEditingPref] = useState<null | PreferenceId>(null)
  const [editDraft, setEditDraft] = useState<Preference>({ ...emptyPref })
  const [saving, setSaving] = useState(false)
  const [saveMsg, setSaveMsg] = useState('')

  const setPref = (id: PreferenceId, pref: Preference) => {
    if (prefsRes) setResource(prefsRes, prev => ({ ...(prev ?? { 1: emptyPref, 2: emptyPref }), [id]: pref }))
  }

  const handleResumeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !user?.id || !statusRes) return
    setUploading(true)
    try {
      const token = await getAccessToken()
      if (!token) return
      const formData = new FormData()
      formData.append('resume', file)
      formData.append('userId', user.id)
      await fetch('/api/resume/upload', {
        method: 'POST',
        body: formData,
        headers: { Authorization: `Bearer ${token}` },
      })
      await loadResource(statusRes)
    } catch (err) {
      console.error('Upload error:', err)
    } finally {
      setUploading(false)
    }
  }

  const handleRemoveResume = async () => {
    if (!user?.id || !statusRes) return
    setRemoving(true)
    try {
      await removeResume(user.id)
      setResource(statusRes, () => false)
    } catch (err) {
      console.error('Remove error:', err)
    } finally {
      setRemoving(false)
    }
  }

  const startEdit = (id: PreferenceId) => {
    setEditDraft({ ...(id === 1 ? pref1 : pref2) })
    setEditingPref(id)
    setSaveMsg('')
  }

  const cancelEdit = () => { setEditingPref(null); setSaveMsg('') }

  const savePreference = async (id: PreferenceId) => {
    if (!user?.id || !matchesRes) return
    setSaving(true); setSaveMsg('')
    try {
      await upsertPreference(user.id, id, editDraft)
      setPref(id, { ...editDraft })
      setSaveMsg('Saved!')
      setTimeout(() => { setEditingPref(null); setSaveMsg('') }, 1000)
      await loadResource(matchesRes)
    } catch (err) {
      console.error('Save error:', err)
      setSaveMsg('Failed to save')
    } finally {
      setSaving(false)
    }
  }

  const removePref = async (id: PreferenceId) => {
    if (!user?.id) return
    await deletePreference(user.id, id)
    setPref(id, { ...emptyPref })
    if (editingPref === id) setEditingPref(null)
  }

  const saveDisabledReason = editDraft.jobTypes.length === 0
    ? 'Select a job type'
    : editDraft.jobCategories.length === 0
      ? 'Select at least one category'
      : null

  const prefItems = [
    { id: 1 as const, pref: pref1, label: 'Job Preference #1', sub: 'Set up your first job search criteria' },
    { id: 2 as const, pref: pref2, label: 'Job Preference #2', sub: 'Set up your second job search criteria' },
  ]

  return (
    <>
      <div style={{ maxWidth: '1100px', margin: '0 auto' }}>

        <PageHeader />

        <div style={{ display: 'grid', gridTemplateColumns: '340px 1fr', gap: '14px', alignItems: 'start' }}>

          {/* Left — resume upload + preferences */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {!leftReady ? (
              <LoadingBlocks heights={[96, 150, 150]} />
            ) : (<>
            <ResumeCard
              resumeUploaded={resumeUploaded}
              uploading={uploading}
              removing={removing}
              onFileChange={handleResumeUpload}
              onRemove={handleRemoveResume}
            />

            {prefItems.map(({ id, pref, label, sub }) => (
              <PreferenceCard
                key={id}
                pref={pref}
                draft={editDraft}
                isEditing={editingPref === id}
                saving={saving}
                saveMsg={saveMsg}
                saveDisabledReason={saveDisabledReason}
                label={label}
                sub={sub}
                michiganCities={michiganCities}
                onEdit={() => startEdit(id)}
                onRemove={() => removePref(id)}
                onSave={() => savePreference(id)}
                onCancel={cancelEdit}
                onDraftChange={setEditDraft}
              />
            ))}
            </>)}
          </div>

          {/* Right — matched jobs */}
          <MatchedJobsPanel
            jobs={matchedJobs}
            loading={!matches.loaded || !status.loaded}
            resumeUploaded={resumeUploaded}
            fieldMaps={fieldMaps}
          />

        </div>
      </div>
    </>
  )
}

// Plain placeholder cards shown only on the very first load.
function LoadingBlocks({ heights }: { heights: number[] }) {
  return (
    <>
      {heights.map((h, i) => (
        <div key={i} style={{ height: h, background: 'var(--surface-raised)', border: '1px solid rgb(var(--ink-rgb) / 0.06)', borderRadius: '4px' }} />
      ))}
    </>
  )
}

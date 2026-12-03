import { supabase } from '@/lib/db/supabase'
import { Preference, PreferenceId, emptyPref } from '@/lib/types/settings'
import { Org } from '@/lib/types/auth'
import { CustomPreference } from '@/lib/types/resume'
import { ProfileRow, PreferenceRow, ProfileInfo } from '@/lib/types/profile'

// All database calls related to user profile, resume uploads, org sync,
// and saved job preferences.

export async function getProfile(userId: string): Promise<ProfileInfo> {
  const { data } = await supabase
    .from('profiles')
    .select('resume, org_id')
    .eq('user_id', userId)
    .single<ProfileRow>()

  const resumeUploaded = !!data?.resume

  return { resumeUploaded }
}

export async function removeResume(userId: string): Promise<void> {
  await supabase.from('profiles').update({ resume: null }).eq('user_id', userId)
}

export async function getResumeStatus(
  userId: string,
): Promise<{ resumeUploaded: boolean; resumeUrl: string | null }> {
  const { data, error } = await supabase
    .from('profiles')
    .select('resume')
    .eq('user_id', userId)
    .single<{ resume: string | null }>()
  if (error && error.code !== 'PGRST116') throw error
  return { resumeUploaded: !!data?.resume, resumeUrl: data?.resume ?? null }
}

export async function getUserOrgName(userId: string): Promise<string | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('org_id, orgs(org_name)')
    .eq('user_id', userId)
    .maybeSingle<{ org_id: number | null; orgs: { org_name: string | null } | null }>()
  if (error) throw error
  return data?.orgs?.org_name ?? null
}

export async function listOrgs(): Promise<Org[]> {
  const { data, error } = await supabase
    .from('orgs')
    .select('id, org_name')
    .order('org_name', { ascending: true })
  if (error) throw error
  return (data ?? []) as Org[]
}

function mapPreferenceRow(row: PreferenceRow): Preference {
  return {
    jobTypes: row.job_types || [],
    location: (row.locations || []).join(','),
    experienceLevel: row.experience_level || 'any',
    includeRemote: row.include_remote || false,
    jobCategories: row.job_categories || [],
    jobSubcategories: row.job_subcategories || [],
  }
}

export async function getPreferences(userId: string): Promise<Record<PreferenceId, Preference>> {
  const { data } = await supabase
    .from('user_job_preferences')
    .select('*')
    .eq('user_id', userId)
    .in('preference_id', [1, 2])

  const result: Record<PreferenceId, Preference> = {
    1: { ...emptyPref },
    2: { ...emptyPref },
  }

  data?.forEach((row) => {
    if (row.preference_id === 1 || row.preference_id === 2) {
      result[row.preference_id as PreferenceId] = mapPreferenceRow(row)
    }
  })

  return result
}

export async function upsertPreference(
  userId: string,
  id: PreferenceId,
  pref: Preference,
): Promise<void> {
  const locationsArray = pref.location.split(',').map(l => l.trim()).filter(Boolean)
  const { error } = await supabase.from('user_job_preferences').upsert({
    user_id: userId,
    preference_id: id,
    job_types: pref.jobTypes,
    include_remote: pref.includeRemote,
    locations: locationsArray,
    experience_level: pref.jobTypes.includes('full-time') ? pref.experienceLevel : null,
    job_categories: pref.jobCategories,
    job_subcategories: pref.jobSubcategories,
  }, { onConflict: 'user_id,preference_id' })
  if (error) throw error
}

export async function deletePreference(userId: string, id: PreferenceId): Promise<void> {
  await supabase.from('user_job_preferences').delete().eq('user_id', userId).eq('preference_id', id)
}

export async function upsertCustomPreference(
  userId: string,
  id: PreferenceId,
  pref: CustomPreference,
): Promise<void> {
  const locationsArray = pref.location.split(',').map(l => l.trim()).filter(Boolean)
  const { error } = await supabase.from('user_job_preferences').upsert({
    user_id: userId,
    preference_id: id,
    job_types: pref.jobTypes,
    max_distance_miles: 30,
    include_remote: pref.includeRemote,
    locations: locationsArray,
    experience_level: pref.jobTypes.includes('full-time') ? pref.experienceLevel : null,
  }, { onConflict: 'user_id,preference_id' })
  if (error) throw error
}

export async function getAccessToken(): Promise<string | null> {
  const { data: { session } } = await supabase.auth.getSession()
  return session?.access_token ?? null
}

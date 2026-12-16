import { NextResponse } from 'next/server'
import { requireUser } from '@/lib/auth/require-user'
import { supabaseAdmin } from '@/lib/db/supabase-admin'

/**
 * GET /api/companies/tracked
 * Every company Greenify watches for postings (the `companies` table), for the
 * Updates page. Read server-side with the service role because RLS on
 * `companies` doesn't allow anon reads; only company names are returned.
 *
 * Response: { companies: string[] }, sorted alphabetically.
 */

const CACHE_HEADERS = { 'Cache-Control': 'private, max-age=300' }

export async function GET(request: Request) {
  const auth = await requireUser(request)
  if (auth instanceof Response) return auth

  const { data, error } = await supabaseAdmin
    .from('companies')
    .select('company_name')
    .order('company_name')

  if (error) {
    console.error('[api/companies/tracked] companies query failed:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  const companies = (data ?? [])
    .map((r: { company_name: unknown }) => (typeof r.company_name === 'string' ? r.company_name.trim() : ''))
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' }))

  return NextResponse.json({ companies }, { headers: CACHE_HEADERS })
}

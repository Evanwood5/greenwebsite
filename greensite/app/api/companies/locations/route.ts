import { NextRequest, NextResponse } from 'next/server'
import { requireUser } from '@/lib/auth/require-user'
import { supabaseAdmin } from '@/lib/db/supabase-admin'

/**
 * GET /api/companies/locations?company=<exact company_name>
 * Cities where the given company has job postings. Used by the Tracking page,
 * where the company is always picked from the /api/companies/tracked options,
 * so the name is matched exactly.
 *
 * Response: { cities: string[] }, sorted alphabetically.
 */

const CACHE_HEADERS = { 'Cache-Control': 'private, max-age=300' }

export async function GET(request: NextRequest) {
  const auth = await requireUser(request)
  if (auth instanceof Response) return auth

  const company = request.nextUrl.searchParams.get('company')?.trim()

  if (!company) {
    return NextResponse.json({ cities: [] })
  }

  const { data, error } = await supabaseAdmin.rpc('get_job_locations', { p_company: company })
  if (error) {
    console.error('[api/companies/locations] get_job_locations failed:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  const cities = (data as { city: string }[]).map((r) => r.city)
  return NextResponse.json({ cities }, { headers: CACHE_HEADERS })
}

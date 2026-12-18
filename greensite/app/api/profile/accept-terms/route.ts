import { requireUser } from '@/lib/auth/require-user'
import { supabaseAdmin } from '@/lib/db/supabase-admin'

/**
 * POST /api/profile/accept-terms
 * Records that the signed-in user accepted the Terms and Privacy Policy.
 *
 * The user comes from the verified token, and the timestamp is set here on the
 * server, so the browser cannot choose who or when. Written with the service
 * role because users have no database permission to edit `terms_accepted_at`.
 */
export async function POST(request: Request) {
  const auth = await requireUser(request)
  if (auth instanceof Response) return auth

  const { data, error } = await supabaseAdmin
    .from('profiles')
    .update({ terms_accepted_at: new Date().toISOString() })
    .eq('user_id', auth.user.id)
    .select('user_id')

  if (error) {
    console.error('[api/profile/accept-terms] update failed:', error)
    return Response.json({ error: 'Failed to record acceptance' }, { status: 500 })
  }

  if (!data || data.length === 0) {
    return Response.json({ error: 'Profile not found' }, { status: 404 })
  }

  return Response.json({ success: true })
}

import { createClient } from '@supabase/supabase-js'

type SyncOrgRequestBody = {
  userId?: string
  orgId?: number | null
}

export async function POST(request: Request) {
  try {
    const authHeader = request.headers.get('authorization')
    const token = authHeader?.startsWith('Bearer ')
      ? authHeader.slice('Bearer '.length)
      : null

    if (!token) {
      return Response.json({ error: 'Missing auth token' }, { status: 401 })
    }

    // Anon client scoped to user's JWT — auth.uid() will resolve in RLS policies
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      (process.env.NEXT_PUBLIC_SUPABASE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)!,
      { global: { headers: { Authorization: `Bearer ${token}` } } }
    )

    const { data: authData, error: authError } = await supabase.auth.getUser(token)
    if (authError || !authData.user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = (await request.json()) as SyncOrgRequestBody
    if (!body.userId || body.userId !== authData.user.id) {
      return Response.json({ error: 'Invalid user context' }, { status: 403 })
    }

    if (body.orgId !== null && typeof body.orgId !== 'number') {
      return Response.json({ error: 'orgId must be a number or null' }, { status: 400 })
    }

    if (body.orgId !== null) {
      const { data: org } = await supabase
        .from('orgs')
        .select('id')
        .eq('id', body.orgId)
        .maybeSingle()
      if (!org) {
        return Response.json({ error: 'Unknown organization' }, { status: 400 })
      }
    }

    // Update only. The profile row is created by the database trigger when the
    // user verifies their email, so this route never creates rows.
    const { data: updated, error: updateError } = await supabase
      .from('profiles')
      .update({ org_id: body.orgId })
      .eq('user_id', body.userId)
      .select('user_id')

    if (updateError) {
      console.error('[api/profile/sync-org] update failed:', updateError)
      return Response.json({ error: 'Failed to sync profile org_id' }, { status: 500 })
    }

    if (!updated || updated.length === 0) {
      return Response.json({ error: 'Profile not found' }, { status: 404 })
    }

    return Response.json({ success: true })
  } catch (error) {
    console.error('[api/profile/sync-org] unexpected error:', error)
    return Response.json({ error: 'Unexpected server error' }, { status: 500 })
  }
}

import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js'
import type { Database } from '@/lib/supabase'

/**
 * Login check for API routes.
 *
 * Reads `Authorization: Bearer <access_token>`, verifies it with Supabase, and
 * returns the user plus a Supabase client that acts as that user (so database
 * row-level security applies). If there is no valid login it returns a ready
 * 401 Response, so a route can do:
 *
 *   const auth = await requireUser(request)
 *   if (auth instanceof Response) return auth
 */
export type AuthedRequest = {
  user: User
  token: string
  client: SupabaseClient<Database>
}

export async function requireUser(request: Request): Promise<AuthedRequest | Response> {
  const header = request.headers.get('authorization')
  const token = header?.startsWith('Bearer ') ? header.slice('Bearer '.length).trim() : ''
  if (!token) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  const client = createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    (process.env.NEXT_PUBLIC_SUPABASE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)!,
    {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    },
  )

  const { data, error } = await client.auth.getUser(token)
  if (error || !data.user) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  return { user: data.user, token, client }
}

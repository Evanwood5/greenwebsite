import { supabase } from '@/lib/db/supabase'

/**
 * fetch() for Greenify's own API routes that require a login.
 * Adds the signed-in user's access token as a Bearer header.
 */
export async function authFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const { data: { session } } = await supabase.auth.getSession()
  const headers = new Headers(init.headers)
  if (session?.access_token) headers.set('Authorization', `Bearer ${session.access_token}`)
  return fetch(input, { ...init, headers })
}

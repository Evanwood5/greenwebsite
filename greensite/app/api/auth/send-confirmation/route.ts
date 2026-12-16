import { createClient } from '@supabase/supabase-js'
import { NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest) {
  const { email } = await req.json()
  if (!email) return NextResponse.json({ error: 'Email required' }, { status: 400 })

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    (process.env.NEXT_PUBLIC_SUPABASE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)!
  )

  const { error } = await supabase.auth.resend({ type: 'signup', email })
  if (error) {
    console.error('[api/auth/send-confirmation] resend failed:', error.message)
    return NextResponse.json({ error: 'Could not send confirmation email' }, { status: 400 })
  }

  return NextResponse.json({ ok: true })
}

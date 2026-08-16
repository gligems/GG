import { NextResponse } from 'next/server'
import { createSupabaseAdmin } from '@/lib/supabase/admin'

// Public: fetch all site_settings as a key→value map for the storefront to consume.
export async function GET() {
  try {
    const admin = createSupabaseAdmin()
    if (!admin) return NextResponse.json({ data: {} })
    const { data, error } = await admin.from('site_settings').select('key, value')
    if (error) return NextResponse.json({ data: {}, error: error.message })
    const map = {}
    for (const row of data || []) map[row.key] = row.value
    return NextResponse.json({ data: map })
  } catch (e) {
    return NextResponse.json({ data: {}, error: e?.message || String(e) })
  }
}

// Admin: bulk upsert multiple keys at once. Payload: { home_hero: {...}, home_story: {...} }
export async function POST(request) {
  const token = request.headers.get('x-admin-token')
  const admin = createSupabaseAdmin()
  if (!admin) return NextResponse.json({ error: 'Supabase not configured' }, { status: 500 })

  // Auth via token or cookie session with admin role
  let ok = token && token === process.env.SUPABASE_SECRET_KEY
  if (!ok) {
    const { createSupabaseServer } = await import('@/lib/supabase/server')
    const supabase = await createSupabaseServer()
    const { data: { user } } = await supabase.auth.getUser()
    ok = user?.app_metadata?.role === 'admin'
  }
  if (!ok) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const body = await request.json().catch(() => ({}))
  const rows = Object.entries(body).map(([key, value]) => ({ key, value, updated_at: new Date().toISOString() }))
  if (rows.length === 0) return NextResponse.json({ ok: true, updated: 0 })
  const { error } = await admin.from('site_settings').upsert(rows, { onConflict: 'key' })
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  return NextResponse.json({ ok: true, updated: rows.length })
}

import { NextResponse } from 'next/server'
import { createSupabaseAdmin } from '@/lib/supabase/admin'

export async function POST(request) {
  const auth = request.headers.get('x-admin-token')
  if (auth !== process.env.SUPABASE_SECRET_KEY) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  const admin = createSupabaseAdmin()
  if (!admin) return NextResponse.json({ error: 'Supabase not configured' }, { status: 500 })

  const { email, password, full_name } = await request.json().catch(() => ({}))
  if (!email || !password) return NextResponse.json({ error: 'email and password required' }, { status: 400 })

  // Create auth user (email confirmed) with admin role in app_metadata
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    app_metadata: { role: 'admin' },
    user_metadata: { full_name: full_name || 'GLI Admin' },
  })
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })

  // Update profile row to admin (handle_new_user trigger creates a profile row)
  const userId = data.user.id
  await admin.from('profiles').upsert({ id: userId, full_name: full_name || 'GLI Admin', role: 'admin' }, { onConflict: 'id' })

  return NextResponse.json({ id: userId, email: data.user.email, role: 'admin' })
}

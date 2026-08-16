import { NextResponse } from 'next/server'
import { createSupabaseServer } from '@/lib/supabase/server'
import { createSupabaseAdmin } from '@/lib/supabase/admin'

async function checkAdmin(request) {
  const token = request.headers.get('x-admin-token')
  if (token && token === process.env.SUPABASE_SECRET_KEY) return true
  const supabase = await createSupabaseServer()
  const { data: { user } } = await supabase.auth.getUser()
  return user?.app_metadata?.role === 'admin'
}

export async function POST(request) {
  if (!(await checkAdmin(request))) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  const url = new URL(request.url)
  const productId = url.searchParams.get('id')
  if (!productId) return NextResponse.json({ error: 'id required' }, { status: 400 })
  const form = await request.formData()
  const file = form.get('file')
  const certNumber = form.get('certificate_number') || `GLI-${Date.now()}`
  const laboratory = form.get('laboratory') || 'GLI Labs'
  if (!file || !file.size) return NextResponse.json({ error: 'file required' }, { status: 400 })
  if (file.size > 15 * 1024 * 1024) return NextResponse.json({ error: 'file too large' }, { status: 400 })

  const admin = createSupabaseAdmin()
  // ensure private bucket
  const { data: buckets } = await admin.storage.listBuckets()
  if (!buckets?.some((b) => b.name === 'certificates')) {
    await admin.storage.createBucket('certificates', { public: false, fileSizeLimit: 15 * 1024 * 1024, allowedMimeTypes: ['application/pdf', 'image/jpeg', 'image/png'] })
  }
  const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, '-')
  const storagePath = `${productId}/${Date.now()}-${safe}`
  const buf = Buffer.from(await file.arrayBuffer())
  const { error: upErr } = await admin.storage.from('certificates').upload(storagePath, buf, { contentType: file.type || 'application/pdf', upsert: true })
  if (upErr) return NextResponse.json({ error: upErr.message }, { status: 400 })

  // upsert certificates row
  const row = { product_id: productId, certificate_number: String(certNumber), laboratory: String(laboratory), file_path: storagePath }
  const { data, error } = await admin.from('certificates').upsert(row, { onConflict: 'product_id' }).select().single()
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  return NextResponse.json({ certificate: data })
}

export async function DELETE(request) {
  if (!(await checkAdmin(request))) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  const url = new URL(request.url)
  const productId = url.searchParams.get('id')
  if (!productId) return NextResponse.json({ error: 'id required' }, { status: 400 })
  const admin = createSupabaseAdmin()
  const { data: existing } = await admin.from('certificates').select('file_path').eq('product_id', productId).maybeSingle()
  if (existing?.file_path) await admin.storage.from('certificates').remove([existing.file_path])
  await admin.from('certificates').delete().eq('product_id', productId)
  return NextResponse.json({ ok: true })
}

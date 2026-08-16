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
  const files = form.getAll('file').filter((f) => f && f.size > 0)
  if (files.length === 0) return NextResponse.json({ error: 'no files' }, { status: 400 })
  const admin = createSupabaseAdmin()

  // ensure bucket exists
  const { data: buckets } = await admin.storage.listBuckets()
  if (!buckets?.some((b) => b.name === 'product-images')) {
    await admin.storage.createBucket('product-images', { public: true, fileSizeLimit: 15 * 1024 * 1024, allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'] })
  }

  // determine next sort_order
  const { data: existing } = await admin.from('product_media').select('sort_order').eq('product_id', productId).order('sort_order', { ascending: false }).limit(1)
  let nextOrder = (existing?.[0]?.sort_order || 0) + 1

  const rows = []
  for (const f of files) {
    if (f.size > 15 * 1024 * 1024) continue
    const safe = f.name.replace(/[^a-zA-Z0-9._-]/g, '-')
    const storagePath = `${productId}/${Date.now()}-${safe}`
    const buf = Buffer.from(await f.arrayBuffer())
    const { error: upErr } = await admin.storage.from('product-images').upload(storagePath, buf, { contentType: f.type || 'image/jpeg', upsert: false })
    if (upErr) continue
    const { data: pub } = admin.storage.from('product-images').getPublicUrl(storagePath)
    const row = { product_id: productId, storage_path: pub.publicUrl, media_type: 'image', sort_order: nextOrder++ }
    const { data: inserted } = await admin.from('product_media').insert(row).select().single()
    if (inserted) rows.push(inserted)
  }
  return NextResponse.json({ added: rows.length, media: rows })
}

export async function DELETE(request) {
  if (!(await checkAdmin(request))) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  const url = new URL(request.url)
  const mediaId = url.searchParams.get('media_id')
  if (!mediaId) return NextResponse.json({ error: 'media_id required' }, { status: 400 })
  const admin = createSupabaseAdmin()
  const { error } = await admin.from('product_media').delete().eq('id', mediaId)
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  return NextResponse.json({ ok: true })
}

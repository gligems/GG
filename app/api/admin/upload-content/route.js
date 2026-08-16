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

// Upload a content image (hero photo, story image, payment QR, etc.) to the
// public `content-media` bucket and return a public URL.
export async function POST(request) {
  if (!(await checkAdmin(request))) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  const form = await request.formData()
  const file = form.get('file')
  if (!file || !file.size) return NextResponse.json({ error: 'file required' }, { status: 400 })
  if (file.size > 15 * 1024 * 1024) return NextResponse.json({ error: 'file too large' }, { status: 400 })

  const admin = createSupabaseAdmin()
  if (!admin) return NextResponse.json({ error: 'Supabase not configured' }, { status: 500 })

  const bucket = 'content-media'
  const { data: buckets } = await admin.storage.listBuckets()
  if (!buckets?.some((b) => b.name === bucket)) {
    await admin.storage.createBucket(bucket, {
      public: true,
      fileSizeLimit: 15 * 1024 * 1024,
      allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml', 'image/gif'],
    })
  }

  const safe = (file.name || 'upload').replace(/[^a-zA-Z0-9._-]/g, '-')
  const folder = (form.get('folder') || 'general').toString().replace(/[^a-zA-Z0-9_-]/g, '')
  const path = `${folder}/${Date.now()}-${safe}`
  const buf = Buffer.from(await file.arrayBuffer())
  const { error: upErr } = await admin.storage.from(bucket).upload(path, buf, { contentType: file.type || 'image/jpeg', upsert: false })
  if (upErr) return NextResponse.json({ error: upErr.message }, { status: 400 })
  const { data: pub } = admin.storage.from(bucket).getPublicUrl(path)
  return NextResponse.json({ url: pub.publicUrl, path })
}

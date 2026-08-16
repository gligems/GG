import { NextResponse } from 'next/server'
import { createSupabaseServer } from '@/lib/supabase/server'
import { createSupabaseAdmin } from '@/lib/supabase/admin'

// Whitelist of resources exposed via generic admin CRUD
const RESOURCES = {
  coupons: { fields: ['code', 'description', 'discount_type', 'discount_value', 'min_order', 'expires_at', 'usage_limit', 'active'] },
  banners: { fields: ['title', 'subtitle', 'image_path', 'link_url', 'cta_label', 'position', 'sort_order', 'active'] },
  reviews: { fields: ['product_id', 'reviewer_name', 'rating', 'title', 'body', 'approved'] },
  cms_pages: { fields: ['slug', 'title', 'content', 'seo_title', 'seo_description', 'published'] },
  blog_posts: { fields: ['slug', 'title', 'excerpt', 'content', 'cover_image', 'author', 'tags', 'published', 'published_at'] },
  careers: { fields: ['title', 'department', 'location', 'employment_type', 'description', 'requirements', 'active'] },
  dealer_inquiries: { fields: ['name', 'business_name', 'email', 'phone', 'city', 'country', 'message', 'status', 'notes'] },
  support_tickets: { fields: ['name', 'email', 'subject', 'message', 'priority', 'status'] },
  delivery_zones: { fields: ['name', 'regions', 'shipping_fee', 'free_over', 'estimated_days', 'active'] },
  site_settings: { fields: ['key', 'value'], pk: 'key' },
  customers: { fields: [], readOnly: true, table: 'profiles' }, // read-only view over profiles
}

async function checkAdmin(request) {
  const token = request.headers.get('x-admin-token')
  if (token && token === process.env.SUPABASE_SECRET_KEY) return true
  const supabase = await createSupabaseServer()
  const { data: { user } } = await supabase.auth.getUser()
  return user?.app_metadata?.role === 'admin'
}

function pick(obj, allowed) {
  const out = {}
  for (const k of allowed) if (obj[k] !== undefined) out[k] = obj[k] === '' ? null : obj[k]
  // Cast numeric-looking fields
  const numeric = ['discount_value', 'min_order', 'shipping_fee', 'free_over', 'estimated_days', 'sort_order', 'rating', 'usage_limit']
  for (const n of numeric) if (out[n] !== undefined && out[n] !== null) out[n] = Number(out[n])
  const bools = ['active', 'published', 'approved']
  for (const b of bools) if (out[b] !== undefined) out[b] = Boolean(out[b])
  return out
}

export async function GET(request, { params }) {
  const { resource } = await params
  if (!(await checkAdmin(request))) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  const spec = RESOURCES[resource]
  if (!spec) return NextResponse.json({ error: 'Unknown resource' }, { status: 404 })
  const admin = createSupabaseAdmin()
  const table = spec.table || resource
  const { data, error } = await admin.from(table).select('*').order('created_at', { ascending: false }).limit(500)
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  return NextResponse.json({ data })
}

export async function POST(request, { params }) {
  const { resource } = await params
  if (!(await checkAdmin(request))) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  const spec = RESOURCES[resource]
  if (!spec || spec.readOnly) return NextResponse.json({ error: 'Not writable' }, { status: 400 })
  const body = await request.json().catch(() => ({}))
  const payload = pick(body, spec.fields)
  const admin = createSupabaseAdmin()
  const { data, error } = await admin.from(resource).insert(payload).select().single()
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  return NextResponse.json({ data }, { status: 201 })
}

export async function PUT(request, { params }) {
  const { resource } = await params
  if (!(await checkAdmin(request))) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  const spec = RESOURCES[resource]
  if (!spec || spec.readOnly) return NextResponse.json({ error: 'Not writable' }, { status: 400 })
  const url = new URL(request.url)
  const id = url.searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })
  const body = await request.json().catch(() => ({}))
  const payload = pick(body, spec.fields)
  const admin = createSupabaseAdmin()
  const pk = spec.pk || 'id'
  const { data, error } = await admin.from(resource).update(payload).eq(pk, id).select().single()
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  return NextResponse.json({ data })
}

export async function DELETE(request, { params }) {
  const { resource } = await params
  if (!(await checkAdmin(request))) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  const spec = RESOURCES[resource]
  if (!spec || spec.readOnly) return NextResponse.json({ error: 'Not writable' }, { status: 400 })
  const url = new URL(request.url)
  const id = url.searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })
  const admin = createSupabaseAdmin()
  const pk = spec.pk || 'id'
  const { error } = await admin.from(resource).delete().eq(pk, id)
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  return NextResponse.json({ ok: true })
}

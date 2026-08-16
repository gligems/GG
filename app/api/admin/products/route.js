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

function slugify(str) {
  return String(str || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
}

export async function GET(request) {
  if (!(await checkAdmin(request))) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  const admin = createSupabaseAdmin()
  const { data, error } = await admin.from('products').select('*, product_media(id, storage_path, sort_order), certificates(id, certificate_number, laboratory, file_path)').order('created_at', { ascending: false })
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  return NextResponse.json({ data })
}

export async function POST(request) {
  if (!(await checkAdmin(request))) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  const admin = createSupabaseAdmin()
  const body = await request.json().catch(() => ({}))
  const skuBase = body.sku || `GG-${(body.product_type || 'GEM').substring(0, 3).toUpperCase()}-${Date.now().toString().slice(-6)}`
  const payload = {
    sku: skuBase,
    name: body.name || 'Untitled',
    slug: body.slug || slugify(body.name || skuBase),
    product_type: body.product_type || 'gemstone',
    price: Number(body.price || 0),
    sale_price: body.sale_price ? Number(body.sale_price) : null,
    stock_quantity: Number(body.stock_quantity ?? 1),
    origin: body.origin || null,
    carat: body.carat ? Number(body.carat) : null,
    color: body.color || null,
    clarity: body.clarity || null,
    treatment: body.treatment || null,
    natural_synthetic: body.natural_synthetic || null,
    jewellery_type: body.jewellery_type || null,
    metal_type: body.metal_type || null,
    metal_purity: body.metal_purity || null,
    birthstone: body.birthstone || null,
    astrological_information: body.astrological_information || null,
    description: body.description || null,
    short_description: body.short_description || null,
    published: body.published ?? true,
    featured: body.featured ?? false,
    best_seller: body.best_seller ?? false,
    new_arrival: body.new_arrival ?? false,
  }
  const { data, error } = await admin.from('products').upsert(payload, { onConflict: 'sku' }).select().single()
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  return NextResponse.json({ product: data }, { status: 201 })
}

export async function PUT(request) {
  if (!(await checkAdmin(request))) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  const url = new URL(request.url)
  const id = url.searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })
  const admin = createSupabaseAdmin()
  const body = await request.json().catch(() => ({}))
  delete body.id
  delete body.created_at
  if (body.price != null) body.price = Number(body.price)
  if (body.carat != null) body.carat = Number(body.carat) || null
  if (body.stock_quantity != null) body.stock_quantity = Number(body.stock_quantity)
  body.updated_at = new Date().toISOString()
  const { data, error } = await admin.from('products').update(body).eq('id', id).select().single()
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  return NextResponse.json({ product: data })
}

export async function DELETE(request) {
  if (!(await checkAdmin(request))) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  const url = new URL(request.url)
  const id = url.searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })
  const admin = createSupabaseAdmin()
  const { error } = await admin.from('products').delete().eq('id', id)
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  return NextResponse.json({ ok: true })
}

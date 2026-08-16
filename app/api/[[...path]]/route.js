import { NextResponse } from 'next/server'
import { createSupabaseServer } from '@/lib/supabase/server'
import { createSupabaseAdmin } from '@/lib/supabase/admin'

const demoProducts = [
  { id: 'GG-1001', sku: 'GG-1001', name: 'Ceylon Blue Sapphire', slug: 'ceylon-blue-sapphire', price: 186000, stock_quantity: 1, published: true, product_type: 'gemstone', origin: 'Sri Lanka' },
  { id: 'GG-1002', sku: 'GG-1002', name: 'Imperial Ruby Oval', slug: 'imperial-ruby-oval', price: 142000, stock_quantity: 1, published: true, product_type: 'gemstone', origin: 'Mozambique' },
  { id: 'GG-1003', sku: 'GG-1003', name: 'Ethiopian Emerald', slug: 'ethiopian-emerald', price: 98000, stock_quantity: 1, published: true, product_type: 'gemstone', origin: 'Ethiopia' },
]

const isConfigured = () =>
  Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)

export async function GET(request) {
  const url = new URL(request.url)
  const path = url.pathname.replace(/^\/api\/?/, '')

  if (path === 'health' || path === '') {
    const status = { ok: true, service: 'gli-gems', supabase: { configured: isConfigured(), reachable: false, schemaApplied: false, error: null } }
    if (isConfigured()) {
      try {
        const admin = createSupabaseAdmin()
        const { data, error } = await admin.from('products').select('id').limit(1)
        status.supabase.reachable = true
        if (!error) {
          status.supabase.schemaApplied = true
          const { count } = await admin.from('products').select('id', { count: 'exact', head: true })
          status.supabase.productCount = count || 0
        } else {
          status.supabase.schemaApplied = false
          status.supabase.error = error.message
        }
      } catch (e) {
        status.supabase.error = e?.message || String(e)
      }
    }
    return NextResponse.json(status)
  }

  if (path === 'products') {
    if (isConfigured()) {
      try {
        const supabase = await createSupabaseServer()
        const { data, error } = await supabase
          .from('products')
          .select('*, product_media(storage_path, alt_text, sort_order)')
          .eq('published', true)
          .order('created_at', { ascending: false })
          .limit(60)
        if (!error && data && data.length > 0) {
          const shaped = data.map((p) => ({
            ...p,
            images: (p.product_media || [])
              .slice()
              .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))
              .map((m) => m.storage_path)
              .filter(Boolean),
          }))
          return NextResponse.json({ data: shaped, mode: 'supabase' })
        }
        if (error) {
          return NextResponse.json({ data: demoProducts, mode: 'demo', reason: error.message })
        }
        return NextResponse.json({ data: demoProducts, mode: 'demo', reason: 'no products yet' })
      } catch (e) {
        return NextResponse.json({ data: demoProducts, mode: 'demo', reason: e?.message || String(e) })
      }
    }
    return NextResponse.json({ data: demoProducts, mode: 'demo' })
  }

  return NextResponse.json({ error: 'Route not found' }, { status: 404 })
}

export async function POST(request) {
  const url = new URL(request.url)
  const path = url.pathname.replace(/^\/api\/?/, '')

  if (path === 'orders') {
    const body = await request.json().catch(() => ({}))
    // Try Supabase persistence, fallback to demo receipt
    if (isConfigured()) {
      try {
        const supabase = await createSupabaseServer()
        const { data, error } = await supabase
          .from('orders')
          .insert({ subtotal: body.subtotal || 0, total: body.total || 0, shipping_address: body.shipping_address || {}, order_notes: body.order_notes || null })
          .select('id, status, payment_status, total, created_at')
          .single()
        if (!error && data) return NextResponse.json({ ...data, mode: 'supabase' }, { status: 201 })
      } catch {}
    }
    return NextResponse.json({ orderId: `GG-DEMO-${Date.now()}`, status: 'pending', paymentStatus: 'unpaid', summary: body, mode: 'demo' }, { status: 201 })
  }

  // Admin-only: apply schema.sql via service role (one-shot bootstrap)
  if (path === 'admin/apply-schema') {
    const auth = request.headers.get('x-admin-token')
    if (auth !== process.env.SUPABASE_SECRET_KEY) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const admin = createSupabaseAdmin()
    if (!admin) return NextResponse.json({ error: 'Supabase not configured' }, { status: 500 })
    try {
      const fs = await import('fs')
      const path = await import('path')
      const sql = fs.readFileSync(path.join(process.cwd(), 'supabase', 'schema.sql'), 'utf8')
      // Use pg-meta RPC-style via fetch to the Supabase REST endpoint
      const res = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/rpc/exec_sql`, {
        method: 'POST',
        headers: {
          apikey: process.env.SUPABASE_SECRET_KEY,
          Authorization: `Bearer ${process.env.SUPABASE_SECRET_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ sql }),
      })
      const text = await res.text()
      return NextResponse.json({ status: res.status, body: text.slice(0, 4000) })
    } catch (e) {
      return NextResponse.json({ error: e?.message || String(e) }, { status: 500 })
    }
  }

  // Admin-only: seed sample products (uses service role)
  if (path === 'admin/seed-demo') {
    const auth = request.headers.get('x-admin-token')
    if (auth !== process.env.SUPABASE_SECRET_KEY) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const admin = createSupabaseAdmin()
    if (!admin) return NextResponse.json({ error: 'Supabase not configured' }, { status: 500 })
    const seed = [
      { sku: 'GG-GEM-0001', name: 'Ceylon Blue Sapphire', slug: 'ceylon-blue-sapphire', price: 186000, product_type: 'gemstone', origin: 'Sri Lanka', carat: 3.12, color: 'Royal Blue', clarity: 'VVS', treatment: 'Unheated', natural_synthetic: 'Natural', published: true, featured: true, best_seller: true, stock_quantity: 1 },
      { sku: 'GG-GEM-0002', name: 'Imperial Ruby Oval', slug: 'imperial-ruby-oval', price: 142000, product_type: 'gemstone', origin: 'Mozambique', carat: 2.08, color: 'Pigeon Blood', clarity: 'VS', treatment: 'Heated', natural_synthetic: 'Natural', published: true, best_seller: true, stock_quantity: 1 },
      { sku: 'GG-GEM-0003', name: 'Ethiopian Emerald', slug: 'ethiopian-emerald', price: 98000, product_type: 'gemstone', origin: 'Ethiopia', carat: 4.26, color: 'Vivid Green', clarity: 'VS', treatment: 'Minor Oil', natural_synthetic: 'Natural', published: true, new_arrival: true, stock_quantity: 1 },
      { sku: 'GG-GEM-0004', name: 'Violet Crown Amethyst', slug: 'violet-crown-amethyst', price: 24000, product_type: 'gemstone', origin: 'Brazil', carat: 8.4, color: 'Deep Violet', clarity: 'IF', treatment: 'None', natural_synthetic: 'Natural', published: true, new_arrival: true, stock_quantity: 3 },
      { sku: 'GG-JWL-0001', name: 'Sapphire Halo Ring', slug: 'sapphire-halo-ring', price: 78000, product_type: 'jewellery', jewellery_type: 'Ring', metal_type: 'Gold', metal_purity: '18K', gender: 'Unisex', published: true, best_seller: true, stock_quantity: 3 },
      { sku: 'GG-JWL-0002', name: 'Moonlit Gem Pendant', slug: 'moonlit-gem-pendant', price: 46000, product_type: 'jewellery', jewellery_type: 'Pendant', metal_type: 'Gold', metal_purity: '14K', gender: 'Women', published: true, new_arrival: true, stock_quantity: 5 },
      { sku: 'GG-RUD-0001', name: '7 Mukhi Rudraksha Mala', slug: '7-mukhi-rudraksha-mala', price: 4500, product_type: 'rudraksha', origin: 'Nepal', published: true, stock_quantity: 12 },
    ]
    const { data, error } = await admin.from('products').upsert(seed, { onConflict: 'sku' }).select('id, sku, name')
    if (error) return NextResponse.json({ error: error.message }, { status: 400 })
    return NextResponse.json({ inserted: data?.length || 0, items: data })
  }

  return NextResponse.json({ error: 'Route not found' }, { status: 404 })
}

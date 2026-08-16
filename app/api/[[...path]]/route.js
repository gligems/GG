import { NextResponse } from 'next/server'
import { createSupabaseServer } from '@/lib/supabase/server'
import { createSupabaseAdmin } from '@/lib/supabase/admin'

const demoProducts = [
  { id: 'GG-1001', sku: 'GG-1001', name: 'Ceylon Blue Sapphire', slug: 'ceylon-blue-sapphire', price: 186000, stock_quantity: 1, published: true, product_type: 'gemstone', origin: 'Sri Lanka' },
]

const isConfigured = () =>
  Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)

async function requireAdmin(request) {
  // Allow service-role bootstrap via header
  const token = request.headers.get('x-admin-token')
  if (token && token === process.env.SUPABASE_SECRET_KEY) return { admin: true, viaToken: true }
  const supabase = await createSupabaseServer()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { admin: false, error: 'Unauthorized', status: 401 }
  const role = user?.app_metadata?.role
  if (role !== 'admin') return { admin: false, error: 'Forbidden', status: 403 }
  return { admin: true, user }
}

function shapeProduct(p) {
  return {
    ...p,
    images: (p.product_media || [])
      .slice()
      .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))
      .map((m) => m.storage_path)
      .filter(Boolean),
    hasCertificate: Boolean(p.certificates && (Array.isArray(p.certificates) ? p.certificates.length : true)),
    certificate: Array.isArray(p.certificates) ? p.certificates[0] : p.certificates || null,
  }
}

export async function GET(request) {
  const url = new URL(request.url)
  const path = url.pathname.replace(/^\/api\/?/, '')

  if (path === 'health' || path === '') {
    const status = { ok: true, service: 'gli-gems', supabase: { configured: isConfigured(), reachable: false, schemaApplied: false, error: null } }
    if (isConfigured()) {
      try {
        const admin = createSupabaseAdmin()
        const { error } = await admin.from('products').select('id').limit(1)
        status.supabase.reachable = true
        if (!error) {
          status.supabase.schemaApplied = true
          const { count } = await admin.from('products').select('id', { count: 'exact', head: true })
          status.supabase.productCount = count || 0
          const { error: wErr } = await admin.from('wishlists').select('id').limit(1)
          status.supabase.wishlistReady = !wErr
        } else {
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
          .select('*, product_media(id, storage_path, alt_text, sort_order), certificates(id, certificate_number, laboratory, file_path)')
          .eq('published', true)
          .order('created_at', { ascending: false })
          .limit(120)
        if (!error && data && data.length > 0) return NextResponse.json({ data: data.map(shapeProduct), mode: 'supabase' })
        if (error) return NextResponse.json({ data: demoProducts, mode: 'demo', reason: error.message })
        return NextResponse.json({ data: demoProducts, mode: 'demo', reason: 'no products yet' })
      } catch (e) {
        return NextResponse.json({ data: demoProducts, mode: 'demo', reason: e?.message || String(e) })
      }
    }
    return NextResponse.json({ data: demoProducts, mode: 'demo' })
  }

  // Public: signed URL for a certificate (only if product published or requester is admin)
  const certMatch = path.match(/^certificate\/(.+)$/)
  if (certMatch) {
    const productId = certMatch[1]
    try {
      const admin = createSupabaseAdmin()
      const { data: prod } = await admin.from('products').select('id, published').eq('id', productId).maybeSingle()
      if (!prod || (!prod.published)) {
        // still allow admin
        const check = await requireAdmin(request)
        if (!check.admin) return NextResponse.json({ error: 'Not found' }, { status: 404 })
      }
      const { data: cert } = await admin.from('certificates').select('file_path, certificate_number, laboratory').eq('product_id', productId).maybeSingle()
      if (!cert || !cert.file_path) return NextResponse.json({ error: 'No certificate' }, { status: 404 })
      // If file_path is a full URL (public), return directly. Otherwise create signed URL against private bucket.
      if (/^https?:\/\//.test(cert.file_path)) return NextResponse.json({ url: cert.file_path, ...cert })
      const { data: signed, error: sErr } = await admin.storage.from('certificates').createSignedUrl(cert.file_path, 300)
      if (sErr) return NextResponse.json({ error: sErr.message }, { status: 400 })
      return NextResponse.json({ url: signed.signedUrl, ...cert })
    } catch (e) {
      return NextResponse.json({ error: e?.message || String(e) }, { status: 500 })
    }
  }

  return NextResponse.json({ error: 'Route not found' }, { status: 404 })
}

export async function POST(request) {
  const url = new URL(request.url)
  const path = url.pathname.replace(/^\/api\/?/, '')

  if (path === 'orders') {
    const body = await request.json().catch(() => ({}))
    if (isConfigured()) {
      try {
        const supabase = await createSupabaseServer()
        const { data: { user } } = await supabase.auth.getUser()
        const payload = {
          subtotal: body.subtotal || 0,
          total: body.total || 0,
          shipping_address: body.shipping_address || {},
          order_notes: body.order_notes || null,
          profile_id: user?.id || null,
        }
        const { data, error } = await supabase
          .from('orders')
          .insert(payload)
          .select('id, status, payment_status, total, created_at')
          .single()
        if (!error && data) {
          if (Array.isArray(body.items) && body.items.length > 0) {
            const items = body.items.map((i) => ({ order_id: data.id, product_id: i.product_id || null, sku: i.sku || 'UNK', product_name: i.name || 'Item', quantity: i.quantity || 1, unit_price: i.price || 0 }))
            await supabase.from('order_items').insert(items)
          }
          return NextResponse.json({ ...data, mode: 'supabase' }, { status: 201 })
        }
      } catch {}
    }
    return NextResponse.json({ orderId: `GG-DEMO-${Date.now()}`, status: 'pending', paymentStatus: 'unpaid', mode: 'demo' }, { status: 201 })
  }

  return NextResponse.json({ error: 'Route not found' }, { status: 404 })
}

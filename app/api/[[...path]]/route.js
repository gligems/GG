import { NextResponse } from 'next/server'
import { createSupabaseServer } from '@/lib/supabase/server'
import { createSupabaseAdmin } from '@/lib/supabase/admin'

const demoProducts = [
  { id: 'GG-1001', sku: 'GG-1001', name: 'Ceylon Blue Sapphire', slug: 'ceylon-blue-sapphire', price: 186000, stock_quantity: 1, published: true, product_type: 'gemstone', origin: 'Sri Lanka' },
]

const isConfigured = () =>
  Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)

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

async function requireAdmin(request) {
  const token = request.headers.get('x-admin-token')
  if (token && token === process.env.SUPABASE_SECRET_KEY) return { admin: true }
  const supabase = await createSupabaseServer()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { admin: false }
  return { admin: user?.app_metadata?.role === 'admin', user }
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
          const { error: bErr } = await admin.from('banners').select('id').limit(1)
          status.supabase.resourcesReady = !bErr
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

  if (path === 'banners') {
    if (!isConfigured()) return NextResponse.json({ data: [] })
    const supabase = await createSupabaseServer()
    const { data, error } = await supabase.from('banners').select('*').eq('active', true).order('sort_order')
    if (error) return NextResponse.json({ data: [], reason: error.message })
    return NextResponse.json({ data: data || [] })
  }

  if (path === 'journal') {
    if (!isConfigured()) return NextResponse.json({ data: [] })
    const supabase = await createSupabaseServer()
    const { data } = await supabase.from('blog_posts').select('*').eq('published', true).order('published_at', { ascending: false, nullsFirst: false })
    return NextResponse.json({ data: data || [] })
  }

  if (path.startsWith('journal/')) {
    const slug = path.replace('journal/', '')
    if (!isConfigured()) return NextResponse.json({ error: 'Not configured' }, { status: 404 })
    const supabase = await createSupabaseServer()
    const { data, error } = await supabase.from('blog_posts').select('*').eq('slug', slug).eq('published', true).maybeSingle()
    if (error || !data) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ post: data })
  }

  if (path === 'reviews') {
    if (!isConfigured()) return NextResponse.json({ data: [] })
    const productId = url.searchParams.get('product_id')
    if (!productId) return NextResponse.json({ error: 'product_id required' }, { status: 400 })
    const supabase = await createSupabaseServer()
    const { data } = await supabase.from('reviews').select('*').eq('product_id', productId).eq('approved', true).order('created_at', { ascending: false }).limit(50)
    return NextResponse.json({ data: data || [] })
  }

  const certMatch = path.match(/^certificate\/(.+)$/)
  if (certMatch) {
    const productId = certMatch[1]
    try {
      const admin = createSupabaseAdmin()
      const { data: prod } = await admin.from('products').select('id, published').eq('id', productId).maybeSingle()
      if (!prod || !prod.published) {
        const check = await requireAdmin(request)
        if (!check.admin) return NextResponse.json({ error: 'Not found' }, { status: 404 })
      }
      const { data: cert } = await admin.from('certificates').select('file_path, certificate_number, laboratory').eq('product_id', productId).maybeSingle()
      if (!cert || !cert.file_path) return NextResponse.json({ error: 'No certificate' }, { status: 404 })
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
        // Use admin client for anonymous orders to bypass RLS, similar to support tickets
        const client = user ? supabase : createSupabaseAdmin()
        const { data, error } = await client.from('orders').insert(payload).select('id, status, payment_status, total, created_at').single()
        if (!error && data) {
          if (Array.isArray(body.items) && body.items.length > 0) {
            const items = body.items.map((i) => ({ order_id: data.id, product_id: i.product_id || null, sku: i.sku || 'UNK', product_name: i.name || 'Item', quantity: i.quantity || 1, unit_price: i.price || 0 }))
            await client.from('order_items').insert(items)
          }
          // If coupon used, bump used_count
          if (body.coupon_id) {
            const admin = createSupabaseAdmin()
            if (admin) await admin.rpc('increment_coupon_usage', { p_id: body.coupon_id }).then(() => {}).catch(() => {})
            // fallback: manual update
            if (admin) await admin.from('coupons').select('used_count').eq('id', body.coupon_id).maybeSingle().then(({ data: c }) => {
              if (c) admin.from('coupons').update({ used_count: (c.used_count || 0) + 1 }).eq('id', body.coupon_id)
            }).catch(() => {})
          }
          return NextResponse.json({ ...data, mode: 'supabase' }, { status: 201 })
        }
      } catch {}
    }
    return NextResponse.json({ orderId: `GG-DEMO-${Date.now()}`, status: 'pending', paymentStatus: 'unpaid', mode: 'demo' }, { status: 201 })
  }

  if (path === 'coupons/validate') {
    const { code, subtotal } = await request.json().catch(() => ({}))
    if (!code) return NextResponse.json({ error: 'code required' }, { status: 400 })
    if (!isConfigured()) return NextResponse.json({ error: 'Coupons unavailable' }, { status: 400 })
    const admin = createSupabaseAdmin()
    const { data: c, error } = await admin.from('coupons').select('*').ilike('code', code).eq('active', true).maybeSingle()
    if (error || !c) return NextResponse.json({ error: 'Invalid or expired code' }, { status: 404 })
    if (c.expires_at && new Date(c.expires_at) < new Date()) return NextResponse.json({ error: 'This code has expired' }, { status: 400 })
    if (c.usage_limit && c.used_count >= c.usage_limit) return NextResponse.json({ error: 'This code has reached its usage limit' }, { status: 400 })
    if (c.min_order && Number(subtotal || 0) < Number(c.min_order)) return NextResponse.json({ error: `Minimum order ₹${Number(c.min_order).toLocaleString('en-IN')} required` }, { status: 400 })
    const discount = c.discount_type === 'fixed' ? Number(c.discount_value) : Math.round(Number(subtotal || 0) * Number(c.discount_value) / 100)
    return NextResponse.json({ id: c.id, code: c.code, discount_type: c.discount_type, discount_value: c.discount_value, discount, description: c.description })
  }

  if (path === 'reviews') {
    if (!isConfigured()) return NextResponse.json({ error: 'Not configured' }, { status: 500 })
    const body = await request.json().catch(() => ({}))
    if (!body.product_id || !body.rating) return NextResponse.json({ error: 'product_id and rating required' }, { status: 400 })
    const supabase = await createSupabaseServer()
    const { data: { user } } = await supabase.auth.getUser()
    const payload = {
      product_id: body.product_id,
      profile_id: user?.id || null,
      reviewer_name: body.reviewer_name || user?.user_metadata?.full_name || 'Anonymous',
      rating: Math.max(1, Math.min(5, Number(body.rating))),
      title: body.title || null,
      body: body.body || null,
      approved: false,
    }
    // If user not signed in, use admin client to allow public insert
    if (!user) {
      const admin = createSupabaseAdmin()
      const { error } = await admin.from('reviews').insert(payload)
      if (error) return NextResponse.json({ error: error.message }, { status: 400 })
    } else {
      const { error } = await supabase.from('reviews').insert(payload)
      if (error) return NextResponse.json({ error: error.message }, { status: 400 })
    }
    return NextResponse.json({ ok: true, message: 'Thanks — your review is pending approval.' }, { status: 201 })
  }

  if (path === 'support') {
    if (!isConfigured()) return NextResponse.json({ error: 'Not configured' }, { status: 500 })
    const body = await request.json().catch(() => ({}))
    if (!body.email || !body.message) return NextResponse.json({ error: 'email and message required' }, { status: 400 })
    const supabase = await createSupabaseServer()
    const { data: { user } } = await supabase.auth.getUser()
    const payload = {
      profile_id: user?.id || null,
      name: body.name || user?.user_metadata?.full_name || null,
      email: body.email,
      subject: body.subject || 'General enquiry',
      message: body.message,
      priority: body.priority || 'normal',
    }
    // Use service client to avoid RLS issues for anonymous users
    const admin = createSupabaseAdmin()
    const { data, error } = await admin.from('support_tickets').insert(payload).select('id').single()
    if (error) return NextResponse.json({ error: error.message }, { status: 400 })
    return NextResponse.json({ ok: true, ticket_id: data.id }, { status: 201 })
  }

  if (path === 'dealer') {
    if (!isConfigured()) return NextResponse.json({ error: 'Not configured' }, { status: 500 })
    const body = await request.json().catch(() => ({}))
    if (!body.email || !body.business_name) return NextResponse.json({ error: 'email and business_name required' }, { status: 400 })
    const admin = createSupabaseAdmin()
    const { error } = await admin.from('dealer_inquiries').insert({
      name: body.name || null,
      business_name: body.business_name,
      email: body.email,
      phone: body.phone || null,
      city: body.city || null,
      country: body.country || null,
      message: body.message || null,
    })
    if (error) return NextResponse.json({ error: error.message }, { status: 400 })
    return NextResponse.json({ ok: true }, { status: 201 })
  }

  return NextResponse.json({ error: 'Route not found' }, { status: 404 })
}

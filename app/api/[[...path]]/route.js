import { NextResponse } from 'next/server'

const demoProducts = [
  { id: 'GG-1001', name: 'Ceylon Blue Sapphire', slug: 'ceylon-blue-sapphire', price: 186000, stock: 1, published: true },
  { id: 'GG-1002', name: 'Imperial Ruby Oval', slug: 'imperial-ruby-oval', price: 142000, stock: 1, published: true },
  { id: 'GG-1003', name: 'Ethiopian Emerald', slug: 'ethiopian-emerald', price: 98000, stock: 1, published: true },
]

export async function GET(request) {
  const url = new URL(request.url)
  const path = url.pathname.replace(/^\/api\/?/, '')
  if (path === 'products' || path === '') return NextResponse.json({ data: demoProducts, mode: 'demo', supabaseConfigured: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) })
  if (path === 'health') return NextResponse.json({ ok: true, mode: 'demo', service: 'gli-gems' })
  return NextResponse.json({ error: 'Route not found' }, { status: 404 })
}

export async function POST(request) {
  const url = new URL(request.url)
  const path = url.pathname.replace(/^\/api\/?/, '')
  if (path === 'orders') {
    const body = await request.json().catch(() => ({}))
    return NextResponse.json({ orderId: `GG-DEMO-${Date.now()}`, status: 'pending', paymentStatus: 'unpaid', summary: body, mode: 'demo' }, { status: 201 })
  }
  return NextResponse.json({ error: 'Route not found' }, { status: 404 })
}
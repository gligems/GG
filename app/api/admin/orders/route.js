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

const ALLOWED_STATUS = ['pending', 'confirmed', 'processing', 'packed', 'shipped', 'delivered', 'cancelled', 'returned', 'refunded']
const ALLOWED_PAYMENT = ['unpaid', 'paid', 'refunded', 'failed']

export async function PUT(request) {
  if (!(await checkAdmin(request))) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  const url = new URL(request.url)
  const id = url.searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })
  const body = await request.json().catch(() => ({}))
  const patch = {}
  if (body.status !== undefined) {
    if (!ALLOWED_STATUS.includes(body.status)) return NextResponse.json({ error: 'Invalid status' }, { status: 400 })
    patch.status = body.status
  }
  if (body.payment_status !== undefined) {
    if (!ALLOWED_PAYMENT.includes(body.payment_status)) return NextResponse.json({ error: 'Invalid payment_status' }, { status: 400 })
    patch.payment_status = body.payment_status
  }
  if (typeof body.tracking_number === 'string') patch.tracking_number = body.tracking_number
  if (typeof body.courier === 'string') patch.courier = body.courier
  if (typeof body.order_notes === 'string') patch.order_notes = body.order_notes
  if (Object.keys(patch).length === 0) return NextResponse.json({ error: 'No fields to update' }, { status: 400 })
  patch.updated_at = new Date().toISOString()
  const admin = createSupabaseAdmin()
  const { data, error } = await admin.from('orders').update(patch).eq('id', id).select().single()
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  return NextResponse.json({ order: data })
}

export async function GET(request) {
  if (!(await checkAdmin(request))) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  const admin = createSupabaseAdmin()
  const { data, error } = await admin.from('orders').select('*, order_items(*)').order('created_at', { ascending: false }).limit(200)
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  return NextResponse.json({ data })
}

'use client'

import { useEffect, useState } from 'react'
import { createSupabaseBrowser } from '@/lib/supabase/client'

export default function AdminPage() {
  const [supabase] = useState(() => createSupabaseBrowser())
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [products, setProducts] = useState([])
  const [orders, setOrders] = useState([])
  const [tab, setTab] = useState('Dashboard')

  useEffect(() => {
    if (!supabase) { setLoading(false); return }
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setLoading(false) })
    const { data: sub } = supabase.auth.onAuthStateChange((_evt, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [supabase])

  useEffect(() => {
    if (!session || !supabase) return
    supabase.from('products').select('*, product_media(storage_path, sort_order)').order('created_at', { ascending: false }).then(({ data }) => setProducts(data || []))
    supabase.from('orders').select('*').order('created_at', { ascending: false }).limit(20).then(({ data }) => setOrders(data || []))
  }, [session, supabase])

  async function signIn(event) {
    event.preventDefault()
    setError('')
    if (!supabase) return setError('Supabase not configured')
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) setError(error.message)
  }

  async function signOut() { await supabase.auth.signOut() }

  if (loading) return <main className="grid min-h-screen place-items-center bg-[#fffdfa] text-[#2c2925]">Loading…</main>

  if (!session) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#fffdfa] px-5 text-[#2c2925]">
        <div className="w-full max-w-sm border border-[#eee8df] bg-white p-8">
          <p className="text-[10px] uppercase tracking-[0.24em] text-[#a87d4d]">GLI Gems · Admin</p>
          <h1 className="mt-2 font-serif text-3xl">Sign in</h1>
          <p className="mt-2 text-xs leading-5 text-[#84796d]">Only accounts with the admin role can access the dashboard.</p>
          <form onSubmit={signIn} className="mt-6 space-y-4">
            <label className="block text-xs">Email<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1.5 w-full border border-[#e1dbd2] px-3 py-2.5 outline-none focus:border-[#a87d4d]" /></label>
            <label className="block text-xs">Password<input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1.5 w-full border border-[#e1dbd2] px-3 py-2.5 outline-none focus:border-[#a87d4d]" /></label>
            <button className="w-full bg-[#2c2925] py-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-white">Sign in</button>
            {error && <p className="text-xs text-[#a34d43]">{error}</p>}
          </form>
          <p className="mt-6 text-[10px] text-[#a09385]">First time? Ask the developer to run <code>/api/admin/bootstrap</code> with a service role token.</p>
        </div>
      </main>
    )
  }

  const isAdmin = session?.user?.app_metadata?.role === 'admin'
  if (!isAdmin) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#fffdfa] px-5 text-center text-[#2c2925]">
        <div>
          <p className="font-serif text-3xl">Not authorised</p>
          <p className="mt-3 text-sm text-[#84796d]">Signed in as {session.user.email}. Contact an administrator to grant access.</p>
          <button onClick={signOut} className="mt-5 border border-[#cfc5b8] px-5 py-3 text-[10px] uppercase tracking-[0.16em]">Sign out</button>
        </div>
      </main>
    )
  }

  const tabs = ['Dashboard', 'Products', 'Orders']
  const stats = [
    ['Total products', products.length],
    ['Published', products.filter((p) => p.published).length],
    ['Orders', orders.length],
    ['Low stock', products.filter((p) => (p.stock_quantity || 0) <= 1).length],
  ]

  return (
    <main className="min-h-screen bg-[#f7f5f0] text-[#2c2925]">
      <header className="sticky top-0 z-10 border-b border-[#ded8cf] bg-[#fffdfa]/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between px-5 py-4 lg:px-8">
          <div><p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#9c7041]">GG · Admin</p><h1 className="mt-1 font-serif text-2xl sm:text-3xl">Dashboard</h1></div>
          <div className="flex items-center gap-3"><span className="hidden text-xs text-[#84796d] sm:inline">{session.user.email}</span><a href="/" className="border border-[#cfc5b8] px-4 py-2 text-[10px] uppercase tracking-[0.14em]">View site</a><button onClick={signOut} className="bg-[#2c2925] px-4 py-2 text-[10px] uppercase tracking-[0.14em] text-white">Sign out</button></div>
        </div>
        <nav className="mx-auto flex max-w-[1400px] gap-5 overflow-x-auto border-t border-[#eee8df] px-5 text-[10px] uppercase tracking-[0.17em] text-[#84796d] lg:px-8">
          {tabs.map((t) => <button key={t} onClick={() => setTab(t)} className={tab === t ? 'border-b-2 border-[#2c2925] py-3 text-[#2c2925]' : 'py-3'}>{t}</button>)}
        </nav>
      </header>

      <section className="mx-auto max-w-[1400px] px-5 py-8 lg:px-8">
        {tab === 'Dashboard' && (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map(([label, value]) => <div key={label} className="border border-[#e1dbd2] bg-white p-5"><p className="text-xs text-[#84796d]">{label}</p><p className="mt-3 font-serif text-3xl">{value}</p></div>)}
          </div>
        )}
        {tab === 'Products' && (
          <div className="border border-[#e1dbd2] bg-white">
            <div className="flex items-center justify-between border-b border-[#eee8df] p-5"><h3 className="font-serif text-xl">Products ({products.length})</h3><span className="text-[10px] uppercase tracking-[0.14em] text-[#9c7041]">Live · Supabase</span></div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="bg-[#fbfaf8] text-[10px] uppercase tracking-[0.12em] text-[#a09385]"><tr><th className="p-4">Product</th><th>SKU</th><th>Type</th><th>Price</th><th>Stock</th><th>Status</th></tr></thead>
                <tbody>{products.map((p) => (
                  <tr key={p.id} className="border-t border-[#f0ece6]">
                    <td className="p-4"><div className="flex items-center gap-3">{p.product_media?.[0]?.storage_path && <img src={p.product_media[0].storage_path} alt="" className="h-12 w-12 object-cover" />}<div><p className="font-medium">{p.name}</p><p className="mt-0.5 text-xs text-[#a09385]">{p.origin || '—'}</p></div></div></td>
                    <td className="text-xs">{p.sku}</td>
                    <td className="text-xs">{p.product_type}</td>
                    <td>₹{Number(p.price || 0).toLocaleString('en-IN')}</td>
                    <td>{p.stock_quantity}</td>
                    <td><span className={`rounded-full px-2 py-1 text-[10px] ${p.published ? 'bg-[#e6f0e6] text-[#43704c]' : 'bg-[#fff1d9] text-[#916e35]'}`}>{p.published ? 'Published' : 'Draft'}</span></td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          </div>
        )}
        {tab === 'Orders' && (
          <div className="border border-[#e1dbd2] bg-white">
            <div className="border-b border-[#eee8df] p-5"><h3 className="font-serif text-xl">Orders ({orders.length})</h3></div>
            {orders.length === 0 ? <div className="p-10 text-center text-sm text-[#84796d]">No orders yet.</div> : (
              <div className="overflow-x-auto"><table className="w-full min-w-[720px] text-left text-sm"><thead className="bg-[#fbfaf8] text-[10px] uppercase tracking-[0.12em] text-[#a09385]"><tr><th className="p-4">Order</th><th>Status</th><th>Payment</th><th>Total</th><th>When</th></tr></thead><tbody>{orders.map((o) => <tr key={o.id} className="border-t border-[#f0ece6]"><td className="p-4 text-xs">{o.id.slice(0, 8)}</td><td className="text-xs">{o.status}</td><td className="text-xs">{o.payment_status}</td><td>₹{Number(o.total || 0).toLocaleString('en-IN')}</td><td className="text-xs">{new Date(o.created_at).toLocaleString()}</td></tr>)}</tbody></table></div>
            )}
          </div>
        )}
      </section>
    </main>
  )
}

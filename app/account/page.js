'use client'

import { useEffect, useState, Suspense } from 'react'
import { createSupabaseBrowser } from '@/lib/supabase/client'
import { useSearchParams } from 'next/navigation'

function AccountInner() {
  const [supabase] = useState(() => createSupabaseBrowser())
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)
  const [mode, setMode] = useState('signin') // signin | signup | forgot
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [error, setError] = useState('')
  const [msg, setMsg] = useState('')
  const searchParams = useSearchParams()
  const initialTab = searchParams.get('tab') || 'Orders'
  const [tab, setTab] = useState(initialTab)
  const [orders, setOrders] = useState([])
  const [wishlist, setWishlist] = useState([])
  const [addresses, setAddresses] = useState([])

  useEffect(() => {
    if (!supabase) { setLoading(false); return }
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setLoading(false) })
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [supabase])

  useEffect(() => {
    if (!session || !supabase) return
    ;(async () => {
      const { data: o } = await supabase.from('orders').select('*, order_items(*)').eq('profile_id', session.user.id).order('created_at', { ascending: false })
      setOrders(o || [])
      const { data: wl } = await supabase.from('wishlists').select('id, wishlist_items(product_id, products(id, sku, name, price, product_type, origin, carat, product_media(storage_path, sort_order)))').eq('profile_id', session.user.id).maybeSingle()
      const items = (wl?.wishlist_items || []).map((wi) => ({ ...wi.products, images: (wi.products?.product_media || []).slice().sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0)).map((m) => m.storage_path) }))
      setWishlist(items)
      const { data: addr } = await supabase.from('addresses').select('*').eq('profile_id', session.user.id).order('is_default', { ascending: false })
      setAddresses(addr || [])
    })().catch(() => {})
  }, [session, supabase])

  async function submit(e) {
    e.preventDefault(); setError(''); setMsg('')
    if (!supabase) return setError('Supabase not configured')
    if (mode === 'signin') {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) setError(error.message)
    } else if (mode === 'signup') {
      const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { full_name: fullName } } })
      if (error) return setError(error.message)
      if (data.user && !data.session) setMsg('Check your inbox to confirm the email address.')
      else setMsg('Account created. Welcome!')
    } else if (mode === 'forgot') {
      const redirectTo = typeof window !== 'undefined' ? `${window.location.origin}/reset-password` : undefined
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo })
      if (error) setError(error.message)
      else setMsg(`If an account exists for ${email}, a password reset link has been sent.`)
    }
  }
  async function signOut() { await supabase.auth.signOut() }
  async function removeWishlist(productId) {
    const { data: wl } = await supabase.from('wishlists').select('id').eq('profile_id', session.user.id).single()
    await supabase.from('wishlist_items').delete().eq('wishlist_id', wl.id).eq('product_id', productId)
    setWishlist(wishlist.filter((p) => p.id !== productId))
  }

  if (loading) return <main className="grid min-h-screen place-items-center bg-[#fffdfa] text-[#2c2925]">Loading…</main>

  if (!session) return (
    <main className="grid min-h-screen place-items-center bg-[#fffdfa] px-5 text-[#2c2925]">
      <div className="w-full max-w-sm border border-[#eee8df] bg-white p-8">
        <p className="text-[10px] uppercase tracking-[0.24em] text-[#a87d4d]">GLI Gems</p>
        <h1 className="mt-2 font-serif text-3xl">{mode === 'signin' ? 'Sign in' : mode === 'signup' ? 'Create account' : 'Reset your password'}</h1>
        {mode === 'forgot' && <p className="mt-3 text-xs leading-5 text-[#84796d]">Enter your email and we'll send a secure link to set a new password.</p>}
        <form onSubmit={submit} className="mt-6 space-y-4">
          {mode === 'signup' && <label className="block text-xs">Full name<input required value={fullName} onChange={(e) => setFullName(e.target.value)} className="mt-1.5 w-full border border-[#e1dbd2] px-3 py-2.5 outline-none focus:border-[#a87d4d]" /></label>}
          <label className="block text-xs">Email<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1.5 w-full border border-[#e1dbd2] px-3 py-2.5 outline-none focus:border-[#a87d4d]" /></label>
          {mode !== 'forgot' && <label className="block text-xs">Password<input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1.5 w-full border border-[#e1dbd2] px-3 py-2.5 outline-none focus:border-[#a87d4d]" /></label>}
          <button className="w-full bg-[#2c2925] py-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-white">{mode === 'signin' ? 'Sign in' : mode === 'signup' ? 'Create account' : 'Send reset link'}</button>
          {error && <p className="text-xs text-[#a34d43]">{error}</p>}
          {msg && <p className="text-xs text-[#4a7047]">{msg}</p>}
        </form>
        {mode === 'signin' && (
          <div className="mt-4 text-right">
            <button onClick={() => { setMode('forgot'); setError(''); setMsg('') }} className="text-[10px] uppercase tracking-[0.16em] text-[#a87d4d] hover:text-[#8f693f]">Forgot password?</button>
          </div>
        )}
        <p className="mt-6 text-xs text-[#84796d]">
          {mode === 'signin' && <>New to GLI Gems? <button onClick={() => { setMode('signup'); setError(''); setMsg('') }} className="font-semibold text-[#a87d4d] underline">Create account</button></>}
          {mode === 'signup' && <>Already a client? <button onClick={() => { setMode('signin'); setError(''); setMsg('') }} className="font-semibold text-[#a87d4d] underline">Sign in</button></>}
          {mode === 'forgot' && <>Remembered it? <button onClick={() => { setMode('signin'); setError(''); setMsg('') }} className="font-semibold text-[#a87d4d] underline">Back to sign in</button></>}
        </p>
        <p className="mt-6 text-[10px] text-[#a09385]"><a href="/" className="underline">← Back to storefront</a></p>
      </div>
    </main>
  )

  const tabs = ['Orders', 'Wishlist', 'Addresses', 'Profile']

  return (
    <main className="min-h-screen bg-[#fffdfa] text-[#2c2925]">
      <header className="border-b border-[#eee8df] bg-white">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between px-5 py-4 lg:px-10">
          <a href="/" className="flex flex-col items-center leading-none"><span className="font-serif text-[18px] tracking-[0.28em] text-[#3c3935]">GG</span><span className="mt-1 text-[7px] uppercase tracking-[0.34em] text-[#99938b]">GLI Gems</span></a>
          <div className="flex items-center gap-3"><span className="hidden text-xs text-[#84796d] sm:inline">{session.user.email}</span><button onClick={signOut} className="border border-[#cfc5b8] px-4 py-2 text-[10px] uppercase tracking-[0.14em]">Sign out</button></div>
        </div>
        <nav className="mx-auto flex max-w-[1400px] gap-5 overflow-x-auto px-5 text-[10px] uppercase tracking-[0.17em] text-[#84796d] lg:px-10">{tabs.map((t) => <button key={t} onClick={() => setTab(t)} className={tab === t ? 'border-b-2 border-[#2c2925] py-3 text-[#2c2925]' : 'py-3'}>{t}</button>)}</nav>
      </header>

      <section className="mx-auto max-w-[1400px] px-5 py-10 lg:px-10">
        <p className="text-[10px] uppercase tracking-[0.2em] text-[#a87d4d]">Client portal</p>
        <h1 className="mt-2 font-serif text-4xl sm:text-5xl">Welcome{session.user.user_metadata?.full_name ? `, ${session.user.user_metadata.full_name.split(' ')[0]}` : ''}</h1>

        <div className="mt-8">
          {tab === 'Orders' && (
            orders.length === 0 ? <div className="border border-[#eee8df] bg-white p-10 text-center text-sm text-[#84796d]">You haven’t placed any orders yet. <a href="/" className="text-[#a87d4d] underline">Explore the vault</a>.</div>
            : <div className="space-y-4">{orders.map((o) => (
              <div key={o.id} className="border border-[#eee8df] bg-white p-5">
                <div className="flex flex-wrap items-center justify-between gap-2"><div><p className="font-serif text-lg">Order #{o.id.slice(0, 8)}</p><p className="mt-1 text-xs text-[#84796d]">{new Date(o.created_at).toLocaleString()}</p></div><div className="flex flex-col items-end"><span className="rounded-full bg-[#eaf3ea] px-3 py-1 text-[10px] uppercase tracking-[0.14em] text-[#43704c]">{o.status}</span><span className="mt-1 text-[10px] text-[#84796d]">Payment: {o.payment_status}</span></div></div>
                <div className="mt-4 space-y-2 border-t border-[#eee8df] pt-4 text-sm">{(o.order_items || []).map((i) => <div key={i.id} className="flex justify-between"><span>{i.product_name} × {i.quantity}</span><span>₹{Number(i.unit_price || 0).toLocaleString('en-IN')}</span></div>)}</div>
                <div className="mt-3 flex justify-between border-t border-[#eee8df] pt-3 text-sm font-semibold"><span>Total</span><span>₹{Number(o.total || 0).toLocaleString('en-IN')}</span></div>
              </div>
            ))}</div>
          )}

          {tab === 'Wishlist' && (
            wishlist.length === 0 ? <div className="border border-[#eee8df] bg-white p-10 text-center text-sm text-[#84796d]">Your wishlist is empty. Tap the heart on any piece to save it here.</div>
            : <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{wishlist.map((p) => (
              <div key={p.id} className="border border-[#eee8df] bg-white"><div className="aspect-[4/5] overflow-hidden bg-[#f7f5f1]">{p.images?.[0] && <img src={p.images[0]} alt={p.name} className="h-full w-full object-cover" />}</div><div className="p-4"><p className="font-serif text-lg">{p.name}</p><p className="mt-1 text-xs text-[#84796d]">{p.origin || '—'}</p><div className="mt-3 flex items-center justify-between"><span>₹{Number(p.price || 0).toLocaleString('en-IN')}</span><button onClick={() => removeWishlist(p.id)} className="text-[10px] uppercase tracking-[0.14em] text-[#a34d43]">Remove</button></div></div></div>
            ))}</div>
          )}

          {tab === 'Addresses' && (
            <div className="border border-[#eee8df] bg-white p-5">
              {addresses.length === 0 ? <p className="text-sm text-[#84796d]">No saved addresses yet.</p> : <div className="space-y-4">{addresses.map((a) => <div key={a.id} className="border-b border-[#eee8df] pb-3"><p className="font-medium">{a.full_name} {a.is_default && <span className="ml-2 rounded-full bg-[#eaf3ea] px-2 py-0.5 text-[10px] text-[#43704c]">Default</span>}</p><p className="mt-1 text-sm text-[#84796d]">{a.line_1}, {a.city}, {a.state} {a.pincode}</p></div>)}</div>}
              <p className="mt-4 text-xs text-[#a09385]">Addresses are saved automatically at checkout when you’re signed in.</p>
            </div>
          )}

          {tab === 'Profile' && (
            <div className="border border-[#eee8df] bg-white p-5">
              <p className="text-xs text-[#84796d]">Email</p><p className="font-medium">{session.user.email}</p>
              <p className="mt-4 text-xs text-[#84796d]">User ID</p><p className="font-mono text-xs">{session.user.id}</p>
              <p className="mt-4 text-xs text-[#84796d]">Role</p><p>{session.user.app_metadata?.role || 'customer'}</p>
            </div>
          )}
        </div>
      </section>
    </main>
  )
}

export default function AccountPage() {
  return <Suspense fallback={<main className="grid min-h-screen place-items-center bg-[#fffdfa] text-[#2c2925]">Loading…</main>}><AccountInner /></Suspense>
}

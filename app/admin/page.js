'use client'

import { useEffect, useState } from 'react'
import { createSupabaseBrowser } from '@/lib/supabase/client'
import { Trash2, Plus, Upload, FileText, X, Edit3, Check } from 'lucide-react'

const EMPTY = { name: '', sku: '', product_type: 'gemstone', price: '', stock_quantity: 1, origin: '', carat: '', color: '', clarity: '', treatment: '', natural_synthetic: 'Natural', jewellery_type: '', metal_type: '', metal_purity: '', birthstone: '', astrological_information: '', description: '', short_description: '', published: true, featured: false, best_seller: false, new_arrival: false }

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
  const [editing, setEditing] = useState(null) // product being edited (or 'new')
  const [form, setForm] = useState(EMPTY)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')

  useEffect(() => {
    if (!supabase) { setLoading(false); return }
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setLoading(false) })
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [supabase])

  async function refresh() {
    if (!session) return
    const res = await fetch('/api/admin/products')
    const json = await res.json()
    setProducts(json.data || [])
    const { data: o } = await supabase.from('orders').select('*, order_items(*)').order('created_at', { ascending: false }).limit(50)
    setOrders(o || [])
  }
  useEffect(() => { if (session) refresh() /* eslint-disable-next-line */ }, [session])

  async function signIn(e) {
    e.preventDefault(); setError('')
    if (!supabase) return setError('Supabase not configured')
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) setError(error.message)
  }
  async function signOut() { await supabase.auth.signOut() }

  function openNew() { setEditing('new'); setForm({ ...EMPTY }) }
  function openEdit(p) {
    setEditing(p)
    setForm({ ...EMPTY, ...Object.fromEntries(Object.entries(p).filter(([k, v]) => v != null && k in EMPTY)) })
  }
  function closeEdit() { setEditing(null); setForm(EMPTY) }

  async function save() {
    setBusy(true)
    try {
      const method = editing === 'new' ? 'POST' : 'PUT'
      const urlBase = editing === 'new' ? '/api/admin/products' : `/api/admin/products?id=${editing.id}`
      const payload = { ...form, price: form.price === '' ? 0 : Number(form.price), carat: form.carat === '' ? null : Number(form.carat), stock_quantity: Number(form.stock_quantity || 0) }
      const res = await fetch(urlBase, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Save failed')
      setNotice(editing === 'new' ? 'Product created' : 'Product updated')
      const savedId = json.product.id
      // if editing new and we have images, upload; otherwise done
      if (window.__uploads && window.__uploads.length) {
        const fd = new FormData()
        for (const f of window.__uploads) fd.append('file', f)
        await fetch(`/api/admin/media?id=${savedId}`, { method: 'POST', body: fd })
        window.__uploads = []
      }
      if (window.__cert) {
        const fd = new FormData()
        fd.append('file', window.__cert.file)
        if (window.__cert.number) fd.append('certificate_number', window.__cert.number)
        if (window.__cert.laboratory) fd.append('laboratory', window.__cert.laboratory)
        await fetch(`/api/admin/certificate?id=${savedId}`, { method: 'POST', body: fd })
        window.__cert = null
      }
      await refresh()
      closeEdit()
      setTimeout(() => setNotice(''), 2500)
    } catch (e) { alert(e.message) } finally { setBusy(false) }
  }

  async function removeProduct(p) {
    if (!confirm(`Delete ${p.name}? This cannot be undone.`)) return
    await fetch(`/api/admin/products?id=${p.id}`, { method: 'DELETE' })
    refresh()
  }
  async function removeMedia(mediaId) {
    if (!confirm('Remove this image?')) return
    await fetch(`/api/admin/media?media_id=${mediaId}`, { method: 'DELETE' })
    refresh()
    // update editing snapshot
    if (editing && editing !== 'new') {
      const fresh = (await (await fetch('/api/admin/products')).json()).data.find((x) => x.id === editing.id)
      if (fresh) setEditing(fresh)
    }
  }
  async function uploadImagesNow(productId, files) {
    const fd = new FormData()
    for (const f of files) fd.append('file', f)
    setBusy(true)
    await fetch(`/api/admin/media?id=${productId}`, { method: 'POST', body: fd })
    setBusy(false)
    refresh()
    if (editing && editing !== 'new') {
      const fresh = (await (await fetch('/api/admin/products')).json()).data.find((x) => x.id === editing.id)
      if (fresh) setEditing(fresh)
    }
  }
  async function uploadCertNow(productId, file, meta) {
    const fd = new FormData()
    fd.append('file', file)
    if (meta.number) fd.append('certificate_number', meta.number)
    if (meta.laboratory) fd.append('laboratory', meta.laboratory)
    setBusy(true)
    await fetch(`/api/admin/certificate?id=${productId}`, { method: 'POST', body: fd })
    setBusy(false)
    refresh()
    if (editing && editing !== 'new') {
      const fresh = (await (await fetch('/api/admin/products')).json()).data.find((x) => x.id === editing.id)
      if (fresh) setEditing(fresh)
    }
  }

  if (loading) return <main className="grid min-h-screen place-items-center bg-[#fffdfa] text-[#2c2925]">Loading…</main>

  if (!session) return (
    <main className="grid min-h-screen place-items-center bg-[#fffdfa] px-5 text-[#2c2925]">
      <div className="w-full max-w-sm border border-[#eee8df] bg-white p-8">
        <p className="text-[10px] uppercase tracking-[0.24em] text-[#a87d4d]">GLI Gems · Admin</p>
        <h1 className="mt-2 font-serif text-3xl">Sign in</h1>
        <form onSubmit={signIn} className="mt-6 space-y-4">
          <label className="block text-xs">Email<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1.5 w-full border border-[#e1dbd2] px-3 py-2.5 outline-none focus:border-[#a87d4d]" /></label>
          <label className="block text-xs">Password<input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1.5 w-full border border-[#e1dbd2] px-3 py-2.5 outline-none focus:border-[#a87d4d]" /></label>
          <button className="w-full bg-[#2c2925] py-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-white">Sign in</button>
          {error && <p className="text-xs text-[#a34d43]">{error}</p>}
        </form>
      </div>
    </main>
  )

  const isAdmin = session?.user?.app_metadata?.role === 'admin'
  if (!isAdmin) return (
    <main className="grid min-h-screen place-items-center bg-[#fffdfa] px-5 text-center text-[#2c2925]">
      <div><p className="font-serif text-3xl">Not authorised</p><p className="mt-3 text-sm text-[#84796d]">Signed in as {session.user.email}. Ask an administrator to grant access.</p><button onClick={signOut} className="mt-5 border border-[#cfc5b8] px-5 py-3 text-[10px] uppercase tracking-[0.16em]">Sign out</button></div>
    </main>
  )

  const tabs = ['Dashboard', 'Products', 'Orders']
  const stats = [
    ['Total products', products.length],
    ['Published', products.filter((p) => p.published).length],
    ['Certified', products.filter((p) => p.certificates && (Array.isArray(p.certificates) ? p.certificates.length : true)).length],
    ['Orders', orders.length],
  ]

  return (
    <main className="min-h-screen bg-[#f7f5f0] text-[#2c2925]">
      <header className="sticky top-0 z-10 border-b border-[#ded8cf] bg-[#fffdfa]/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between px-5 py-4 lg:px-8"><div><p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#9c7041]">GG · Admin</p><h1 className="mt-1 font-serif text-2xl sm:text-3xl">Dashboard</h1></div><div className="flex items-center gap-3"><span className="hidden text-xs text-[#84796d] sm:inline">{session.user.email}</span><a href="/" className="border border-[#cfc5b8] px-4 py-2 text-[10px] uppercase tracking-[0.14em]">View site</a><button onClick={signOut} className="bg-[#2c2925] px-4 py-2 text-[10px] uppercase tracking-[0.14em] text-white">Sign out</button></div></div>
        <nav className="mx-auto flex max-w-[1400px] gap-5 overflow-x-auto border-t border-[#eee8df] px-5 text-[10px] uppercase tracking-[0.17em] text-[#84796d] lg:px-8">{tabs.map((t) => <button key={t} onClick={() => setTab(t)} className={tab === t ? 'border-b-2 border-[#2c2925] py-3 text-[#2c2925]' : 'py-3'}>{t}</button>)}</nav>
      </header>

      {notice && <div className="fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 bg-[#2c2925] px-5 py-3 text-sm text-white shadow-lg"><Check size={16} className="text-[#d3b182]" />{notice}</div>}

      <section className="mx-auto max-w-[1400px] px-5 py-8 lg:px-8">
        {tab === 'Dashboard' && <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{stats.map(([label, value]) => <div key={label} className="border border-[#e1dbd2] bg-white p-5"><p className="text-xs text-[#84796d]">{label}</p><p className="mt-3 font-serif text-3xl">{value}</p></div>)}</div>}

        {tab === 'Products' && (
          <div className="border border-[#e1dbd2] bg-white">
            <div className="flex items-center justify-between border-b border-[#eee8df] p-5"><h3 className="font-serif text-xl">Products ({products.length})</h3><button onClick={openNew} className="flex items-center gap-2 bg-[#2c2925] px-4 py-2 text-[10px] uppercase tracking-[0.14em] text-white"><Plus size={13} /> Add product</button></div>
            <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-[#fbfaf8] text-[10px] uppercase tracking-[0.12em] text-[#a09385]"><tr><th className="p-4">Product</th><th>SKU</th><th>Type</th><th>Price</th><th>Stock</th><th>Cert</th><th>Status</th><th></th></tr></thead><tbody>{products.map((p) => (
              <tr key={p.id} className="border-t border-[#f0ece6]">
                <td className="p-4"><div className="flex items-center gap-3">{p.product_media?.[0]?.storage_path && <img src={p.product_media[0].storage_path} alt="" className="h-12 w-12 object-cover" />}<div><p className="font-medium">{p.name}</p><p className="mt-0.5 text-xs text-[#a09385]">{p.origin || '—'}{p.carat ? ` · ${p.carat}ct` : ''}</p></div></div></td>
                <td className="text-xs">{p.sku}</td>
                <td className="text-xs">{p.product_type}</td>
                <td>₹{Number(p.price || 0).toLocaleString('en-IN')}</td>
                <td>{p.stock_quantity}</td>
                <td>{p.certificates ? <span className="text-[#4a7047]"><FileText size={13} className="inline" /></span> : '—'}</td>
                <td><span className={`rounded-full px-2 py-1 text-[10px] ${p.published ? 'bg-[#e6f0e6] text-[#43704c]' : 'bg-[#fff1d9] text-[#916e35]'}`}>{p.published ? 'Live' : 'Draft'}</span></td>
                <td className="text-right"><div className="flex justify-end gap-2 pr-4"><button onClick={() => openEdit(p)} aria-label="Edit" className="text-[#84796d] hover:text-[#2c2925]"><Edit3 size={14} /></button><button onClick={() => removeProduct(p)} aria-label="Delete" className="text-[#a34d43] hover:text-[#7c2a24]"><Trash2 size={14} /></button></div></td>
              </tr>
            ))}</tbody></table></div>
          </div>
        )}

        {tab === 'Orders' && (
          <div className="border border-[#e1dbd2] bg-white">
            <div className="border-b border-[#eee8df] p-5"><h3 className="font-serif text-xl">Orders ({orders.length})</h3></div>
            {orders.length === 0 ? <div className="p-10 text-center text-sm text-[#84796d]">No orders yet.</div> : (
              <div className="overflow-x-auto"><table className="w-full min-w-[720px] text-left text-sm"><thead className="bg-[#fbfaf8] text-[10px] uppercase tracking-[0.12em] text-[#a09385]"><tr><th className="p-4">Order</th><th>Items</th><th>Status</th><th>Payment</th><th>Total</th><th>When</th></tr></thead><tbody>{orders.map((o) => (
                <tr key={o.id} className="border-t border-[#f0ece6] align-top">
                  <td className="p-4 text-xs">{o.id.slice(0, 8)}</td>
                  <td className="text-xs">{o.order_items?.map((i) => <div key={i.id}>{i.product_name} × {i.quantity}</div>) || '—'}</td>
                  <td className="text-xs"><select value={o.status} onChange={async (e) => { await supabase.from('orders').update({ status: e.target.value }).eq('id', o.id); refresh() }} className="border border-[#e1dbd2] bg-white px-2 py-1 text-xs">{['pending', 'confirmed', 'processing', 'packed', 'shipped', 'delivered', 'cancelled', 'returned', 'refunded'].map((s) => <option key={s}>{s}</option>)}</select></td>
                  <td className="text-xs"><select value={o.payment_status} onChange={async (e) => { await supabase.from('orders').update({ payment_status: e.target.value }).eq('id', o.id); refresh() }} className="border border-[#e1dbd2] bg-white px-2 py-1 text-xs">{['unpaid', 'paid', 'refunded'].map((s) => <option key={s}>{s}</option>)}</select></td>
                  <td>₹{Number(o.total || 0).toLocaleString('en-IN')}</td>
                  <td className="text-xs">{new Date(o.created_at).toLocaleString()}</td>
                </tr>
              ))}</tbody></table></div>
            )}
          </div>
        )}
      </section>

      {editing && (
        <div className="fixed inset-0 z-40 overflow-y-auto bg-[#2c2925]/40" onClick={closeEdit}>
          <div className="mx-auto min-h-screen max-w-4xl px-4 py-6" onClick={(e) => e.stopPropagation()}>
            <div className="border border-[#eee8df] bg-white">
              <div className="flex items-center justify-between border-b border-[#eee8df] p-5">
                <h2 className="font-serif text-2xl">{editing === 'new' ? 'Add product' : `Edit · ${editing.name}`}</h2>
                <button onClick={closeEdit} aria-label="Close"><X /></button>
              </div>
              <div className="grid gap-5 p-5 sm:grid-cols-2">
                <label className="text-xs">Product name*<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-1.5 w-full border border-[#e1dbd2] px-3 py-2.5" /></label>
                <label className="text-xs">SKU (auto if blank)<input value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} className="mt-1.5 w-full border border-[#e1dbd2] px-3 py-2.5" /></label>
                <label className="text-xs">Type<select value={form.product_type} onChange={(e) => setForm({ ...form, product_type: e.target.value })} className="mt-1.5 w-full border border-[#e1dbd2] bg-white px-3 py-2.5"><option value="gemstone">Gemstone</option><option value="jewellery">Jewellery</option><option value="rudraksha">Rudraksha</option></select></label>
                <label className="text-xs">Price (₹)*<input type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="mt-1.5 w-full border border-[#e1dbd2] px-3 py-2.5" /></label>
                <label className="text-xs">Stock qty<input type="number" value={form.stock_quantity} onChange={(e) => setForm({ ...form, stock_quantity: e.target.value })} className="mt-1.5 w-full border border-[#e1dbd2] px-3 py-2.5" /></label>
                <label className="text-xs">Origin<input value={form.origin} onChange={(e) => setForm({ ...form, origin: e.target.value })} className="mt-1.5 w-full border border-[#e1dbd2] px-3 py-2.5" placeholder="e.g. Sri Lanka" /></label>
                {form.product_type === 'gemstone' && <>
                  <label className="text-xs">Carat<input type="number" step="0.01" value={form.carat} onChange={(e) => setForm({ ...form, carat: e.target.value })} className="mt-1.5 w-full border border-[#e1dbd2] px-3 py-2.5" /></label>
                  <label className="text-xs">Colour<input value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} className="mt-1.5 w-full border border-[#e1dbd2] px-3 py-2.5" /></label>
                  <label className="text-xs">Clarity<input value={form.clarity} onChange={(e) => setForm({ ...form, clarity: e.target.value })} className="mt-1.5 w-full border border-[#e1dbd2] px-3 py-2.5" /></label>
                  <label className="text-xs">Treatment<input value={form.treatment} onChange={(e) => setForm({ ...form, treatment: e.target.value })} className="mt-1.5 w-full border border-[#e1dbd2] px-3 py-2.5" placeholder="e.g. Unheated" /></label>
                  <label className="text-xs">Natural / Synthetic<select value={form.natural_synthetic} onChange={(e) => setForm({ ...form, natural_synthetic: e.target.value })} className="mt-1.5 w-full border border-[#e1dbd2] bg-white px-3 py-2.5"><option>Natural</option><option>Synthetic</option></select></label>
                  <label className="text-xs">Birthstone month<input value={form.birthstone} onChange={(e) => setForm({ ...form, birthstone: e.target.value })} className="mt-1.5 w-full border border-[#e1dbd2] px-3 py-2.5" /></label>
                </>}
                {form.product_type === 'jewellery' && <>
                  <label className="text-xs">Jewellery type<input value={form.jewellery_type} onChange={(e) => setForm({ ...form, jewellery_type: e.target.value })} className="mt-1.5 w-full border border-[#e1dbd2] px-3 py-2.5" placeholder="Ring, Pendant…" /></label>
                  <label className="text-xs">Metal<input value={form.metal_type} onChange={(e) => setForm({ ...form, metal_type: e.target.value })} className="mt-1.5 w-full border border-[#e1dbd2] px-3 py-2.5" placeholder="Gold, Silver…" /></label>
                  <label className="text-xs">Metal purity<input value={form.metal_purity} onChange={(e) => setForm({ ...form, metal_purity: e.target.value })} className="mt-1.5 w-full border border-[#e1dbd2] px-3 py-2.5" placeholder="18K, 925…" /></label>
                </>}
                <label className="sm:col-span-2 text-xs">Short description<input value={form.short_description} onChange={(e) => setForm({ ...form, short_description: e.target.value })} className="mt-1.5 w-full border border-[#e1dbd2] px-3 py-2.5" /></label>
                <label className="sm:col-span-2 text-xs">Description<textarea rows="3" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="mt-1.5 w-full border border-[#e1dbd2] px-3 py-2.5" /></label>
                <label className="sm:col-span-2 text-xs">Astrological information<textarea rows="2" value={form.astrological_information} onChange={(e) => setForm({ ...form, astrological_information: e.target.value })} className="mt-1.5 w-full border border-[#e1dbd2] px-3 py-2.5" /></label>
                <div className="sm:col-span-2 flex flex-wrap gap-4 border-y border-[#eee8df] py-4 text-xs">
                  <label className="flex items-center gap-2"><input type="checkbox" checked={form.published} onChange={(e) => setForm({ ...form, published: e.target.checked })} /> Published</label>
                  <label className="flex items-center gap-2"><input type="checkbox" checked={form.featured} onChange={(e) => setForm({ ...form, featured: e.target.checked })} /> Featured</label>
                  <label className="flex items-center gap-2"><input type="checkbox" checked={form.best_seller} onChange={(e) => setForm({ ...form, best_seller: e.target.checked })} /> Best seller</label>
                  <label className="flex items-center gap-2"><input type="checkbox" checked={form.new_arrival} onChange={(e) => setForm({ ...form, new_arrival: e.target.checked })} /> New arrival</label>
                </div>

                {editing !== 'new' && (
                  <>
                    <div className="sm:col-span-2">
                      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#84796d]">Images ({editing.product_media?.length || 0})</p>
                      <div className="mt-3 flex flex-wrap gap-3">{(editing.product_media || []).slice().sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0)).map((m) => <div key={m.id} className="relative h-24 w-24 overflow-hidden border border-[#e1dbd2]"><img src={m.storage_path} alt="" className="h-full w-full object-cover" /><button onClick={() => removeMedia(m.id)} aria-label="Remove image" className="absolute right-1 top-1 rounded-full bg-white/95 p-1 text-[#a34d43]"><X size={12} /></button></div>)}</div>
                      <label className="mt-3 inline-flex cursor-pointer items-center gap-2 border border-[#cfc5b8] px-4 py-2 text-[10px] uppercase tracking-[0.14em]"><Upload size={13} /> Upload images<input type="file" multiple accept="image/*" className="hidden" onChange={(e) => e.target.files.length && uploadImagesNow(editing.id, Array.from(e.target.files))} /></label>
                    </div>
                    <div className="sm:col-span-2">
                      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#84796d]">Certificate</p>
                      {editing.certificates ? <p className="mt-2 text-sm text-[#4a7047]">✓ On file · {(Array.isArray(editing.certificates) ? editing.certificates[0] : editing.certificates)?.certificate_number}</p> : <p className="mt-2 text-xs text-[#84796d]">No certificate uploaded.</p>}
                      <CertificateUploader productId={editing.id} onDone={() => uploadCertNow(editing.id)} onUpload={uploadCertNow} />
                    </div>
                  </>
                )}

                {editing === 'new' && (
                  <div className="sm:col-span-2 rounded border border-[#eadcc8] bg-[#fdf7ec] p-4 text-xs text-[#76552f]">Save the product first, then you can upload images and a certificate.</div>
                )}
              </div>
              <div className="flex justify-end gap-3 border-t border-[#eee8df] p-5"><button onClick={closeEdit} className="border border-[#cfc5b8] px-5 py-2.5 text-[10px] uppercase tracking-[0.14em]">Cancel</button><button onClick={save} disabled={busy} className="bg-[#2c2925] px-6 py-2.5 text-[10px] uppercase tracking-[0.14em] text-white disabled:opacity-60">{busy ? 'Saving…' : 'Save product'}</button></div>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}

function CertificateUploader({ productId, onUpload }) {
  const [file, setFile] = useState(null)
  const [num, setNum] = useState('')
  const [lab, setLab] = useState('')
  return (
    <div className="mt-3 space-y-2">
      <div className="grid gap-2 sm:grid-cols-2">
        <input placeholder="Certificate number" value={num} onChange={(e) => setNum(e.target.value)} className="border border-[#e1dbd2] px-3 py-2 text-sm" />
        <input placeholder="Laboratory" value={lab} onChange={(e) => setLab(e.target.value)} className="border border-[#e1dbd2] px-3 py-2 text-sm" />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <input type="file" accept="application/pdf,image/*" onChange={(e) => setFile(e.target.files?.[0] || null)} className="text-sm" />
        <button onClick={() => file && onUpload(productId, file, { number: num, laboratory: lab })} disabled={!file} className="bg-[#2c2925] px-4 py-2 text-[10px] uppercase tracking-[0.14em] text-white disabled:opacity-40">Upload certificate</button>
      </div>
    </div>
  )
}

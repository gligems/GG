'use client'

import { useEffect, useState } from 'react'
import { createSupabaseBrowser } from '@/lib/supabase/client'
import { LayoutDashboard, Package, ShoppingCart, Users, Tag, Image as ImageIcon, Star, FileText as FileIcon, BookOpen, Briefcase, Handshake, LifeBuoy, Truck, Settings, Menu, X, Plus, Edit3, Trash2, Upload, Check, Home, QrCode } from 'lucide-react'

const EMPTY_PRODUCT = { name: '', sku: '', product_type: 'gemstone', price: '', stock_quantity: 1, origin: '', carat: '', color: '', clarity: '', treatment: '', natural_synthetic: 'Natural', jewellery_type: '', metal_type: '', metal_purity: '', birthstone: '', astrological_information: '', description: '', short_description: '', published: true, featured: false, best_seller: false, new_arrival: false }

// Resource metadata: fields to show in list & form
const RESOURCE_META = {
  coupons: {
    label: 'Coupons', icon: Tag,
    columns: ['code', 'discount_type', 'discount_value', 'expires_at', 'active'],
    fields: [
      { name: 'code', label: 'Code', required: true },
      { name: 'description', label: 'Description' },
      { name: 'discount_type', label: 'Type', type: 'select', options: ['percent', 'fixed'] },
      { name: 'discount_value', label: 'Value', type: 'number' },
      { name: 'min_order', label: 'Min order (₹)', type: 'number' },
      { name: 'expires_at', label: 'Expires at', type: 'datetime-local' },
      { name: 'usage_limit', label: 'Usage limit', type: 'number' },
      { name: 'active', label: 'Active', type: 'checkbox' },
    ],
  },
  banners: {
    label: 'Banners', icon: ImageIcon,
    columns: ['title', 'position', 'sort_order', 'active'],
    fields: [
      { name: 'title', label: 'Title' },
      { name: 'subtitle', label: 'Subtitle' },
      { name: 'image_path', label: 'Image URL' },
      { name: 'link_url', label: 'Link URL' },
      { name: 'cta_label', label: 'CTA label' },
      { name: 'position', label: 'Position', type: 'select', options: ['home_hero', 'home_secondary', 'category_top', 'promo_strip'] },
      { name: 'sort_order', label: 'Sort order', type: 'number' },
      { name: 'active', label: 'Active', type: 'checkbox' },
    ],
  },
  reviews: {
    label: 'Reviews', icon: Star,
    columns: ['reviewer_name', 'rating', 'title', 'approved'],
    fields: [
      { name: 'reviewer_name', label: 'Reviewer name' },
      { name: 'rating', label: 'Rating (1-5)', type: 'number' },
      { name: 'title', label: 'Title' },
      { name: 'body', label: 'Body', type: 'textarea' },
      { name: 'approved', label: 'Approved', type: 'checkbox' },
    ],
  },
  cms_pages: {
    label: 'CMS Pages', icon: FileIcon,
    columns: ['slug', 'title', 'published'],
    fields: [
      { name: 'slug', label: 'Slug', required: true },
      { name: 'title', label: 'Title', required: true },
      { name: 'content', label: 'Content', type: 'textarea' },
      { name: 'seo_title', label: 'SEO title' },
      { name: 'seo_description', label: 'SEO description', type: 'textarea' },
      { name: 'published', label: 'Published', type: 'checkbox' },
    ],
  },
  blog_posts: {
    label: 'Blog', icon: BookOpen,
    columns: ['title', 'author', 'published'],
    fields: [
      { name: 'slug', label: 'Slug', required: true },
      { name: 'title', label: 'Title', required: true },
      { name: 'excerpt', label: 'Excerpt' },
      { name: 'content', label: 'Content', type: 'textarea' },
      { name: 'cover_image', label: 'Cover image URL' },
      { name: 'author', label: 'Author' },
      { name: 'tags', label: 'Tags (comma-sep)' },
      { name: 'published_at', label: 'Publish date', type: 'datetime-local' },
      { name: 'published', label: 'Published', type: 'checkbox' },
    ],
  },
  careers: {
    label: 'Careers', icon: Briefcase,
    columns: ['title', 'department', 'location', 'active'],
    fields: [
      { name: 'title', label: 'Job title', required: true },
      { name: 'department', label: 'Department' },
      { name: 'location', label: 'Location' },
      { name: 'employment_type', label: 'Type', type: 'select', options: ['Full-time', 'Part-time', 'Contract', 'Internship'] },
      { name: 'description', label: 'Description', type: 'textarea' },
      { name: 'requirements', label: 'Requirements', type: 'textarea' },
      { name: 'active', label: 'Active', type: 'checkbox' },
    ],
  },
  dealer_inquiries: {
    label: 'Dealer Inquiries', icon: Handshake,
    columns: ['name', 'business_name', 'email', 'city', 'status'],
    fields: [
      { name: 'name', label: 'Name' },
      { name: 'business_name', label: 'Business' },
      { name: 'email', label: 'Email' },
      { name: 'phone', label: 'Phone' },
      { name: 'city', label: 'City' },
      { name: 'country', label: 'Country' },
      { name: 'message', label: 'Message', type: 'textarea' },
      { name: 'status', label: 'Status', type: 'select', options: ['new', 'contacted', 'qualified', 'closed'] },
      { name: 'notes', label: 'Internal notes', type: 'textarea' },
    ],
  },
  support_tickets: {
    label: 'Support Tickets', icon: LifeBuoy,
    columns: ['subject', 'email', 'priority', 'status'],
    fields: [
      { name: 'name', label: 'Name' },
      { name: 'email', label: 'Email' },
      { name: 'subject', label: 'Subject' },
      { name: 'message', label: 'Message', type: 'textarea' },
      { name: 'priority', label: 'Priority', type: 'select', options: ['low', 'normal', 'high', 'urgent'] },
      { name: 'status', label: 'Status', type: 'select', options: ['open', 'pending', 'resolved', 'closed'] },
    ],
  },
  delivery_zones: {
    label: 'Delivery Zones', icon: Truck,
    columns: ['name', 'regions', 'shipping_fee', 'estimated_days', 'active'],
    fields: [
      { name: 'name', label: 'Zone name', required: true },
      { name: 'regions', label: 'Regions / Pincodes (comma sep)' },
      { name: 'shipping_fee', label: 'Shipping fee (₹)', type: 'number' },
      { name: 'free_over', label: 'Free over (₹)', type: 'number' },
      { name: 'estimated_days', label: 'Estimated days', type: 'number' },
      { name: 'active', label: 'Active', type: 'checkbox' },
    ],
  },
  site_settings: {
    label: 'Site Config', icon: Settings, pk: 'key',
    columns: ['key', 'value'],
    fields: [
      { name: 'key', label: 'Key', required: true },
      { name: 'value', label: 'Value (JSON)', type: 'json' },
    ],
  },
}

function ResourceEditor({ resource }) {
  const meta = RESOURCE_META[resource]
  const [rows, setRows] = useState([])
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({})
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')

  async function load() {
    setBusy(true)
    const res = await fetch(`/api/admin/resource/${resource}`)
    const json = await res.json()
    if (res.ok) setRows(json.data || [])
    else setMsg(json.error || 'Failed to load')
    setBusy(false)
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [resource])

  function openNew() { setEditing('new'); setForm({}) }
  function openEdit(row) { setEditing(row); setForm({ ...row }) }
  function close() { setEditing(null); setForm({}) }

  async function save() {
    setBusy(true); setMsg('')
    try {
      const isNew = editing === 'new'
      const pk = meta.pk || 'id'
      const url = isNew ? `/api/admin/resource/${resource}` : `/api/admin/resource/${resource}?id=${encodeURIComponent(editing[pk])}`
      const payload = { ...form }
      // Parse JSON fields
      for (const f of meta.fields) {
        if (f.type === 'json' && typeof payload[f.name] === 'string') {
          try { payload[f.name] = JSON.parse(payload[f.name]) } catch {}
        }
      }
      const res = await fetch(url, { method: isNew ? 'POST' : 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Save failed')
      setMsg(isNew ? 'Created' : 'Saved')
      await load(); close()
      setTimeout(() => setMsg(''), 2500)
    } catch (e) { setMsg(e.message) } finally { setBusy(false) }
  }

  async function remove(row) {
    if (!confirm('Delete this record?')) return
    const pk = meta.pk || 'id'
    await fetch(`/api/admin/resource/${resource}?id=${encodeURIComponent(row[pk])}`, { method: 'DELETE' })
    load()
  }

  return (
    <div className="border border-[#e1dbd2] bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eee8df] p-5">
        <h3 className="font-serif text-xl">{meta.label} ({rows.length})</h3>
        <button onClick={openNew} className="flex items-center gap-2 bg-[#2c2925] px-4 py-2 text-[10px] uppercase tracking-[0.14em] text-white"><Plus size={13} /> New {meta.label.replace(/s$/, '').toLowerCase()}</button>
      </div>
      {msg && <div className="border-b border-[#eee8df] bg-[#fdf7ec] px-5 py-2 text-xs text-[#76552f]">{msg}</div>}
      {rows.length === 0 && !busy ? (
        <div className="p-10 text-center text-sm text-[#84796d]">No records yet. Click <b>New</b> above to add one.</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-[#fbfaf8] text-[10px] uppercase tracking-[0.12em] text-[#a09385]">
              <tr>{meta.columns.map((c) => <th key={c} className="p-4">{c.replace(/_/g, ' ')}</th>)}<th></th></tr>
            </thead>
            <tbody>{rows.map((row) => (
              <tr key={row[meta.pk || 'id']} className="border-t border-[#f0ece6] align-top">
                {meta.columns.map((c) => (
                  <td key={c} className="p-4 text-sm">{
                    typeof row[c] === 'boolean' ? (row[c] ? '✓' : '—')
                      : c === 'value' && row[c] && typeof row[c] === 'object' ? <code className="text-[10px]">{JSON.stringify(row[c]).slice(0, 40)}</code>
                      : c.includes('_at') && row[c] ? new Date(row[c]).toLocaleDateString()
                      : row[c] ?? '—'
                  }</td>
                ))}
                <td className="p-4 text-right"><div className="flex justify-end gap-2"><button onClick={() => openEdit(row)} aria-label="Edit" className="text-[#84796d] hover:text-[#2c2925]"><Edit3 size={14} /></button><button onClick={() => remove(row)} aria-label="Delete" className="text-[#a34d43] hover:text-[#7c2a24]"><Trash2 size={14} /></button></div></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}

      {editing && (
        <div className="fixed inset-0 z-40 overflow-y-auto bg-[#2c2925]/40" onClick={close}>
          <div className="mx-auto min-h-screen max-w-2xl px-4 py-6" onClick={(e) => e.stopPropagation()}>
            <div className="border border-[#eee8df] bg-white">
              <div className="flex items-center justify-between border-b border-[#eee8df] p-5">
                <h2 className="font-serif text-2xl">{editing === 'new' ? `New ${meta.label.replace(/s$/, '')}` : `Edit ${meta.label.replace(/s$/, '')}`}</h2>
                <button onClick={close} aria-label="Close"><X /></button>
              </div>
              <div className="grid gap-4 p-5 sm:grid-cols-2">
                {meta.fields.map((f) => (
                  <label key={f.name} className={`text-xs ${f.type === 'textarea' || f.type === 'json' ? 'sm:col-span-2' : ''}`}>
                    {f.label}{f.required && ' *'}
                    {f.type === 'textarea' ? (
                      <textarea rows="3" value={form[f.name] ?? ''} onChange={(e) => setForm({ ...form, [f.name]: e.target.value })} className="mt-1.5 w-full border border-[#e1dbd2] px-3 py-2.5" />
                    ) : f.type === 'json' ? (
                      <textarea rows="4" value={typeof form[f.name] === 'object' ? JSON.stringify(form[f.name], null, 2) : (form[f.name] ?? '')} onChange={(e) => setForm({ ...form, [f.name]: e.target.value })} className="mt-1.5 w-full border border-[#e1dbd2] px-3 py-2.5 font-mono text-xs" placeholder='{"example":true}' />
                    ) : f.type === 'select' ? (
                      <select value={form[f.name] ?? ''} onChange={(e) => setForm({ ...form, [f.name]: e.target.value })} className="mt-1.5 w-full border border-[#e1dbd2] bg-white px-3 py-2.5"><option value="">—</option>{f.options.map((o) => <option key={o} value={o}>{o}</option>)}</select>
                    ) : f.type === 'checkbox' ? (
                      <div className="mt-2 flex items-center gap-2"><input type="checkbox" checked={!!form[f.name]} onChange={(e) => setForm({ ...form, [f.name]: e.target.checked })} /><span>{f.label}</span></div>
                    ) : (
                      <input type={f.type || 'text'} value={form[f.name] ?? ''} onChange={(e) => setForm({ ...form, [f.name]: e.target.value })} className="mt-1.5 w-full border border-[#e1dbd2] px-3 py-2.5" />
                    )}
                  </label>
                ))}
              </div>
              <div className="flex justify-end gap-3 border-t border-[#eee8df] p-5">
                <button onClick={close} className="border border-[#cfc5b8] px-5 py-2.5 text-[10px] uppercase tracking-[0.14em]">Cancel</button>
                <button onClick={save} disabled={busy} className="bg-[#2c2925] px-6 py-2.5 text-[10px] uppercase tracking-[0.14em] text-white disabled:opacity-60">{busy ? 'Saving…' : 'Save'}</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function ProductEditor() {
  const [supabase] = useState(() => createSupabaseBrowser())
  const [products, setProducts] = useState([])
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY_PRODUCT)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')

  async function refresh() {
    const res = await fetch('/api/admin/products')
    const json = await res.json()
    setProducts(json.data || [])
  }
  useEffect(() => { refresh() }, [])

  function openNew() { setEditing('new'); setForm({ ...EMPTY_PRODUCT }) }
  function openEdit(p) { setEditing(p); setForm({ ...EMPTY_PRODUCT, ...Object.fromEntries(Object.entries(p).filter(([k, v]) => v != null && k in EMPTY_PRODUCT)) }) }
  function close() { setEditing(null); setForm(EMPTY_PRODUCT) }

  async function save() {
    setBusy(true); setMsg('')
    try {
      const isNew = editing === 'new'
      const url = isNew ? '/api/admin/products' : `/api/admin/products?id=${editing.id}`
      const payload = { ...form, price: form.price === '' ? 0 : Number(form.price), carat: form.carat === '' ? null : Number(form.carat), stock_quantity: Number(form.stock_quantity || 0) }
      const res = await fetch(url, { method: isNew ? 'POST' : 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Save failed')
      setMsg(isNew ? 'Product created' : 'Product updated')
      await refresh(); close()
      setTimeout(() => setMsg(''), 2500)
    } catch (e) { alert(e.message) } finally { setBusy(false) }
  }
  async function togglePublished(p) {
    await fetch(`/api/admin/products?id=${p.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ published: !p.published }) })
    refresh()
  }
  async function remove(p) {
    if (!confirm(`Delete ${p.name}?`)) return
    await fetch(`/api/admin/products?id=${p.id}`, { method: 'DELETE' })
    refresh()
  }
  async function removeMedia(mediaId) {
    if (!confirm('Remove this image?')) return
    await fetch(`/api/admin/media?media_id=${mediaId}`, { method: 'DELETE' })
    const fresh = (await (await fetch('/api/admin/products')).json()).data.find((x) => x.id === editing.id)
    if (fresh) setEditing(fresh)
    refresh()
  }
  async function uploadImages(files) {
    const fd = new FormData()
    for (const f of files) fd.append('file', f)
    setBusy(true)
    await fetch(`/api/admin/media?id=${editing.id}`, { method: 'POST', body: fd })
    const fresh = (await (await fetch('/api/admin/products')).json()).data.find((x) => x.id === editing.id)
    if (fresh) setEditing(fresh)
    setBusy(false); refresh()
  }
  async function uploadCert(file, meta) {
    const fd = new FormData()
    fd.append('file', file)
    if (meta.number) fd.append('certificate_number', meta.number)
    if (meta.laboratory) fd.append('laboratory', meta.laboratory)
    setBusy(true)
    await fetch(`/api/admin/certificate?id=${editing.id}`, { method: 'POST', body: fd })
    const fresh = (await (await fetch('/api/admin/products')).json()).data.find((x) => x.id === editing.id)
    if (fresh) setEditing(fresh)
    setBusy(false); refresh()
  }

  return (
    <div className="border border-[#e1dbd2] bg-white">
      <div className="flex items-center justify-between border-b border-[#eee8df] p-5"><h3 className="font-serif text-xl">Products ({products.length})</h3><button onClick={openNew} className="flex items-center gap-2 bg-[#2c2925] px-4 py-2 text-[10px] uppercase tracking-[0.14em] text-white"><Plus size={13} /> Add product</button></div>
      {msg && <div className="border-b border-[#eee8df] bg-[#fdf7ec] px-5 py-2 text-xs text-[#76552f]">{msg}</div>}
      <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-[#fbfaf8] text-[10px] uppercase tracking-[0.12em] text-[#a09385]"><tr><th className="p-4">Product</th><th>SKU</th><th>Type</th><th>Price</th><th>Stock</th><th>Cert</th><th>Status</th><th></th></tr></thead><tbody>{products.map((p) => (
        <tr key={p.id} className="border-t border-[#f0ece6]">
          <td className="p-4"><div className="flex items-center gap-3">{p.product_media?.[0]?.storage_path && <img src={p.product_media[0].storage_path} alt="" className="h-12 w-12 object-cover" />}<div><p className="font-medium">{p.name}</p><p className="mt-0.5 text-xs text-[#a09385]">{p.origin || '—'}{p.carat ? ` · ${p.carat}ct` : ''}</p></div></div></td>
          <td className="text-xs">{p.sku}</td>
          <td className="text-xs">{p.product_type}</td>
          <td>₹{Number(p.price || 0).toLocaleString('en-IN')}</td>
          <td>{p.stock_quantity}</td>
          <td>{p.certificates ? <FileIcon size={13} className="text-[#4a7047]" /> : '—'}</td>
          <td><button onClick={() => togglePublished(p)} title="Click to toggle Live/Offline" className={`rounded-full px-3 py-1 text-[10px] uppercase tracking-[0.12em] ${p.published ? 'bg-[#e6f0e6] text-[#43704c] hover:bg-[#d7e6d8]' : 'bg-[#fff1d9] text-[#916e35] hover:bg-[#f4e3c1]'}`}>{p.published ? '● Live' : '○ Offline'}</button></td>
          <td className="text-right"><div className="flex justify-end gap-2 pr-4"><button onClick={() => openEdit(p)} className="text-[#84796d] hover:text-[#2c2925]"><Edit3 size={14} /></button><button onClick={() => remove(p)} className="text-[#a34d43] hover:text-[#7c2a24]"><Trash2 size={14} /></button></div></td>
        </tr>
      ))}</tbody></table></div>

      {editing && (
        <div className="fixed inset-0 z-40 overflow-y-auto bg-[#2c2925]/40" onClick={close}>
          <div className="mx-auto min-h-screen max-w-4xl px-4 py-6" onClick={(e) => e.stopPropagation()}>
            <div className="border border-[#eee8df] bg-white">
              <div className="flex items-center justify-between border-b border-[#eee8df] p-5"><h2 className="font-serif text-2xl">{editing === 'new' ? 'Add product' : `Edit · ${editing.name}`}</h2><button onClick={close}><X /></button></div>
              <div className="grid gap-5 p-5 sm:grid-cols-2">
                <label className="text-xs">Name*<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-1.5 w-full border border-[#e1dbd2] px-3 py-2.5" /></label>
                <label className="text-xs">SKU (auto if blank)<input value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} className="mt-1.5 w-full border border-[#e1dbd2] px-3 py-2.5" /></label>
                <label className="text-xs">Type<select value={form.product_type} onChange={(e) => setForm({ ...form, product_type: e.target.value })} className="mt-1.5 w-full border border-[#e1dbd2] bg-white px-3 py-2.5"><option value="gemstone">Gemstone</option><option value="jewellery">Jewellery</option><option value="rudraksha">Rudraksha</option></select></label>
                <label className="text-xs">Price (₹)*<input type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="mt-1.5 w-full border border-[#e1dbd2] px-3 py-2.5" /></label>
                <label className="text-xs">Stock<input type="number" value={form.stock_quantity} onChange={(e) => setForm({ ...form, stock_quantity: e.target.value })} className="mt-1.5 w-full border border-[#e1dbd2] px-3 py-2.5" /></label>
                <label className="text-xs">Origin<input value={form.origin} onChange={(e) => setForm({ ...form, origin: e.target.value })} className="mt-1.5 w-full border border-[#e1dbd2] px-3 py-2.5" /></label>
                {form.product_type === 'gemstone' && <>
                  <label className="text-xs">Carat<input type="number" step="0.01" value={form.carat} onChange={(e) => setForm({ ...form, carat: e.target.value })} className="mt-1.5 w-full border border-[#e1dbd2] px-3 py-2.5" /></label>
                  <label className="text-xs">Colour<input value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} className="mt-1.5 w-full border border-[#e1dbd2] px-3 py-2.5" /></label>
                  <label className="text-xs">Clarity<input value={form.clarity} onChange={(e) => setForm({ ...form, clarity: e.target.value })} className="mt-1.5 w-full border border-[#e1dbd2] px-3 py-2.5" /></label>
                  <label className="text-xs">Treatment<input value={form.treatment} onChange={(e) => setForm({ ...form, treatment: e.target.value })} className="mt-1.5 w-full border border-[#e1dbd2] px-3 py-2.5" /></label>
                  <label className="text-xs">Natural / Synthetic<select value={form.natural_synthetic} onChange={(e) => setForm({ ...form, natural_synthetic: e.target.value })} className="mt-1.5 w-full border border-[#e1dbd2] bg-white px-3 py-2.5"><option>Natural</option><option>Synthetic</option></select></label>
                  <label className="text-xs">Birthstone month<input value={form.birthstone} onChange={(e) => setForm({ ...form, birthstone: e.target.value })} className="mt-1.5 w-full border border-[#e1dbd2] px-3 py-2.5" /></label>
                </>}
                {form.product_type === 'jewellery' && <>
                  <label className="text-xs">Jewellery type<input value={form.jewellery_type} onChange={(e) => setForm({ ...form, jewellery_type: e.target.value })} className="mt-1.5 w-full border border-[#e1dbd2] px-3 py-2.5" /></label>
                  <label className="text-xs">Metal<input value={form.metal_type} onChange={(e) => setForm({ ...form, metal_type: e.target.value })} className="mt-1.5 w-full border border-[#e1dbd2] px-3 py-2.5" /></label>
                  <label className="text-xs">Metal purity<input value={form.metal_purity} onChange={(e) => setForm({ ...form, metal_purity: e.target.value })} className="mt-1.5 w-full border border-[#e1dbd2] px-3 py-2.5" /></label>
                </>}
                <label className="sm:col-span-2 text-xs">Short description<input value={form.short_description} onChange={(e) => setForm({ ...form, short_description: e.target.value })} className="mt-1.5 w-full border border-[#e1dbd2] px-3 py-2.5" /></label>
                <label className="sm:col-span-2 text-xs">Description<textarea rows="3" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="mt-1.5 w-full border border-[#e1dbd2] px-3 py-2.5" /></label>
                <label className="sm:col-span-2 text-xs">Astrological information<textarea rows="2" value={form.astrological_information} onChange={(e) => setForm({ ...form, astrological_information: e.target.value })} className="mt-1.5 w-full border border-[#e1dbd2] px-3 py-2.5" /></label>
                <div className="sm:col-span-2 flex flex-wrap gap-4 border-y border-[#eee8df] py-4 text-xs">
                  <label className="flex items-center gap-2"><input type="checkbox" checked={form.published} onChange={(e) => setForm({ ...form, published: e.target.checked })} /> Live on storefront</label>
                  <label className="flex items-center gap-2"><input type="checkbox" checked={form.featured} onChange={(e) => setForm({ ...form, featured: e.target.checked })} /> Featured</label>
                  <label className="flex items-center gap-2"><input type="checkbox" checked={form.best_seller} onChange={(e) => setForm({ ...form, best_seller: e.target.checked })} /> Best seller</label>
                  <label className="flex items-center gap-2"><input type="checkbox" checked={form.new_arrival} onChange={(e) => setForm({ ...form, new_arrival: e.target.checked })} /> New arrival</label>
                </div>

                {editing !== 'new' && <>
                  <div className="sm:col-span-2">
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#84796d]">Images ({editing.product_media?.length || 0})</p>
                    <div className="mt-3 flex flex-wrap gap-3">{(editing.product_media || []).slice().sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0)).map((m) => <div key={m.id} className="relative h-24 w-24 overflow-hidden border border-[#e1dbd2]"><img src={m.storage_path} alt="" className="h-full w-full object-cover" /><button onClick={() => removeMedia(m.id)} className="absolute right-1 top-1 rounded-full bg-white/95 p-1 text-[#a34d43]"><X size={12} /></button></div>)}</div>
                    <label className="mt-3 inline-flex cursor-pointer items-center gap-2 border border-[#cfc5b8] px-4 py-2 text-[10px] uppercase tracking-[0.14em]"><Upload size={13} /> Upload images<input type="file" multiple accept="image/*" className="hidden" onChange={(e) => e.target.files.length && uploadImages(Array.from(e.target.files))} /></label>
                  </div>
                  <div className="sm:col-span-2">
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#84796d]">Certificate</p>
                    {editing.certificates ? <p className="mt-2 text-sm text-[#4a7047]">✓ On file · {(Array.isArray(editing.certificates) ? editing.certificates[0] : editing.certificates)?.certificate_number}</p> : <p className="mt-2 text-xs text-[#84796d]">No certificate uploaded.</p>}
                    <CertificateUploader onUpload={uploadCert} />
                  </div>
                </>}

                {editing === 'new' && <div className="sm:col-span-2 rounded border border-[#eadcc8] bg-[#fdf7ec] p-4 text-xs text-[#76552f]">Save the product first, then upload images and certificate.</div>}
              </div>
              <div className="flex justify-end gap-3 border-t border-[#eee8df] p-5"><button onClick={close} className="border border-[#cfc5b8] px-5 py-2.5 text-[10px] uppercase tracking-[0.14em]">Cancel</button><button onClick={save} disabled={busy} className="bg-[#2c2925] px-6 py-2.5 text-[10px] uppercase tracking-[0.14em] text-white disabled:opacity-60">{busy ? 'Saving…' : 'Save'}</button></div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function CertificateUploader({ onUpload }) {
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
        <button onClick={() => file && onUpload(file, { number: num, laboratory: lab })} disabled={!file} className="bg-[#2c2925] px-4 py-2 text-[10px] uppercase tracking-[0.14em] text-white disabled:opacity-40">Upload certificate</button>
      </div>
    </div>
  )
}

function OrdersView({ supabase }) {
  const [orders, setOrders] = useState([])
  const [saving, setSaving] = useState(null)
  async function refresh() {
    const res = await fetch('/api/admin/orders')
    const json = await res.json()
    setOrders(json.data || [])
  }
  useEffect(() => { refresh() /* eslint-disable-next-line */ }, [])
  async function update(id, patch) {
    setSaving(id)
    const res = await fetch(`/api/admin/orders?id=${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(patch) })
    if (!res.ok) { const j = await res.json(); alert(j.error || 'Update failed') }
    await refresh()
    setSaving(null)
  }
  return (
    <div className="border border-[#e1dbd2] bg-white">
      <div className="border-b border-[#eee8df] p-5"><h3 className="font-serif text-xl">Orders ({orders.length})</h3></div>
      {orders.length === 0 ? <div className="p-10 text-center text-sm text-[#84796d]">No orders yet.</div> : (
        <div className="overflow-x-auto"><table className="w-full min-w-[820px] text-left text-sm"><thead className="bg-[#fbfaf8] text-[10px] uppercase tracking-[0.12em] text-[#a09385]"><tr><th className="p-4">Order</th><th>Items</th><th>Status</th><th>Payment</th><th>Total</th><th>When</th></tr></thead><tbody>{orders.map((o) => (
          <tr key={o.id} className="border-t border-[#f0ece6] align-top">
            <td className="p-4 text-xs"><span className="font-mono">{o.id.slice(0, 8)}</span>{saving === o.id && <p className="mt-1 text-[10px] text-[#a87d4d]">Saving…</p>}</td>
            <td className="text-xs">{o.order_items?.map((i) => <div key={i.id}>{i.product_name} × {i.quantity}</div>) || '—'}</td>
            <td><select value={o.status} onChange={(e) => update(o.id, { status: e.target.value })} className="border border-[#e1dbd2] bg-white px-2 py-1 text-xs">{['pending', 'confirmed', 'processing', 'packed', 'shipped', 'delivered', 'cancelled', 'returned', 'refunded'].map((s) => <option key={s}>{s}</option>)}</select></td>
            <td><select value={o.payment_status} onChange={(e) => update(o.id, { payment_status: e.target.value })} className="border border-[#e1dbd2] bg-white px-2 py-1 text-xs">{['unpaid', 'paid', 'refunded', 'failed'].map((s) => <option key={s}>{s}</option>)}</select></td>
            <td>₹{Number(o.total || 0).toLocaleString('en-IN')}</td>
            <td className="text-xs">{new Date(o.created_at).toLocaleString()}</td>
          </tr>
        ))}</tbody></table></div>
      )}
    </div>
  )
}

function CustomersView({ supabase }) {
  const [customers, setCustomers] = useState([])
  useEffect(() => { supabase.from('profiles').select('*').order('created_at', { ascending: false }).then(({ data }) => setCustomers(data || [])) }, [supabase])
  return (
    <div className="border border-[#e1dbd2] bg-white">
      <div className="border-b border-[#eee8df] p-5"><h3 className="font-serif text-xl">Customers ({customers.length})</h3></div>
      <div className="overflow-x-auto"><table className="w-full min-w-[520px] text-left text-sm"><thead className="bg-[#fbfaf8] text-[10px] uppercase tracking-[0.12em] text-[#a09385]"><tr><th className="p-4">Name</th><th>Role</th><th>Status</th><th>Joined</th></tr></thead><tbody>{customers.map((c) => (
        <tr key={c.id} className="border-t border-[#f0ece6]"><td className="p-4"><p className="font-medium">{c.full_name || '—'}</p><p className="mt-1 font-mono text-[10px] text-[#a09385]">{c.id.slice(0, 8)}</p></td><td className="text-xs">{c.role}</td><td className="text-xs">{c.disabled ? 'Disabled' : 'Active'}</td><td className="text-xs">{new Date(c.created_at).toLocaleDateString()}</td></tr>
      ))}</tbody></table></div>
    </div>
  )
}

function ImageUploadField({ label, value, onChange, folder = 'general', hint }) {
  const [busy, setBusy] = useState(false)
  async function pick(files) {
    if (!files?.length) return
    setBusy(true)
    const fd = new FormData()
    fd.append('file', files[0])
    fd.append('folder', folder)
    const res = await fetch('/api/admin/upload-content', { method: 'POST', body: fd })
    const json = await res.json()
    setBusy(false)
    if (res.ok) onChange(json.url)
    else alert(json.error || 'Upload failed')
  }
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#84796d]">{label}</p>
      <div className="mt-2 flex items-start gap-3">
        <div className="h-24 w-24 shrink-0 overflow-hidden border border-[#e1dbd2] bg-[#f7f5f1]">
          {value ? <img src={value} alt="" className="h-full w-full object-cover" /> : <div className="grid h-full w-full place-items-center text-[10px] text-[#a09385]">No image</div>}
        </div>
        <div className="flex-1 space-y-2">
          <input value={value || ''} onChange={(e) => onChange(e.target.value)} placeholder="Paste image URL or upload" className="w-full border border-[#e1dbd2] px-3 py-2 text-sm" />
          <label className="inline-flex cursor-pointer items-center gap-2 border border-[#cfc5b8] px-3 py-2 text-[10px] uppercase tracking-[0.14em]"><Upload size={12} /> {busy ? 'Uploading…' : 'Upload image'}<input type="file" accept="image/*" className="hidden" onChange={(e) => pick(e.target.files)} /></label>
          {value && <button type="button" onClick={() => onChange('')} className="ml-3 text-[10px] uppercase tracking-[0.14em] text-[#a34d43]">Remove</button>}
          {hint && <p className="text-[10px] text-[#a09385]">{hint}</p>}
        </div>
      </div>
    </div>
  )
}

const DEFAULT_SITE = {
  home_hero: { eyebrow: 'The vault · Est. 1998', title: 'Discover the stone that speaks to you', subtitle: 'Rare, individually certified gemstones — thoughtfully sourced and photographed as they are.', cta_label: 'Shop gemstones', cta_link: '#collection', image_url: '' },
  home_features: { items: [
    { title: 'Curated', subtitle: 'One stone at a time' },
    { title: 'Certified', subtitle: 'Independent labs' },
    { title: 'Insured', subtitle: 'Delivered with care' },
    { title: 'Guided', subtitle: 'By gem experts' },
  ] },
  home_story: { eyebrow: 'A little more meaning', title: 'Not just beautiful. Belonging.', body: 'At GLI Gems, we believe the right stone is less a purchase and more a quiet recognition. Every piece is selected for its character, documented for its provenance, and prepared to become part of yours.', cta_label: 'Our sourcing promise', cta_link: '/journal', image_url: '' },
  payment_qr: { image_url: '', upi_id: '', display_name: 'GLI Gems', note: 'Scan the QR or pay to the UPI ID above. Share the payment screenshot on WhatsApp to confirm your order.', whatsapp: '' },
  site_footer: { tagline: 'A modern gemstone house for stones with a story.' },
}

function HomepageEditor() {
  const [data, setData] = useState(DEFAULT_SITE)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')

  useEffect(() => {
    fetch('/api/site').then((r) => r.json()).then((j) => {
      const merged = { ...DEFAULT_SITE }
      for (const k of Object.keys(DEFAULT_SITE)) merged[k] = { ...DEFAULT_SITE[k], ...(j.data?.[k] || {}) }
      if (j.data?.home_features?.items) merged.home_features.items = j.data.home_features.items
      setData(merged)
    }).catch(() => {})
  }, [])

  function set(section, patch) { setData({ ...data, [section]: { ...data[section], ...patch } }) }
  function setFeatureItem(i, patch) {
    const items = data.home_features.items.slice()
    items[i] = { ...items[i], ...patch }
    setData({ ...data, home_features: { ...data.home_features, items } })
  }

  async function save() {
    setBusy(true); setMsg('')
    const res = await fetch('/api/site', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
    setBusy(false)
    if (res.ok) { setMsg('Saved. Changes are live.'); setTimeout(() => setMsg(''), 2500) }
    else { const j = await res.json(); setMsg(j.error || 'Save failed') }
  }

  return (
    <div className="space-y-6">
      {msg && <div className="border border-[#c4e0c6] bg-[#f2f8f2] px-5 py-3 text-sm text-[#43704c]">{msg}</div>}

      <section className="border border-[#e1dbd2] bg-white">
        <div className="border-b border-[#eee8df] p-5"><h3 className="font-serif text-xl">Homepage hero</h3><p className="mt-1 text-xs text-[#84796d]">The big headline visitors see first.</p></div>
        <div className="grid gap-5 p-5 sm:grid-cols-2">
          <label className="text-xs">Eyebrow (small line above)<input value={data.home_hero.eyebrow || ''} onChange={(e) => set('home_hero', { eyebrow: e.target.value })} className="mt-1.5 w-full border border-[#e1dbd2] px-3 py-2.5" /></label>
          <label className="text-xs sm:col-span-2">Headline<textarea rows="2" value={data.home_hero.title || ''} onChange={(e) => set('home_hero', { title: e.target.value })} className="mt-1.5 w-full border border-[#e1dbd2] px-3 py-2.5" /></label>
          <label className="text-xs sm:col-span-2">Subtitle<textarea rows="2" value={data.home_hero.subtitle || ''} onChange={(e) => set('home_hero', { subtitle: e.target.value })} className="mt-1.5 w-full border border-[#e1dbd2] px-3 py-2.5" /></label>
          <label className="text-xs">CTA button text<input value={data.home_hero.cta_label || ''} onChange={(e) => set('home_hero', { cta_label: e.target.value })} className="mt-1.5 w-full border border-[#e1dbd2] px-3 py-2.5" /></label>
          <label className="text-xs">CTA link<input value={data.home_hero.cta_link || ''} onChange={(e) => set('home_hero', { cta_link: e.target.value })} className="mt-1.5 w-full border border-[#e1dbd2] px-3 py-2.5" placeholder="#collection or /journal" /></label>
          <div className="sm:col-span-2"><ImageUploadField label="Hero image" folder="hero" value={data.home_hero.image_url} onChange={(u) => set('home_hero', { image_url: u })} hint="Wide landscape photo, ~2000×1200 px works best" /></div>
        </div>
      </section>

      <section className="border border-[#e1dbd2] bg-white">
        <div className="border-b border-[#eee8df] p-5"><h3 className="font-serif text-xl">Feature strip</h3><p className="mt-1 text-xs text-[#84796d]">Four small cards under the hero.</p></div>
        <div className="grid gap-5 p-5 sm:grid-cols-2">{data.home_features.items.map((it, i) => (
          <div key={i} className="border border-[#eee8df] p-4">
            <p className="text-[10px] uppercase tracking-[0.14em] text-[#84796d]">Card {i + 1}</p>
            <label className="mt-2 block text-xs">Title<input value={it.title || ''} onChange={(e) => setFeatureItem(i, { title: e.target.value })} className="mt-1.5 w-full border border-[#e1dbd2] px-3 py-2.5" /></label>
            <label className="mt-3 block text-xs">Subtitle<input value={it.subtitle || ''} onChange={(e) => setFeatureItem(i, { subtitle: e.target.value })} className="mt-1.5 w-full border border-[#e1dbd2] px-3 py-2.5" /></label>
          </div>
        ))}</div>
      </section>

      <section className="border border-[#e1dbd2] bg-white">
        <div className="border-b border-[#eee8df] p-5"><h3 className="font-serif text-xl">Story block</h3><p className="mt-1 text-xs text-[#84796d]">The editorial section further down the page.</p></div>
        <div className="grid gap-5 p-5 sm:grid-cols-2">
          <label className="text-xs">Eyebrow<input value={data.home_story.eyebrow || ''} onChange={(e) => set('home_story', { eyebrow: e.target.value })} className="mt-1.5 w-full border border-[#e1dbd2] px-3 py-2.5" /></label>
          <label className="text-xs">Title<input value={data.home_story.title || ''} onChange={(e) => set('home_story', { title: e.target.value })} className="mt-1.5 w-full border border-[#e1dbd2] px-3 py-2.5" /></label>
          <label className="text-xs sm:col-span-2">Body<textarea rows="4" value={data.home_story.body || ''} onChange={(e) => set('home_story', { body: e.target.value })} className="mt-1.5 w-full border border-[#e1dbd2] px-3 py-2.5" /></label>
          <label className="text-xs">CTA label<input value={data.home_story.cta_label || ''} onChange={(e) => set('home_story', { cta_label: e.target.value })} className="mt-1.5 w-full border border-[#e1dbd2] px-3 py-2.5" /></label>
          <label className="text-xs">CTA link<input value={data.home_story.cta_link || ''} onChange={(e) => set('home_story', { cta_link: e.target.value })} className="mt-1.5 w-full border border-[#e1dbd2] px-3 py-2.5" /></label>
          <div className="sm:col-span-2"><ImageUploadField label="Story image" folder="story" value={data.home_story.image_url} onChange={(u) => set('home_story', { image_url: u })} /></div>
        </div>
      </section>

      <section className="border border-[#e1dbd2] bg-white">
        <div className="border-b border-[#eee8df] p-5"><h3 className="font-serif text-xl">Footer tagline</h3></div>
        <div className="p-5"><label className="text-xs">Tagline<input value={data.site_footer.tagline || ''} onChange={(e) => set('site_footer', { tagline: e.target.value })} className="mt-1.5 w-full border border-[#e1dbd2] px-3 py-2.5" /></label></div>
      </section>

      <div className="sticky bottom-0 z-10 -mx-5 border-t border-[#eee8df] bg-[#fffdfa] px-5 py-3 lg:-mx-8 lg:px-8">
        <button onClick={save} disabled={busy} className="bg-[#2c2925] px-6 py-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-white disabled:opacity-60">{busy ? 'Saving…' : 'Save homepage'}</button>
      </div>
    </div>
  )
}

function PaymentQRSection() {
  const [qr, setQr] = useState({ image_url: '', upi_id: '', display_name: 'GLI Gems', note: '', whatsapp: '' })
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')

  useEffect(() => {
    fetch('/api/site').then((r) => r.json()).then((j) => { if (j.data?.payment_qr) setQr({ ...qr, ...j.data.payment_qr }) }).catch(() => {})
    // eslint-disable-next-line
  }, [])

  async function save() {
    setBusy(true); setMsg('')
    const res = await fetch('/api/site', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ payment_qr: qr }) })
    setBusy(false)
    if (res.ok) { setMsg('Payment settings saved.'); setTimeout(() => setMsg(''), 2500) }
    else { const j = await res.json(); setMsg(j.error || 'Save failed') }
  }

  return (
    <div className="space-y-6">
      {msg && <div className="border border-[#c4e0c6] bg-[#f2f8f2] px-5 py-3 text-sm text-[#43704c]">{msg}</div>}
      <section className="border border-[#e1dbd2] bg-white">
        <div className="border-b border-[#eee8df] p-5"><h3 className="font-serif text-xl">Payment QR</h3><p className="mt-1 text-xs text-[#84796d]">Shown to customers on the "Thank you" screen after they place an order. Works with any UPI/PhonePe/GPay/Paytm QR.</p></div>
        <div className="grid gap-5 p-5 sm:grid-cols-2">
          <div className="sm:col-span-2"><ImageUploadField label="QR code image" folder="payment" value={qr.image_url} onChange={(u) => setQr({ ...qr, image_url: u })} hint="Export the QR from your UPI app or bank and upload here." /></div>
          <label className="text-xs">Display name<input value={qr.display_name || ''} onChange={(e) => setQr({ ...qr, display_name: e.target.value })} className="mt-1.5 w-full border border-[#e1dbd2] px-3 py-2.5" placeholder="e.g. GLI Gems" /></label>
          <label className="text-xs">UPI ID<input value={qr.upi_id || ''} onChange={(e) => setQr({ ...qr, upi_id: e.target.value })} className="mt-1.5 w-full border border-[#e1dbd2] px-3 py-2.5" placeholder="e.g. gligems@upi" /></label>
          <label className="text-xs sm:col-span-2">Instructions to customer<textarea rows="3" value={qr.note || ''} onChange={(e) => setQr({ ...qr, note: e.target.value })} className="mt-1.5 w-full border border-[#e1dbd2] px-3 py-2.5" placeholder="Scan and pay the total. Share screenshot to confirm your order." /></label>
          <label className="text-xs">WhatsApp confirmation number<input value={qr.whatsapp || ''} onChange={(e) => setQr({ ...qr, whatsapp: e.target.value })} className="mt-1.5 w-full border border-[#e1dbd2] px-3 py-2.5" placeholder="+91XXXXXXXXXX" /></label>
        </div>
      </section>
      <button onClick={save} disabled={busy} className="bg-[#2c2925] px-6 py-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-white disabled:opacity-60">{busy ? 'Saving…' : 'Save payment QR'}</button>
    </div>
  )
}

export default function AdminPage() {
  const [supabase] = useState(() => createSupabaseBrowser())
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [msg, setMsg] = useState('')
  const [authMode, setAuthMode] = useState('signin')
  const [tab, setTab] = useState('Dashboard')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [stats, setStats] = useState({ products: 0, orders: 0, customers: 0, dealers: 0, tickets: 0 })

  useEffect(() => {
    if (!supabase) { setLoading(false); return }
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setLoading(false) })
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [supabase])

  useEffect(() => {
    if (!session || !supabase) return
    ;(async () => {
      const q = async (t) => (await supabase.from(t).select('id', { count: 'exact', head: true })).count || 0
      setStats({
        products: await q('products'),
        orders: await q('orders'),
        customers: await q('profiles'),
        dealers: await q('dealer_inquiries'),
        tickets: await q('support_tickets'),
      })
    })().catch(() => {})
  }, [session, supabase, tab])

  async function signIn(e) {
    e.preventDefault(); setError(''); setMsg('')
    if (!supabase) return setError('Supabase not configured')
    if (authMode === 'signin') {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) setError(error.message)
    } else {
      const redirectTo = typeof window !== 'undefined' ? `${window.location.origin}/reset-password` : undefined
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo })
      if (error) setError(error.message)
      else setMsg(`If an admin account exists for ${email}, a password reset link has been sent.`)
    }
  }
  async function signOut() { await supabase.auth.signOut() }

  if (loading) return <main className="grid min-h-screen place-items-center bg-[#fffdfa] text-[#2c2925]">Loading…</main>

  if (!session) return (
    <main className="grid min-h-screen place-items-center bg-[#fffdfa] px-5 text-[#2c2925]">
      <div className="w-full max-w-sm border border-[#eee8df] bg-white p-8">
        <p className="text-[10px] uppercase tracking-[0.24em] text-[#a87d4d]">GLI Gems · Admin</p>
        <h1 className="mt-2 font-serif text-3xl">{authMode === 'signin' ? 'Sign in' : 'Reset password'}</h1>
        {authMode === 'forgot' && <p className="mt-3 text-xs leading-5 text-[#84796d]">Enter your admin email. We&apos;ll send a secure reset link.</p>}
        <form onSubmit={signIn} className="mt-6 space-y-4">
          <label className="block text-xs">Email<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1.5 w-full border border-[#e1dbd2] px-3 py-2.5 outline-none focus:border-[#a87d4d]" /></label>
          {authMode === 'signin' && <label className="block text-xs">Password<input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1.5 w-full border border-[#e1dbd2] px-3 py-2.5 outline-none focus:border-[#a87d4d]" /></label>}
          <button className="w-full bg-[#2c2925] py-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-white">{authMode === 'signin' ? 'Sign in' : 'Send reset link'}</button>
          {error && <p className="text-xs text-[#a34d43]">{error}</p>}
          {msg && <p className="text-xs text-[#4a7047]">{msg}</p>}
        </form>
        <div className="mt-4 text-right">
          <button onClick={() => { setAuthMode(authMode === 'signin' ? 'forgot' : 'signin'); setError(''); setMsg('') }} className="text-[10px] uppercase tracking-[0.16em] text-[#a87d4d] hover:text-[#8f693f]">{authMode === 'signin' ? 'Forgot password?' : 'Back to sign in'}</button>
        </div>
      </div>
    </main>
  )

  const isAdmin = session?.user?.app_metadata?.role === 'admin'
  if (!isAdmin) return (
    <main className="grid min-h-screen place-items-center bg-[#fffdfa] px-5 text-center text-[#2c2925]"><div><p className="font-serif text-3xl">Not authorised</p><p className="mt-3 text-sm text-[#84796d]">Signed in as {session.user.email}.</p><button onClick={signOut} className="mt-5 border border-[#cfc5b8] px-5 py-3 text-[10px] uppercase tracking-[0.16em]">Sign out</button></div></main>
  )

  const nav = [
    { key: 'Dashboard', icon: LayoutDashboard },
    { key: 'Homepage', icon: Home },
    { key: 'Payment QR', icon: QrCode },
    { key: 'Products', icon: Package },
    { key: 'Orders', icon: ShoppingCart },
    { key: 'Customers', icon: Users },
    { key: 'Coupons', icon: Tag, resource: 'coupons' },
    { key: 'Banners', icon: ImageIcon, resource: 'banners' },
    { key: 'Reviews', icon: Star, resource: 'reviews' },
    { key: 'CMS Pages', icon: FileIcon, resource: 'cms_pages' },
    { key: 'Blog', icon: BookOpen, resource: 'blog_posts' },
    { key: 'Careers', icon: Briefcase, resource: 'careers' },
    { key: 'Dealer Inquiries', icon: Handshake, resource: 'dealer_inquiries' },
    { key: 'Support Tickets', icon: LifeBuoy, resource: 'support_tickets' },
    { key: 'Delivery Zones', icon: Truck, resource: 'delivery_zones' },
    { key: 'Site Config', icon: Settings, resource: 'site_settings' },
  ]
  const current = nav.find((n) => n.key === tab)

  return (
    <main className="min-h-screen bg-[#f7f5f0] text-[#2c2925]">
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-[#ded8cf] bg-[#fffdfa]/95 px-5 py-4 backdrop-blur lg:px-8">
        <div className="flex items-center gap-3"><button onClick={() => setSidebarOpen(!sidebarOpen)} aria-label="Toggle sidebar" className="lg:hidden">{sidebarOpen ? <X size={20} /> : <Menu size={20} />}</button><div><p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#9c7041]">GG · Admin</p><h1 className="mt-1 font-serif text-xl sm:text-2xl">{tab}</h1></div></div>
        <div className="flex items-center gap-3"><span className="hidden text-xs text-[#84796d] sm:inline">{session.user.email}</span><a href="/" className="border border-[#cfc5b8] px-4 py-2 text-[10px] uppercase tracking-[0.14em]">View site</a><button onClick={signOut} className="bg-[#2c2925] px-4 py-2 text-[10px] uppercase tracking-[0.14em] text-white">Sign out</button></div>
      </header>

      <div className="flex">
        <aside className={`${sidebarOpen ? 'fixed inset-y-0 left-0 z-30 w-64 shadow-2xl' : 'hidden'} lg:sticky lg:top-[68px] lg:block lg:h-[calc(100vh-68px)] lg:w-60 lg:shadow-none bg-[#2c2925] text-[#e8dfd0] overflow-y-auto`}>
          <nav className="p-3">
            {nav.map((n) => (
              <button key={n.key} onClick={() => { setTab(n.key); setSidebarOpen(false) }} className={`mb-1 flex w-full items-center gap-3 rounded-sm px-3 py-2.5 text-left text-sm ${tab === n.key ? 'bg-[#3f3a33] text-white' : 'text-[#c8bfae] hover:bg-[#37332d]'}`}>
                <n.icon size={16} /> {n.key}
              </button>
            ))}
          </nav>
        </aside>

        <section className="min-w-0 flex-1 p-5 lg:p-8">
          {tab === 'Dashboard' && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
                {[['Products', stats.products], ['Orders', stats.orders], ['Customers', stats.customers], ['Dealer inquiries', stats.dealers], ['Support tickets', stats.tickets]].map(([l, v]) => <div key={l} className="border border-[#e1dbd2] bg-white p-5"><p className="text-xs text-[#84796d]">{l}</p><p className="mt-3 font-serif text-3xl">{v}</p></div>)}
              </div>
              <div className="border border-[#e1dbd2] bg-white p-6"><h3 className="font-serif text-xl">Quick actions</h3><div className="mt-4 flex flex-wrap gap-3">{['Products', 'Orders', 'Coupons', 'Banners', 'Blog'].map((k) => <button key={k} onClick={() => setTab(k)} className="border border-[#cfc5b8] px-4 py-2 text-[10px] uppercase tracking-[0.14em]">Manage {k}</button>)}</div></div>
            </div>
          )}
          {tab === 'Products' && <ProductEditor />}
          {tab === 'Orders' && <OrdersView supabase={supabase} />}
          {tab === 'Customers' && <CustomersView supabase={supabase} />}
          {tab === 'Homepage' && <HomepageEditor />}
          {tab === 'Payment QR' && <PaymentQRSection />}
          {current?.resource && <ResourceEditor resource={current.resource} key={current.resource} />}
        </section>
      </div>
    </main>
  )
}

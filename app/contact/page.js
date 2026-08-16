'use client'

import { useState } from 'react'
import { Check, ChevronLeft, LifeBuoy, Mail, Phone } from 'lucide-react'

export default function ContactPage() {
  const [form, setForm] = useState({ name: '', email: '', phone: '', subject: '', message: '', priority: 'normal' })
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  async function submit(e) {
    e.preventDefault(); setBusy(true); setError('')
    try {
      const res = await fetch('/api/support', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Failed to send')
      setSent(json.ticket_id)
    } catch (e) { setError(e.message) } finally { setBusy(false) }
  }

  return (
    <main className="min-h-screen bg-[#fffdfa] text-[#2c2925]">
      <header className="border-b border-[#eee8df] bg-white">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between px-5 py-4 lg:px-10">
          <a href="/" className="flex items-center gap-2 text-[10px] uppercase tracking-[0.16em] text-[#766b5f]"><ChevronLeft size={14} /> Storefront</a>
          <a href="/" className="flex flex-col items-center leading-none"><span className="font-serif text-[18px] tracking-[0.28em] text-[#3c3935]">GG</span><span className="mt-1 text-[7px] uppercase tracking-[0.34em] text-[#99938b]">GLI Gems</span></a>
          <span className="w-16"></span>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-5 py-16 lg:px-10">
        <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#a87d4d]">Speak with an expert</p>
        <h1 className="mt-3 font-serif text-4xl sm:text-6xl">Contact GLI Gems</h1>
        <p className="mt-4 max-w-2xl text-sm leading-6 text-[#766b5f]">Send us a message and a gemstone advisor will respond within one business day. Your query becomes a support ticket our team can track.</p>

        <div className="mt-12 grid gap-10 lg:grid-cols-[1.4fr_1fr]">
          <div className="border border-[#eee8df] bg-white p-6 sm:p-8">
            {sent ? (
              <div className="py-10 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#ece6dc]"><Check className="text-[#8f693f]" /></div>
                <h2 className="mt-6 font-serif text-3xl">Message received</h2>
                <p className="mt-3 text-sm leading-6 text-[#766b5f]">Your ticket <span className="font-mono">#{String(sent).slice(0, 8)}</span> has been created. Our team will reply to <b>{form.email}</b> within one business day.</p>
                <button onClick={() => { setSent(false); setForm({ name: '', email: '', phone: '', subject: '', message: '', priority: 'normal' }) }} className="mt-8 border border-[#cfc5b8] px-5 py-3 text-[10px] uppercase tracking-[0.16em]">Send another</button>
              </div>
            ) : (
              <form onSubmit={submit} className="space-y-5">
                <div className="grid gap-5 sm:grid-cols-2">
                  <label className="text-xs text-[#675d52]">Full name<input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-2 w-full border border-[#e5e2dd] bg-white px-3 py-3 outline-none focus:border-[#a87d4d]" /></label>
                  <label className="text-xs text-[#675d52]">Email address*<input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="mt-2 w-full border border-[#e5e2dd] bg-white px-3 py-3 outline-none focus:border-[#a87d4d]" /></label>
                </div>
                <div className="grid gap-5 sm:grid-cols-2">
                  <label className="text-xs text-[#675d52]">Phone (optional)<input type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="mt-2 w-full border border-[#e5e2dd] bg-white px-3 py-3 outline-none focus:border-[#a87d4d]" /></label>
                  <label className="text-xs text-[#675d52]">Priority<select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} className="mt-2 w-full border border-[#e5e2dd] bg-white px-3 py-3 outline-none focus:border-[#a87d4d]"><option value="low">Low</option><option value="normal">Normal</option><option value="high">High</option><option value="urgent">Urgent</option></select></label>
                </div>
                <label className="block text-xs text-[#675d52]">Subject<input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className="mt-2 w-full border border-[#e5e2dd] bg-white px-3 py-3 outline-none focus:border-[#a87d4d]" placeholder="e.g. Custom sapphire ring enquiry" /></label>
                <label className="block text-xs text-[#675d52]">Message*<textarea required rows="6" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="mt-2 w-full resize-none border border-[#e5e2dd] bg-white px-3 py-3 outline-none focus:border-[#a87d4d]" /></label>
                {error && <p className="text-xs text-[#a34d43]">{error}</p>}
                <button disabled={busy} className="bg-[#2c2925] px-6 py-4 text-[11px] font-semibold uppercase tracking-[0.18em] text-white disabled:opacity-60">{busy ? 'Sending…' : 'Send message'}</button>
              </form>
            )}
          </div>

          <aside className="space-y-5">
            <div className="border border-[#eee8df] bg-white p-6"><div className="flex items-center gap-3"><LifeBuoy className="text-[#a87d4d]" size={18} /><h3 className="font-serif text-lg">Client care</h3></div><p className="mt-3 text-sm leading-6 text-[#84796d]">Every message is filed as a ticket and answered by a real gemstone advisor.</p></div>
            <div className="border border-[#eee8df] bg-white p-6"><div className="flex items-center gap-3"><Mail className="text-[#a87d4d]" size={18} /><h3 className="font-serif text-lg">Email</h3></div><p className="mt-3 text-sm text-[#84796d]">gli.gemsandjewellary@gmail.com</p></div>
            <div className="border border-[#eee8df] bg-white p-6"><div className="flex items-center gap-3"><Phone className="text-[#a87d4d]" size={18} /><h3 className="font-serif text-lg">Private appointments</h3></div><p className="mt-3 text-sm leading-6 text-[#84796d]">Available by appointment across India. Please share your city in the message.</p></div>
          </aside>
        </div>
      </section>
    </main>
  )
}

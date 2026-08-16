'use client'

import { useEffect, useState } from 'react'
import { ChevronLeft } from 'lucide-react'

export default function JournalPage() {
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [active, setActive] = useState(null)

  useEffect(() => {
    fetch('/api/journal').then((r) => r.json()).then((j) => { setPosts(j.data || []); setLoading(false) })
  }, [])

  return (
    <main className="min-h-screen bg-[#fffdfa] text-[#2c2925]">
      <header className="border-b border-[#eee8df] bg-white">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between px-5 py-4 lg:px-10">
          <a href="/" className="flex items-center gap-2 text-[10px] uppercase tracking-[0.16em] text-[#766b5f]"><ChevronLeft size={14} /> Storefront</a>
          <a href="/" className="flex flex-col items-center leading-none"><span className="font-serif text-[18px] tracking-[0.28em] text-[#3c3935]">GG</span><span className="mt-1 text-[7px] uppercase tracking-[0.34em] text-[#99938b]">GLI Gems</span></a>
          <span className="w-16"></span>
        </div>
      </header>

      <section className="mx-auto max-w-[1400px] px-5 py-16 lg:px-10">
        <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#a87d4d]">The GLI Journal</p>
        <h1 className="mt-3 font-serif text-4xl sm:text-6xl">A considered point of view</h1>
        <p className="mt-4 max-w-2xl text-sm leading-6 text-[#766b5f]">Notes, guides and rituals from our sourcing team — written to help you look at gemstones a little differently.</p>

        {loading ? (
          <div className="mt-12 grid gap-8 md:grid-cols-3">{[1, 2, 3].map((n) => <div key={n} className="animate-pulse"><div className="aspect-[4/3] bg-[#f2ede4]" /><div className="mt-4 h-3 w-24 bg-[#f2ede4]" /><div className="mt-2 h-5 w-56 bg-[#f2ede4]" /></div>)}</div>
        ) : posts.length === 0 ? (
          <div className="mt-16 border border-dashed border-[#e1dbd2] p-16 text-center text-sm text-[#84796d]">The journal is being prepared. Please check back soon.</div>
        ) : (
          <div className="mt-12 grid gap-10 md:grid-cols-2 lg:grid-cols-3">{posts.map((p) => (
            <article key={p.id} className="cursor-pointer group" onClick={() => setActive(p)}>
              <div className="aspect-[4/3] overflow-hidden bg-[#f5f1ea]">{p.cover_image && <img src={p.cover_image} alt={p.title} className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />}</div>
              <p className="mt-4 text-[10px] uppercase tracking-[0.2em] text-[#a87d4d]">{p.tags || 'Journal'} {p.published_at && `· ${new Date(p.published_at).toLocaleDateString()}`}</p>
              <h3 className="mt-2 font-serif text-2xl leading-tight group-hover:text-[#8f693f]">{p.title}</h3>
              {p.excerpt && <p className="mt-3 text-sm leading-6 text-[#766b5f]">{p.excerpt}</p>}
              {p.author && <p className="mt-3 text-[10px] uppercase tracking-[0.16em] text-[#9b8d7d]">By {p.author}</p>}
            </article>
          ))}</div>
        )}
      </section>

      {active && (
        <div className="fixed inset-0 z-40 overflow-y-auto bg-[#fffdfa]">
          <div className="mx-auto min-h-screen max-w-3xl px-5 py-8 sm:px-8">
            <button onClick={() => setActive(null)} className="flex items-center gap-2 text-[10px] uppercase tracking-[0.16em] text-[#766b5f]"><ChevronLeft size={14} /> All journal</button>
            <p className="mt-8 text-[10px] uppercase tracking-[0.2em] text-[#a87d4d]">{active.tags || 'Journal'} {active.published_at && `· ${new Date(active.published_at).toLocaleDateString()}`}</p>
            <h1 className="mt-3 font-serif text-4xl leading-tight sm:text-6xl">{active.title}</h1>
            {active.author && <p className="mt-4 text-[11px] uppercase tracking-[0.16em] text-[#9b8d7d]">By {active.author}</p>}
            {active.cover_image && <div className="mt-8 aspect-[16/9] overflow-hidden bg-[#f5f1ea]"><img src={active.cover_image} alt={active.title} className="h-full w-full object-cover" /></div>}
            <div className="prose prose-lg mt-8 max-w-none whitespace-pre-line font-serif text-lg leading-8 text-[#40382f]">{active.content}</div>
            <div className="mt-16 border-t border-[#eee8df] pt-6"><a href="/" className="text-[10px] uppercase tracking-[0.16em] text-[#a87d4d]">Continue to the vault →</a></div>
          </div>
        </div>
      )}
    </main>
  )
}

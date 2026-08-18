'use client'

import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, ChevronLeft, Search, X } from 'lucide-react'

const readingTime = (text = '') => Math.max(2, Math.round(text.trim().split(/\s+/).length / 220))

const FALLBACK_HERO =
  'https://images.unsplash.com/photo-1543295204-2ae345412549?auto=format&fit=crop&w=2000&q=85'

function slugify(str = '') {
  return String(str).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
}

export default function JournalPage() {
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [active, setActive] = useState(null)
  const [category, setCategory] = useState('All')
  const [search, setSearch] = useState('')

  useEffect(() => {
    fetch('/api/journal')
      .then((r) => r.json())
      .then((j) => {
        setPosts(j.data || [])
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [])

  const categories = useMemo(() => {
    const set = new Set()
    posts.forEach((p) =>
      (p.tags || '')
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
        .forEach((t) => set.add(t))
    )
    return ['All', ...Array.from(set)]
  }, [posts])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return posts.filter((p) => {
      const tags = (p.tags || '').toLowerCase()
      const inCat = category === 'All' || tags.includes(category.toLowerCase())
      if (!inCat) return false
      if (!q) return true
      return `${p.title} ${p.excerpt || ''} ${p.author || ''} ${tags}`.toLowerCase().includes(q)
    })
  }, [posts, category, search])

  const [featured, ...rest] = filtered

  return (
    <main className="min-h-screen bg-[#fffdfa] text-[#2c2925]">
      <header className="border-b border-[#eee8df] bg-white">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between px-5 py-4 lg:px-10">
          <a href="/" className="flex items-center gap-2 text-[10px] uppercase tracking-[0.16em] text-[#766b5f] hover:text-[#2c2925]">
            <ChevronLeft size={14} /> Storefront
          </a>
          <a href="/" className="flex flex-col items-center leading-none">
            <span className="font-serif text-[18px] tracking-[0.28em] text-[#3c3935]">GG</span>
            <span className="mt-1 text-[7px] uppercase tracking-[0.34em] text-[#99938b]">GLI Gems</span>
          </a>
          <a href="/contact" className="text-[10px] uppercase tracking-[0.16em] text-[#766b5f] hover:text-[#2c2925]">Talk to us</a>
        </div>
      </header>

      {/* Masthead */}
      <section className="border-b border-[#eee8df] bg-[#fbf8f2]">
        <div className="mx-auto max-w-[1400px] px-5 py-16 lg:px-10 lg:py-20">
          <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr] lg:items-end">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#a87d4d]">The GLI Journal</p>
              <h1 className="mt-4 font-serif text-5xl leading-[1.02] tracking-[-0.02em] sm:text-6xl lg:text-[80px]">
                A considered point of view.
              </h1>
              <p className="mt-6 max-w-xl text-[15px] leading-7 text-[#5f574c]">
                Field notes, sourcing stories and quiet rituals from our gem-desk in India. Written to help you look at gemstones — and your favourite pieces — a little differently.
              </p>
            </div>
            <div className="hidden lg:block">
              <div className="border-l border-[#e4d9c2] pl-8">
                <p className="text-[10px] uppercase tracking-[0.2em] text-[#a87d4d]">In this edition</p>
                <ul className="mt-4 space-y-2 text-sm text-[#5f574c]">
                  {(posts.slice(0, 4)).map((p) => (
                    <li key={p.id}>
                      <button onClick={() => setActive(p)} className="text-left hover:text-[#8f693f]">— {p.title}</button>
                    </li>
                  ))}
                  {posts.length === 0 && <li className="text-[#a09385]">Coming soon.</li>}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Filters */}
      {posts.length > 0 && (
        <section className="border-b border-[#eee8df] bg-white">
          <div className="mx-auto flex max-w-[1400px] flex-col gap-4 px-5 py-5 sm:flex-row sm:items-center sm:justify-between lg:px-10">
            <div className="flex flex-wrap items-center gap-2 overflow-x-auto text-[10px] uppercase tracking-[0.16em] text-[#7d7466]">
              {categories.map((c) => (
                <button
                  key={c}
                  onClick={() => setCategory(c)}
                  className={`shrink-0 border px-3 py-1.5 transition ${category === c ? 'border-[#2c2925] bg-[#2c2925] text-white' : 'border-[#e5e2dd] hover:border-[#2c2925]'}`}
                >
                  {c}
                </button>
              ))}
            </div>
            <div className="relative w-full max-w-xs">
              <Search className="absolute left-3 top-2.5 text-[#9b8d7d]" size={14} />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search articles"
                className="w-full border border-[#e5e2dd] bg-white py-2.5 pl-9 pr-3 text-xs outline-none placeholder:text-[#aaa09a] focus:border-[#99938b]"
              />
            </div>
          </div>
        </section>
      )}

      {/* Content */}
      <section className="mx-auto max-w-[1400px] px-5 py-14 lg:px-10 lg:py-20">
        {loading ? (
          <div className="grid gap-10 md:grid-cols-3">{[1, 2, 3].map((n) => (
            <div key={n} className="animate-pulse">
              <div className="aspect-[4/3] bg-[#f2ede4]" />
              <div className="mt-4 h-3 w-28 bg-[#f2ede4]" />
              <div className="mt-2 h-6 w-64 bg-[#f2ede4]" />
              <div className="mt-2 h-4 w-52 bg-[#f2ede4]" />
            </div>
          ))}</div>
        ) : filtered.length === 0 ? (
          <div className="mx-auto max-w-lg border border-dashed border-[#d9d0bf] p-16 text-center">
            <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#a87d4d]">Coming soon</p>
            <h2 className="mt-3 font-serif text-3xl">The journal is being prepared</h2>
            <p className="mt-4 text-sm leading-6 text-[#84796d]">
              Our editors are polishing the first pieces. In the meantime, our advisors are always happy to help you choose a stone.
            </p>
            <a href="/contact" className="mt-6 inline-block border border-[#cfc5b8] px-5 py-3 text-[10px] uppercase tracking-[0.16em] hover:border-[#2c2925]">
              Talk to an advisor
            </a>
          </div>
        ) : (
          <>
            {/* Featured post */}
            {featured && (
              <article
                onClick={() => setActive(featured)}
                className="group grid cursor-pointer gap-8 border-b border-[#eee8df] pb-14 lg:grid-cols-[1.4fr_1fr] lg:items-center lg:gap-14"
              >
                <div className="relative order-1 aspect-[4/3] overflow-hidden bg-[#f5f1ea] lg:order-2 lg:aspect-[5/4]">
                  <img
                    src={featured.cover_image || FALLBACK_HERO}
                    alt={featured.title}
                    className="h-full w-full object-cover transition duration-1000 group-hover:scale-105"
                  />
                  <span className="absolute left-4 top-4 bg-white/90 px-3 py-1 text-[10px] uppercase tracking-[0.2em] text-[#3c3935]">
                    Featured
                  </span>
                </div>
                <div className="order-2 lg:order-1">
                  <p className="text-[10px] uppercase tracking-[0.22em] text-[#a87d4d]">
                    {featured.tags || 'Journal'} · {readingTime(featured.content)} min read
                  </p>
                  <h2 className="mt-4 font-serif text-4xl leading-[1.05] tracking-[-0.01em] sm:text-5xl group-hover:text-[#8f693f]">
                    {featured.title}
                  </h2>
                  {featured.excerpt && (
                    <p className="mt-5 max-w-lg text-[15px] leading-7 text-[#5f574c]">{featured.excerpt}</p>
                  )}
                  <div className="mt-6 flex items-center gap-4 text-[10px] uppercase tracking-[0.18em] text-[#9b8d7d]">
                    {featured.author && <span>By {featured.author}</span>}
                    {featured.published_at && (
                      <>
                        <span>·</span>
                        <span>{new Date(featured.published_at).toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
                      </>
                    )}
                  </div>
                  <span className="mt-6 inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#8f693f]">
                    Read the essay <ArrowRight size={14} />
                  </span>
                </div>
              </article>
            )}

            {/* Rest of grid */}
            {rest.length > 0 && (
              <div className="mt-14 grid gap-x-8 gap-y-14 md:grid-cols-2 lg:grid-cols-3">
                {rest.map((p) => (
                  <article
                    key={p.id}
                    onClick={() => setActive(p)}
                    className="group cursor-pointer"
                  >
                    <div className="aspect-[4/5] overflow-hidden bg-[#f5f1ea]">
                      {p.cover_image ? (
                        <img
                          src={p.cover_image}
                          alt={p.title}
                          className="h-full w-full object-cover transition duration-1000 group-hover:scale-105"
                        />
                      ) : (
                        <div className="grid h-full w-full place-items-center text-[10px] uppercase tracking-[0.2em] text-[#a09385]">GLI Gems</div>
                      )}
                    </div>
                    <p className="mt-5 text-[10px] uppercase tracking-[0.22em] text-[#a87d4d]">
                      {p.tags || 'Journal'} · {readingTime(p.content)} min read
                    </p>
                    <h3 className="mt-3 font-serif text-2xl leading-tight group-hover:text-[#8f693f]">{p.title}</h3>
                    {p.excerpt && <p className="mt-3 text-[14px] leading-6 text-[#5f574c]">{p.excerpt}</p>}
                    <div className="mt-4 flex items-center gap-3 text-[10px] uppercase tracking-[0.18em] text-[#9b8d7d]">
                      {p.author && <span>{p.author}</span>}
                      {p.published_at && (
                        <>
                          <span>·</span>
                          <span>{new Date(p.published_at).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}</span>
                        </>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </>
        )}
      </section>

      {/* Newsletter strip */}
      <section className="border-y border-[#eee8df] bg-[#f5f1ea]">
        <div className="mx-auto flex max-w-3xl flex-col items-center gap-5 px-5 py-14 text-center lg:px-10">
          <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#a87d4d]">Subscribe</p>
          <h2 className="font-serif text-3xl leading-tight sm:text-4xl">A short letter, once a fortnight.</h2>
          <p className="max-w-lg text-sm leading-6 text-[#6d6255]">
            New arrivals, one journal piece, and a private note from our sourcing team. No noise. Unsubscribe with a click.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const email = new FormData(e.currentTarget).get('email')
              if (!email) return
              fetch('/api/support', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, subject: 'Journal subscription', message: `Please add ${email} to the GLI Gems journal.`, priority: 'low' }),
              })
              e.currentTarget.reset()
              alert('Thank you — you are on the list.')
            }}
            className="mt-2 flex w-full max-w-md flex-col gap-3 sm:flex-row"
          >
            <input
              name="email"
              type="email"
              required
              placeholder="Your email"
              className="flex-1 border border-[#cbbea5] bg-white px-4 py-3 text-sm outline-none focus:border-[#8f693f]"
            />
            <button className="bg-[#2c2925] px-6 py-3 text-[10px] uppercase tracking-[0.18em] text-white">Subscribe</button>
          </form>
        </div>
      </section>

      {/* Reading modal */}
      {active && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-[#fffdfa]">
          <div className="mx-auto min-h-screen max-w-3xl px-5 py-8 sm:px-8">
            <div className="flex items-center justify-between">
              <button
                onClick={() => setActive(null)}
                className="flex items-center gap-2 text-[10px] uppercase tracking-[0.16em] text-[#766b5f] hover:text-[#2c2925]"
              >
                <ChevronLeft size={14} /> All journal
              </button>
              <button aria-label="Close" onClick={() => setActive(null)} className="text-[#766b5f] hover:text-[#2c2925]">
                <X size={18} />
              </button>
            </div>
            <p className="mt-10 text-[10px] uppercase tracking-[0.24em] text-[#a87d4d]">
              {active.tags || 'Journal'} · {readingTime(active.content)} min read
            </p>
            <h1 className="mt-4 font-serif text-4xl leading-[1.05] tracking-[-0.01em] sm:text-6xl">{active.title}</h1>
            <div className="mt-5 flex items-center gap-4 text-[10px] uppercase tracking-[0.18em] text-[#9b8d7d]">
              {active.author && <span>By {active.author}</span>}
              {active.published_at && (
                <>
                  <span>·</span>
                  <span>{new Date(active.published_at).toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
                </>
              )}
            </div>
            {active.cover_image && (
              <div className="mt-10 aspect-[16/9] overflow-hidden bg-[#f5f1ea]">
                <img src={active.cover_image} alt={active.title} className="h-full w-full object-cover" />
              </div>
            )}
            <article className="mt-10 space-y-6 font-serif text-lg leading-[1.85] text-[#40382f]">
              {String(active.content || '').split(/\n\n+/).map((block, i) => {
                const trimmed = block.trim()
                if (trimmed.startsWith('## ')) {
                  return (
                    <h2 key={i} className="mt-10 font-serif text-2xl tracking-[-0.01em] text-[#2c2925]">
                      {trimmed.replace(/^##\s*/, '')}
                    </h2>
                  )
                }
                if (/^[-*]\s+/.test(trimmed) || /^\d+\.\s+/.test(trimmed)) {
                  const items = trimmed.split(/\n/).filter(Boolean).map((l) => l.replace(/^[-*]\s+|^\d+\.\s+/, ''))
                  return (
                    <ul key={i} className="ml-6 list-disc space-y-2 text-[17px] leading-8">
                      {items.map((it, k) => <li key={k}>{it}</li>)}
                    </ul>
                  )
                }
                return <p key={i} className="whitespace-pre-line">{trimmed}</p>
              })}
            </article>

            <div className="mt-16 flex flex-col items-start gap-4 border-t border-[#eee8df] pt-8 sm:flex-row sm:items-center sm:justify-between">
              <a href="/contact" className="text-[10px] uppercase tracking-[0.16em] text-[#a87d4d] hover:text-[#8f693f]">
                Questions about a stone? Talk to us →
              </a>
              <div className="flex gap-3 text-[10px] uppercase tracking-[0.14em] text-[#84796d]">
                <button
                  onClick={() => {
                    const url = typeof window !== 'undefined' ? `${window.location.origin}/journal#${slugify(active.title)}` : ''
                    if (navigator.clipboard) navigator.clipboard.writeText(url)
                  }}
                  className="border border-[#e1dbd2] px-3 py-2 hover:border-[#2c2925]"
                >
                  Copy link
                </button>
                <a href="/" className="border border-[#e1dbd2] px-3 py-2 hover:border-[#2c2925]">
                  Return to storefront
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}

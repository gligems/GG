'use client'

import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, Check, ChevronDown, ChevronLeft, ChevronRight, Heart, Menu, Search, ShoppingBag, SlidersHorizontal, Sparkles, X, ZoomIn } from 'lucide-react'

const FALLBACK_IMG = 'https://images.unsplash.com/photo-1543295204-2ae345412549?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2Njd8MHwxfHNlYXJjaHwxfHxzYXBwaGlyZXxlbnwwfHx8d2hpdGV8MTc4NjY1OTIyNXww&ixlib=rb-4.1.0&q=85'

const formatPrice = (price) => `₹${Number(price || 0).toLocaleString('en-IN')}`
const productImage = (p, index = 0) => (p.images && p.images.length ? p.images[Math.min(index, p.images.length - 1)] : FALLBACK_IMG)
const productBadge = (p) => (p.best_seller ? 'Best seller' : p.new_arrival ? 'New arrival' : p.featured ? 'Certified' : p.natural_synthetic === 'Natural' ? 'Natural' : 'Curated')

function ProductCard({ product, onAdd, onOpen }) {
  const [liked, setLiked] = useState(false)
  const [hoverIdx, setHoverIdx] = useState(0)
  const images = product.images && product.images.length ? product.images : [FALLBACK_IMG]
  return (
    <article className="group relative">
      <div className="relative aspect-[4/5] cursor-pointer overflow-hidden bg-[#f7f5f1]" onClick={() => onOpen(product)}>
        <img src={images[hoverIdx]} alt={product.name} className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
        <span className="absolute left-3 top-3 bg-white/90 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#5c5245]">{productBadge(product)}</span>
        <button aria-label="Add to wishlist" onClick={(e) => { e.stopPropagation(); setLiked(!liked) }} className="absolute right-3 top-3 rounded-full bg-white/90 p-2 text-[#3f3932] transition hover:bg-white"><Heart size={16} fill={liked ? '#a87d4d' : 'none'} className={liked ? 'text-[#a87d4d]' : ''} /></button>
        {images.length > 1 && (
          <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5 opacity-0 transition group-hover:opacity-100">
            {images.slice(0, 5).map((_, i) => (
              <button key={i} onClick={(e) => { e.stopPropagation(); setHoverIdx(i) }} aria-label={`Preview ${i + 1}`} className={`h-1.5 w-6 rounded-full transition ${hoverIdx === i ? 'bg-[#2c2925]' : 'bg-white/70'}`} />
            ))}
          </div>
        )}
      </div>
      <div className="pt-4">
        <p className="text-[10px] uppercase tracking-[0.22em] text-[#9b8d7d]">{(product.product_type || 'Gemstone').replace(/^./, (c) => c.toUpperCase())} · {product.origin || 'Curated'}</p>
        <p className="mt-1 cursor-pointer font-serif text-xl text-[#2c2925] hover:text-[#8f693f]" onClick={() => onOpen(product)}>{product.name}</p>
        <div className="mt-2 flex items-center justify-between"><p className="text-sm text-[#675d52]">{product.carat ? `${product.carat} Ct` : product.sku}</p><p className="font-medium text-[#2c2925]">{formatPrice(product.price)}</p></div>
        <button onClick={() => onAdd(product)} className="mt-3 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.17em] text-[#8f693f]">Add to bag <ArrowRight size={13} /></button>
      </div>
    </article>
  )
}

function ProductDetailModal({ product, onClose, onAdd }) {
  const [activeIdx, setActiveIdx] = useState(0)
  const [zoom, setZoom] = useState(false)
  useEffect(() => { setActiveIdx(0); setZoom(false) }, [product?.id])
  if (!product) return null
  const images = product.images && product.images.length ? product.images : [FALLBACK_IMG]
  const next = () => setActiveIdx((i) => (i + 1) % images.length)
  const prev = () => setActiveIdx((i) => (i - 1 + images.length) % images.length)
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#fffdfa]">
      <div className="mx-auto min-h-screen max-w-6xl px-4 py-5 sm:px-6 lg:px-10">
        <div className="flex items-center justify-between border-b border-[#eee8df] pb-4">
          <button onClick={onClose} className="flex items-center gap-2 text-[10px] uppercase tracking-[0.16em] text-[#766b5f]"><ChevronLeft size={14} /> Back to the vault</button>
          <span className="font-serif text-xl tracking-[0.2em]">GG</span>
          <button onClick={onClose} aria-label="Close"><X size={18} /></button>
        </div>
        <div className="grid gap-8 py-8 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <div className={`relative aspect-square overflow-hidden bg-[#f7f5f1] ${zoom ? 'cursor-zoom-out' : 'cursor-zoom-in'}`} onClick={() => setZoom(!zoom)}>
              <img src={images[activeIdx]} alt={product.name} className={`h-full w-full transition duration-500 ${zoom ? 'scale-[1.9] object-cover' : 'object-contain'}`} />
              {!zoom && (
                <button className="absolute right-4 top-4 rounded-full bg-white/90 p-2 text-[#2c2925]" aria-label="Zoom"><ZoomIn size={16} /></button>
              )}
              {images.length > 1 && !zoom && (
                <>
                  <button onClick={(e) => { e.stopPropagation(); prev() }} className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 text-[#2c2925]" aria-label="Previous image"><ChevronLeft size={18} /></button>
                  <button onClick={(e) => { e.stopPropagation(); next() }} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 text-[#2c2925]" aria-label="Next image"><ChevronRight size={18} /></button>
                </>
              )}
            </div>
            {images.length > 1 && (
              <div className="mt-3 flex gap-2 overflow-x-auto">
                {images.map((src, i) => (
                  <button key={i} onClick={() => setActiveIdx(i)} className={`h-20 w-20 shrink-0 overflow-hidden border ${activeIdx === i ? 'border-[#2c2925]' : 'border-[#e5e2dd]'}`}>
                    <img src={src} alt={`${product.name} angle ${i + 1}`} className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-[0.24em] text-[#a87d4d]">{productBadge(product)}</p>
            <h1 className="mt-3 font-serif text-4xl leading-tight sm:text-5xl">{product.name}</h1>
            <p className="mt-3 text-[11px] uppercase tracking-[0.18em] text-[#9b8d7d]">SKU {product.sku} · {product.origin || 'Curated'}</p>
            <p className="mt-6 font-serif text-3xl text-[#2c2925]">{formatPrice(product.price)}</p>
            {product.stock_quantity > 0 ? <p className="mt-1 text-xs text-[#4a7047]">In stock · Individually inspected</p> : <p className="mt-1 text-xs text-[#a34d43]">Sold</p>}
            <div className="mt-6 grid grid-cols-2 gap-x-6 gap-y-3 border-y border-[#eee8df] py-6 text-sm">
              {product.carat && <><span className="text-[#84796d]">Carat</span><span>{product.carat} ct</span></>}
              {product.color && <><span className="text-[#84796d]">Colour</span><span>{product.color}</span></>}
              {product.clarity && <><span className="text-[#84796d]">Clarity</span><span>{product.clarity}</span></>}
              {product.treatment && <><span className="text-[#84796d]">Treatment</span><span>{product.treatment}</span></>}
              {product.natural_synthetic && <><span className="text-[#84796d]">Origin type</span><span>{product.natural_synthetic}</span></>}
              {product.origin && <><span className="text-[#84796d]">Country</span><span>{product.origin}</span></>}
            </div>
            {product.description && <p className="mt-6 text-sm leading-7 text-[#5f574c]">{product.description}</p>}
            {product.astrological_information && (
              <div className="mt-6 border border-[#eadcc8] bg-[#fdf7ec] p-5 text-sm leading-6 text-[#76552f]">
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#a87d4d]">Astrological note</p>
                <p className="mt-2">{product.astrological_information}</p>
              </div>
            )}
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <button onClick={() => onAdd(product)} className="flex-1 bg-[#2c2925] px-6 py-4 text-[11px] font-semibold uppercase tracking-[0.18em] text-white">Add to bag</button>
              <button className="flex-1 border border-[#cfc5b8] px-6 py-4 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#2c2925]">Request certificate</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function App() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('All')
  const [cart, setCart] = useState([])
  const [showCart, setShowCart] = useState(false)
  const [showCheckout, setShowCheckout] = useState(false)
  const [orderPlaced, setOrderPlaced] = useState(false)
  const [notice, setNotice] = useState('')
  const [products, setProducts] = useState([])
  const [health, setHealth] = useState({ ok: false, supabase: { configured: false, schemaApplied: false, productCount: 0 } })
  const [mode, setMode] = useState('loading')
  const [openProduct, setOpenProduct] = useState(null)

  useEffect(() => {
    fetch('/api/health').then((r) => r.json()).then(setHealth).catch(() => {})
    fetch('/api/products').then((r) => r.json()).then((json) => { setProducts(json.data || []); setMode(json.mode || 'demo') }).catch(() => setMode('demo'))
  }, [])

  const filtered = useMemo(() => products.filter((product) => {
    const type = (product.product_type || 'gemstone')
    const cat = product.category || ''
    const matchesFilter =
      filter === 'All' ||
      (filter === 'Gemstones' && type === 'gemstone') ||
      (filter === 'Jewellery' && type === 'jewellery') ||
      cat === filter
    const query = search.toLowerCase()
    return matchesFilter && (!query || `${product.name} ${product.origin || ''} ${product.sku}`.toLowerCase().includes(query))
  }), [filter, search, products])

  const addToCart = (product) => { setCart([...cart, product]); setNotice(`${product.name} added to your bag`); setTimeout(() => setNotice(''), 2400) }
  const supaLive = mode === 'supabase' && health?.supabase?.schemaApplied

  return (
    <main className="min-h-screen bg-[#fffdfa] text-[#2c2925]">
      <div className="flex items-center justify-center gap-3 border-b border-[#f1efeb] bg-white px-4 py-2 text-center text-[9px] uppercase tracking-[0.24em] text-[#8f8a82]">
        <span>Complimentary insured shipping on orders above ₹25,000</span>
        <span className={`hidden items-center gap-1.5 rounded-full px-2 py-0.5 text-[8px] tracking-[0.14em] sm:inline-flex ${supaLive ? 'bg-[#eaf3ea] text-[#2f6b34]' : 'bg-[#f8e5e1] text-[#a34d43]'}`}>
          <span className={`h-1.5 w-1.5 rounded-full ${supaLive ? 'bg-[#2f6b34]' : 'bg-[#a34d43]'}`} />
          {supaLive ? `Supabase connected · ${products.length} products` : 'Demo mode'}
        </span>
      </div>
      <header className="sticky top-0 z-30 border-b border-[#eee8df] bg-[#fffdfa]/95 backdrop-blur">
        <div className="mx-auto flex h-[68px] max-w-[1400px] items-center justify-between px-5 lg:px-10">
          <button className="lg:hidden" onClick={() => setMenuOpen(!menuOpen)} aria-label="Open navigation">{menuOpen ? <X /> : <Menu />}</button>
          <a href="#top" className="flex flex-col items-center leading-none"><span className="font-serif text-[18px] tracking-[0.28em] text-[#3c3935]">GG</span><span className="mt-1 text-[7px] uppercase tracking-[0.34em] text-[#99938b]">GLI Gems</span></a>
          <nav className={`${menuOpen ? 'absolute left-0 right-0 top-[68px] flex' : 'hidden'} flex-col gap-5 border-b border-[#eee8df] bg-[#fffdfa] p-6 text-xs uppercase tracking-[0.18em] lg:static lg:flex lg:flex-row lg:border-0 lg:bg-transparent lg:p-0`}>
            <a href="#collection" className="hover:text-[#a87d4d]">Gemstones</a><a href="#collection" className="hover:text-[#a87d4d]">Jewellery</a><a href="#story" className="hover:text-[#a87d4d]">Our story</a><a href="#journal" className="hover:text-[#a87d4d]">Journal</a><a href="/admin" className="hover:text-[#a87d4d]">Admin</a>
          </nav>
          <div className="flex items-center gap-4">
            <button aria-label="Search" onClick={() => document.getElementById('search')?.focus()}><Search size={15} strokeWidth={1.4} /></button>
            <button aria-label="Wishlist" className="hidden sm:block"><Heart size={15} strokeWidth={1.4} /></button>
            <button aria-label="Shopping bag" className="relative" onClick={() => setShowCart(true)}><ShoppingBag size={15} strokeWidth={1.4} />{cart.length > 0 && <span className="absolute -right-2 -top-2 flex h-4 w-4 items-center justify-center rounded-full bg-[#a87d4d] text-[9px] text-white">{cart.length}</span>}</button>
          </div>
        </div>
      </header>

      <section id="top" className="relative mx-auto max-w-[1400px] overflow-hidden border-b border-[#eeece8] bg-white">
        <div className="mx-auto max-w-3xl px-6 pb-12 pt-20 text-center sm:pt-28">
          <p className="mb-5 text-[10px] font-medium uppercase tracking-[0.3em] text-[#99938b]">The vault · Est. 1998</p>
          <h1 className="font-serif text-5xl leading-[1.05] tracking-[-0.03em] text-[#292724] sm:text-7xl">Discover the stone<br />that speaks to you</h1>
          <p className="mx-auto mt-5 max-w-md text-sm leading-6 text-[#858078]">Rare, individually certified gemstones — thoughtfully sourced and photographed as they are.</p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <a href="#collection" className="bg-[#2c2925] px-6 py-3.5 text-[10px] uppercase tracking-[0.18em] text-white">Shop gemstones</a>
            <a href="#story" className="border border-[#cfc5b8] px-6 py-3.5 text-[10px] uppercase tracking-[0.18em] text-[#2c2925]">Explore the house</a>
          </div>
        </div>
        {products[0]?.images?.[0] && (
          <div className="relative mx-auto h-[260px] max-w-4xl overflow-hidden sm:h-[340px]"><img src={products[0].images[0]} alt={products[0].name} className="h-full w-full object-cover" /><div className="absolute inset-0 bg-gradient-to-t from-white/40 to-transparent" /></div>
        )}
      </section>

      <section className="mx-auto grid max-w-[1400px] grid-cols-2 border-b border-[#eeeae5] sm:grid-cols-4">
        <div className="border-r border-[#eeeae5] px-5 py-6 text-center"><p className="font-serif text-lg">Curated</p><p className="mt-1 text-[9px] uppercase tracking-[0.15em] text-[#9b8d7d]">One stone at a time</p></div>
        <div className="border-r border-[#eeeae5] px-5 py-6 text-center"><p className="font-serif text-lg">Certified</p><p className="mt-1 text-[9px] uppercase tracking-[0.15em] text-[#9b8d7d]">Independent labs</p></div>
        <div className="border-r border-[#eeeae5] px-5 py-6 text-center"><p className="font-serif text-lg">Insured</p><p className="mt-1 text-[9px] uppercase tracking-[0.15em] text-[#9b8d7d]">Delivered with care</p></div>
        <div className="px-5 py-6 text-center"><p className="font-serif text-lg">Guided</p><p className="mt-1 text-[9px] uppercase tracking-[0.15em] text-[#9b8d7d]">By gem experts</p></div>
      </section>

      <section id="collection" className="mx-auto max-w-[1400px] px-5 py-16 lg:px-10">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div><p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#99938b]">The vault</p><h2 className="mt-3 font-serif text-4xl sm:text-5xl">All gemstones</h2></div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative"><Search className="absolute left-3 top-2.5 text-[#9b8d7d]" size={14} /><input id="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search stones or SKU" className="w-52 border border-[#e5e2dd] bg-white py-2.5 pl-9 pr-3 text-xs outline-none placeholder:text-[#aaa09a] focus:border-[#99938b]" /></div>
            <button onClick={() => setFilter(filter === 'All' ? 'Gemstones' : 'All')} className="flex items-center gap-2 border border-[#e5e2dd] px-3 py-2.5 text-[10px] uppercase tracking-[0.14em]"><SlidersHorizontal size={13} /> {filter === 'All' ? 'Filter' : filter}<ChevronDown size={13} /></button>
          </div>
        </div>
        <div className="mt-8 flex gap-5 overflow-x-auto border-b border-[#eee8df] pb-0 text-[10px] uppercase tracking-[0.17em] text-[#8b7e70]">
          <button onClick={() => setFilter('All')} className={filter === 'All' ? 'border-b border-[#3c3935] pb-3 text-[#2c2925]' : 'pb-3'}>All</button>
          <button onClick={() => setFilter('Gemstones')} className={filter === 'Gemstones' ? 'border-b border-[#3c3935] pb-3 text-[#2c2925]' : 'pb-3'}>Gemstones</button>
          <button onClick={() => setFilter('Jewellery')} className={filter === 'Jewellery' ? 'border-b border-[#3c3935] pb-3 text-[#2c2925]' : 'pb-3'}>Jewellery</button>
          <span className="ml-auto hidden pb-3 text-[#99938b] sm:block">Newest · Price ↑↓ · Carat</span>
        </div>
        <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-2 sm:gap-x-5 sm:gap-y-12 lg:grid-cols-4">
          {mode === 'loading' && [1,2,3,4].map((n) => <div key={n} className="animate-pulse"><div className="aspect-[4/5] bg-[#f2ede4]" /><div className="mt-4 h-3 w-24 bg-[#f2ede4]" /><div className="mt-2 h-4 w-40 bg-[#f2ede4]" /></div>)}
          {mode !== 'loading' && filtered.map((product) => <ProductCard key={product.id} product={product} onAdd={addToCart} onOpen={setOpenProduct} />)}
        </div>
        {mode !== 'loading' && filtered.length === 0 && <div className="py-20 text-center text-[#8b7e70]">No pieces match your search.</div>}
      </section>

      <section id="story" className="border-y border-[#eee8df] bg-[#f5f1ea]">
        <div className="mx-auto grid max-w-[1400px] items-center lg:grid-cols-2">
          <div className="order-2 px-7 py-16 sm:px-14 lg:order-1 lg:px-20"><p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-[#a87d4d]">A little more meaning</p><h2 className="mt-4 max-w-lg font-serif text-4xl leading-tight sm:text-5xl">Not just beautiful.<br /><i className="font-normal">Belonging.</i></h2><p className="mt-6 max-w-md leading-7 text-[#6d6255]">At GLI Gems, we believe the right stone is less a purchase and more a quiet recognition. Every piece is selected for its character, documented for its provenance, and prepared to become part of yours.</p><a href="#journal" className="mt-8 inline-flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.18em] text-[#8f693f]">Our sourcing promise <ArrowRight size={14} /></a></div>
          <div className="order-1 h-[380px] lg:order-2 lg:h-[500px]">{products.find((p) => p.images?.length)?.images?.[0] && <img src={products.find((p) => p.images?.length).images[0]} alt="GLI Gems detail" className="h-full w-full object-cover" />}</div>
        </div>
      </section>

      <section id="journal" className="mx-auto max-w-[1400px] px-5 py-20 lg:px-10">
        <div className="flex items-end justify-between"><div><p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-[#a87d4d]">The GLI journal</p><h2 className="mt-3 font-serif text-4xl">A considered point of view</h2></div><span className="hidden text-xs uppercase tracking-[0.15em] text-[#8b7e70] sm:block">Learn with us ↗</span></div>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          <div className="border-t border-[#cdbda8] pt-5"><p className="text-[10px] uppercase tracking-[0.2em] text-[#a87d4d]">Guide · 06 min read</p><h3 className="mt-3 font-serif text-2xl">How to choose a sapphire with confidence</h3><p className="mt-3 text-sm leading-6 text-[#766b5f]">Origin, treatment and the subtle signs of a stone worth keeping.</p></div>
          <div className="border-t border-[#cdbda8] pt-5"><p className="text-[10px] uppercase tracking-[0.2em] text-[#a87d4d]">Notes · 04 min read</p><h3 className="mt-3 font-serif text-2xl">The quiet language of colour</h3><p className="mt-3 text-sm leading-6 text-[#766b5f]">Why the most memorable gemstones are rarely the loudest.</p></div>
          <div className="border-t border-[#cdbda8] pt-5"><p className="text-[10px] uppercase tracking-[0.2em] text-[#a87d4d]">Care · 03 min read</p><h3 className="mt-3 font-serif text-2xl">A lifetime of keeping it luminous</h3><p className="mt-3 text-sm leading-6 text-[#766b5f]">Simple rituals for protecting your favourite pieces.</p></div>
        </div>
      </section>

      <footer className="bg-[#292620] text-[#f4eee5]">
        <div className="mx-auto grid max-w-[1400px] gap-12 px-5 py-16 sm:grid-cols-2 lg:grid-cols-4 lg:px-10">
          <div><div className="flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center bg-[#e8d9c4] font-serif text-[#292620]">GG</span><span className="font-serif text-2xl">GLI <i>Gems</i></span></div><p className="mt-5 max-w-xs text-sm leading-6 text-[#bdb1a3]">A modern gemstone house for stones with a story.</p></div>
          <div><p className="text-[10px] uppercase tracking-[0.2em] text-[#c8a77b]">Explore</p><div className="mt-5 space-y-3 text-sm text-[#d2c9be]"><p>Gemstones</p><p>Jewellery</p><p>Rudraksha</p><p>New arrivals</p></div></div>
          <div><p className="text-[10px] uppercase tracking-[0.2em] text-[#c8a77b]">Client care</p><div className="mt-5 space-y-3 text-sm text-[#d2c9be]"><p>Authenticity</p><p>Shipping & returns</p><p>Contact an expert</p><p>Track an order</p></div></div>
          <div><p className="text-[10px] uppercase tracking-[0.2em] text-[#c8a77b]">Private appointments</p><p className="mt-5 text-sm leading-6 text-[#bdb1a3]">Let us help you find a stone that feels unmistakably yours.</p><a href="/admin" className="mt-5 inline-block border border-[#6f6253] px-4 py-3 text-[10px] uppercase tracking-[0.16em]">Admin sign-in</a></div>
        </div>
        <div className="mx-auto flex max-w-[1400px] justify-between border-t border-[#494239] px-5 py-5 text-[10px] uppercase tracking-[0.15em] text-[#9f9589] lg:px-10"><span>© 2026 GLI Gems</span><span>{supaLive ? `● Supabase live · ${products.length} products` : '● Demo mode'}</span></div>
      </footer>

      {openProduct && <ProductDetailModal product={openProduct} onClose={() => setOpenProduct(null)} onAdd={addToCart} />}
      {notice && <div className="fixed bottom-5 left-1/2 z-50 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-3 bg-[#2c2925] px-5 py-3 text-center text-sm text-white shadow-lg"><Check size={16} className="shrink-0 text-[#d3b182]" /> {notice}</div>}

      {showCart && (
        <div className="fixed inset-0 z-40 bg-[#2c2925]/40" onClick={() => setShowCart(false)}>
          <aside className="absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-[#fffdfa] shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-[#eee8df] px-5 py-5"><div><p className="text-[10px] uppercase tracking-[0.2em] text-[#99938b]">Your selection</p><h2 className="mt-1 font-serif text-3xl">Shopping bag</h2></div><button aria-label="Close" onClick={() => setShowCart(false)}><X size={19} /></button></div>
            <div className="flex-1 overflow-y-auto px-5 py-5">
              {cart.length === 0 ? <div className="flex h-full flex-col items-center justify-center text-center"><ShoppingBag size={24} className="text-[#a87d4d]" /><p className="mt-4 font-serif text-2xl">Your bag is empty</p><button onClick={() => { setShowCart(false); document.getElementById('collection')?.scrollIntoView({ behavior: 'smooth' }) }} className="mt-5 border border-[#cfc5b8] px-5 py-3 text-[10px] uppercase tracking-[0.16em]">Explore the vault</button></div> : <div className="space-y-5">{cart.map((product, index) => <div key={`${product.id}-${index}`} className="flex gap-4 border-b border-[#eee8df] pb-5"><img src={productImage(product)} alt="" className="h-24 w-20 shrink-0 object-cover" /><div className="min-w-0 flex-1"><p className="font-serif text-lg leading-tight">{product.name}</p><p className="mt-1 text-xs text-[#8b7e70]">{product.carat ? `${product.carat} ct` : product.sku}</p><p className="mt-3 text-sm">{formatPrice(product.price)}</p></div><button aria-label={`Remove ${product.name}`} onClick={() => setCart(cart.filter((_, itemIndex) => itemIndex !== index))} className="self-start text-[#9b8d7d]"><X size={15} /></button></div>)}</div>}
            </div>
            {cart.length > 0 && <div className="border-t border-[#eee8df] px-5 py-5"><div className="mb-4 flex justify-between text-sm"><span>Estimated total</span><strong>{formatPrice(cart.reduce((total, product) => total + Number(product.price || 0), 0))}</strong></div><button onClick={() => { setShowCart(false); setShowCheckout(true) }} className="w-full bg-[#2c2925] py-4 text-[11px] font-semibold uppercase tracking-[0.18em] text-white">Continue to checkout</button><p className="mt-3 text-center text-[10px] text-[#99938b]">Shipping and taxes calculated at checkout</p></div>}
          </aside>
        </div>
      )}

      {showCheckout && (
        <div className="fixed inset-0 z-40 overflow-y-auto bg-[#fffdfa]">
          <div className="mx-auto min-h-screen max-w-5xl px-5 py-6 sm:px-8 lg:px-12">
            <div className="flex items-center justify-between border-b border-[#eee8df] pb-5"><button onClick={() => setShowCheckout(false)} className="flex items-center gap-2 text-[10px] uppercase tracking-[0.16em] text-[#766b5f]"><ChevronLeft size={14} /> Back to bag</button><span className="font-serif text-xl">GG</span><button onClick={() => setShowCheckout(false)} aria-label="Close"><X size={18} /></button></div>
            {orderPlaced ? (
              <div className="mx-auto flex max-w-lg flex-col items-center py-24 text-center"><div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#ece6dc]"><Check className="text-[#8f693f]" /></div><h1 className="mt-6 font-serif text-4xl">Thank you for your order</h1><p className="mt-4 text-sm leading-6 text-[#766b5f]">Your request has been received. A GLI Gems advisor will confirm payment and insured delivery details with you shortly.</p><button onClick={() => { setOrderPlaced(false); setShowCheckout(false); setCart([]) }} className="mt-8 bg-[#2c2925] px-6 py-4 text-[10px] uppercase tracking-[0.17em] text-white">Return to the vault</button></div>
            ) : (
              <div className="grid gap-10 py-10 lg:grid-cols-[1fr_360px]">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.2em] text-[#99938b]">Secure enquiry checkout</p>
                  <h1 className="mt-3 font-serif text-4xl">Complete your order</h1>
                  <p className="mt-3 text-sm leading-6 text-[#766b5f]">Payment gateway ready. A GLI Gems advisor will confirm payment and insured delivery details with you.</p>
                  <form onSubmit={async (e) => {
                    e.preventDefault()
                    const form = new FormData(e.currentTarget)
                    const payload = {
                      subtotal: cart.reduce((t, p) => t + Number(p.price || 0), 0),
                      total: cart.reduce((t, p) => t + Number(p.price || 0), 0),
                      shipping_address: Object.fromEntries(form.entries()),
                      order_notes: form.get('notes'),
                    }
                    try { await fetch('/api/orders', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }) } catch {}
                    setOrderPlaced(true)
                  }} className="mt-8 space-y-5">
                    <div className="grid gap-5 sm:grid-cols-2">
                      <label className="text-xs text-[#675d52]">Full name<input name="full_name" required className="mt-2 w-full border border-[#e5e2dd] bg-white px-3 py-3 outline-none focus:border-[#a87d4d]" /></label>
                      <label className="text-xs text-[#675d52]">Email address<input name="email" required type="email" className="mt-2 w-full border border-[#e5e2dd] bg-white px-3 py-3 outline-none focus:border-[#a87d4d]" /></label>
                    </div>
                    <label className="block text-xs text-[#675d52]">Phone number<input name="phone" required type="tel" className="mt-2 w-full border border-[#e5e2dd] bg-white px-3 py-3 outline-none focus:border-[#a87d4d]" /></label>
                    <label className="block text-xs text-[#675d52]">Shipping address<textarea name="line_1" required rows="3" className="mt-2 w-full resize-none border border-[#e5e2dd] bg-white px-3 py-3 outline-none focus:border-[#a87d4d]" /></label>
                    <div className="grid gap-5 sm:grid-cols-3">
                      <label className="text-xs text-[#675d52]">City<input name="city" required className="mt-2 w-full border border-[#e5e2dd] bg-white px-3 py-3 outline-none focus:border-[#a87d4d]" /></label>
                      <label className="text-xs text-[#675d52]">State<input name="state" required className="mt-2 w-full border border-[#e5e2dd] bg-white px-3 py-3 outline-none focus:border-[#a87d4d]" /></label>
                      <label className="text-xs text-[#675d52]">Pincode<input name="pincode" required inputMode="numeric" className="mt-2 w-full border border-[#e5e2dd] bg-white px-3 py-3 outline-none focus:border-[#a87d4d]" /></label>
                    </div>
                    <button className="w-full bg-[#2c2925] py-4 text-[11px] font-semibold uppercase tracking-[0.18em] text-white">Place order enquiry</button>
                  </form>
                </div>
                <div className="h-fit border border-[#eee8df] bg-white p-5">
                  <p className="text-[10px] uppercase tracking-[0.2em] text-[#99938b]">Order summary</p>
                  <div className="mt-5 space-y-4">{cart.map((product, index) => <div key={`${product.id}-summary-${index}`} className="flex justify-between gap-3 text-sm"><span className="leading-5">{product.name}</span><span className="shrink-0">{formatPrice(product.price)}</span></div>)}</div>
                  <div className="mt-5 flex justify-between border-t border-[#eee8df] pt-5 text-sm font-semibold"><span>Total</span><span>{formatPrice(cart.reduce((total, product) => total + Number(product.price || 0), 0))}</span></div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </main>
  )
}

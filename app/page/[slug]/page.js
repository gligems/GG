import { createSupabaseAdmin } from '@/lib/supabase/admin'
import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'
import { notFound } from 'next/navigation'

export const revalidate = 60

async function fetchPage(slug) {
  const admin = createSupabaseAdmin()
  if (!admin) return null
  const { data } = await admin.from('cms_pages').select('*').eq('slug', slug).eq('published', true).maybeSingle()
  return data
}

export async function generateMetadata({ params }) {
  const { slug } = await params
  const page = await fetchPage(slug)
  if (!page) return { title: 'GLI Gems' }
  return { title: `${page.seo_title || page.title} · GLI Gems`, description: page.seo_description || page.title }
}

export default async function CmsPage({ params }) {
  const { slug } = await params
  const page = await fetchPage(slug)
  if (!page) notFound()
  return (
    <main className="min-h-screen bg-[#fffdfa] text-[#2c2925]">
      <header className="border-b border-[#eee8df] bg-white">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between px-5 py-4 lg:px-10">
          <Link href="/" className="flex items-center gap-2 text-[10px] uppercase tracking-[0.16em] text-[#766b5f]"><ChevronLeft size={14} /> Storefront</Link>
          <Link href="/" className="flex flex-col items-center leading-none"><span className="font-serif text-[18px] tracking-[0.28em] text-[#3c3935]">GG</span><span className="mt-1 text-[7px] uppercase tracking-[0.34em] text-[#99938b]">GLI Gems</span></Link>
          <span className="w-16"></span>
        </div>
      </header>
      <article className="mx-auto max-w-3xl px-5 py-16 lg:px-8">
        <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#a87d4d]">Client care</p>
        <h1 className="mt-3 font-serif text-4xl leading-tight sm:text-5xl">{page.title}</h1>
        <div className="prose prose-lg mt-8 max-w-none whitespace-pre-line font-serif text-lg leading-8 text-[#40382f]">{page.content}</div>
        <div className="mt-16 border-t border-[#eee8df] pt-6"><Link href="/contact" className="text-[10px] uppercase tracking-[0.16em] text-[#a87d4d]">Questions? Talk to us →</Link></div>
      </article>
    </main>
  )
}

import { NextResponse } from 'next/server'
import { createSupabaseAdmin } from '@/lib/supabase/admin'
import fs from 'fs'
import path from 'path'

// Groups a list of filenames by product base name.
// e.g. "Hessonite - 4.55.jpg", "Hessonite - 4.55 (1).jpg" -> base "Hessonite - 4.55"
function groupByBase(files) {
  const groups = new Map()
  for (const f of files) {
    const ext = path.extname(f)
    const stem = path.basename(f, ext)
    // Strip trailing " (n)" or "(n)"
    const base = stem.replace(/\s*\(\d+\)\s*$/, '').trim()
    if (!groups.has(base)) groups.set(base, { base, files: [] })
    const isMain = stem === base // exact base filename = primary
    groups.get(base).files.push({ file: f, isMain })
  }
  // Ensure each group has a main; if not, mark the first file as main
  for (const g of groups.values()) {
    if (!g.files.some((x) => x.isMain)) g.files[0].isMain = true
    // Sort so main comes first
    g.files.sort((a, b) => (a.isMain === b.isMain ? a.file.localeCompare(b.file) : a.isMain ? -1 : 1))
  }
  return Array.from(groups.values())
}

// Turns "Hessonite - 4.55" into { name: "Hessonite - 4.55 Ct", slug, carat, product_type }
function deriveMeta(baseName) {
  const match = baseName.match(/^([A-Za-z ]+?)\s*[-–]\s*([0-9]+(?:\.[0-9]+)?)/)
  const productType = 'gemstone'
  if (match) {
    const gem = match[1].trim()
    const carat = parseFloat(match[2])
    const name = `${gem} · ${carat.toFixed(2)} Ct`
    const slug = `${gem.toLowerCase().replace(/\s+/g, '-')}-${String(carat).replace('.', '-')}-ct`
    // Simple pricing model — Hessonite ~ ₹9,500 / ct
    const perCarat = 9500
    const price = Math.round(carat * perCarat / 100) * 100
    return { name, slug, carat, price, product_type: productType, gem_family: gem }
  }
  return { name: baseName, slug: baseName.toLowerCase().replace(/[^a-z0-9]+/g, '-'), product_type: productType }
}

const GEM_ORIGIN_MAP = {
  Hessonite: 'Sri Lanka',
  Ruby: 'Mozambique',
  Emerald: 'Zambia',
  Sapphire: 'Sri Lanka',
  Amethyst: 'Brazil',
  Citrine: 'Brazil',
}
const GEM_INFO_MAP = {
  Hessonite: {
    color: 'Honey Brown',
    clarity: 'Eye Clean',
    treatment: 'Unheated',
    natural_synthetic: 'Natural',
    astrological_information: 'Hessonite (Gomed) governs Rahu; worn for clarity, focus and to reduce confusion. Recommended for those with strong Rahu influence in the horoscope.',
    birthstone: 'January',
  },
}

export async function POST(request) {
  const auth = request.headers.get('x-admin-token')
  if (auth !== process.env.SUPABASE_SECRET_KEY) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  const admin = createSupabaseAdmin()
  if (!admin) return NextResponse.json({ error: 'Supabase not configured' }, { status: 500 })

  const body = await request.json().catch(() => ({}))
  const sourceDir = body.sourceDir || '/app/tmp_assets/unpacked'
  const bucket = 'product-images'

  // 1) Ensure bucket exists (public)
  try {
    const { data: buckets } = await admin.storage.listBuckets()
    if (!buckets?.some((b) => b.name === bucket)) {
      await admin.storage.createBucket(bucket, {
        public: true,
        fileSizeLimit: 15 * 1024 * 1024,
        allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
      })
    }
  } catch (e) {
    return NextResponse.json({ step: 'ensure bucket', error: e?.message || String(e) }, { status: 500 })
  }

  // 2) Filter named files (starting with a letter, ignore purely numeric filenames)
  const allFiles = fs.readdirSync(sourceDir)
  const namedFiles = allFiles.filter((f) => /^[A-Za-z]/.test(f) && /\.(jpe?g|png|webp)$/i.test(f))
  if (namedFiles.length === 0) {
    return NextResponse.json({ error: 'No named product images found', dir: sourceDir })
  }

  // 3) Group by base filename
  const groups = groupByBase(namedFiles)

  // 4) For each group, upload images then insert product + media
  const results = []
  for (const g of groups) {
    const meta = deriveMeta(g.base)
    const originForGem = GEM_ORIGIN_MAP[meta.gem_family] || 'Assorted'
    const extraInfo = GEM_INFO_MAP[meta.gem_family] || {}
    const sku = `GG-${(meta.gem_family || 'GEM').substring(0, 3).toUpperCase()}-${g.base.replace(/[^A-Za-z0-9]/g, '').substring(0, 12)}`

    // Upload all files for this product
    const uploaded = []
    for (const item of g.files) {
      const filePath = path.join(sourceDir, item.file)
      const buffer = fs.readFileSync(filePath)
      const safe = item.file.replace(/[^a-zA-Z0-9._-]/g, '-')
      const storagePath = `${sku}/${Date.now()}-${safe}`
      const { error: upErr } = await admin.storage.from(bucket).upload(storagePath, buffer, {
        contentType: item.file.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg',
        upsert: true,
      })
      if (upErr) {
        results.push({ base: g.base, file: item.file, error: upErr.message })
        continue
      }
      const { data: pub } = admin.storage.from(bucket).getPublicUrl(storagePath)
      uploaded.push({ path: storagePath, url: pub.publicUrl, isMain: item.isMain, file: item.file })
    }
    if (uploaded.length === 0) {
      results.push({ base: g.base, error: 'no uploads' })
      continue
    }
    // Sort main first
    uploaded.sort((a, b) => (a.isMain === b.isMain ? 0 : a.isMain ? -1 : 1))

    // Insert / upsert product
    const productPayload = {
      sku,
      name: meta.name,
      slug: meta.slug,
      product_type: meta.product_type,
      price: meta.price || 0,
      carat: meta.carat || null,
      origin: originForGem,
      published: true,
      featured: true,
      best_seller: g.files.length >= 5,
      new_arrival: true,
      stock_quantity: 1,
      short_description: `${meta.gem_family || 'Gemstone'} of ${meta.carat || ''} carats — natural, unheated, individually inspected at GLI Gems.`.trim(),
      description: `A hand-selected ${meta.gem_family || 'gemstone'} weighing approximately ${meta.carat || ''} carats. Each stone at GLI Gems is inspected for colour saturation, clarity, cut and provenance. This piece is one-of-one and comes with a certificate on request.`,
      ...extraInfo,
    }
    const { data: prod, error: prodErr } = await admin
      .from('products')
      .upsert(productPayload, { onConflict: 'sku' })
      .select('id, sku, name')
      .single()
    if (prodErr) {
      results.push({ base: g.base, error: prodErr.message, payload: productPayload })
      continue
    }
    // Clear old media rows for this product to avoid duplicates
    await admin.from('product_media').delete().eq('product_id', prod.id)
    // Insert product_media rows
    const mediaRows = uploaded.map((u, index) => ({
      product_id: prod.id,
      storage_path: u.url,
      media_type: 'image',
      alt_text: `${meta.name} — angle ${index + 1}`,
      sort_order: index,
    }))
    const { error: mediaErr } = await admin.from('product_media').insert(mediaRows)
    if (mediaErr) results.push({ base: g.base, warning: `media insert failed: ${mediaErr.message}`, product: prod })
    else results.push({ base: g.base, product: prod, mediaCount: mediaRows.length })
  }

  return NextResponse.json({ imported: results.length, results })
}

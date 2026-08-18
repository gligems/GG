import { NextResponse } from 'next/server'
import { createSupabaseServer } from '@/lib/supabase/server'
import { createSupabaseAdmin } from '@/lib/supabase/admin'

async function checkAdmin(request) {
  const token = request.headers.get('x-admin-token')
  if (token && token === process.env.SUPABASE_SECRET_KEY) return true
  const supabase = await createSupabaseServer()
  const { data: { user } } = await supabase.auth.getUser()
  return user?.app_metadata?.role === 'admin'
}

const now = () => new Date().toISOString()

const SEED = [
  {
    slug: 'how-to-choose-a-sapphire-with-confidence',
    title: 'How to choose a sapphire with confidence',
    excerpt: 'Origin, treatment and the subtle signs of a stone worth keeping — a short field guide from the GLI sourcing desk.',
    cover_image: 'https://images.unsplash.com/photo-1600298881974-6be191ceeda1?auto=format&fit=crop&w=1600&q=80',
    author: 'GLI Sourcing Desk',
    tags: 'Guide',
    content: `A sapphire is only ever as good as its story. Two stones that weigh the same and cost the same can, on closer inspection, live entirely different lives on your finger. This is a short field guide to what actually matters when you choose one.\n\n## Origin still tells you the most\n\nCeylon (Sri Lanka) is our house favourite for a soft cornflower blue that reads as bright even in dim light. Kashmir sapphires — the mythic velvety blue — are almost entirely museum-territory now. Madagascar and Burma round out the top table; Australian stones tend to sit darker and greener.\n\nWhen a dealer refuses to disclose origin, that is the answer.\n\n## The colour question, honestly\n\nAsk for the stone to be photographed under three light sources: natural daylight, incandescent (a warm tungsten bulb) and shade. A great sapphire holds its life across all three. A merely good one goes flat in daylight and inky in tungsten.\n\n## Treatment is not a dirty word\n\nMost sapphires you will meet in the market are heat-treated to stabilise colour. This is a settled, accepted practice and not a reason to walk away. What you should walk away from is any stone whose treatment is not clearly stated: beryllium diffusion, glass filling, lattice diffusion and dyeing are all traps you can avoid.\n\nUnheated sapphires — especially with a laboratory report to confirm it — command a premium. That premium is real, and worth it if provenance matters to you.\n\n## Clarity: eye-clean is the target\n\nSome inclusions are a good sign — a soft silk of rutile can even improve colour. What you don't want are surface-reaching fractures, black opaque inclusions in the table (top facet), or anything that impacts the light-return.\n\n## A practical checklist\n\n1. Ask for the origin.\n2. Ask for the treatment.\n3. Ask for a lab certificate — GRS, GIA, SSEF, IGI all work.\n4. Photograph in three lights.\n5. Trust the stone in your hand before you trust anyone's opinion of it.\n\nA sapphire chosen this way outlives fashion, outlasts you, and quietly turns into an heirloom.`,
  },
  {
    slug: 'the-quiet-language-of-colour',
    title: 'The quiet language of colour',
    excerpt: 'Why the most memorable gemstones are rarely the loudest — and why a great emerald whispers.',
    cover_image: 'https://images.unsplash.com/photo-1611652022419-a9419f74343d?auto=format&fit=crop&w=1600&q=80',
    author: 'Ananya Nair',
    tags: 'Notes',
    content: `Walk through any high-end gemstone floor and you will see two kinds of stones. Loud ones — the neon greens, the electric blues — and quiet ones — the deep, slow, considered colours that hold your eye for longer than you meant them to. The loud stones sell. The quiet ones stay.\n\nAt GLI we have a small in-house rule when we source: if a stone doesn't reward a second glance, we don't buy it.\n\n## What "colour" actually is in gemmology\n\nColour is really three things at once — hue (blue, green, red), tone (light to dark) and saturation (how pure the colour is). A great emerald is a specific place in that three-dimensional space: a medium-dark, high-saturation, slightly-bluish green. Miss any one of those three coordinates and the stone slides from museum to ordinary.\n\n## The difference between vivid and shrill\n\nVivid is a lit-from-within quality. Shrill is a paint-shop quality. The first happens because the stone's internal structure genuinely returns light with intent. The second happens because someone has cooked it, dyed it, or oiled it beyond recognition.\n\nThe eye recognises this even when the mind cannot. If a friend describes a piece as "too much," they are usually right.\n\n## Why quiet stones age better\n\nA loud stone belongs to a decade. A quiet stone belongs to a life. Ten years after you buy a soft peach morganite it is still a soft peach morganite. Ten years after you buy a fluorescent-treated topaz it is a period costume.\n\nBuy for the fiftieth glance, not the first.`,
  },
  {
    slug: 'a-lifetime-of-keeping-it-luminous',
    title: 'A lifetime of keeping it luminous',
    excerpt: 'Simple rituals for protecting your favourite pieces — no ultrasonic machines needed.',
    cover_image: 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=1600&q=80',
    author: 'Client Care',
    tags: 'Care',
    content: `Most jewellery does not need much. What it needs is to be treated less as an accessory and more as a small ongoing relationship.\n\n## Do this weekly\n\n- Fill a bowl with lukewarm water and a drop of a mild dish soap.\n- Soak the piece for ten minutes.\n- Gently brush the underside of the setting with a soft toothbrush — that is where dust and skin oils collect and dull the stone.\n- Rinse under running water, ideally over a small strainer so nothing goes down the drain by accident.\n- Pat dry with a lint-free cloth.\n\nThis is enough for 95 per cent of your pieces, 95 per cent of the time.\n\n## What to avoid\n\n- Ultrasonic machines on emeralds, opals, pearls, tanzanite and any stone you know is fracture-filled or heavily treated. The vibrations open exactly the fractures they were sold to hide.\n- Chlorine of any kind (pools, hot tubs, some cleaning products) — it embrittles gold alloys.\n- Long-term storage in leather boxes without ventilation. Leather off-gases and can tarnish silver and lower-karat gold surprisingly fast.\n\n## Once a year\n\nBring the piece to a jeweller you trust for a prong-check. This is a five-minute conversation, not a service, and it is the single most effective way to make sure a stone you love doesn't leave you unannounced.`,
  },
  {
    slug: 'why-a-certificate-matters',
    title: 'Why a certificate matters',
    excerpt: 'A gemstone report is not paperwork. It is the difference between a purchase and an heirloom.',
    cover_image: 'https://images.unsplash.com/photo-1573408301185-9146fe634ad0?auto=format&fit=crop&w=1600&q=80',
    author: 'GLI Sourcing Desk',
    tags: 'Guide',
    content: `Every serious gemstone in our vault comes with a lab report. Not because we need it to sell — most customers would trust our word — but because we owe it to the stone.\n\n## What a good report actually says\n\nA proper laboratory report identifies the species, notes the treatment, records the colour and clarity grade, and — where meaningful — attributes the country of origin. GIA, GRS, SSEF, Gubelin, IGI: any of these carry weight. Reports from unnamed local "labs" do not.\n\n## Read the fine print\n\nMost of the important information is in the small type. "Indication of heating" and "no indication of heating" are the same three words in a different order, but they change the value of the stone by half.\n\n## Why we still under-write our own reports\n\nA laboratory can grade a stone. It cannot tell you that this particular sapphire has a rare Ceylon-provenance provenance photograph the sourcer took at the mine. It cannot tell you that the ruby was cut over four sittings by a specific master cutter in Bangkok. We keep those notes, too, and pass them to you.\n\nA GLI Gems piece therefore arrives with two things: the lab report and the story. You will need both, at different times of your life.`,
  },
]

export async function POST(request) {
  if (!(await checkAdmin(request))) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  const admin = createSupabaseAdmin()
  if (!admin) return NextResponse.json({ error: 'Supabase not configured' }, { status: 500 })
  const rows = SEED.map((p) => ({ ...p, published: true, published_at: now() }))
  const { data, error } = await admin.from('blog_posts').upsert(rows, { onConflict: 'slug' }).select('id, slug, title')
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  return NextResponse.json({ seeded: data.length, items: data })
}

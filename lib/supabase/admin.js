import 'server-only'
import { createClient } from '@supabase/supabase-js'

let cachedAdmin

export function createSupabaseAdmin() {
  if (cachedAdmin) return cachedAdmin
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const secret = process.env.SUPABASE_SECRET_KEY
  if (!url || !secret) return null
  cachedAdmin = createClient(url, secret, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
  return cachedAdmin
}

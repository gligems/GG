'use client'

import { useEffect, useState, Suspense } from 'react'
import { createSupabaseBrowser } from '@/lib/supabase/client'
import { Check, ChevronLeft } from 'lucide-react'

function ResetInner() {
  const [supabase] = useState(() => createSupabaseBrowser())
  const [ready, setReady] = useState(false)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const [busy, setBusy] = useState(false)
  const [session, setSession] = useState(null)

  useEffect(() => {
    if (!supabase) { setReady(true); return }
    // Supabase-JS auto-picks up the recovery token from the URL hash and starts a session
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true) })
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [supabase])

  async function submit(e) {
    e.preventDefault(); setError(''); setBusy(true)
    if (password.length < 8) { setBusy(false); return setError('Password must be at least 8 characters') }
    if (password !== confirm) { setBusy(false); return setError('Passwords do not match') }
    const { error } = await supabase.auth.updateUser({ password })
    setBusy(false)
    if (error) setError(error.message)
    else setDone(true)
  }

  if (!ready) return <main className="grid min-h-screen place-items-center bg-[#fffdfa] text-[#2c2925]">Loading…</main>

  return (
    <main className="grid min-h-screen place-items-center bg-[#fffdfa] px-5 text-[#2c2925]">
      <div className="w-full max-w-sm border border-[#eee8df] bg-white p-8">
        <a href="/" className="mb-6 inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.16em] text-[#766b5f] hover:text-[#2c2925]"><ChevronLeft size={13} /> Home</a>
        <p className="text-[10px] uppercase tracking-[0.24em] text-[#a87d4d]">GLI Gems</p>
        <h1 className="mt-2 font-serif text-3xl">Set a new password</h1>
        {done ? (
          <div className="mt-6 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#ece6dc]"><Check className="text-[#8f693f]" /></div>
            <p className="mt-4 text-sm text-[#5f574c]">Password updated. You are signed in.</p>
            <a href={session?.user?.app_metadata?.role === 'admin' ? '/admin' : '/account'} className="mt-6 inline-block bg-[#2c2925] px-5 py-3 text-[10px] uppercase tracking-[0.16em] text-white">Continue</a>
          </div>
        ) : !session ? (
          <div className="mt-6">
            <p className="text-sm leading-6 text-[#84796d]">This link has expired or is invalid. Please request a new password reset from the sign-in page.</p>
            <a href="/account" className="mt-6 inline-block border border-[#cfc5b8] px-5 py-3 text-[10px] uppercase tracking-[0.16em] hover:border-[#2c2925]">Back to sign in</a>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-6 space-y-4">
            <p className="text-xs text-[#84796d]">Signed in as <b>{session.user.email}</b>. Enter a new password below.</p>
            <label className="block text-xs">New password<input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1.5 w-full border border-[#e1dbd2] px-3 py-2.5 outline-none focus:border-[#a87d4d]" /></label>
            <label className="block text-xs">Confirm new password<input type="password" required minLength={8} value={confirm} onChange={(e) => setConfirm(e.target.value)} className="mt-1.5 w-full border border-[#e1dbd2] px-3 py-2.5 outline-none focus:border-[#a87d4d]" /></label>
            <button disabled={busy} className="w-full bg-[#2c2925] py-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-white disabled:opacity-60">{busy ? 'Saving…' : 'Save new password'}</button>
            {error && <p className="text-xs text-[#a34d43]">{error}</p>}
          </form>
        )}
      </div>
    </main>
  )
}

export default function ResetPasswordPage() {
  return <Suspense fallback={<main className="grid min-h-screen place-items-center bg-[#fffdfa] text-[#2c2925]">Loading…</main>}><ResetInner /></Suspense>
}

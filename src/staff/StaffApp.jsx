import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import Dashboard from './Dashboard.jsx'
import Settings from './Settings.jsx'

const onSettings = /^\/staff\/settings\/?$/.test(window.location.pathname)

function Shell({ children, onLogout }) {
  return (
    <div className="min-h-screen bg-slate-100">
      <header className="bg-blue-900 text-white">
        <nav className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-5">
          <a href="/" className="text-3xl font-extrabold">
            <span aria-hidden="true">🛡️ </span>HangUpHero <span className="font-semibold text-blue-100">Staff</span>
          </a>
          {onLogout && (
            <div className="flex flex-wrap items-center gap-5">
              {[
                ['/staff', 'Dashboard', !onSettings],
                ['/staff/settings', 'Settings', onSettings],
              ].map(([href, label, current]) => (
                <a
                  key={href}
                  href={href}
                  aria-current={current ? 'page' : undefined}
                  className={`text-xl font-semibold underline-offset-8 hover:underline ${current ? 'underline decoration-4' : ''}`}
                >
                  {label}
                </a>
              ))}
              <button
                type="button"
                onClick={onLogout}
                className="rounded-xl border-2 border-white px-5 py-3 text-xl font-bold hover:bg-white hover:text-blue-900"
              >
                Log out
              </button>
            </div>
          )}
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-5 py-10">{children}</main>
    </div>
  )
}

function Notice({ children }) {
  return (
    <p role="alert" className="rounded-xl border-2 border-red-700 bg-red-50 p-4 text-xl font-semibold text-red-800">
      {children}
    </p>
  )
}

function LoginForm() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    const { error: authError } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    setLoading(false)
    if (authError) {
      setError(
        authError.status === 400 || /invalid/i.test(authError.message)
          ? 'That email or password is not right. Please try again.'
          : 'We could not log you in right now. Please try again in a minute.',
      )
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mx-auto max-w-xl space-y-6 rounded-3xl bg-white p-6 shadow-md sm:p-8">
      <h1 className="text-4xl font-extrabold">Staff login</h1>
      <p className="text-xl text-slate-700">See the scam checks your members have run.</p>
      <div>
        <label htmlFor="email" className="block text-2xl font-bold">
          Email
        </label>
        <input
          id="email"
          type="email"
          autoComplete="username"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mt-2 w-full rounded-xl border-2 border-slate-800 p-4 text-xl"
        />
      </div>
      <div>
        <label htmlFor="password" className="block text-2xl font-bold">
          Password
        </label>
        <input
          id="password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="mt-2 w-full rounded-xl border-2 border-slate-800 p-4 text-xl"
        />
      </div>
      {error && <Notice>{error}</Notice>}
      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-2xl bg-slate-950 px-6 py-5 text-3xl font-extrabold text-white hover:bg-slate-800 disabled:cursor-wait disabled:opacity-70"
      >
        {loading ? 'Logging in…' : 'Log in'}
      </button>
      <p className="text-lg">
        <a href="/" className="font-semibold text-blue-900 underline underline-offset-4">
          Back to the member page
        </a>
      </p>
    </form>
  )
}

export default function StaffApp() {
  const [session, setSession] = useState(undefined) // undefined = still checking

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  if (!supabase) {
    return (
      <Shell>
        <Notice>Staff login is not set up yet: VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are missing.</Notice>
      </Shell>
    )
  }
  if (session === undefined) {
    return (
      <Shell>
        <p className="text-2xl">Loading…</p>
      </Shell>
    )
  }
  if (!session) {
    return (
      <Shell>
        <LoginForm />
      </Shell>
    )
  }
  return (
    <Shell onLogout={() => supabase.auth.signOut()}>
      {onSettings ? <Settings user={session.user} /> : <Dashboard user={session.user} />}
    </Shell>
  )
}

import { useState } from 'react'
import { telHref, useFraudPhone } from './lib/institution.js'

const CREDIT_UNION = import.meta.env.VITE_CREDIT_UNION_NAME || 'your credit union'

// Opens the phone's texting app with the message filled in; the member picks who to send it to.
// "sms:?&body=" works on both iPhone and Android.
const smsHref = (text) => `sms:?&body=${encodeURIComponent(text)}`

const SOURCES = [
  { value: 'text', label: 'Text message' },
  { value: 'email', label: 'Email' },
  { value: 'phone call', label: 'Phone call' },
  { value: 'social media', label: 'Social media' },
]

const RISK = {
  red: {
    label: 'HIGH RISK',
    sub: 'This looks like a scam',
    badge: 'bg-red-700 text-white',
    border: 'border-red-700',
    icon: '⛔',
  },
  yellow: {
    label: 'BE CAREFUL',
    sub: 'Some warning signs',
    badge: 'bg-yellow-300 text-black',
    border: 'border-yellow-500',
    icon: '⚠️',
  },
  green: {
    label: 'LOW RISK',
    sub: 'No clear warning signs',
    badge: 'bg-green-700 text-white',
    border: 'border-green-700',
    icon: '✅',
  },
}

function FraudLineButton({ phone }) {
  return (
    <a
      href={telHref(phone)}
      className="flex w-full items-center justify-center gap-3 rounded-2xl bg-blue-800 px-6 py-6 text-center text-2xl font-bold text-white shadow-lg hover:bg-blue-900 active:bg-blue-950 sm:text-3xl"
    >
      <span aria-hidden="true">📞</span>
      <span>
        Call your branch
        <span className="block whitespace-nowrap text-xl font-semibold sm:text-2xl">{phone}</span>
      </span>
    </a>
  )
}

function ResultCard({ result, phone }) {
  const risk = RISK[result.risk_level] || RISK.yellow
  return (
    <section
      aria-live="polite"
      aria-labelledby="result-headline"
      className={`rounded-3xl border-4 ${risk.border} bg-white p-6 shadow-xl sm:p-8`}
    >
      <div className="flex flex-wrap items-center gap-4">
        <span className={`inline-flex items-center gap-3 rounded-full px-6 py-3 text-2xl font-extrabold tracking-wide ${risk.badge}`}>
          <span aria-hidden="true">{risk.icon}</span>
          {risk.label}
        </span>
        <span className="text-xl font-semibold text-slate-800">{risk.sub}</span>
      </div>

      <p className="mt-6 text-lg font-semibold uppercase tracking-wide text-slate-700">
        Type: <span className="normal-case text-slate-950">{result.scam_type}</span>
      </p>

      <h2 id="result-headline" className="mt-2 text-3xl font-extrabold leading-tight sm:text-4xl">
        {result.headline}
      </h2>

      {result.red_flags.length > 0 && (
        <div className="mt-8">
          <h3 className="text-2xl font-bold">
            {result.risk_level === 'green' ? 'Things to double-check' : 'Red flags we found'}
          </h3>
          <ul className="mt-3 space-y-3">
            {result.red_flags.map((flag, i) => (
              <li key={i} className="flex gap-3 text-xl">
                {result.risk_level === 'green' ? (
                  <span aria-hidden="true" className="font-bold text-slate-900">•</span>
                ) : (
                  <span aria-hidden="true" className="font-bold text-red-700">✗</span>
                )}
                <span>{flag}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {result.what_to_do.length > 0 && (
        <div className="mt-8">
          <h3 className="text-2xl font-bold">What to do now</h3>
          <ol className="mt-3 space-y-3">
            {result.what_to_do.map((step, i) => (
              <li key={i} className="flex gap-4 text-xl">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-900 text-lg font-bold text-white">
                  {i + 1}
                </span>
                <span className="pt-0.5">{step}</span>
              </li>
            ))}
          </ol>
        </div>
      )}

      <div className="mt-10 space-y-4">
        <FraudLineButton phone={phone} />
        {result.family_summary && (
          <a
            href={smsHref(result.family_summary)}
            className="flex w-full items-center justify-center gap-3 rounded-2xl border-2 border-slate-900 bg-white px-6 py-5 text-center text-2xl font-bold text-slate-950 hover:bg-slate-50"
          >
            <span aria-hidden="true">💬</span>
            Send to a family member
          </a>
        )}
      </div>
    </section>
  )
}

export default function App() {
  const phone = useFraudPhone()
  const [message, setMessage] = useState('')
  const [source, setSource] = useState('')
  const [amount, setAmount] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setResult(null)
    if (!message.trim()) return setError('Please paste the message you received.')
    if (!source) return setError('Please choose where the message came from.')

    setLoading(true)
    try {
      const res = await fetch('/api/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, source, amount }),
        // The server tries the AI twice for up to 8 seconds each; this is a backstop.
        signal: AbortSignal.timeout(25000),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'We could not check this message right now. Please call your branch.')
      setResult(data)
    } catch (err) {
      setError(
        err.name === 'TimeoutError'
          ? 'This is taking too long. Please try again in a minute, or call your branch.'
          : err.message || 'We could not check this message right now. Please call your branch.',
      )
    } finally {
      setLoading(false)
    }
  }

  function reset() {
    setMessage('')
    setSource('')
    setAmount('')
    setResult(null)
    setError('')
  }

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="bg-blue-900 text-white">
        <nav className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-5">
          <a href="/" className="text-3xl font-extrabold">
            <span aria-hidden="true">🛡️ </span>HangUpHero
          </a>
          <div className="flex items-center gap-5">
            <a href="/for-credit-unions" className="text-xl font-semibold underline-offset-4 hover:underline">
              For credit unions
            </a>
            <a
              href={telHref(phone)}
              className="hidden rounded-xl border-2 border-white px-5 py-3 text-xl font-bold hover:bg-white hover:text-blue-900 sm:inline-block"
            >
              📞 Call your branch
            </a>
          </div>
        </nav>

        <div className="mx-auto max-w-5xl px-5 pb-16 pt-8 sm:pt-12">
          <h1 className="max-w-3xl text-5xl font-extrabold leading-tight sm:text-6xl">
            Is it a scam? Check before you act.
          </h1>
          <p className="mt-6 max-w-2xl text-2xl leading-relaxed text-blue-50">
            Got a strange text, email, or phone call? Paste it here. HangUpHero tells you how risky it looks, the
            warning signs, and what to do next.
          </p>
          <div className="mt-10 flex flex-col gap-4 sm:flex-row">
            <a
              href="#check"
              className="rounded-2xl bg-yellow-300 px-8 py-5 text-center text-2xl font-extrabold text-black shadow-lg hover:bg-yellow-200"
            >
              Check a message now
            </a>
            <a
              href={telHref(phone)}
              className="rounded-2xl border-2 border-white px-8 py-5 text-center text-2xl font-bold hover:bg-white hover:text-blue-900"
            >
              📞 Call your branch
            </a>
          </div>
          <p className="mt-6 text-xl text-blue-100">Free for {CREDIT_UNION} members. No sign-in needed.</p>
        </div>
      </header>

      <section aria-labelledby="how-heading" className="bg-white">
        <div className="mx-auto max-w-5xl px-5 py-14">
          <h2 id="how-heading" className="text-4xl font-extrabold">How it works</h2>
          <ol className="mt-8 grid gap-6 md:grid-cols-3">
            {[
              ['Paste or describe it', 'Copy the text or email, or type what the caller said.'],
              ['Get a risk rating', 'See a red, yellow, or green rating and the warning signs we found.'],
              ['Know what to do', 'Get simple next steps, and call your branch with one tap.'],
            ].map(([title, text], i) => (
              <li key={title} className="rounded-2xl border-2 border-slate-900 p-6">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-900 text-2xl font-bold text-white">
                  {i + 1}
                </span>
                <h3 className="mt-4 text-2xl font-bold">{title}</h3>
                <p className="mt-2 text-xl text-slate-800">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section aria-labelledby="signs-heading" className="bg-slate-900 text-white">
        <div className="mx-auto max-w-5xl px-5 py-14">
          <h2 id="signs-heading" className="text-4xl font-extrabold">Common warning signs</h2>
          <ul className="mt-8 grid gap-5 text-xl sm:grid-cols-2">
            {[
              'They say it is urgent, or your account will be closed.',
              'They ask for a password, PIN, or a code sent to your phone.',
              'They want gift cards, wire transfers, crypto, or Zelle.',
              'They tell you to move money to “keep it safe.”',
              'They ask you to keep it secret from family or the bank.',
              'A link or phone number does not match the real one.',
            ].map((sign) => (
              <li key={sign} className="flex gap-3 rounded-xl bg-slate-800 p-5">
                <span aria-hidden="true" className="font-bold text-yellow-300">⚠</span>
                <span>{sign}</span>
              </li>
            ))}
          </ul>
          <p className="mt-8 text-2xl font-semibold">
            If you feel rushed or scared, <span className="text-yellow-300">hang up</span>. Then call your branch.
          </p>
        </div>
      </section>

      <main id="check" className="mx-auto max-w-3xl scroll-mt-4 space-y-8 px-5 py-14">
        <h2 className="text-4xl font-extrabold">Check a message</h2>
        <div className="rounded-2xl border-2 border-slate-900 bg-white p-5 text-xl">
          <strong>Remember:</strong> {CREDIT_UNION} will <strong>never</strong> ask for your password, PIN, or a
          code we text you, and will never ask you to move money to “keep it safe.”
        </div>

        <form onSubmit={handleSubmit} className="space-y-8 rounded-3xl bg-white p-6 shadow-md sm:p-8" noValidate>
          <div>
            <label htmlFor="message" className="block text-2xl font-bold">
              1. Paste the message
            </label>
            <p id="message-help" className="mt-1 text-lg text-slate-700">
              Copy the text, email or post here. For a phone call, type what the caller said.
            </p>
            <textarea
              id="message"
              aria-describedby="message-help"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={7}
              maxLength={10000}
              className="mt-3 w-full rounded-xl border-2 border-slate-800 p-4 text-xl text-slate-950 placeholder:text-slate-500"
              placeholder="Example: Your account has been locked. Click here to verify…"
            />
          </div>

          <fieldset>
            <legend className="text-2xl font-bold">2. Where did it come from?</legend>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {SOURCES.map((s) => (
                <label
                  key={s.value}
                  className={`flex cursor-pointer items-center gap-4 rounded-xl border-2 px-5 py-4 text-xl font-semibold ${
                    source === s.value ? 'border-blue-800 bg-blue-50 ring-2 ring-blue-800' : 'border-slate-800'
                  }`}
                >
                  <input
                    type="radio"
                    name="source"
                    value={s.value}
                    checked={source === s.value}
                    onChange={(e) => setSource(e.target.value)}
                    className="h-7 w-7 accent-blue-800"
                  />
                  {s.label}
                </label>
              ))}
            </div>
          </fieldset>

          <div>
            <label htmlFor="amount" className="block text-2xl font-bold">
              3. How much money is involved? <span className="font-normal text-slate-700">(optional)</span>
            </label>
            <div className="mt-3 flex items-center rounded-xl border-2 border-slate-800 sm:max-w-xs">
              <span className="pl-4 text-2xl font-bold" aria-hidden="true">$</span>
              <input
                id="amount"
                type="text"
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full rounded-xl p-4 text-xl"
                placeholder="0.00"
              />
            </div>
          </div>

          {error && (
            <p role="alert" className="rounded-xl border-2 border-red-700 bg-red-50 p-4 text-xl font-semibold text-red-800">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-2xl bg-slate-950 px-6 py-5 text-3xl font-extrabold text-white hover:bg-slate-800 disabled:cursor-wait disabled:opacity-70"
          >
            {loading ? 'Checking…' : 'Check'}
          </button>
        </form>

        {result && (
          <>
            <ResultCard result={result} phone={phone} />
            <button
              type="button"
              onClick={reset}
              className="w-full rounded-2xl border-2 border-slate-900 bg-white px-6 py-4 text-2xl font-bold hover:bg-slate-50"
            >
              Check another message
            </button>
          </>
        )}

        {!result && (
          <div className="space-y-3">
            <p className="text-xl font-semibold">Worried right now? Talk to a real person at your branch:</p>
            <FraudLineButton phone={phone} />
          </div>
        )}
      </main>

      <footer className="mx-auto max-w-3xl space-y-4 px-5 pb-10 pt-4 text-lg text-slate-700">
        <p>
          HangUpHero gives guidance only. When in doubt, hang up and call your branch at the number on the back of
          your card.
        </p>
        <p className="flex flex-wrap gap-x-6 gap-y-2">
          <a
            href="/for-credit-unions"
            className="font-semibold text-blue-900 underline underline-offset-4 hover:text-blue-700"
          >
            For credit unions
          </a>
          <a href="/staff" className="font-semibold text-blue-900 underline underline-offset-4 hover:text-blue-700">
            Staff login
          </a>
        </p>
      </footer>
    </div>
  )
}

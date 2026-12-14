import { useState } from 'react'

const PLANS = [
  { name: 'Starter', price: '$249', per: '/month', members: 'Up to 10,000 members' },
  { name: 'Growth', price: '$599', per: '/month', members: '10,000 to 50,000 members', featured: true },
  { name: 'Enterprise', price: 'Custom', per: '', members: 'For larger credit unions and leagues' },
]

const linkBtn = 'rounded-2xl px-8 py-5 text-center text-2xl font-bold'

function PilotForm() {
  const [form, setForm] = useState({ name: '', credit_union: '', email: '', members: '', website: '' })
  const [status, setStatus] = useState({ state: 'idle' })
  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }))

  async function handleSubmit(e) {
    e.preventDefault()
    setStatus({ state: 'sending' })
    try {
      const res = await fetch('/api/lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
        signal: AbortSignal.timeout(15000),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'We could not send your request. Please try again.')
      setStatus({ state: 'sent' })
    } catch (err) {
      setStatus({
        state: 'error',
        message:
          err.name === 'TimeoutError' ? 'This is taking too long. Please try again in a minute.' : err.message,
      })
    }
  }

  if (status.state === 'sent') {
    return (
      <div role="status" className="rounded-3xl border-4 border-green-700 bg-white p-8 text-xl">
        <p className="text-3xl font-extrabold">Thanks, {form.name.split(' ')[0]}!</p>
        <p className="mt-3">
          We got your pilot request for {form.credit_union}. We will email you at <strong>{form.email}</strong> to set
          it up.
        </p>
      </div>
    )
  }

  const field = 'mt-2 w-full rounded-xl border-2 border-slate-800 p-4 text-xl'
  return (
    <form onSubmit={handleSubmit} className="space-y-6 rounded-3xl bg-white p-6 text-slate-950 shadow-md sm:p-8">
      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor="lead-name" className="block text-xl font-bold">Your name</label>
          <input id="lead-name" required autoComplete="name" value={form.name} onChange={set('name')} className={field} />
        </div>
        <div>
          <label htmlFor="lead-cu" className="block text-xl font-bold">Credit union</label>
          <input
            id="lead-cu"
            required
            autoComplete="organization"
            value={form.credit_union}
            onChange={set('credit_union')}
            className={field}
          />
        </div>
        <div>
          <label htmlFor="lead-email" className="block text-xl font-bold">Work email</label>
          <input
            id="lead-email"
            type="email"
            required
            autoComplete="email"
            value={form.email}
            onChange={set('email')}
            className={field}
          />
        </div>
        <div>
          <label htmlFor="lead-members" className="block text-xl font-bold">Number of members</label>
          <input
            id="lead-members"
            required
            inputMode="numeric"
            placeholder="25,000"
            value={form.members}
            onChange={set('members')}
            className={field}
          />
        </div>
      </div>
      {/* Hidden from people; catches simple spam bots. */}
      <div aria-hidden="true" className="absolute -left-[9999px]">
        <label htmlFor="lead-website">Website</label>
        <input id="lead-website" tabIndex={-1} autoComplete="off" value={form.website} onChange={set('website')} />
      </div>
      {status.state === 'error' && (
        <p role="alert" className="rounded-xl border-2 border-red-700 bg-red-50 p-4 text-xl font-semibold text-red-800">
          {status.message}
        </p>
      )}
      <button
        type="submit"
        disabled={status.state === 'sending'}
        className="w-full rounded-2xl bg-slate-950 px-6 py-5 text-3xl font-extrabold text-white hover:bg-slate-800 disabled:cursor-wait disabled:opacity-70"
      >
        {status.state === 'sending' ? 'Sending…' : 'Book a pilot'}
      </button>
    </form>
  )
}

export default function ForCreditUnions() {
  return (
    <div className="min-h-screen bg-slate-100">
      <header className="bg-blue-900 text-white">
        <nav className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-5 py-5">
          <a href="/" className="text-3xl font-extrabold">
            <span aria-hidden="true">🛡️ </span>HangUpHero
          </a>
          <div className="flex items-center gap-5">
            <a href="#pricing" className="text-xl font-semibold underline-offset-4 hover:underline">Pricing</a>
            <a
              href="/staff"
              className="rounded-xl border-2 border-white px-5 py-3 text-xl font-bold hover:bg-white hover:text-blue-900"
            >
              Staff login
            </a>
          </div>
        </nav>

        <div className="mx-auto max-w-5xl px-5 pb-16 pt-8 sm:pt-12">
          <p className="text-xl font-bold uppercase tracking-wide text-yellow-300">For credit unions</p>
          <h1 className="mt-3 max-w-4xl text-5xl font-extrabold leading-tight sm:text-6xl">
            Stop scams before your members send the money.
          </h1>
          <p className="mt-6 max-w-2xl text-2xl leading-relaxed text-blue-50">
            HangUpHero gives members a plain-language scam check they can run on their own, and shows your fraud
            team which scams are hitting your members right now.
          </p>
          <div className="mt-10 flex flex-col gap-4 sm:flex-row">
            <a href="/" className={`${linkBtn} bg-yellow-300 font-extrabold text-black shadow-lg hover:bg-yellow-200`}>
              Try the checker
            </a>
            <a href="#pilot" className={`${linkBtn} border-2 border-white hover:bg-white hover:text-blue-900`}>
              Book a pilot
            </a>
            <a href="/staff" className={`${linkBtn} border-2 border-white hover:bg-white hover:text-blue-900`}>
              Staff login
            </a>
          </div>
        </div>
      </header>

      <section aria-labelledby="ba-heading" className="bg-white">
        <div className="mx-auto max-w-5xl px-5 py-14">
          <h2 id="ba-heading" className="text-4xl font-extrabold">Before and after HangUpHero</h2>
          <div className="mt-8 grid gap-6 md:grid-cols-2">
            <div className="rounded-2xl border-2 border-slate-900 p-6">
              <p className="text-2xl font-extrabold text-red-700">Before</p>
              <p className="mt-3 text-xl leading-relaxed text-slate-800">
                A member gets a text saying their account is locked. They tap the link, enter their login, and read
                a code to the “fraud department.” Your team finds out after the money is gone.
              </p>
            </div>
            <div className="rounded-2xl border-2 border-slate-900 p-6">
              <p className="text-2xl font-extrabold text-green-700">After</p>
              <p className="mt-3 text-xl leading-relaxed text-slate-800">
                The member pastes the text into HangUpHero and sees <strong>HIGH RISK</strong>, the warning signs,
                and a button to call your branch. Your team sees the scam on its dashboard the same day.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="what-heading" className="bg-slate-900 text-white">
        <div className="mx-auto max-w-5xl px-5 py-14">
          <h2 id="what-heading" className="text-4xl font-extrabold">What you get</h2>
          <ul className="mt-8 grid gap-5 text-xl md:grid-cols-3">
            <li className="rounded-xl bg-slate-800 p-6">
              <p className="text-2xl font-bold">A checker for members</p>
              <p className="mt-2 text-slate-200">Large text, plain words, and your fraud line one tap away.</p>
            </li>
            <li className="rounded-xl bg-slate-800 p-6">
              <p className="text-2xl font-bold">A staff dashboard</p>
              <p className="mt-2 text-slate-200">Weekly checks, red alerts, dollars at risk, and top scam types.</p>
            </li>
            <li className="rounded-xl bg-slate-800 p-6">
              <p className="text-2xl font-bold">Privacy built in</p>
              <p className="mt-2 text-slate-200">
                Phone numbers, emails, links, and long numbers are removed. The original message is never stored.
              </p>
            </li>
          </ul>
        </div>
      </section>

      <section id="pricing" aria-labelledby="pricing-heading" className="scroll-mt-4">
        <div className="mx-auto max-w-5xl px-5 py-14">
          <h2 id="pricing-heading" className="text-4xl font-extrabold">Pricing</h2>
          <p className="mt-2 text-xl text-slate-700">Every plan includes the member checker and the staff dashboard.</p>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {PLANS.map((plan) => (
              <div
                key={plan.name}
                className={`flex flex-col rounded-3xl bg-white p-6 shadow-md ${
                  plan.featured ? 'border-4 border-blue-800' : 'border-2 border-slate-300'
                }`}
              >
                <h3 className="text-3xl font-extrabold">{plan.name}</h3>
                <p className="mt-4">
                  <span className="text-5xl font-extrabold">{plan.price}</span>
                  <span className="text-2xl font-semibold text-slate-700">{plan.per}</span>
                </p>
                <p className="mt-3 flex-1 text-xl text-slate-800">{plan.members}</p>
                <a
                  href="#pilot"
                  className={`mt-6 rounded-2xl px-6 py-4 text-center text-2xl font-bold ${
                    plan.featured
                      ? 'bg-blue-800 text-white hover:bg-blue-900'
                      : 'border-2 border-slate-900 hover:bg-slate-50'
                  }`}
                >
                  {plan.price === 'Custom' ? 'Talk to us' : 'Book a pilot'}
                </a>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="pilot" aria-labelledby="pilot-heading" className="scroll-mt-4 bg-blue-900 text-white">
        <div className="mx-auto max-w-3xl px-5 py-14">
          <h2 id="pilot-heading" className="text-4xl font-extrabold">Book a pilot</h2>
          <p className="mb-8 mt-2 text-xl text-blue-50">Tell us about your credit union and we will be in touch.</p>
          <PilotForm />
        </div>
      </section>

      <footer className="mx-auto flex max-w-5xl flex-wrap gap-x-6 gap-y-2 px-5 py-10 text-lg">
        <a href="/" className="font-semibold text-blue-900 underline underline-offset-4 hover:text-blue-700">
          Try the checker
        </a>
        <a href="/staff" className="font-semibold text-blue-900 underline underline-offset-4 hover:text-blue-700">
          Staff login
        </a>
      </footer>
    </div>
  )
}

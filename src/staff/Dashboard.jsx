import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase.js'

const DAY_MS = 24 * 60 * 60 * 1000
const NOT_A_SCAM = 'Probably not a scam'
const TOP_N = 8
const PAGE = 1000 // Supabase returns at most 1000 rows per request by default

const money = (n) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
const when = (iso) =>
  new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })

// Reads every matching row, one page at a time.
async function fetchAll(build) {
  const rows = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await build().range(from, from + PAGE - 1)
    if (error) throw error
    rows.push(...data)
    if (data.length < PAGE) return rows
  }
}

async function loadDashboard(userId) {
  const { data: staff, error: staffError } = await supabase
    .from('staff')
    .select('institution_id')
    .eq('user_id', userId)
    .maybeSingle()
  if (staffError) throw staffError
  if (!staff?.institution_id) return { notStaff: true }
  const inst = staff.institution_id

  const now = Date.now()
  const since7 = new Date(now - 7 * DAY_MS).toISOString()
  const since30 = new Date(now - 30 * DAY_MS).toISOString()

  const [institution, last30, recentRed] = await Promise.all([
    supabase.from('institutions').select('name').eq('id', inst).single(),
    fetchAll(() =>
      supabase
        .from('checks')
        .select('created_at, risk_level, scam_type, amount_requested')
        .eq('institution_id', inst)
        .gte('created_at', since30)
        .order('created_at', { ascending: false }),
    ),
    supabase
      .from('checks')
      .select('id, created_at, channel, scam_type, headline, amount_requested')
      .eq('institution_id', inst)
      .eq('risk_level', 'red')
      .order('created_at', { ascending: false })
      .limit(20),
  ])
  if (institution.error) throw institution.error
  if (recentRed.error) throw recentRed.error

  const week = last30.filter((c) => c.created_at >= since7)
  const counts = new Map()
  for (const c of last30) {
    const type = (c.scam_type || '').trim()
    if (!type || type === NOT_A_SCAM) continue
    counts.set(type, (counts.get(type) || 0) + 1)
  }
  const scamTotal = [...counts.values()].reduce((a, b) => a + b, 0)
  const topTypes = [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, TOP_N)
    .map(([type, count]) => ({ type, count }))

  return {
    institutionName: institution.data.name,
    weekChecks: week.length,
    weekRed: week.filter((c) => c.risk_level === 'red').length,
    weekDollars: week.reduce((sum, c) => sum + (Number(c.amount_requested) || 0), 0),
    topTypes,
    scamTotal,
    recentRed: recentRed.data,
  }
}

function StatTile({ label, value, note, tone = 'default' }) {
  return (
    <div className="rounded-3xl bg-white p-6 shadow-md">
      <p className="text-xl font-semibold text-slate-700">{label}</p>
      <p className={`mt-2 text-5xl font-extrabold ${tone === 'red' ? 'text-red-700' : 'text-slate-950'}`}>{value}</p>
      {note && <p className="mt-2 text-lg text-slate-600">{note}</p>}
    </div>
  )
}

function ScamTypeChart({ data, total }) {
  const [active, setActive] = useState(null)
  if (!data.length) return <p className="text-xl text-slate-700">No scam checks in the last 30 days.</p>
  const max = Math.max(...data.map((d) => d.count))
  return (
    <ul className="space-y-3" aria-label="Checks by scam type, last 30 days">
      {data.map((d, i) => {
        const pct = Math.round((d.count / total) * 100)
        return (
          <li key={d.type} className="grid grid-cols-[minmax(8rem,14rem)_1fr] items-center gap-4">
            <span className="text-lg font-semibold leading-tight">{d.type}</span>
            <div
              className="relative flex items-center gap-3 py-1"
              tabIndex={0}
              onMouseEnter={() => setActive(i)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
              aria-label={`${d.type}: ${d.count} checks, ${pct}% of scam checks`}
            >
              <div
                className={`h-6 rounded-r ${active === i ? 'bg-blue-950' : 'bg-blue-800'}`}
                style={{ width: `calc(${(d.count / max) * 100}% - 3rem)`, minWidth: '4px' }}
              />
              <span className="text-lg font-bold tabular-nums">{d.count}</span>
              {active === i && (
                <span
                  role="tooltip"
                  className="absolute -top-11 left-0 z-10 whitespace-nowrap rounded-lg bg-slate-950 px-3 py-2 text-base text-white shadow-lg"
                >
                  {d.count} checks · {pct}% of scam checks
                </span>
              )}
            </div>
          </li>
        )
      })}
    </ul>
  )
}

export default function Dashboard({ user }) {
  const [state, setState] = useState({ loading: true })

  useEffect(() => {
    let cancelled = false
    loadDashboard(user.id)
      .then((data) => !cancelled && setState({ data }))
      .catch((err) => {
        console.error(err)
        if (!cancelled) setState({ error: 'We could not load the dashboard. Please refresh the page.' })
      })
    return () => {
      cancelled = true
    }
  }, [user.id])

  if (state.loading) return <p className="text-2xl">Loading your dashboard…</p>
  if (state.error)
    return (
      <p role="alert" className="rounded-xl border-2 border-red-700 bg-red-50 p-4 text-xl font-semibold text-red-800">
        {state.error}
      </p>
    )
  const d = state.data
  if (d.notStaff)
    return (
      <p className="rounded-xl border-2 border-slate-900 bg-white p-5 text-xl">
        This account ({user.email}) is not linked to a credit union yet. Please ask your administrator to set it up.
      </p>
    )

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-4xl font-extrabold sm:text-5xl">{d.institutionName}</h1>
        <p className="mt-2 text-xl text-slate-700">Signed in as {user.email}</p>
      </div>

      <section aria-label="This week" className="grid gap-6 md:grid-cols-3">
        <StatTile label="Checks this week" value={d.weekChecks.toLocaleString()} note="Last 7 days" />
        <StatTile label="Red checks this week" value={d.weekRed.toLocaleString()} note="Very likely scams" tone="red" />
        <StatTile label="Dollars requested this week" value={money(d.weekDollars)} note="Amounts members entered" />
      </section>

      <section aria-labelledby="types-heading" className="rounded-3xl bg-white p-6 shadow-md sm:p-8">
        <h2 id="types-heading" className="text-3xl font-extrabold">
          Top scam types
        </h2>
        <p className="mb-6 mt-1 text-lg text-slate-700">
          Last 30 days · {d.scamTotal.toLocaleString()} scam checks (not counting “{NOT_A_SCAM}”)
        </p>
        <ScamTypeChart data={d.topTypes} total={d.scamTotal} />
      </section>

      <section aria-labelledby="red-heading" className="rounded-3xl bg-white p-6 shadow-md sm:p-8">
        <h2 id="red-heading" className="text-3xl font-extrabold">
          Most recent red checks
        </h2>
        <p className="mb-6 mt-1 text-lg text-slate-700">The 20 latest checks rated very likely a scam.</p>
        {d.recentRed.length === 0 ? (
          <p className="text-xl text-slate-700">No red checks yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[44rem] border-collapse text-left text-lg">
              <thead>
                <tr className="border-b-2 border-slate-900">
                  <th scope="col" className="py-3 pr-4 font-bold">When</th>
                  <th scope="col" className="py-3 pr-4 font-bold">Channel</th>
                  <th scope="col" className="py-3 pr-4 font-bold">Scam type</th>
                  <th scope="col" className="py-3 pr-4 font-bold">Headline</th>
                  <th scope="col" className="py-3 text-right font-bold">Amount</th>
                </tr>
              </thead>
              <tbody>
                {d.recentRed.map((c) => (
                  <tr key={c.id} className="border-b border-slate-200 align-top">
                    <td className="whitespace-nowrap py-3 pr-4">{when(c.created_at)}</td>
                    <td className="whitespace-nowrap py-3 pr-4 capitalize">{c.channel || '—'}</td>
                    <td className="py-3 pr-4 font-semibold">{c.scam_type || '—'}</td>
                    <td className="py-3 pr-4">{c.headline || '—'}</td>
                    <td className="whitespace-nowrap py-3 text-right tabular-nums">
                      {c.amount_requested == null ? '—' : money(Number(c.amount_requested))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}

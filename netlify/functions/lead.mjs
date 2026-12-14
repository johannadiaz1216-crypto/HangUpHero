import { supabaseFetch } from '../lib/supabase-rest.mjs'

// Saves a "Book a pilot" request from /for-credit-unions to the leads table.

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  })

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export default async (req) => {
  const t0 = performance.now()
  const log = (outcome, extra = {}) =>
    console.log(JSON.stringify({ fn: 'lead', outcome, ms: Math.round(performance.now() - t0), ...extra }))

  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)

  let body
  try {
    body = await req.json()
  } catch {
    return json({ error: 'Invalid request.' }, 400)
  }

  // Hidden "website" field: people never fill it in, simple bots usually do. Pretend it worked.
  if (typeof body?.website === 'string' && body.website.trim()) {
    log('honeypot')
    return json({ ok: true })
  }

  const clean = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '')
  const name = clean(body?.name, 200)
  const creditUnion = clean(body?.credit_union, 200)
  const email = clean(body?.email, 320)
  const members = Number(String(body?.members ?? '').replace(/[,\s]/g, ''))

  if (!name) return json({ error: 'Please enter your name.' }, 400)
  if (!creditUnion) return json({ error: 'Please enter your credit union.' }, 400)
  if (!EMAIL.test(email)) return json({ error: 'Please enter a valid email address.' }, 400)
  if (!Number.isInteger(members) || members < 1 || members > 100_000_000)
    return json({ error: 'Please enter the number of members as a whole number, like 25000.' }, 400)

  try {
    await supabaseFetch('leads', {
      method: 'POST',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify({ name, credit_union: creditUnion, email, members }),
    })
    log('ok')
    return json({ ok: true })
  } catch (err) {
    log('save_failed', { error: String(err?.message || err) })
    return json({ error: 'We could not send your request right now. Please try again in a few minutes.' }, 502)
  }
}

export const config = { path: '/api/lead' }

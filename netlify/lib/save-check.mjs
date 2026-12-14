// Saves a scrubbed record of a check to Supabase through its REST API (service role, server only).
// Never throws: a failed save is logged and the member's result is unaffected.

import { supabaseFetch } from './supabase-rest.mjs'

const INSTITUTION_SLUG = 'sunshine'

let cachedInstitutionId

async function getInstitutionId() {
  if (cachedInstitutionId) return cachedInstitutionId
  const res = await supabaseFetch(`institutions?slug=eq.${INSTITUTION_SLUG}&select=id&limit=1`)
  const rows = await res.json()
  if (!rows[0]?.id) throw new Error(`Institution '${INSTITUTION_SLUG}' not found`)
  cachedInstitutionId = rows[0].id
  return cachedInstitutionId
}

/** row: { channel, risk_level, scam_type, headline, red_flags, amount_requested, cleaned_text } */
export async function saveCheck(row) {
  const t0 = performance.now()
  try {
    const institution_id = await getInstitutionId()
    await supabaseFetch('checks', {
      method: 'POST',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify({ institution_id, ...row }),
    })
    console.log(JSON.stringify({ fn: 'check', step: 'save', outcome: 'ok', ms: Math.round(performance.now() - t0) }))
  } catch (err) {
    console.error(
      JSON.stringify({
        fn: 'check',
        step: 'save',
        outcome: 'failed',
        ms: Math.round(performance.now() - t0),
        error: String(err?.message || err),
      }),
    )
  }
}

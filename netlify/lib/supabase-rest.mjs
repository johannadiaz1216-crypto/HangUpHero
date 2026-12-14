// Minimal Supabase REST client for Netlify Functions, using the service role key (server only).
// Every request has a timeout so a slow database can never hang a function.

export async function supabaseFetch(pathAndQuery, init = {}, timeoutMs = 3000) {
  const base = process.env.SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!base || !key) throw new Error('SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is not set')
  const res = await fetch(`${base.replace(/\/$/, '')}/rest/v1/${pathAndQuery}`, {
    ...init,
    signal: AbortSignal.timeout(timeoutMs),
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      ...init.headers,
    },
  })
  if (!res.ok) throw new Error(`Supabase ${res.status}: ${(await res.text()).slice(0, 300)}`)
  return res
}

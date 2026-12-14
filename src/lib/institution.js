import { useEffect, useState } from 'react'

// The credit union this site serves. The check function saves results under the same slug.
export const INSTITUTION_SLUG = 'sunshine'

const FALLBACK_PHONE = import.meta.env.VITE_FRAUD_LINE_NUMBER || '1-800-555-0100'

export const telHref = (phone) => `tel:${String(phone).replace(/[^\d+]/g, '')}`

// Loads the phone number staff saved in Settings. Uses Supabase's REST API with the public
// anon key (institutions are publicly readable), so members never download the Supabase client.
// Shows the build-time fallback number until it loads, or if it can't be loaded.
export function useFraudPhone() {
  const [phone, setPhone] = useState(FALLBACK_PHONE)

  useEffect(() => {
    const url = import.meta.env.VITE_SUPABASE_URL
    const key = import.meta.env.VITE_SUPABASE_ANON_KEY
    if (!url || !key) return
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 5000)
    fetch(`${url.replace(/\/$/, '')}/rest/v1/institutions?slug=eq.${INSTITUTION_SLUG}&select=fraud_phone&limit=1`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : []))
      .then((rows) => {
        const saved = rows?.[0]?.fraud_phone?.trim()
        if (saved) setPhone(saved)
      })
      .catch(() => {}) // keep the fallback number
      .finally(() => clearTimeout(timer))
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [])

  return phone
}

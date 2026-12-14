import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { getMyInstitutionId } from './myInstitution.js'

const HEX = /^#[0-9a-fA-F]{6}$/

function validate({ name, brand_color, fraud_phone }) {
  if (!name.trim()) return 'Please enter your credit union’s name.'
  if (!HEX.test(brand_color)) return 'Please enter the brand color as a hex code, like #1F3A8A.'
  if ((fraud_phone.match(/\d/g) || []).length < 7) return 'Please enter a full phone number, like 1-800-555-0100.'
  return null
}

export default function Settings({ user }) {
  const [state, setState] = useState({ loading: true })
  const [form, setForm] = useState(null)
  const [save, setSave] = useState({ state: 'idle' })

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const id = await getMyInstitutionId(user.id)
      if (!id) return { notStaff: true }
      const { data, error } = await supabase
        .from('institutions')
        .select('id, name, brand_color, fraud_phone')
        .eq('id', id)
        .single()
      if (error) throw error
      return { institution: data }
    })()
      .then((result) => {
        if (cancelled) return
        setState(result)
        if (result.institution) {
          const { name, brand_color, fraud_phone } = result.institution
          setForm({ name: name || '', brand_color: brand_color || '#1F3A8A', fraud_phone: fraud_phone || '' })
        }
      })
      .catch((err) => {
        console.error(err)
        if (!cancelled) setState({ error: 'We could not load your settings. Please refresh the page.' })
      })
    return () => {
      cancelled = true
    }
  }, [user.id])

  const set = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }))
    setSave({ state: 'idle' })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const problem = validate(form)
    if (problem) return setSave({ state: 'error', message: problem })
    setSave({ state: 'saving' })
    const values = {
      name: form.name.trim(),
      brand_color: form.brand_color.toUpperCase(),
      fraud_phone: form.fraud_phone.trim(),
    }
    // .select() returns the updated row; an empty result means the database refused the change.
    const { data, error } = await supabase.from('institutions').update(values).eq('id', state.institution.id).select('id')
    if (error || !data?.length) {
      console.error(error)
      return setSave({ state: 'error', message: 'We could not save your changes. Please try again.' })
    }
    setForm(values)
    setSave({ state: 'saved' })
  }

  if (state.loading) return <p className="text-2xl">Loading settings…</p>
  if (state.error)
    return (
      <p role="alert" className="rounded-xl border-2 border-red-700 bg-red-50 p-4 text-xl font-semibold text-red-800">
        {state.error}
      </p>
    )
  if (state.notStaff)
    return (
      <p className="rounded-xl border-2 border-slate-900 bg-white p-5 text-xl">
        This account ({user.email}) is not linked to a credit union yet. Please ask your administrator to set it up.
      </p>
    )

  const field = 'mt-2 w-full rounded-xl border-2 border-slate-800 p-4 text-xl'
  return (
    <form onSubmit={handleSubmit} className="max-w-2xl space-y-8 rounded-3xl bg-white p-6 shadow-md sm:p-8" noValidate>
      <div>
        <h1 className="text-4xl font-extrabold">Settings</h1>
        <p className="mt-2 text-xl text-slate-700">Your credit union’s details in HangUpHero.</p>
      </div>

      <div>
        <label htmlFor="inst-name" className="block text-2xl font-bold">Credit union name</label>
        <input id="inst-name" value={form.name} onChange={set('name')} className={field} />
      </div>

      <div>
        <label htmlFor="inst-color" className="block text-2xl font-bold">Brand color</label>
        <div className="mt-2 flex items-center gap-4">
          <input
            type="color"
            aria-label="Pick brand color"
            value={HEX.test(form.brand_color) ? form.brand_color : '#1F3A8A'}
            onChange={set('brand_color')}
            className="h-16 w-20 cursor-pointer rounded-xl border-2 border-slate-800 bg-white p-1"
          />
          <input
            id="inst-color"
            value={form.brand_color}
            onChange={set('brand_color')}
            placeholder="#1F3A8A"
            className="w-48 rounded-xl border-2 border-slate-800 p-4 font-mono text-xl uppercase"
          />
        </div>
      </div>

      <div>
        <label htmlFor="inst-phone" className="block text-2xl font-bold">Fraud phone number</label>
        <p id="inst-phone-help" className="mt-1 text-lg text-slate-700">
          Members call this number from every “Call your branch” button.
        </p>
        <input
          id="inst-phone"
          type="tel"
          aria-describedby="inst-phone-help"
          value={form.fraud_phone}
          onChange={set('fraud_phone')}
          placeholder="1-800-555-0100"
          className={field}
        />
      </div>

      {save.state === 'error' && (
        <p role="alert" className="rounded-xl border-2 border-red-700 bg-red-50 p-4 text-xl font-semibold text-red-800">
          {save.message}
        </p>
      )}
      {save.state === 'saved' && (
        <p role="status" className="rounded-xl border-2 border-green-700 bg-green-50 p-4 text-xl font-semibold text-green-800">
          Saved. The member page’s call buttons now use this phone number.
        </p>
      )}

      <button
        type="submit"
        disabled={save.state === 'saving'}
        className="w-full rounded-2xl bg-slate-950 px-6 py-5 text-3xl font-extrabold text-white hover:bg-slate-800 disabled:cursor-wait disabled:opacity-70"
      >
        {save.state === 'saving' ? 'Saving…' : 'Save changes'}
      </button>
    </form>
  )
}

import { supabase } from '../lib/supabase.js'

// Returns the institution id the logged-in staff user belongs to, or null if they have none.
export async function getMyInstitutionId(userId) {
  const { data, error } = await supabase.from('staff').select('institution_id').eq('user_id', userId).maybeSingle()
  if (error) throw error
  return data?.institution_id ?? null
}

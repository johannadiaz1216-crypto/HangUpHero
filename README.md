# HangUpHero

Credit union members paste a suspicious text, email, call or post and get a red/yellow/green risk check.

- Frontend: React + Vite + Tailwind (`src/`)
- API: Netlify Function `netlify/functions/check.mjs` → served at `/api/check`, calls Gemini (`gemini-3.5-flash-lite`, minimal thinking, 8-second timeout)
- System prompt: `prompts/analyze.md`
- Each check is saved to Supabase `checks` for the `sunshine` institution with phone numbers, emails, links and 6+ digit numbers removed (`netlify/lib/scrub.mjs`). The original message is never stored, and the save runs after the member gets their result.
- Sales page at `/for-credit-unions` with pricing and a "Book a pilot" form; requests are saved to Supabase `leads` by `netlify/functions/lead.mjs` (`/api/lead`, service role key).
- The member page's "Call your branch" buttons use the `fraud_phone` saved for the `sunshine` institution (falls back to `VITE_FRAUD_LINE_NUMBER` if Supabase can't be reached). Results include a "Send to a family member" text-message button using `family_summary`.
- Staff Settings at `/staff/settings`: edit the institution's name, brand color and fraud phone number.
- Staff dashboard at `/staff`: email/password login (Supabase Auth); row-level security limits each staff user to their own institution's checks.

## Environment variables (set in Netlify)

| Name | Purpose |
|---|---|
| `GEMINI_API_KEY` | Required. Server-side only. |
| `GEMINI_MODEL` | Optional model override. Leave unset unless the model accepts thinking level `minimal`. |
| `VITE_FRAUD_LINE_NUMBER` | Backup number for the "Call your branch" buttons, used until (or if) the number saved in Staff Settings can't be loaded. |
| `VITE_CREDIT_UNION_NAME` | Name shown in the safety reminder. |
| `SUPABASE_URL` | Server-side: where the check function saves results. |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-side only. Never expose this in the page. |
| `VITE_SUPABASE_URL` | Public: staff login and dashboard. |
| `VITE_SUPABASE_ANON_KEY` | Public: staff login and dashboard. |

## Local development

```bash
npm install
npx netlify dev
```

# HangUpHero

Credit union members paste a suspicious text, email, call or post and get a red/yellow/green risk check.

- Frontend: React + Vite + Tailwind (`src/`)
- API: Netlify Function `netlify/functions/check.mjs` → served at `/api/check`, calls Gemini (`gemini-3.5-flash-lite`, minimal thinking, 8-second timeout)
- System prompt: `prompts/analyze.md`
- Each check is saved to Supabase `checks` for the `sunshine` institution with phone numbers, emails, links and 6+ digit numbers removed (`netlify/lib/scrub.mjs`). The original message is never stored, and the save runs after the member gets their result.
- Staff dashboard at `/staff`: email/password login (Supabase Auth); row-level security limits each staff user to their own institution's checks.

## Environment variables (set in Netlify)

| Name | Purpose |
|---|---|
| `GEMINI_API_KEY` | Required. Server-side only. |
| `GEMINI_MODEL` | Optional model override. Leave unset unless the model accepts thinking level `minimal`. |
| `VITE_FRAUD_LINE_NUMBER` | Phone number for the "Call your branch" button. |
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

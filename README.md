# HangUpHero

Credit union members paste a suspicious text, email, call or post and get a red/yellow/green risk check.

- Frontend: React + Vite + Tailwind (`src/`)
- API: Netlify Function `netlify/functions/check.mjs` → served at `/api/check`, calls Gemini (`gemini-3.5-flash-lite`, minimal thinking, 8-second timeout)
- System prompt: `prompts/analyze.md`

## Environment variables (set in Netlify)

| Name | Purpose |
|---|---|
| `GEMINI_API_KEY` | Required. Server-side only. |
| `GEMINI_MODEL` | Optional model override. Leave unset unless the model accepts thinking level `minimal`. |
| `VITE_FRAUD_LINE_NUMBER` | Phone number for the "Call your branch" button. |
| `VITE_CREDIT_UNION_NAME` | Name shown in the safety reminder. |

## Local development

```bash
npm install
npx netlify dev
```

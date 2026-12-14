import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// Each area loads separately, so members only download the checker.
const StaffApp = lazy(() => import('./staff/StaffApp.jsx'))
const ForCreditUnions = lazy(() => import('./marketing/ForCreditUnions.jsx'))

const path = window.location.pathname.replace(/\/+$/, '') || '/'
let Page = App
if (/^\/staff(\/|$)/.test(path)) Page = StaffApp
else if (path === '/for-credit-unions') Page = ForCreditUnions

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Suspense fallback={<p className="p-8 text-2xl">Loading…</p>}>
      <Page />
    </Suspense>
  </StrictMode>,
)

import React from 'react'
import ReactDOM from 'react-dom/client'
import { initTheme } from './theme'

initTheme()

// `?workstation` renders the Designer Mock Workday Simulation, as does `?verify=CODE`
// (the public certificate check that certificates link to);
// everything else renders the IGNO intro site.
// Each view is loaded on its own so only one set of global styles enters the document.
const params = new URLSearchParams(window.location.search)

// Account emails (sign-up confirmation, password reset) may land on the site root
// when the redirect URL is not allow-listed. Hand the token fragment to the workstation.
if (!params.has('workstation') && /(^#|&)(access_token|error_description)=/.test(window.location.hash)) {
  params.set('workstation', '')
  window.history.replaceState(null, '', `${window.location.pathname}?workstation${window.location.hash}`)
}
// Every screen gets the same intro, the scroll-scene page: phones too (2026-12-16). Below 900px
// it runs on its own stacked rules. `src/site/mobile/` is the older phone layout, no longer loaded.
const isWorkstation = params.has('workstation') || params.has('verify')
const loadView = isWorkstation ? import('./workstation/entry') : import('./site/Site')

loadView.then(({ default: View }) => {
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <View />
    </React.StrictMode>,
  )
})

// Visitor counts for Vercel Web Analytics. Only on Vercel (GitHub Pages has no /_vercel/insights)
// and only in the top window, so the workstation overlay's iframe is not counted twice.
if (import.meta.env.PROD && window.top === window && !window.location.hostname.endsWith('github.io')) {
  void import('@vercel/analytics').then(({ inject }) => inject())
}

// GitHub Pages lets browsers reuse index.html for 10 minutes, so right after a deploy
// a visitor can be served the previous build. Compare our entry script with the live
// one and reload once if they differ.
if (import.meta.env.PROD) {
  const current = document.querySelector<HTMLScriptElement>('script[type="module"][src*="/assets/"]')?.src
  const KEY = 'igno_build_reload_at'
  window.setTimeout(() => {
    fetch(`${window.location.pathname}?build-check=${Date.now()}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.text() : ''))
      .then((html) => {
        const live = html.match(/<script[^>]+type="module"[^>]+src="([^"]*\/assets\/[^"]+)"/)?.[1]
        if (!current || !live || new URL(live, window.location.href).href === current) return
        const last = Number(window.sessionStorage.getItem(KEY) || 0)
        if (Date.now() - last < 60_000) return // never loop
        window.sessionStorage.setItem(KEY, String(Date.now()))
        window.location.reload()
      })
      .catch(() => {})
  }, 1500)
}

import React from 'react'
import ReactDOM from 'react-dom/client'

// `?guide` renders the official IGNO Design System Guidebook;
// `?workstation` renders the Designer Mock Workday Simulation;
// everything else renders the IGNO intro site.
// Each view is loaded on its own so only one set of global styles enters the document.
const params = new URLSearchParams(window.location.search)

// Account emails (sign-up confirmation, password reset) may land on the site root
// when the redirect URL is not allow-listed. Hand the token fragment to the workstation.
if (!params.has('workstation') && /(^#|&)(access_token|error_description)=/.test(window.location.hash)) {
  params.set('workstation', '')
  window.history.replaceState(null, '', `${window.location.pathname}?workstation${window.location.hash}`)
}
const loadView = params.has('guide')
  ? import('./guidebook')
  : params.has('workstation')
    ? import('./workstation/entry')
    : import('./site/Site')

loadView.then(({ default: View }) => {
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <View />
    </React.StrictMode>,
  )
})

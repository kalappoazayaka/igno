/**
 * Where the page finds IGNO's Supabase project.
 *
 * Both values are public (the project URL and the publishable key ship in every bundle anyway),
 * so the page has them as defaults and builds without any VITE_* setting: GitHub Pages, Vercel
 * and local previews all reach the same backend. Set VITE_SUPABASE_URL and
 * VITE_SUPABASE_PUBLISHABLE_KEY only to point a build at another project. Never put a secret or
 * service_role key here or in any VITE_* variable.
 *
 * The page always calls the igno-workday function. VITE_SUPABASE_FUNCTION_URL is read only for
 * its project, so a host still configured with an older function's URL (the removed igno-ai)
 * keeps working.
 */

const DEFAULT_SUPABASE_URL = 'https://wvwrxhsgazdqoyztihth.supabase.co'
const DEFAULT_PUBLISHABLE_KEY = 'sb_publishable__C22kklGuPyCnUcFuPCbVQ_lRopXnoA'

/** The Edge Function that keeps the workday records, grades and issues certificates. */
export const WORKDAY_FUNCTION = 'igno-workday'

function projectFromFunctionUrl(url: string): string {
  const match = url.trim().match(/^(https:\/\/[^/]+)\/functions\/v1(?:\/|$)/)
  return match ? match[1] : ''
}

export const SUPABASE_URL =
  (import.meta.env.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, '') ||
  projectFromFunctionUrl(import.meta.env.VITE_SUPABASE_FUNCTION_URL || '') ||
  DEFAULT_SUPABASE_URL

/** The default key belongs to the default project only; another project needs its own key. */
export const SUPABASE_PUBLISHABLE_KEY =
  (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || '').trim() ||
  (SUPABASE_URL === DEFAULT_SUPABASE_URL ? DEFAULT_PUBLISHABLE_KEY : '')

export const WORKDAY_FUNCTION_URL = `${SUPABASE_URL}/functions/v1/${WORKDAY_FUNCTION}`

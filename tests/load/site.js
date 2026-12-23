// Load test for the static site: each virtual user opens the page, fetches what a first visit fetches, reads, repeats.
//   k6 run -e BASE=http://127.0.0.1:4103 -e VUS=100 tests/load/site.js
// Run it only against a local or staging copy. Vercel does not allow load tests without its approval, and Unstop
// (where registration happens) is somebody else's service: never point this at either.
import http from 'k6/http'
import { check, sleep } from 'k6'

const BASE = __ENV.BASE || 'http://127.0.0.1:4173'
if (!/^http:\/\/(127\.0\.0\.1|localhost)(:|\/|$)/.test(BASE) && __ENV.I_HAVE_PERMISSION !== 'yes') throw new Error(`Refusing to load test ${BASE}`)

export const options = {
  stages: [
    { duration: __ENV.RAMP || '4s', target: Number(__ENV.VUS || 50) },
    { duration: __ENV.HOLD || '12s', target: Number(__ENV.VUS || 50) },
    { duration: '1s', target: 0 },
  ],
  thresholds: { http_req_failed: [{ threshold: 'rate<0.05', abortOnFail: true, delayAbortEval: '5s' }] },
  summaryTrendStats: ['avg', 'med', 'p(95)', 'p(99)', 'max'],
  discardResponseBodies: true,
}

// the hashed script and style names, read from the built page
export function setup() {
  const html = http.get(`${BASE}/`, { responseType: 'text' }).body
  return [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1])
}

const MEDIA = [
  '/intro/vice-type.webp', '/scenes/hero-keyart-wide-2000.avif', '/scenes/city-twilight-backdrop.avif', '/map/leonida-1400.avif',
  '/postcards/ambrosia-1280.avif', '/tracks/ai-ml-loadout-640.avif', '/audio/theme-loop.mp3',
]
const params = { headers: { 'Accept-Encoding': 'br, gzip' } }

export default function (assets) {
  check(http.get(`${BASE}/`, params), { 'page 200': (r) => r.status === 200 })
  const res = http.batch([...assets, ...MEDIA].map((u) => ['GET', BASE + u, null, params]))
  check(res, { 'all assets 200': (all) => all.every((r) => r.status === 200) })
  sleep(3 + Math.random() * 4) // reading
}

# HACKQUINOX 3.0: launch audit

## 1. Audit, before any change (23 December 2026)

Measured on a local production build, headless Chrome, one Windows laptop. Repeatable numbers, not phone numbers.

**What the site is:** static files (React + Vite) on Vercel's CDN. There is no backend, database, API or
registration form in this repository. Every register button is a link to Unstop.

| # | Problem | Evidence | Severity |
|---|---|---|---|
| 1 | Register links go to `https://unstop.com/`, not the event page, while the hero says registrations are open | `src/config/hackathonConfig.js` | Launch blocker |
| 2 | ~~3 s freeze while loading~~ **Withdrawn.** It only happens in a browser launched seconds earlier; in a running browser the longest block is about 200 ms | cold/warm comparison | None |
| 3 | 2.5 MB soundtrack shipped to play 23 seconds of it | 2.0 of 3.8 MB in a phone visit | High (bandwidth cap) |
| 4 | Images, map and audio sent with `max-age=0`: every return visit re-checks every file | live response headers | Medium |
| 5 | The page keeps using about 25% of the main thread while idle: the hero's pan and the Explore line keep animating after the hero is off screen | alternating on/off comparison | Medium |
| 6 | Layout shift of 0.11 (over Google's 0.1 "good" limit) | the footer shows under the hero until the sections mount, then jumps | Medium |
| 7 | The hero pan never pauses: the pause class loses to a later CSS rule | computed style: `running` at the FAQs | Medium |
| 8 | One 503 kB (165 kB gzip) script, all of it needed before the first screen | build output | Medium |
| 9 | The whole hero re-renders every second for the countdown | `Hero.jsx` | Low |
| 10 | No security headers beyond HSTS | live response headers | Low |
| 11 | Unused package (`caveat`) and unused public images | source search | Low |

**Checked and fine:** listeners, timers and observers are all cleaned up; no API calls; no duplicate packages; images are
already AVIF/WebP with responsive sizes and lazy loading; `npm audit` reports 0 vulnerabilities; no keys in the code
or in Git history file names; `.env.local` is ignored by Git and only holds Vercel's own local token.

Found later, during validation:

| # | Problem | Severity |
|---|---|---|
| 12 | Music could silently fail to start: the fade-in could compute a volume just below 0, which throws and stops the fade (seen in 1 of 3 runs) | Medium |
| 13 | With reduced motion on, Explore unlocked the page but did not go to About | Medium |

## 2. What was changed

- Soundtrack cut to the 23 seconds that play, without re-encoding: 2,548 kB to 674 kB. The full track is still in `assets/`.
- `vercel.json`: long caching for hashed files, one day for images and audio, basic security headers.
- Hero pan and Explore line stop when the hero is off screen; the countdown re-renders alone.
- The footer mounts together with the sections, so it no longer jumps.
- Fixed 12 and 13. Added a meta description. Removed the unused `caveat` font package.

**Tried and rejected**
- Splitting the sections into a second script: saved 13 of 143 kB, but a dropped connection could leave a visitor with no page below the hero.
- Rebuilding the helicopter rotor for the GPU, and software-drawing the skyline: no measurable gain.

## 3. Before and after

| | Before | After |
|---|---|---|
| Data for one full visit, phone, music on | 3.77 MB | 1.75 MB |
| Data for one full visit, desktop, music on | 2.58 MB | 1.59 MB |
| Layout shift over a full visit, desktop / phone | 0.106 / 0.119 | 0.001 / 0.005 |
| Main thread used while idle at the FAQs | 24 to 27% | 7 to 9% |
| Lighthouse mobile performance (2 runs) | 95, 94 | 95, 95 |
| Lighthouse blocking time | 180, 200 ms | 150, 160 ms |
| Lighthouse largest paint | 2.3 s | 2.3 to 2.4 s (no change) |

Lighthouse ran before the last fixes (12, 13, the description and the audio length header).

## 4. Load tests

`tests/load/site.js`, k6 2.4.0, local production build served by one small Node process on the same laptop. Each virtual
user loads the page and its main files (about 1.6 MB), waits 3 to 7 seconds, repeats. No browser cache is simulated.

| Virtual users | Requests/s | Average | P95 | P99 | Failed | Server CPU (of one core) | Memory |
|---|---|---|---|---|---|---|---|
| 50 | 77 | 2.5 ms | 5.1 ms | 19.4 ms | 0% | 4% | 90 MB |
| 100 | 146 | 2.1 ms | 3.7 ms | 18.1 ms | 0% | 7% | 101 MB |
| 250 | 367 | 1.9 ms | 4.0 ms | 10.9 ms | 0% | 18% | 124 MB |
| 500 | 746 | 1.9 ms | 4.6 ms | 7.9 ms | 0% | 31% | 162 MB |
| 750 | 1,084 | 2.2 ms | 5.7 ms | 11.1 ms | 0% | 42% | 191 MB |
| 1,000, arriving over 20 s | 1,253 | 3.1 ms | 9.3 ms | 16.4 ms | 0% | 47% | 214 MB |
| 1,000, arriving over 4 s | 2,113 | 50 ms | 146 ms | 1,274 ms | 16.5% | 53% | 179 MB |

The last row's failures were all refused connections at the single test server. No 429 or 500 responses in any run.

**What this does and does not show.** It shows the files are light and correct under load. It does **not** measure
Vercel or any real network: Vercel only allows load tests on Enterprise plans with approval, so the live site was not
tested. There is no registration endpoint or database here to test, and Unstop's must not be tested by us.

## 5. The real limit: monthly data

Vercel's free Hobby plan includes 100 GB of transfer a month and Vercel can pause the site above it, often for 30 days.
At one full phone visit each: about 26,000 visits before, about 57,000 now. Bots, previews and repeat visits use it too.

## 6. Before launch

1. **Put the real event link in `unstopUrl`** (`src/config/hackathonConfig.js`). One line, used by every register button.
2. Check the Vercel plan and its usage page. Move to Pro if a big announcement is planned or the free plan's terms do not
   cover a sponsored event.
3. Replace "Date TBD" for Round 1 if the date is known.
4. Try the preview link on two or three real phones.

## 7. Monitoring (needs your accounts, not set up)

- Uptime: a free UptimeRobot or Better Stack check on the site **and** on the Unstop event page, alerting two people.
- Traffic and speed: Vercel dashboard, Web Analytics and Speed Insights; watch Usage daily in launch week.
- Registrations: Unstop's organiser dashboard is the only source of success and failure counts.
- API, database, CPU and memory: nothing to monitor, as the site has none.
- If a release goes wrong: Vercel, Deployments, last good one, Instant Rollback.

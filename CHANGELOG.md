# Changelog

All notable changes to RepoLens. Dates are release dates; the live app updates on every
push to `main`.

## 2026-11-28: Re-analyze you can see

- Re-analyze shows that it's working. The link turns into "re-analyzing, about 20 seconds" with
  a spinner, the rest of the report dims, and a second click can't start a second run. When it's
  done, the report says "analyzed just now" and whether the score moved
- Re-analyze always reads GitHub as it is now. Before, GitHub's answers were reused for 5
  minutes, and an older copy could be served after that, so a re-analysis could come back
  with the same data
- A sign-in lasts 8 hours. If it ran out while the page was open, re-analyze quietly showed the
  old report again. Now it asks you to sign in again, and the header catches up when you come
  back to the tab
- When re-analyze hits the hourly limit (10 fresh analyses per person), it says so instead of
  quietly showing the old report
- A slow GitHub can't push an analysis past Vercel's 60-second limit. Each request gets 8
  seconds, and after 30 seconds the analysis finishes with the repos it has read (the report
  says how many)
- Gemini Flash-Lite gets a second try before Flash. A slow answer is usually one stuck request,
  and Flash's free quota is small, so before this one stuck request meant the rules engine
  answered
- The weekly check also confirms that re-analyze without a sign-in asks for one. It no longer
  fails when Gemini is briefly busy and the rules engine answers its first try

## 2026-11-19: Smoother navigation, faster AI

- Moving between pages no longer reloads the whole site. Links use client-side navigation, so
  the header, the star field and the sign-in state stay put, and most pages open in about
  50 ms. A menu item dims while a page that wasn't prefetched is loading
- The sign-in button sits in a fixed-size slot, so the menu doesn't shift when it loads, and
  the stars fade in on the first visit instead of popping in
- Reports and comparisons reset when their URL changes, so going back and forth between two
  reports always shows the right person
- The written review and job match answer in about 4 seconds instead of 15 to 90. Gemini
  Flash-Lite goes first with low thinking, every attempt has a deadline inside the 60-second
  limit, and a model that is slow or out of quota hands over to the next one instead of
  failing. Before this, a job match could run past the limit and never come back
- Fixed: share images for profiles and comparisons drew each avatar as a tiny dot, because
  the image size was passed as text. They show the full avatar again
- Fixed: the README drafter no longer fails when a request leaves out topics or findings
- A weekly check (GitHub Actions, Mondays) opens the live site the way a visitor would and
  fails if anything is broken: every page, sign-in, saved reports, the Gemini-written review
  and job match, share images, headers and the old vercel.app redirect. It never calls the
  GitHub API. Run it by hand with `node scripts/check-live.mjs`

## 2026-11-19: Sign in with GitHub, and a plainer design

- Live analysis is back behind "Sign in with GitHub", through a GitHub App that requests no
  permissions. Each analysis runs on the signed-in visitor's own GitHub rate limit, and
  nothing is ever crawled anonymously or with a shared token
- Existing reports open for everyone, whatever their age, and viewing one never starts a crawl.
  A signed-in visitor can re-analyze; 10 fresh analyses per person per hour
- New `/signin` page explaining why live analysis needs a sign-in, what RepoLens can see, and
  where the sign-in is kept. The pasted-token field is gone
- Search queries use explicit `is:pr` / `is:issue`, which GitHub App user tokens require
- A plainer, less templated design: Instrument Serif headings, Inter text, JetBrains Mono only
  for numbers and tags, solid cards and pill buttons. The centered home page and the three.js
  starfield stay (now with round, soft stars); the gradients, glowing orbs, glass cards,
  marquee, uppercase eyebrow labels, emoji icons and entrance animations are gone, along with
  anime.js and ldrs
- Copy rewritten in a plainer voice across the home page, guide, methodology, privacy page,
  FAQ, reports and rules engine; Gemini prompts now ask for plain sentences
- Fixed: the leaderboard's first row had a bright divider; tier chips in sentence case; the
  cohort page's organization field (retired in September) is gone

## 2026-11-19: Next.js 16, Sentry removed

- Upgraded to Next.js 16 (Dependabot security PR #13), clearing the last high-severity advisory
  — the PostCSS copy bundled inside Next.js 15. Builds now use Turbopack
- Removed Sentry: it was never configured, and its build plugin carried the last two moderate
  advisories. Production `npm audit` is now clean
- Removed the `lint` script — Next.js 16 dropped `next lint`, and ESLint was never set up
- GitHub is never crawled anonymously: a live analysis needs a token, so nothing can reach
  GitHub's shared 60-requests-an-hour anonymous limit from this deployment

## 2026-11-18: Security patch

- `next` 15.5.26 → 15.5.29 and `@sentry/nextjs` 10.65.0 → 10.78.0 (patch-level), clearing two
  critical advisories — a Next.js image-optimization remote-code-execution bug and a Sentry
  middleware bypass — plus other Next.js, sharp and source-map-js advisories
- Production `npm audit`: 2 critical / 3 high → 0 critical / 1 high. The remaining high is
  the PostCSS copy bundled inside Next.js 15, which only the Next.js 16 upgrade replaces
- Dependabot alerts and security updates are now enabled for the repository
- Fixed: shared-report preview cards (`/u/<username>/opengraph-image`) returned 500 on Vercel —
  the fonts were never packaged into that function, so link previews showed no card

## 2026-09-25: Compliance pass

GitHub API — brought in line with GitHub's REST API best practices and rate-limit rules:
- Requests are made one at a time instead of ~36 concurrently per analysis
- A rate-limited response opens a breaker shared by every server instance until GitHub's
  `retry-after` / `x-ratelimit-reset`; nothing is retried automatically, and the last 20% of
  the hourly quota is never spent
- Only a person clicking Analyze can start a crawl: badges, OG cards and the score API now
  read cached results instead of crawling when bots, image proxies or CI fetch them
- Per-visitor cap of 3 fresh analyses an hour and a site-wide cap of 20 an hour on the shared
  quota; over either, the cached report is served
- The server token is always tracked under the shared breaker; a visitor's own token is not

Gemini — brought in line with the Gemini API Additional Terms and Prohibited Use Policy:
- Visitors in the EEA, UK and Switzerland are served by the rules engine, never the free tier
- Prompts no longer include names, bios or usernames
- 30 AI requests per visitor per hour, then the rules engine answers
- Roast mode asks the visitor to confirm the profile is their own

Security and privacy:
- Fixed an open redirect in the GitHub sign-in callback (`//host` return paths)
- Security headers: nosniff, referrer policy, permissions policy, frame-ancestors (embed
  widget excepted)
- CI workflow runs with read-only permissions (clears the code-scanning alert)
- New `/privacy` page with a removal route; `scripts/forget.mjs` deletes a username
  everywhere on request
- Per-person report pages are `noindex`
- `NOTICE.md` corrected: the analysis cache is not "short-lived"

## 2026-09-11: GitHub API access paused

- Global kill switch in `lib/github.ts`, defaulting to **off**: no request
  reaches api.github.com unless `GITHUB_API_ENABLED=true` is set explicitly
- Profile analysis runs cache-only — previously analyzed reports still open,
  new ones return a clear "paused" message instead of crawling
- A visitor-supplied token no longer forces a live crawl either
- Score API, badges, OG cards, Fix PRs and GitHub sign-in all refuse cleanly
- The weekly watch cron is removed from `vercel.json`
- Organization member lookup (the one call the browser made directly to
  GitHub) is retired; pasted username lists still work

## 2026-08-02: Feedback widget

- [Feedex](https://feedex.rianfernando.com) widget on every page, loaded with
  `next/script` at `lazyOnload` so it stays off the critical path
- Each report is tagged with the route it came from, so feedback about the job
  matcher is distinguishable from feedback about a shared report
- Env-gated on `NEXT_PUBLIC_FEEDEX_KEY`: unset, nothing renders

## 2026-07-30: GEO readiness and a real home page

- `/llms.txt` following the llms.txt convention, so answer engines can read a factual,
  quotable summary without executing JavaScript
- `robots.txt` names the 14 major AI crawlers explicitly (GPTBot, OAI-SearchBot, ClaudeBot,
  PerplexityBot, Google-Extended, CCBot and others), allowing `/` and disallowing `/api/`
- `FAQPage` JSON-LD alongside an enriched `WebApplication` block; the same six answers also
  render as visible HTML from one shared source
- Home page now explains itself: why it exists, a four-step how-it-works, the six score
  weights as visual meters, who it's for, and the zero-dollar architecture
- Shared reports (`/u/<username>`) gained a real `<h1>` — they previously had none
- Descriptive page titles, image dimensions and lazy decoding (CLS), and a brand-colored
  `:focus-visible` ring

## 2026-07-14: Transparency

- [Methodology page](https://repolens.rianfernando.com/methodology) publishing every scoring
  weight, tier threshold, percentile calculation, and the limits of what RepoLens can see
- Leaderboard grouped into tier bands with counts, so a small EXCELLENT group reads as
  calibration rather than a bug
- Sentry wired through instrumentation hooks, inert unless a DSN is configured

## 2026-07-12: Scoring v2, job matching, cohorts

- **Scoring v2**: collaboration signals (merged pull requests, issues and reviews in other
  people's repositories), commit-message craft, and profile-README detection. Overall score
  rebalanced across six components with roadmap point-gains recomputed to match
- **Job matcher** — paste a job description, get a readiness score with each requirement
  mapped to real repository evidence
- **Roast mode** — the same analysis with less mercy; resume bullets stay serious
- **Watch mode** — weekly re-score with an email when a score moves
- **Cohort ranking** with CSV export; **embeddable score widget**; **goal setting**
- Language-filtered leaderboards
- **One-click Fix PRs** — the Fix Kit opens its drafts as real pull requests via GitHub OAuth
- Analysis caching, stale-serving under rate limits, compare OG cards, score history,
  Markdown export, and a `/guide` article

## 2026-07-11: Search-engine readiness

- Sitemap, robots, canonical URLs and `metadataBase` on the production domain
- Site-wide 1200×630 PNG Open Graph card; `*.vercel.app` redirects to the canonical domain
- `WebApplication` JSON-LD

## 2026-07-10: First public release

- Profile scoring 0–100 with per-repository quality, README grading, commit habits,
  language breakdown and coverage gap detection
- Role targeting, improvement roadmap with computed point gains, and the Fix Kit
- AI review and five project recommendations (Gemini free tier, rules-engine fallback)
- Score badge, shareable reports with dynamic OG score cards, head-to-head compare,
  leaderboard and real percentiles backed by Neon Postgres
- Brand system, three.js starfield interface, and the public `/api/score` endpoint with a
  CI workflow that fails when portfolio quality drops

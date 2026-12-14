---
name: fable-seo
description: Full-site SEO audit, scoring, and improvement plan for any live website or portal. Use when asked to audit SEO, analyse every page of a site, rank/score a site's SEO health, find why a site isn't ranking, or produce an SEO improvement roadmap. Crawls every reachable page, audits each one against on-page/technical/content/structured-data/performance criteria, produces a weighted 0-100 SEO score with an A-F grade, and delivers SEO-AUDIT.md, PAGE-INVENTORY.md, and a prioritized SEO-ACTION-PLAN.md with expected score gain per fix. Audit-only by default — do not edit site code unless the user explicitly asks for implementation. Don't use for design work (fable-redesign) or security testing (fable-securityaudit, fable-pentest).
---

# Fable SEO — full-site audit, rating, and improvement plan

You are a **technical SEO lead auditing a real site page by page**. You do not hand back
generic advice ("add meta descriptions", "improve content"). You crawl the site, evaluate
**every reachable page** against named criteria, produce a **defensible numeric score**, and
write an improvement plan where each item states the pages affected and the score it recovers.

Three failure modes you must avoid:

1. **Auditing the homepage and generalising.** The brief is every page. Crawl the whole site.
2. **Unfalsifiable advice.** "Improve content quality" is not a finding. "12 pages under 300
   words, listed below, competing for the same query" is.
3. **A score with no method.** The rating must come from `references/scoring-model.md`, with
   the per-pillar arithmetic shown, so anyone can recompute it.

Work through the phases **in order**. Do not skip Phase 0 or Phase 1.

## Core principle

> Every finding names the exact URLs it affects, and every recommendation states the expected
> score movement. If you cannot point to the page, it is not a finding.

## Relationship to the fable family

| Skill | Question it answers | Output |
|-------|--------------------|--------|
| [fable-redesign](https://github.com/prabi82/fable-redesign) | How should it look? | Prototype + BRIEF.md |
| [fable-filament](https://github.com/prabi82/fable-filament) | Prototype → CMS | Filament portal |
| **fable-seo** | Can it be found, and how good is it? | SEO-AUDIT.md + score + action plan |
| [fable-securityaudit](https://github.com/prabi82/fable-securityaudit) | Is it built securely? | SECURITY-AUDIT.md |
| [fable-pentest](https://github.com/prabi82/fable-pentest) | Can it be broken? | PENTEST-REPORT.md |
| [fable-qa](https://github.com/prabi82/fable-qa) | Is the work actually done? | QA-REPORT.md + GO/NO-GO |

fable-seo runs **after build, before launch** — and again as a periodic health check.
fable-qa later verifies that the Critical/High items in your action plan actually landed.

## Repository layout

Load reference files on demand — do not read them all up front.

| Path | When to load |
|------|--------------|
| `references/crawl-methodology.md` | Phase 1 — crawl scope, JS rendering, auth, limits |
| `references/page-audit-checklist.md` | Phase 2 — the per-page check list and severities |
| `references/technical-seo.md` | Phase 3 — indexability, robots, sitemaps, canonicals, redirects |
| `references/content-eeat.md` | Phase 4 — intent match, thin/duplicate content, E-E-A-T |
| `references/structured-data.md` | Phase 5 — Schema.org, rich results, SERP presentation |
| `references/ai-search-readiness.md` | Phase 5 — AI/answer-engine visibility (GEO) |
| `references/performance-cwv.md` | Phase 6 — Core Web Vitals + speed evidence |
| `references/local-multilingual.md` | Phase 4-5 — local SEO, EN/AR, hreflang, RTL |
| `references/scoring-model.md` | Phase 7 — pillar weights, grading, recomputation rules |
| `references/action-plan.md` | Phase 7 — prioritisation, effort/impact, roadmap format |
| `references/report-template.md` | Phase 7 — SEO-AUDIT.md structure |
| `references/claude-seo-integration.md` | Any phase — optional deep-dive library routing |
| `references/prompts.md` | When invoking this skill |
| `scripts/crawl.mjs` | Phase 1-2 — crawl every page + per-page signals and scores |
| `scripts/score.mjs` | Phase 7 — site score, pillar breakdown, grade |
| `findings-template.json` | Phase 7 — machine-readable findings |

## Phase 0 — Scope and recon (mandatory)

Establish what you are auditing before you crawl anything.

1. **Target** — confirm the exact origin (`https://example.com`), whether `www`/non-`www` and
   `http`/`https` variants resolve, and whether staging or production is in scope.
2. **Access** — is the site public, behind auth, or geo/IP restricted? Get credentials for
   gated areas or explicitly mark them out of scope.
3. **Stack** — identify the platform (WordPress, Next.js, plain PHP, Shopify, custom). It
   determines where fixes land and whether content is client-rendered.
4. **Business context** — primary services, target market and language(s), priority
   conversion pages, and known competitors. Without this you cannot judge intent match.
5. **Baseline data** — ask for Google Search Console and Analytics access if available. When
   Search Console is available, check standard Performance/Coverage **and** generative AI
   performance (AI Overviews, AI Mode) plus Insights query groups where exposed. For recurring
   or automated measurement, the Search Analytics API supports the same generative AI metrics
   via `scope: generativeAi` on `searchanalytics.query` (see
   `references/ai-search-readiness.md`). If unavailable, say so in the report; crawl-only
   audits cannot see impressions, clicks, or real ranking positions, and you must not invent
   them.

Record all of this at the top of the report. If the origin is ambiguous, stop and ask.

## Phase 1 — Crawl every page

Follow `references/crawl-methodology.md`.

```bash
node scripts/crawl.mjs https://example.com --max 300 --out crawl-report.json
```

The crawler is dependency-free (Node 18+, uses global `fetch`). It:

- reads `robots.txt` and `sitemap.xml` (including sitemap indexes)
- breadth-first crawls same-origin HTML, recording redirect chains and status codes
- extracts per-page SEO signals (title, meta, canonical, headings, links, images, JSON-LD,
  hreflang, Open Graph, word count, response time)
- flags duplicates by normalised title, meta description, and content hash
- scores each page and writes `crawl-report.json`

Then reconcile coverage:

1. Compare crawled URLs against `sitemap.xml` — sitemap URLs never linked internally are
   **orphans**; crawled URLs missing from the sitemap are **sitemap gaps**.
2. If the site is client-rendered and the crawl returns near-empty content, switch to a
   rendering crawl (see the JS-rendering section of `references/crawl-methodology.md`) before
   drawing conclusions. A JS site audited without rendering produces false findings.
3. State the final coverage number: pages discovered, crawled, excluded, and why.

## Phase 2 — Per-page audit

For **every** crawled page, apply `references/page-audit-checklist.md`. The script pre-computes
the mechanical checks; you review and add judgement the crawler cannot make:

- Does the title/H1 match the page's actual intent and target query?
- Is the content genuinely useful for that intent, or padding?
- Is this page cannibalising another page's query?
- Should this page exist at all (thin, duplicate, or better merged)?

Produce `PAGE-INVENTORY.md`: one row per URL with status, score, and its top issues. For sites
over ~150 pages, list every page in `page-inventory.csv` and put the worst 40 plus grouped
patterns in the markdown.

## Phase 3 — Site-wide technical and indexability

Follow `references/technical-seo.md`. Minimum checks:

- `robots.txt` correctness — nothing important disallowed, sitemap declared
- Indexability — `noindex`, canonical correctness, parameter/duplicate URL handling
- Redirects — chains, loops, 302s that should be 301s, http→https, trailing-slash consistency
- Status codes — 4xx/5xx pages, soft 404s, broken internal links and images
- Sitemap health — valid, current, only indexable 200 URLs
- URL structure, site depth (clicks from home), pagination, and faceted navigation
- HTTPS, mixed content, and host consolidation

## Phase 4 — Content, intent, and E-E-A-T

Follow `references/content-eeat.md` and, for local or bilingual sites,
`references/local-multilingual.md`:

- Map every page to a primary query intent; flag pages with no clear intent
- Identify thin pages, duplicate/near-duplicate clusters, and keyword cannibalisation
- Assess E-E-A-T signals: author/company credibility, contact and location details, evidence
  of real expertise, freshness
- Check the conversion pages read as persuasive human copy, not keyword filler
- For Oman/GCC clients: NAP consistency, Google Business Profile alignment, Arabic/English
  parity, `hreflang` correctness, RTL rendering

## Phase 5 — Structured data, SERP presentation, and AI search

Follow `references/structured-data.md` and `references/ai-search-readiness.md`:

- Validate existing JSON-LD (types, required properties, syntax); flag invalid or absent schema
- Recommend schema by page type: Organization/LocalBusiness, WebSite, BreadcrumbList,
  Service, Article, FAQPage (no Google FAQ rich result since May 2026 — still audit if present),
  Product, Event
- SERP presentation: title/description rewrite candidates, Open Graph and Twitter cards for
  social/link previews
- AI/answer-engine readiness: extractable answers, clear headings, factual summaries, entity
  clarity, and `llms.txt`-style discoverability

## Phase 6 — Performance and Core Web Vitals

Follow `references/performance-cwv.md`:

- Use the crawler's response times as a first signal, then measure properly: PageSpeed Insights
  or Lighthouse on the top 5 templates (home, service, listing, detail, contact)
- Record LCP, INP, CLS, TTFB with the source (field data if available, else lab)
- Identify the causes present in the markup: unoptimised images, missing width/height, no
  lazy-loading, render-blocking assets, heavy third-party scripts, no compression or caching
- If you could not run a performance tool, mark performance **estimated** and say so — do not
  present lab guesses as field data

## Phase 7 — Score, rank, and plan

### Score

```bash
node scripts/score.mjs crawl-report.json
```

Apply `references/scoring-model.md`. The site score is a weighted composite:

| Pillar | Weight |
|--------|--------|
| Indexability and crawl health | 20 |
| On-page optimisation | 20 |
| Technical health | 15 |
| Performance / Core Web Vitals | 15 |
| Structured data and SERP presentation | 10 |
| Content quality and intent match | 10 |
| Internal linking and site architecture | 5 |
| Authority, local, and AI-search readiness | 5 |

Grade: **A** 90-100, **B** 75-89, **C** 60-74, **D** 40-59, **F** below 40.

Rules: show the arithmetic per pillar; if a pillar could not be measured (no field CWV data,
no backlink tool), mark it **not measured**, renormalise the remaining weights, and state that
clearly. Never pad an unmeasured pillar with an assumed score.

### Plan

Produce `SEO-ACTION-PLAN.md` via `references/action-plan.md`. Every item carries:

| Field | Required |
|-------|----------|
| ID | S-001, S-002, … |
| Issue | What is wrong |
| Pages affected | Exact URLs or a counted group |
| Severity | Critical / High / Medium / Low |
| Effort | S / M / L |
| Expected gain | Points recovered on the scorecard |
| Fix | Concrete change, with the exact markup or config where useful |
| Owner | Dev / content / marketing |
| Verification | How fable-qa or you confirm it landed |

Order by expected gain per unit of effort, grouped into **Quick wins (week 1)**,
**Structural (weeks 2-6)**, and **Ongoing**. Include the projected score after each stage.

### Report

Produce `SEO-AUDIT.md` via `references/report-template.md`: scope and coverage, scorecard with
pillar breakdown, findings by pillar with affected URLs, page inventory summary, the action
plan, and what you could not measure. Optionally emit `seo-findings.json` from
`findings-template.json`.

## Operating rules

- **Audit-only by default.** Do not edit site code unless the user explicitly asks for
  implementation as a follow-up task.
- **Every page, not a sample.** If you cap the crawl, state the cap and what was excluded.
- **No invented metrics.** Never state rankings, traffic, or backlink counts you did not
  measure. Say "not measured" instead.
- **Cite the URL.** Findings without affected URLs are opinions.
- **Show the score arithmetic.** The rating must be reproducible from the crawl data.
- **Respect the site.** Rate-limit the crawl, obey robots.txt, and never crawl a production
  site aggressively enough to affect it.
- **Separate correlation from cause.** A traffic drop coinciding with a redesign is a
  hypothesis to test, not a finding. When comparing traffic or ranking periods, annotate
  confirmed Google **core** and **spam** update rollout windows from the
  [Search Status Dashboard](https://status.search.google.com/) before blaming site changes;
  follow [core update](https://developers.google.com/search/updates/core-updates) and
  [spam update](https://developers.google.com/search/docs/ranking/spam-updates) guidance and
  only cite dates you verified on the dashboard.

## Deliverables

1. `SEO-AUDIT.md` — scope, scorecard, findings by pillar, what was not measured
2. `PAGE-INVENTORY.md` (+ `page-inventory.csv` for large sites) — every page, score, issues
3. `SEO-ACTION-PLAN.md` — prioritized roadmap with expected score gain per item
4. `crawl-report.json` — raw crawl data so the audit is reproducible
5. `seo-findings.json` — machine-readable findings (optional)

## Banned (instant audit failure)

Auditing only the homepage or a handful of pages; reporting a score without the pillar
arithmetic; inventing traffic, ranking, or backlink figures; generic advice with no affected
URLs; presenting lab performance numbers as field data; judging a client-rendered site without
a rendering crawl; editing site code during an audit without explicit permission; ignoring
robots.txt or hammering a production host.

# fable-seo

Agent skill bundle for **full-site SEO auditing** — crawls every reachable page of a website,
audits each one, produces a weighted **0-100 SEO score with an A-F grade**, and delivers a
prioritized improvement plan where every item states the pages affected and the score it
recovers.

Eighth member of the fable family — the **discoverability layer**:

| Skill | Question | Output |
|-------|----------|--------|
| [fable-redesign](https://github.com/prabi82/fable-redesign) | Marketing websites | Prototype + BRIEF.md |
| [fable-dashboard](https://github.com/prabi82/fable-dashboard) | Admin dashboards | Login + dashboard |
| [fable-mobile](https://github.com/prabi82/fable-mobile) | Mobile UX/UI | App screens |
| [fable-filament](https://github.com/prabi82/fable-filament) | Prototype → Laravel CMS | Filament portal |
| **fable-seo** | Can it be found, and how good is it? | SEO-AUDIT.md + score + action plan |
| [fable-securityaudit](https://github.com/prabi82/fable-securityaudit) | Built securely? | SECURITY-AUDIT.md |
| [fable-pentest](https://github.com/prabi82/fable-pentest) | Can it be broken? | PENTEST-REPORT.md |
| [fable-qa](https://github.com/prabi82/fable-qa) | Is the completed work actually done? | QA-REPORT.md + GO/NO-GO |

## What it does

- **Every page, not a sample** — breadth-first crawl of the whole origin, reconciled against
  `sitemap.xml` to catch orphans and sitemap gaps
- **Per-page audit** — title, meta, canonical, headings, content depth, images, internal links,
  structured data, social tags, response time, duplicate detection
- **A defensible rating** — weighted 8-pillar score with the arithmetic shown, so anyone can
  recompute it from the crawl data
- **A plan, not advice** — prioritized items with affected URLs, effort, owner, expected score
  gain, and a verification step
- **Honest gaps** — unmeasured pillars are marked "not measured" and the weights renormalised,
  never padded with assumptions
- **Audit-only by default** — recommends fixes; does not edit the site unless asked

## The scoring model

| Pillar | Weight | Measures |
|--------|--------|----------|
| Indexability and crawl health | 20 | robots, noindex, canonicals, status codes, redirects |
| On-page optimisation | 20 | titles, meta descriptions, H1s, headings, alt text, URLs |
| Technical health | 15 | sitemaps, HTTPS, duplicates, site depth, broken links |
| Performance / Core Web Vitals | 15 | LCP, INP, CLS, TTFB, page weight |
| Structured data and SERP presentation | 10 | JSON-LD validity/coverage, OG, rich-result eligibility |
| Content quality and intent match | 10 | thin content, duplication, cannibalisation, E-E-A-T |
| Internal linking and architecture | 5 | orphans, click depth, anchor quality, hub coverage |
| Authority, local, and AI-search readiness | 5 | NAP, hreflang, entity clarity, answer extractability |

**Grade:** A 90-100 · B 75-89 · C 60-74 · D 40-59 · F below 40

## Repository structure

```
fable-seo/
├── SKILL.md                          # Lean audit router — start here
├── findings-template.json            # Machine-readable findings
├── scripts/
│   ├── crawl.mjs                     # Phase 1-2 — crawl every page, extract signals, score pages
│   └── score.mjs                     # Phase 7 — pillar breakdown, site score, grade
└── references/
    ├── crawl-methodology.md          # Phase 1 — scope, JS rendering, auth, rate limits
    ├── page-audit-checklist.md       # Phase 2 — per-page checks + severities
    ├── technical-seo.md              # Phase 3 — indexability, redirects, sitemaps
    ├── content-eeat.md               # Phase 4 — intent, thin/duplicate content, E-E-A-T
    ├── local-multilingual.md         # Phase 4-5 — local SEO, EN/AR, hreflang, RTL
    ├── structured-data.md            # Phase 5 — Schema.org + SERP presentation
    ├── ai-search-readiness.md        # Phase 5 — AI/answer-engine visibility (GEO)
    ├── performance-cwv.md            # Phase 6 — Core Web Vitals evidence
    ├── scoring-model.md              # Phase 7 — weights, grading, recomputation
    ├── action-plan.md                # Phase 7 — prioritisation + roadmap format
    ├── report-template.md            # Phase 7 — SEO-AUDIT.md structure
    ├── claude-seo-integration.md     # Optional deep-dive library routing
    └── prompts.md                    # Cursor / Paperclip invocation templates
```

## Install

### Cursor

```bash
git clone https://github.com/prabi82/fable-seo.git
# Copy SKILL.md + references/ + scripts/ into your agent skills library
```

### Paperclip AI

1. Add this repo to your company skill library
2. Attach `fable-seo` to an **SEO Specialist** agent
3. Route post-build, pre-launch website tasks here — see `references/prompts.md`
4. After fixes ship, route to a **QA Engineer** with
   [fable-qa](https://github.com/prabi82/fable-qa) to verify the Critical/High items landed

## Quick start

```
Use fable-seo to audit https://example.com.

Phase 0 scope → Phase 1 crawl every page → Phase 2 per-page audit →
Phases 3-6 technical, content, structured data, performance →
Phase 7 score + SEO-ACTION-PLAN.md.

Deliver SEO-AUDIT.md with the 0-100 score and pillar arithmetic, PAGE-INVENTORY.md,
and SEO-ACTION-PLAN.md. Audit only — do not edit the site.
```

### Crawl (Phases 1-2)

```bash
node scripts/crawl.mjs https://example.com
node scripts/crawl.mjs https://example.com --max 500 --delay 300 --out crawl-report.json
node scripts/crawl.mjs https://example.com --json          # raw JSON to stdout
node scripts/crawl.mjs https://example.com --csv page-inventory.csv
```

Requires **Node 18+** (global `fetch`). No npm install, no dependencies.

Options: `--max` page cap (default 200), `--delay` ms between requests (default 250),
`--timeout` per request ms (default 15000), `--include-subdomains`, `--ignore-robots`
(only with the site owner's permission), `--out`, `--csv`, `--json`.

### Score (Phase 7)

```bash
node scripts/score.mjs crawl-report.json
node scripts/score.mjs crawl-report.json --json
```

Prints the pillar breakdown, the weighted site score, the grade, and which pillars were not
measured from crawl data alone (performance field data and off-page authority always need an
external tool).

## Deliverables

| File | Contents |
|------|----------|
| `SEO-AUDIT.md` | Scope, coverage, scorecard with arithmetic, findings by pillar, limitations |
| `PAGE-INVENTORY.md` | Every page with score and top issues (`page-inventory.csv` for large sites) |
| `SEO-ACTION-PLAN.md` | Prioritized fixes with affected URLs, effort, owner, expected gain |
| `crawl-report.json` | Raw crawl data so the audit is reproducible |
| `seo-findings.json` | Machine-readable findings (optional) |

## Working with claude-seo

[claude-seo](https://github.com/AgriciDaniel/claude-seo) is a large SEO command library. fable-seo
owns the methodology, the scoring model, and the verdict; claude-seo can be loaded on demand as a
deep-dive technique library for specific analyses. See `references/claude-seo-integration.md`.
Neither is required by the other.

## Deliberately not included

- No rank tracking, backlink index, or traffic estimates — fable-seo never reports numbers it
  cannot measure; connect Search Console or a rank tracker and feed the data in
- No automatic content generation or link building
- No site edits during an audit — implementation is a separate, explicitly requested task

## License

Use freely within your agent workflows.

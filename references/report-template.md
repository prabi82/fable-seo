# SEO-AUDIT.md template (Phase 7)

Structure for the main deliverable. Adapt section depth to the site, but never drop the
scorecard arithmetic, the coverage numbers, or the limitations section.

---

```markdown
# SEO Audit — {Site name}

**URL:** https://example.com
**Audited:** {date}
**Auditor:** {agent/person}
**Method:** fable-seo — full-site crawl, per-page audit, weighted 8-pillar scoring
**Data sources:** crawl-report.json{, Google Search Console, PageSpeed Insights, …}

## Verdict

**Score: 56 / 100 — Grade D — Poor, significant visibility loss**

{Two or three sentences: the single biggest cause of the score, the most valuable fix, and
what is achievable. Written for the business owner, not the developer.}

| Pillar | Weight | Score | Weighted |
|--------|--------|-------|----------|
| Indexability and crawl health | 20 | 65 | 13.7 |
| On-page optimisation | 20 | 48 | 10.1 |
| Technical health | 15 | 72 | 11.4 |
| Performance (estimated, lab) | 15 | 55 | 8.7 |
| Structured data and SERP | 10 | 20 | 2.1 |
| Content quality and intent | 10 | 61 | 6.4 |
| Internal linking and architecture | 5 | 70 | 3.7 |
| Authority / local / AI readiness | 5 | not measured | excluded |
| **Site score** | **95 measured** | | **56** |

## Scope and coverage

| Item | Value |
|------|-------|
| Origin audited | https://example.com |
| Pages discovered | 184 |
| Pages crawled | 150 (cap: 200) |
| Indexable 200s | 128 |
| Excluded | 12 robots-disallowed, 22 non-HTML |
| Rendering | Server-rendered HTML {or: JS-rendered — rendering crawl used} |
| Platform | {WordPress 6.x / Next.js / plain PHP} |

## Top findings

| # | Finding | Severity | Pages | Pillar |
|---|---------|----------|-------|--------|
| 1 | {…} | Critical | 12 | Indexability |
| 2 | {…} | High | 47 | On-page |

## Findings by pillar

### Indexability and crawl health — 65/100

**F-01 — {Title}** · Critical · {n} pages

- **Observed:** {quote the directive, header, or status}
- **Affected:** {URLs or counted group}
- **Impact:** {what it costs in plain language}
- **Fix:** {concrete change} → see action plan `S-00x`

{Repeat per finding. Then the same structure for:}

### On-page optimisation — 48/100
### Technical health — 72/100
### Performance — 55/100 (estimated)
### Structured data and SERP presentation — 20/100
### Content quality and intent match — 61/100
### Internal linking and architecture — 70/100
### Authority, local, and AI-search readiness — not measured

## Page inventory summary

Full inventory: `PAGE-INVENTORY.md` / `page-inventory.csv`.

| Band | Pages | Meaning |
|------|-------|---------|
| 90-100 | 4 | Healthy |
| 75-89 | 21 | Minor gaps |
| 60-74 | 46 | Needs work |
| 40-59 | 38 | Poor |
| 0-39 | 19 | Critical |

**Worst 10 pages**

| URL | Score | Top issues |
|-----|-------|------------|
| /services | 28 | title-duplicate, meta-description-missing, thin-content |

## Action plan

Full plan: `SEO-ACTION-PLAN.md`.

| Stage | Items | Effort | Projected score |
|-------|-------|--------|-----------------|
| Quick wins (week 1) | 8 | ~12h | ~68 (C) |
| Structural (weeks 2-6) | 11 | ~9d | ~84 (B) |
| Ongoing | 5 | monthly | maintain |

## Limitations — what was not measured

State plainly. This section protects the audit's credibility.

- No Google Search Console access — impressions, clicks, positions, and index coverage not verified
- No field Core Web Vitals (insufficient CrUX traffic) — performance scored from lab data, marked estimated
- No backlink tool — off-page authority not measured; pillar excluded and weights renormalised
- Crawl capped at 200 of 184 discovered URLs {or: n pages excluded because …}
- Google Business Profile reviewed manually on {date}; not reproducible from crawl data

## Appendix

- `crawl-report.json` — raw crawl data (reproduces every mechanical finding)
- `page-inventory.csv` — every page with score and issues
- `seo-findings.json` — machine-readable findings
- Tools used and versions/dates
```

---

## Writing rules

- **Verdict first.** The reader gets the score and the reason in the first ten lines.
- **Business language up top, technical detail below.** The owner reads the verdict; the
  developer reads the findings.
- **Every finding names URLs.** No exceptions.
- **Quote the evidence.** The directive, header, or markup as observed — not a paraphrase.
- **Separate observed from inferred.** "12 pages carry `noindex`" is observed. "This is why
  traffic fell in March" is a hypothesis; label it as one. If you compare traffic periods,
  note any overlapping Google [core](https://developers.google.com/search/updates/core-updates)
  or [spam](https://developers.google.com/search/docs/ranking/spam-updates) update rollout
  from the [Search Status Dashboard](https://status.search.google.com/) using only dates
  verified there.
- **No invented numbers.** If you did not measure traffic, rankings, or backlinks, they belong
  only in the limitations section.
- **Show the arithmetic.** The scorecard table must let the reader recompute the total.

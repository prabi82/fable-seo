# Scoring model (Phase 7)

The rating must be **reproducible**. Anyone with `crawl-report.json` should be able to
recompute the same number. This file is the specification; `scripts/score.mjs` is the
implementation. If you change one, change the other.

## Two levels of score

1. **Page score (0-100)** — per URL, from `page-audit-checklist.md`. Starts at 100, subtracts
   severity penalties, clamps to 0-100.
2. **Site score (0-100)** — weighted composite of eight pillars. This is the headline rating.

## Pillar weights

| Pillar | Weight | Why |
|--------|--------|-----|
| Indexability and crawl health | 20 | A page that cannot be indexed cannot rank. Nothing else matters first. |
| On-page optimisation | 20 | Titles, meta, headings, alt — the highest-volume, most fixable surface. |
| Technical health | 15 | Sitemaps, HTTPS, duplicates, broken links. Foundation quality. |
| Performance / Core Web Vitals | 15 | Ranking factor and the largest conversion lever. |
| Structured data and SERP presentation | 10 | Click-through and entity understanding. |
| Content quality and intent match | 10 | Decides whether eligible pages actually rank. |
| Internal linking and architecture | 5 | Distributes authority; surfaces deep pages. |
| Authority, local, and AI-search readiness | 5 | Off-page and emerging surfaces. |

Total: 100.

## Pillar arithmetic

Each pillar owns a set of issue codes (see `score.mjs` → `PILLARS`). For every indexable
200-status HTML page, sum the penalties of that pillar's issues on that page, capped at
**30 per page**:

```
pagePenalty_p = min(30, Σ severityPenalty(issue) for issues in pillar)
pillarBase    = (1 − Σ pagePenalty_p / (pageCount × 30)) × 100
```

Severity penalties: Critical 15, High 8, Medium 4, Low 2.

The per-page cap stops one catastrophic page from zeroing a pillar for an otherwise healthy
site, and keeps the score proportional to **how widespread** a problem is.

### Site-level adjustments

Some problems are site-wide, not per-page. These apply after the base calculation:

| Pillar | Adjustment | Condition |
|--------|-----------|-----------|
| Indexability | −10 | No robots.txt |
| Technical | −15 | No XML sitemap found |
| Technical | up to −12 | ≥10% of crawled pages missing from the sitemap |
| Technical | −20 | Not all URLs served over HTTPS |
| Technical | up to −15 | Broken internal links (−1 each) |
| Architecture | up to −20 | Orphaned pages (−2 each) |
| Architecture | −8 | Deepest page more than 5 clicks from home |
| Structured data | up to −20 | Schema coverage below 100% (−1 per 5% missing) |
| Content | up to −20 | Duplicate content groups (−4 each) |

Each pillar is clamped to 0-100 after adjustments.

### Weighted composite

```
siteScore = Σ (pillarScore × weight) / Σ (weight of measured pillars)
```

## Not-measured pillars

A crawl cannot see field Core Web Vitals or off-page authority. The rule is absolute:

> Never assign a score to a pillar you did not measure. Mark it **not measured**, exclude its
> weight, and renormalise the remainder.

`score.mjs` does this automatically:

- **Authority, local, and AI-search readiness** is always excluded unless you supply
  `--authority N` from real data (backlink tool, GBP review, AI citation check).
- **Performance** is scored from server response times and labelled **estimated**. Replace it
  with a real measurement via `--cwv N` (PSI score for lab, or % of URLs passing CWV for field).
- **Content** is scored from mechanical signals only (thin, duplicate) and is labelled partial —
  intent match and E-E-A-T remain manual judgement you must state in the report.

Always print which pillars were excluded and why. A score of 71 over 80 measured weight is
honest; a score of 71 with an invented performance number is not.

## Grades

| Grade | Score | Verdict |
|-------|-------|---------|
| **A** | 90-100 | Healthy — maintain and monitor |
| **B** | 75-89 | Solid foundation with fixable gaps |
| **C** | 60-74 | Underperforming — structural work needed |
| **D** | 40-59 | Poor — significant visibility loss |
| **F** | 0-39 | Critical — the site is largely invisible to search |

## Reporting the score

Always show the table, never just the number:

| Pillar | Weight | Score | Weighted |
|--------|--------|-------|----------|
| Indexability and crawl health | 20 | 65 | 13.7 |
| On-page optimisation | 20 | 48 | 10.1 |
| Technical health | 15 | 72 | 11.4 |
| Performance (estimated) | 15 | 55 | 8.7 |
| Structured data and SERP | 10 | 20 | 2.1 |
| Content quality | 10 | 61 | 6.4 |
| Internal linking | 5 | 70 | 3.7 |
| Authority / local / AI | 5 | not measured | excluded |
| **Site score** | **95 measured** | | **56 / 100 — Grade D** |

## Expected gain per fix

The action plan promises score movement, so compute it the same way. To estimate the gain from
resolving an issue:

1. Remove that issue code from every affected page in the data.
2. Recompute the pillar and the weighted composite.
3. The difference is the expected gain.

Practically: a Medium issue (4 points) on 100% of pages recovers roughly 13% of that pillar's
base, which is `0.13 × weight` on the site score. State gains as **approximate** and rounded to
whole points — the model is a prioritisation instrument, not a forecast of traffic.

## What the score is not

- **Not a ranking prediction.** It measures how well the site is built for search, not what
  position it holds. A well-built site in a competitive market can still rank poorly.
- **Not comparable across tools.** Semrush, Ahrefs, and Lighthouse all score differently. Only
  compare fable-seo scores to previous fable-seo scores of the same site.
- **Not a substitute for Search Console.** When impressions and clicks are available, they
  outrank this model as evidence of what is actually happening.

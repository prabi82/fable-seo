# Per-page audit checklist (Phase 2)

Applied to **every** crawled page. `scripts/crawl.mjs` computes the mechanical checks and
assigns each page a 0-100 score; this file is the authority for what those codes mean and what
you must judge yourself.

## Scoring mechanics

Each page starts at 100. Every failed check subtracts its severity penalty. Score is clamped to
0-100.

| Severity | Penalty | Meaning |
|----------|---------|---------|
| Critical | 15 | Page cannot rank, or actively harms the site |
| High | 8 | Major ranking or click-through loss |
| Medium | 4 | Meaningful optimisation gap |
| Low | 2 | Polish; fix in bulk |

## Automated checks

### Indexability

| Code | Severity | Trigger |
|------|----------|---------|
| `unreachable` | Critical | Request failed or timed out |
| `server-error` | Critical | HTTP 5xx |
| `not-found` | Critical | HTTP 4xx |
| `noindex` | Critical | `noindex` in meta robots or `X-Robots-Tag` |
| `canonical-offsite` | Critical | Canonical points to another domain |
| `not-https` | Critical | Page served over HTTP |
| `redirect` | High | Internally linked URL returns 3xx |
| `redirect-chain` | High | More than one redirect hop |
| `canonical-mismatch` | Medium | Canonical differs from the page's own URL |
| `canonical-missing` | Medium | No canonical declared |

### Titles and meta

| Code | Severity | Trigger |
|------|----------|---------|
| `title-missing` | Critical | No `<title>` |
| `title-duplicate` | High | Identical title on other pages |
| `title-short` / `title-long` | Medium | Outside 30-60 characters |
| `meta-description-missing` | High | No meta description |
| `meta-description-duplicate` | Medium | Shared with other pages |
| `meta-description-short` / `-long` | Medium | Outside 70-160 characters |

Length targets are guidance, not law — Google truncates by pixel width and rewrites often. A
compelling 68-character title beats a padded 59-character one.

### Structure and content

| Code | Severity | Trigger |
|------|----------|---------|
| `h1-missing` | High | No H1 |
| `thin-content` | High | Under 150 words |
| `duplicate-content` | High | Near-identical body text elsewhere |
| `h1-multiple` | Medium | More than one H1 |
| `low-content` | Medium | 150-300 words |
| `h2-missing` | Low | No H2s on a page over 300 words |

Word count is a proxy, never a target. A 120-word contact page is correct; a 1,200-word
service page that answers nothing is still thin. Override the mechanical verdict in Phase 4
when the page genuinely serves its intent, and say why.

### Media, mobile, markup

| Code | Severity | Trigger |
|------|----------|---------|
| `alt-missing` | High | 50%+ of images lack `alt` |
| `viewport-missing` | High | No mobile viewport meta |
| `schema-invalid` | High | JSON-LD that does not parse |
| `alt-partial` | Medium | Some images lack `alt` |
| `schema-missing` | Medium | No JSON-LD at all |
| `lang-missing` | Medium | No `lang` on `<html>` |
| `img-dimensions` | Low | Images without width/height (CLS risk) |
| `og-incomplete` | Low | Missing Open Graph title or image |
| `charset-missing` | Low | No charset declared |

Decorative images correctly use `alt=""` — that is a present, empty alt, not a missing one.

### Links, depth, speed

| Code | Severity | Trigger |
|------|----------|---------|
| `orphan` | High | Zero internal links point to the page |
| `slow-response` | High / Medium | Over 2500ms / over 1200ms |
| `few-internal-links` | Medium | Fewer than 3 internal links out |
| `deep-page` | Medium | 4+ clicks from the homepage |
| `too-many-links` | Low | Over 200 internal links out |
| `url-format` | Low | Uppercase, underscores, or spaces in the path |

## Manual judgement (the crawler cannot do this)

For every significant page — and always for the homepage, top services, and conversion pages:

1. **Intent match.** What query should this page win? Does the content answer that query in
   the first screen, or bury it under company history?
2. **Title truthfulness.** Does the title describe this page specifically, or is it a template
   with the brand name doing all the work?
3. **Cannibalisation.** Do two or more pages target the same query? Decide which one wins and
   whether the others merge, redirect, or re-target.
4. **Uniqueness of value.** Beyond boilerplate, what does this page say that competitors do
   not? If nothing, that is a content finding regardless of word count.
5. **Conversion path.** Does the page give a clear next step, and is that step linked with
   descriptive anchor text?
6. **Heading logic.** Does H1 → H2 → H3 form a real outline, or are headings chosen for styling?
7. **Does this page deserve to exist?** Merging five thin pages into one strong page usually
   beats optimising all five.

Record manual findings alongside the automated ones in `PAGE-INVENTORY.md`, marked `manual`
so the reader can tell them apart from mechanical checks.

## Page inventory output

One row per URL:

| Column | Notes |
|--------|-------|
| URL | Full, normalised |
| Status | HTTP status |
| Score | 0-100 from this checklist |
| Depth | Clicks from home |
| Inlinks | Internal links pointing here |
| Words | Body word count |
| Top issues | Critical and High codes |

Sort ascending by score — worst first. Above ~150 pages, put every row in
`page-inventory.csv` and keep the worst 40 plus grouped patterns in the markdown, so the
document stays readable.

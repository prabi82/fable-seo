# Crawl methodology (Phase 1)

The brief is **every page**, not a sample. This file defines what "every page" means, how to
get there safely, and when the default crawl will lie to you.

## Scope decisions before you crawl

| Question | Why it matters |
|----------|----------------|
| Which origin is canonical? | `http`, `https`, `www`, non-`www` must resolve to one canonical host. Crawl the canonical one and test the others redirect. |
| Production or staging? | Staging is often `noindex` by design — auditing it produces false Critical findings. Confirm which you were given. |
| Subdomains in scope? | `blog.example.com` is a separate crawl target. Include with `--include-subdomains` only if the client owns and cares about it. |
| Gated content? | Member/customer areas usually should not be indexed. Confirm intent rather than reporting them as blocked pages. |
| Rendered client-side? | See "JavaScript rendering" below. This is the single biggest source of wrong audits. |

## Running the crawl

```bash
node scripts/crawl.mjs https://example.com --max 300 --delay 300 --out crawl-report.json --csv page-inventory.csv
```

Defaults: 200 pages, 250ms between requests, 15s timeout, same host only, robots.txt obeyed.

| Flag | Use when |
|------|----------|
| `--max N` | Large site. Raise deliberately; always state the cap in the report. |
| `--delay MS` | Production host on shared hosting — raise to 500-1000ms. Never hammer a live site. |
| `--include-subdomains` | The client's content genuinely spans subdomains. |
| `--ignore-robots` | Only with the owner's explicit permission, to prove what robots.txt is hiding. |
| `--timeout MS` | Slow server; raise before concluding pages are unreachable. |

The crawler seeds from the start URL **and** every URL in `sitemap.xml`, so pages that exist
but are not linked still get crawled — that is how orphans are detected.

## Coverage reconciliation (do not skip)

After the crawl, state four numbers in the report:

1. **Discovered** — URLs found by links plus sitemap
2. **Crawled** — actually fetched
3. **Excluded** — robots-disallowed, non-HTML, off-origin, over the cap
4. **Indexable 200s** — the denominator for most percentages

Then reconcile against the sitemap:

- **Orphans** — in the sitemap, reachable, but zero internal links point to them. They rank
  poorly because the site itself signals they do not matter.
- **Sitemap gaps** — crawled, indexable, but absent from the sitemap. Slower discovery,
  especially on new or deep pages.

If discovered greatly exceeds the cap, say so plainly: "crawl capped at 300 of ~1,400
discovered URLs; findings extrapolate from the crawled set."

### Host variants in the results

The crawler treats `www` and non-`www` as the same site, and follows whichever scheme the
internal links use. So if a site links to `http://www.example.com/about` from
`https://example.com/`, both appear in the crawl.

That is deliberate — it is how the **host consolidation** failure surfaces, and it produces
real findings (`not-https`, duplicate titles, duplicate content across variants). Read it as
one finding, not several: "internal links point to the `http://www` variant, so the same
content is reachable on multiple hosts with no canonical." Do not report the duplicate titles,
duplicate content, and HTTP findings as four independent problems when one redirect and one
link fix resolves them all.

## JavaScript rendering

The crawler fetches raw HTML. It does not execute JavaScript. For a React/Vue/Angular SPA
without server rendering, the raw HTML may contain almost no content.

**Detection:** average word count near zero, missing H1s across nearly all pages, few internal
links, but the pages look fine in a browser.

**If detected, stop and switch approach.** Do not report "no content" findings from an
unrendered crawl. Options, in order of preference:

1. Ask whether SSR/SSG is enabled. If the framework supports it and it is off, that is itself
   the finding — and usually the single highest-impact one on the whole audit.
2. Re-crawl with a rendering agent (browser automation) and compare rendered versus raw HTML.
3. Use Google Search Console's URL Inspection "rendered HTML" for a sample of key templates.

Always report the **raw-HTML** state as well: Googlebot renders JS, but slower and less
reliably, and social/AI crawlers frequently do not render at all.

## Rate limiting and etiquette

- Obey `robots.txt` by default; the crawler does this automatically.
- Keep concurrency at one request at a time (the crawler is sequential by design).
- Raise `--delay` on shared hosting or when you see response times climbing during the crawl.
- Identify honestly via the default user agent; do not impersonate Googlebot except in a
  deliberate, permitted cloaking test.
- If the site starts returning 429 or 503, stop, lower the rate, and note it — that rate
  limiting also affects real search crawlers and belongs in the report.

## Authenticated areas

Only crawl behind a login when the client asks and provides credentials. Member areas are
usually intentionally non-indexable; treat them as a UX/content review, not an SEO one, and
keep them out of the score unless they are meant to rank.

## What the crawler cannot tell you

Bring these in from other sources, or mark them not measured:

| Signal | Source |
|--------|--------|
| Impressions, clicks, average position, actual queries | Google Search Console |
| Generative AI impressions, clicks, CTR (API: `scope: generativeAi`; no query/position); query groups | Search Console generative AI performance + Insights; [Search Analytics API](https://developers.google.com/search/blog/2026/12/search-console-api-ai-platforms) |
| Indexed vs submitted counts, index coverage errors | Search Console |
| Real user Core Web Vitals (field data) | CrUX / PageSpeed Insights / RUM |
| Backlinks, referring domains, authority | Ahrefs / Semrush / Moz |
| Local pack visibility, reviews, GBP completeness | Google Business Profile |
| Competitor gaps | Manual SERP review for target queries |

Never estimate these numerically. "Not measured" is a valid, honest audit result.

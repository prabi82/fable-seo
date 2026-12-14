# Performance and Core Web Vitals (Phase 6)

Speed is a ranking factor, but its larger effect is on conversion and crawl efficiency. The
crawler's response times are a **first signal only** — they measure server response, not what a
user experiences.

## Field data versus lab data

| Type | Source | Meaning |
|------|--------|---------|
| **Field** | CrUX, PageSpeed Insights "real users", RUM | What real visitors experienced over 28 days. This is what Google uses. |
| **Lab** | Lighthouse, PSI "diagnose performance", WebPageTest | A simulated run on one device. Useful for diagnosis, not for grading. |

Never present a lab score as field data. If the site has too little traffic for CrUX (very
common for new or small sites), say "no field data available" and score performance from lab
measurements marked **estimated**.

### CrUX caveats (SPAs and month-over-month comparisons)

CrUX publishes **experimental** Core Web Vitals that include **soft navigations** (common on
SPAs). They can look much better than classic full-page-load metrics for the same origin
([CrUX release notes](https://developer.chrome.com/docs/crux/release-notes); experimental
metrics in PSI/CrUX API as of late 2026). Official pass/fail grading still uses the standard
metrics until Google completes the planned migration (currently targeted around **May 2027** per
CrUX announcements). When auditing a heavy SPA, note both if tools expose them — do not claim
field CWV pass/fail from soft-nav variants alone.

Origin-level CrUX pass rates also move when the eligible population or measurement mix shifts,
even if individual URLs did not change (e.g. November 2026 dataset, published early December
2026, showed web-wide LCP gains without a single attributed cause). Compare your own URL- or
template-level RUM/PSI field slices before crediting a deploy with a CrUX-only uplift.

## What to measure

Run PageSpeed Insights or Lighthouse on the **top five templates**, not just the homepage:
home, a service/category page, a listing page, a detail page, and contact. Test mobile
primarily — indexing is mobile-first.

| Metric | Good | Needs work | Poor | What it reflects |
|--------|------|------------|------|------------------|
| LCP | ≤ 2.5s | 2.5-4.0s | > 4.0s | When the main content appears |
| INP | ≤ 200ms | 200-500ms | > 500ms | Responsiveness to interaction |
| CLS | ≤ 0.1 | 0.1-0.25 | > 0.25 | Visual stability |
| TTFB | ≤ 0.8s | 0.8-1.8s | > 1.8s | Server + network latency |

Record each with the URL, device, date, and whether it is field or lab.

## Feeding the score

`scripts/score.mjs` estimates the performance pillar from crawl response times and labels it
`estimated`. Once you have real measurements, supply them:

```bash
node scripts/score.mjs crawl-report.json --cwv 62
```

Derive the 0-100 value from your measurements: the PSI performance score for lab, or the
percentage of URLs passing all three Core Web Vitals for field data. State in the report which
you used.

## Causes visible in the crawl data

The crawler records `htmlBytes`, `externalScripts`, `inlineScripts`, `stylesheets`, image
counts, `missingDimensions`, `lazy`, `modernFormats`, `contentEncoding`, and `cacheControl`.
Common culprits:

| Symptom | Likely cause | Fix |
|---------|--------------|-----|
| High TTFB | Slow server, no caching, heavy queries, shared hosting | Page cache, DB indexes, better host/CDN |
| Poor LCP | Huge hero image, render-blocking CSS/JS, slow fonts | Compress and size images, preload the LCP image, inline critical CSS, `font-display: swap` |
| Poor CLS | Images without dimensions, injected banners, late web fonts | Set width/height or `aspect-ratio`, reserve space for ads/consent bars |
| Poor INP | Heavy JS, long tasks, too many third parties | Split bundles, defer non-critical JS, remove unused tag-manager tags |
| Large HTML | Inlined data or bloated builder markup | Trim page builder output, paginate |
| No compression | `content-encoding` absent | Enable gzip/brotli |
| No caching | `cache-control` missing on assets | Long max-age with hashed filenames |

## Image checklist

Images are the most common single cause of poor mobile performance:

- Serve WebP/AVIF with fallbacks (crawler counts `modernFormats`)
- Size to actual display dimensions; never scale a 4000px photo in CSS
- `width` and `height` (or `aspect-ratio`) on every image to prevent CLS
- `loading="lazy"` below the fold — never on the LCP image
- `srcset`/`sizes` for responsive delivery

## Third-party scripts

Audit every external script. Chat widgets, heat maps, multiple analytics, and ad pixels
frequently cost more than every other optimisation gains. List each with its purpose and
weight, and recommend removing anything nobody uses.

## Reporting

For every performance finding, give: the URL and template tested, the metric and value, field
or lab, the identified cause with evidence from the markup, the specific fix, and the expected
improvement as a range — never a precise promise like "LCP will drop to 1.9s".

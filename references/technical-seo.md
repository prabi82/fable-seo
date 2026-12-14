# Technical SEO and indexability (Phase 3)

Site-wide checks that the per-page pass cannot see. A page can be perfectly optimised and still
never rank because the site around it blocks, duplicates, or hides it.

## 1. robots.txt

Fetch `/robots.txt` directly and read it line by line.

- Does it exist? A missing file is not fatal but is a signal of neglect.
- Is anything important disallowed? The classic disasters: `Disallow: /` left from staging,
  or blocking `/wp-content/`, `/assets/`, `/css/`, `/js/` — which prevents rendering and can
  wreck mobile usability evaluation.
- Is the sitemap declared (`Sitemap: https://…/sitemap.xml`)?
- Does it try to use `Disallow` to deindex? It does not work — a disallowed URL can still be
  indexed without content. Use `noindex` for removal, `Disallow` for crawl budget.
- Are there rules for AI crawlers (`GPTBot`, `ClaudeBot`, `PerplexityBot`, `CCBot`)? Whether
  to allow them is a business decision — surface it, do not decide it silently.

### Meta robots and AI surfacing (Google and Bing)

For Google Search generative AI features, eligibility follows normal indexing, snippet, and
Search Console **Search generative AI features** inclusion — not separate `llms.txt` files
([AI optimization guide](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide)).

On **Bing and Copilot**, several meta directives change grounding/citation behaviour (not just
snippet display):

| Directive | Effect on Bing/Copilot (per Bing guidelines) |
|-----------|-----------------------------------------------|
| `NOARCHIVE` | Content not used in Copilot responses or grounding results |
| `NOCACHE` | Copilot may use only URL, title, and snippet |
| `DATA-NOSNIPPET` / `NOSNIPPET` | May reduce caption/citation quality |

Flag accidental `NOARCHIVE` or `NOCACHE` on content the client wants cited in Copilot. This is
separate from `Google-Extended` / training controls in `robots.txt`.

## 2. Indexability

- `noindex` in meta robots or `X-Robots-Tag` on pages that should rank — always Critical.
- Pages that *should* be `noindex` but are not: internal search results, tag archives with one
  item, filter/parameter permutations, thank-you pages, staging copies, print views.
- Confirm the canonical host: exactly one of `https://example.com` or `https://www.example.com`
  should serve 200; the other should 301 to it. Same for `http` → `https`.
- Trailing-slash consistency: `/about` and `/about/` must not both serve 200 with a self
  canonical.

## 3. Canonicals

- Every indexable page declares a self-referencing canonical, absolute, on the canonical host.
- Cross-domain canonicals are Critical unless there is a deliberate syndication arrangement.
- Canonical must not point to a redirecting or `noindex` URL — that is a contradictory signal.
- Paginated series: each page self-canonicals; do not canonical page 2+ to page 1.

## 4. Redirects

- Prefer a single 301 hop. Chains lose signal and slow crawling; the crawler reports
  `redirectHops`.
- No loops. Any loop is Critical.
- Permanent moves must use 301/308, not 302/307. Long-lived 302s are a common CMS default and
  a frequent finding.
- **Internal links must point at the final URL.** Linking to a URL that redirects wastes crawl
  budget on every crawl; the crawler flags these as `redirect`.
- After a redesign or migration, verify every old URL either 301s to its closest equivalent or
  deliberately 410s. Blanket-redirecting everything to the homepage is a known ranking killer.

## 5. Status codes and error handling

- Any internally linked 4xx is a broken link — fix the link or restore the page.
- 5xx on any page is Critical; check whether it is intermittent (load) or persistent.
- **Soft 404s:** a "not found" message returned with HTTP 200. Test a deliberately invalid URL
  such as `/this-page-does-not-exist-12345` and confirm it returns a real 404.
- The 404 page itself should be helpful: search, main navigation, and links to key sections.

## 6. XML sitemaps

- Present, valid XML, referenced in robots.txt, and submitted in Search Console.
- Contains **only** canonical, indexable, 200-status URLs. Sitemaps containing redirects,
  404s, or `noindex` URLs erode trust in the sitemap.
- `<lastmod>` reflects genuine content changes, not the build timestamp of every page.
- Under 50,000 URLs and 50MB per file; use a sitemap index above that. **Nested sitemap
  indexes are not supported** — the index must point only to URL sitemaps or other flat
  structures Google documents ([sitemaps guidance](https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview)).
- HTML sitemaps are fine for users but **cannot be submitted** in Search Console; only XML
  sitemaps count for discovery signals there.
- Compare against the crawl: sitemap gaps slow discovery, orphans indicate an internal
  linking failure.

## 7. Site architecture

- Every important page within **3 clicks** of the homepage.
- Navigation is crawlable HTML links. Menus that exist only in JavaScript or behind
  interaction may not be followed.
- URLs are readable, lowercase, hyphenated, and stable. Deep folder nesting adds no ranking
  value but does add depth risk.
- Breadcrumbs on deep pages, with `BreadcrumbList` schema.
- Pagination uses real crawlable links, not infinite scroll alone.
- Faceted navigation must not generate unbounded indexable URL permutations.

## 8. Duplicate and parameter handling

- Tracking parameters (`?utm_*`) should never create indexable duplicates — canonicals handle
  this; the crawler strips them when normalising.
- Session IDs in URLs are a legacy but fatal pattern.
- Sorting/filtering parameters need canonicals to the clean URL or a `noindex`.
- Same content on multiple paths (`/services/freight` and `/freight`) needs one canonical
  winner and a 301 from the loser.

## 9. HTTPS and delivery

- Valid certificate covering all served hostnames, not expiring within 30 days.
- No mixed content: images, scripts, or styles loaded over `http` on an `https` page.
- HSTS present for production sites.
- Compression (gzip/brotli) and sensible `Cache-Control` on static assets — the crawler
  records both response headers.

## 10. International and mobile

- `hreflang` correctness is covered in `local-multilingual.md`.
- Mobile: responsive viewport meta on every page, no horizontal overflow, tap targets and
  font sizes usable. Google indexes mobile-first — a desktop-only site is a Critical finding.

## Evidence to capture

For every finding in this phase, record: the URL(s) affected, the exact directive or header
observed (quote it), and the reproduction step (`curl -I https://…`). Screenshots of Search
Console coverage errors are strong evidence when the client has granted access.

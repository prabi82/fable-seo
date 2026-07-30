# Local and multilingual SEO (Phases 4-5)

For regional service businesses — the typical Oman/GCC client — local signals and Arabic/English
parity often move the needle more than any on-page tweak.

## Local SEO

### NAP consistency

Name, Address, Phone must be **byte-identical** everywhere: site footer, contact page,
`LocalBusiness` schema, Google Business Profile, and directories. Variations ("LLC" vs "L.L.C.",
different phone formats, old suite numbers) split the entity and weaken local ranking.

Check: footer, contact page, schema, and any location pages. Report every variant found.

### Google Business Profile

Cannot be crawled — request access or review the public listing manually:

| Element | Check |
|---------|-------|
| Categories | Primary category matches the core service |
| Hours | Correct, including Ramadan/holiday variations |
| Photos | Recent, real, geotagged where possible |
| Services/products | Populated, matching site services |
| Reviews | Volume, recency, and whether the business replies |
| Posts | Any activity at all |
| Website link | Points to the canonical https URL, not a redirect |

### Location pages

One page per genuine location, each with a unique address, embedded map, local phone, staff or
photos from that location, and content that differs beyond the city name. Templated
city-swapped pages are a duplicate-content and quality risk (see `content-eeat.md`).

### Local content and citations

- Service-area terminology that matches how locals search (Muscat, Sohar, Salalah, Duqm)
- Presence in local directories, chambers of commerce, and industry associations
- Consistent NAP in every citation

## Multilingual (EN/AR)

### hreflang

Required when the same content exists in multiple languages.

```html
<link rel="alternate" hreflang="en" href="https://example.com/services" />
<link rel="alternate" hreflang="ar" href="https://example.com/ar/services" />
<link rel="alternate" hreflang="x-default" href="https://example.com/services" />
```

Rules that are broken constantly:

1. **Return links are mandatory.** If EN points to AR, AR must point back to EN. One-way
   annotations are ignored.
2. **Self-reference.** Each page includes an `hreflang` entry for itself.
3. **Absolute URLs**, on the canonical host.
4. **Correct codes.** `ar`, `en`, or language-region (`ar-OM`, `en-AE`). Never a country code
   alone — `om` is not a language.
5. **`x-default`** for the fallback/selector page.
6. **Canonical must agree.** An Arabic page canonicalising to the English URL removes it from
   the index; a frequent and severe finding.

The crawler records `hreflang` values per page; verify reciprocity across the pairs.

### URL structure

Prefer subdirectories (`/ar/`) for a single site — simplest to maintain and consolidates
authority. Subdomains and ccTLDs are valid but heavier. Never switch language by cookie or IP
alone with one URL: crawlers see only one version, and users cannot share a language-specific
link.

### Translation quality

- Machine translation left unedited is a quality risk, especially for Arabic.
- Translate the whole page — titles, meta descriptions, alt text, form labels, error messages,
  and buttons. Half-translated pages are a common finding.
- Keyword research must be done natively in Arabic; a literal translation of an English keyword
  is usually not what Arabic speakers actually search.

### RTL correctness

Arabic pages need `dir="rtl"` and `lang="ar"` on `<html>` (the crawler records both). Verify:

- Layout mirrors correctly — navigation, icons, arrows, form alignment
- Logical CSS properties (`margin-inline-start`) rather than hardcoded left/right
- Numerals, dates, and phone numbers render correctly
- The language switcher is visible on every page and links to the equivalent page, not the
  homepage

### Duplicate risk

EN and AR versions of the same content are not duplicates when `hreflang` is correct. Without
it, engines may pick one and drop the other.

## Findings format

Name the exact URLs and quote the observed markup. For GBP items, note that they were reviewed
manually and on what date, since they are not reproducible from the crawl data.

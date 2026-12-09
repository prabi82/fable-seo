# Structured data and SERP presentation (Phase 5)

Structured data does not directly boost rankings. It changes how the result **looks**, which
changes click-through — and it tells engines what entities the page is about, which
increasingly matters for AI answers.

## Validate what exists first

The crawler reports `jsonLdTypes` per page and counts unparseable blocks (`schema-invalid`).
For anything present:

1. Confirm it parses (invalid JSON-LD is worse than none — it is ignored, and it signals rot).
2. Confirm the type matches the page. `Product` schema on a service page is a misrepresentation.
3. Confirm required properties exist for the rich result being targeted.
4. Confirm the markup matches visible content. Marking up reviews or prices that do not appear
   on the page is a guidelines violation and can trigger manual action.
5. Verify with Google's Rich Results Test and Schema.org validator; record the result.

Use **JSON-LD** in the `<head>`. Microdata and RDFa still work but are harder to maintain.

## Recommended coverage by page type

| Page | Schema | Key properties |
|------|--------|----------------|
| All pages | `WebSite`, `Organization` (once, sitewide) | name, url, logo, sameAs, contactPoint |
| Home (local business) | `LocalBusiness` or a subtype | name, address, geo, telephone, openingHoursSpecification, priceRange |
| Service pages | `Service` | name, description, provider, areaServed, serviceType |
| Products | `Product` + `Offer` | name, image, description, sku, price, priceCurrency, availability |
| Articles / news | `Article` or `NewsArticle` | headline, image, datePublished, dateModified, author |
| Deep pages | `BreadcrumbList` | itemListElement with position, name, item |
| FAQ sections | `FAQPage` | mainEntity with Question/acceptedAnswer — see note below |
| Events | `Event` | name, startDate, location, offers |
| Contact | `ContactPoint` | telephone, contactType, areaServed, availableLanguage |
| Team/authors | `Person` | name, jobTitle, worksFor, sameAs |

Only mark up what the page genuinely contains.

### FAQPage and Google rich results

Google **retired the FAQ rich result** in Search on **7 May 2026**. `FAQPage` markup no longer
produces an expandable FAQ display in Google Search results.

Still worth auditing when the page has a real FAQ section:

- Invalid or hidden FAQ markup remains a guidelines violation.
- Valid `FAQPage` can still help entity and answer clarity (including generative AI features
  that cite page content) — but do **not** recommend FAQ schema primarily to "win" a Google
  rich result that no longer exists.

Source: [Google Search Central documentation updates (May 2026)](https://developers.google.com/search/updates).

## Entity consistency

`Organization` should appear once sitewide with consistent name, logo, address, and `sameAs`
links to real social and directory profiles. Inconsistent business names or addresses across
pages weaken entity recognition — the same problem as NAP inconsistency in local SEO.

## Example: organisation plus local business

```json
{
  "@context": "https://schema.org",
  "@type": "LocalBusiness",
  "@id": "https://example.com/#organization",
  "name": "Example Logistics LLC",
  "url": "https://example.com",
  "logo": "https://example.com/assets/logo.png",
  "telephone": "+968-2400-0000",
  "address": {
    "@type": "PostalAddress",
    "streetAddress": "Building 12, Way 3045",
    "addressLocality": "Muscat",
    "addressCountry": "OM"
  },
  "openingHoursSpecification": [{
    "@type": "OpeningHoursSpecification",
    "dayOfWeek": ["Sunday","Monday","Tuesday","Wednesday","Thursday"],
    "opens": "08:00",
    "closes": "17:00"
  }],
  "sameAs": ["https://www.linkedin.com/company/example"]
}
```

## SERP presentation

Structured data is only part of how a result looks. Also review:

**Titles.** Written for the searcher, not the CMS. Front-load the differentiating term, keep
the brand at the end, and make every title unique. Google rewrites roughly a third of titles —
usually when they are keyword-stuffed, boilerplate, or mismatched to the page.

**Meta descriptions.** Not a ranking factor; a click-through factor. Write them as ad copy that
matches search intent, include the term the searcher used so it bolds, and give a reason to
click. Every indexable page needs a unique one.

**Open Graph and Twitter cards.** Control how links look when shared and in some AI/chat
surfaces. Minimum: `og:title`, `og:description`, `og:image` (1200x630), `og:url`, `og:type`,
and `twitter:card` = `summary_large_image`.

**Sitelinks and breadcrumbs.** Earned through clear architecture and `BreadcrumbList` markup,
not configurable directly.

## Common failures

| Failure | Consequence |
|---------|-------------|
| Schema present but unparseable | Silently ignored; zero benefit |
| Review/aggregateRating markup for reviews not on the page | Guidelines violation, possible manual action |
| Multiple conflicting `Organization` blocks | Entity confusion |
| `LocalBusiness` with an address that differs from the footer or GBP | Local ranking damage |
| Marked-up FAQs that do not appear on the page | Violation |
| Same `og:image` sitewide | Weak social CTR |
| Titles templated as "Home \| Brand", "Page \| Brand" | Wasted top-value real estate |

## Verification

Record for each: the page tested, the tool used (Rich Results Test / Schema validator), the
result, and whether the page is eligible for a rich result. Rich result eligibility is not a
guarantee of display — say "eligible", never "will show".

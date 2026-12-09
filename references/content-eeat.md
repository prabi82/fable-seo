# Content, intent, and E-E-A-T (Phase 4)

Technical fixes make a site eligible to rank. Content decides whether it does. This phase is
mostly human judgement — the crawler supplies word counts and duplicate clusters, you supply
the reasoning.

## 1. Map every page to an intent

Build a table: URL → primary query intent → intent type → verdict.

| Intent type | The visitor wants | Page should |
|-------------|-------------------|-------------|
| Informational | To understand something | Answer directly, then go deeper |
| Commercial | To compare options | Show differentiation, proof, comparisons |
| Transactional | To act now | Remove friction; obvious next step |
| Navigational | A specific page or brand | Be findable and unambiguous |

Pages with no identifiable intent are candidates for merging or removal. A site of 60 pages
where 20 have real intent outranks a site of 60 vague pages.

## 2. Thin content

The crawler flags under 150 words (High) and 150-300 (Medium). Apply judgement:

- **Legitimately short:** contact, thank-you, login, simple policy pages. Not findings.
- **Genuinely thin:** a service page with two sentences and a stock photo. The visitor learns
  nothing the competitor page does not say better.
- **Long but empty:** 900 words of "we are committed to excellence" answers nothing. Word count
  passes; the page still fails.

Prefer consolidation over inflation. Five thin pages on one topic usually become one strong
page plus 301s — that recovers link equity instead of splitting it.

### Scaled and fan-out pages

Google's generative AI systems can expand a query into related searches ("query fan-out").
Creating many near-duplicate pages targeting every imaginable variant — primarily to manipulate
rankings or AI citations — violates **scaled content abuse** in Google's spam policies and is
unlikely to earn durable visibility in either classic results or AI Overviews.

When you see large clusters of templated "long-tail" pages with little unique insight, treat them
like thin content: consolidate, differentiate with real expertise, or remove.

Source: [Optimizing for generative AI features](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide).

## 3. Duplicate and near-duplicate content

The crawler groups pages by content hash. Common causes:

- Location or service pages spun from one template with only the place name changed
- Product variants with identical descriptions
- Staging or alternate paths serving the same content
- Printer-friendly or AMP duplicates without canonicals

Fix by writing genuinely distinct content, canonicalising to one winner, or consolidating with
301s. Duplicated "local" pages that differ only by city name are both a ranking and a quality
risk.

## 4. Keyword cannibalisation

Two pages competing for one query split signals and confuse the engine about which to rank.

To detect without rank data: group pages by near-identical titles/H1s, look for overlapping
topics in the inventory, and check whether internal anchor text for one query points to
several different URLs. With Search Console access, look for one query returning different
landing pages over time — that is the definitive signal.

Resolution: pick the winner, consolidate the rest into it with 301s, or re-target the losers
to genuinely distinct sub-topics, then align internal anchors to the winner.

## 5. E-E-A-T signals

Experience, Expertise, Authoritativeness, Trust. Judge what a sceptical visitor sees:

| Signal | Look for |
|--------|----------|
| Experience | Real project examples, photos of actual work, case studies with specifics |
| Expertise | Named authors with credentials; depth that a non-specialist could not write |
| Authoritativeness | Certifications, memberships, client logos, press mentions, awards |
| Trust | Physical address, phone, registration number, clear policies, HTTPS, working forms |

Weak trust signals are common and cheap to fix: no address, a generic contact form, stock
photography only, no named people, no evidence any of the claimed work happened.

For YMYL topics (health, finance, legal, safety) the bar is materially higher — anonymous
content is a serious finding.

## 6. Freshness

- When was each page last meaningfully updated? Copyright year in the footer is not freshness.
- Stale pricing, discontinued services, or dead team members are trust failures.
- Not everything needs updating: evergreen reference content can be years old and correct.
  Flag stale content that is *wrong*, not merely old.

## 7. Content structure for readers and engines

- Answer the page's core question in the first 100 words.
- Descriptive subheadings that would make sense as a standalone outline.
- Short paragraphs, lists where lists belong, tables for comparisons.
- Descriptive internal links in body copy — "our freight forwarding service", never "click here".
- One clear call to action per page.

## 8. Media

- Descriptive `alt` on meaningful images; `alt=""` on decorative ones.
- Descriptive filenames (`muscat-warehouse-loading.jpg`, not `IMG_4821.jpg`).
- Original photography where credibility matters; stock imagery undercuts E-E-A-T for
  services with physical operations.
- Video: provide a transcript so the content is indexable.

## Findings format for this phase

Every content finding needs: the affected URLs, what a visitor fails to get today, what the
page should do instead, and who owns the rewrite. "Improve content" is banned; "merge these
four Muscat pages into one 800-word service page with three project examples and a quote form,
301 the other three" is a finding.

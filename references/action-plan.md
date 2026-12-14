# Building the action plan (Phase 7)

The audit says what is wrong. The plan says what to do, in what order, by whom, and what it is
worth. A plan that cannot be handed to a developer and executed without further questions has
failed.

## Every item carries

| Field | Rule |
|-------|------|
| ID | `S-001`, `S-002`, … stable across re-audits |
| Issue | What is wrong, in one line |
| Pages affected | Exact URLs, or a counted group with the list in an appendix or the CSV |
| Severity | Critical / High / Medium / Low — from the audit, not re-invented |
| Effort | S (< 2h) / M (2h-2d) / L (> 2d) |
| Expected gain | Approximate points on the site score (`scoring-model.md`) |
| Fix | The concrete change — exact markup, config, or copy direction |
| Owner | Developer / content / marketing / hosting |
| Verification | How to confirm it landed |

## Prioritisation

Rank by **expected gain ÷ effort**, then break ties with severity. This deliberately floats
cheap sitewide wins above expensive single-page perfection.

Two overrides:

1. **Blockers first.** Anything preventing indexing (`noindex` on money pages, robots
   `Disallow: /`, canonical to another domain) goes first regardless of effort — everything
   else is worthless until it is fixed.
2. **Dependencies.** If a fix requires another first (schema needs the address decided; hreflang
   needs the Arabic pages to exist), sequence them and say so.

## Grouping

**Quick wins — week 1.** Small effort, sitewide effect. Typically: missing meta descriptions,
duplicate titles, missing H1s, sitemap submission, robots.txt correction, image alt text,
Open Graph tags, fixing internal links that point at redirects.

**Structural — weeks 2-6.** Real work with real payoff: consolidating cannibalising pages,
rewriting thin service pages, implementing structured data sitewide, fixing site architecture
and internal linking, performance work on templates, hreflang implementation.

**Ongoing.** Content production, GBP management, review generation, link building, monthly
monitoring and re-audit.

State the projected score after each stage:

```
Current: 56 (D)
After quick wins: ~68 (C)
After structural: ~84 (B)
```

Label projections as estimates. They assume the fixes are implemented as specified and nothing
else regresses.

## Writing the fix

Give the answer, not the topic.

Bad: "Improve meta descriptions."

Good:

> **S-004 — 23 pages have no meta description** (High, effort M, ~4 points)
>
> Affected: all `/services/*` pages (list in `page-inventory.csv`).
>
> Fix: write a unique 140-155 character description per page, leading with the service and
> location and ending with a call to action. Example for `/services/customs-clearance`:
> "Customs clearance in Muscat handled end to end — documentation, duty assessment, and port
> release. Cleared in as little as 24 hours. Request a quote."
>
> Owner: content, published by the developer via the CMS field.
>
> Verification: crawl again; `meta-description-missing` count is 0.

For developer items, provide the exact code:

> **S-002 — No `BreadcrumbList` schema on deep pages** (Medium, effort S, ~2 points)
>
> Fix: add to the page template, before `</head>`:
>
> ```html
> <script type="application/ld+json">
> {"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[
>   {"@type":"ListItem","position":1,"name":"Home","item":"https://example.com/"},
>   {"@type":"ListItem","position":2,"name":"Services","item":"https://example.com/services"}
> ]}
> </script>
> ```
>
> Verification: Rich Results Test returns Breadcrumbs eligible on three sample URLs.

## Verification and handoff to QA

Every item needs a check that a different person can run. Prefer, in order: re-crawl and count
the issue code, a validator result, an HTTP response, or a screenshot.

This is the handoff contract to [fable-qa](https://github.com/prabi82/fable-qa): the QA agent
opens `SEO-ACTION-PLAN.md`, runs each item's verification step, and marks PASS/FAIL. Write the
verification so that is possible without asking you anything.

## Measurement plan

Close the plan with how success will be judged, and over what period:

| Metric | Source | Baseline | Review |
|--------|--------|----------|--------|
| fable-seo score | Re-audit | Today's score | Monthly |
| Indexed pages | Search Console | Today's count | Monthly |
| Impressions / clicks | Search Console | 28-day average | Monthly |
| Generative AI impressions / clicks / CTR | Search Console generative AI reports **or** Search Analytics API (`scope: generativeAi` on `searchanalytics.query`; dims such as page, country, device, date; history from 18 May 2026; no query or position breakdown) | 28-day average | Monthly |
| Core Web Vitals pass rate | PSI / CrUX | Today's | Monthly |
| Target query positions | Rank tracker or manual | Today's | Monthly |

For **automated** generative AI tracking, prefer the API when the client has OAuth/service
account access — same metrics as the UI, suitable for pipelines and alerts
([API details](https://developers.google.com/search/blog/2026/12/search-console-api-ai-platforms)).
Include platform properties in `sites.list` when the client also measures Instagram, TikTok, X,
or YouTube as Search Console platform properties.

### Traffic period comparisons and ranking updates

When comparing Search Console or Analytics periods (before/after a deploy, content push, or
re-audit), **check the [Google Search Status Dashboard](https://status.search.google.com/)**
for confirmed **core** or **spam** update rollout windows that overlap either period.

**Core updates** — Google’s
[core update guidance](https://developers.google.com/search/updates/core-updates) applies:
ranking shifts during an active rollout may reflect the update, not only on-site changes.

**Spam updates** — Google’s
[spam update guidance](https://developers.google.com/search/docs/ranking/spam-updates) applies:
sites that lose visibility should review
[spam policies](https://developers.google.com/search/docs/essentials/spam-policies); recoveries
after fixes often take months. Link-spam updates are a special case (lost link benefits do not
return after cleanup).

For either update type:

- Note any overlapping incident in the report or measurement appendix (incident title, status,
  and only dates/times taken from the dashboard — do not guess rollout end dates if still in
  progress).
- Treat traffic or impression deltas across an overlapping rollout as **inconclusive for
  attributing to a single site change** unless the timing and query mix support a narrower
  hypothesis.
- Example (verify on the dashboard before citing): the **December 2026 core update** was
  [preannounced 24 November 2026](https://status.search.google.com/incidents/AXrqxXXdtSjj3672ux7X)
  (focus: longer/complex questions and personalized results where enabled); scheduled for
  December 2026 release — confirm current status on the dashboard before locking audit dates.
- Example (verify on the dashboard before citing): the **December 2026 spam update**
  [rolled out 8–9 December 2026](https://status.search.google.com/incidents/heo3hA3QQ3rnMjqxFW5z)
  globally; rollout complete as of 9 December 2026 per the dashboard — treat sudden drops in
  that window as a spam-policy review trigger, not only a technical regression.

Be explicit about lag: technical fixes surface in weeks; content and authority work takes
months. Never promise a position or a traffic figure.

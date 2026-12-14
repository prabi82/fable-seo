# AI and answer-engine readiness (Phase 5)

A growing share of queries end in an AI answer rather than a click: AI Overviews, ChatGPT
search, Perplexity, Copilot. The site's job shifts from "rank a page" to "be the source the
answer is built from, and be named in it."

This is measured qualitatively. Do not invent AI-visibility percentages.

## 1. Can the crawler read you at all?

Most AI crawlers execute little or no JavaScript. If the raw HTML is empty (see
`crawl-methodology.md`), the site is invisible to them regardless of how it looks in a browser.
Server-rendered HTML is the entry ticket.

Check `robots.txt` for AI user agents:

| Agent | Operator |
|-------|----------|
| `GPTBot`, `OAI-SearchBot` | OpenAI |
| `ClaudeBot`, `anthropic-ai` | Anthropic |
| `PerplexityBot` | Perplexity |
| `Google-Extended` | Google AI training/grounding |
| `CCBot` | Common Crawl (feeds many models) |

Whether to allow them is a **business decision**: allowing improves the odds of being cited,
blocking protects content. Surface the current state and the trade-off; do not change it
unilaterally.

## 2. Extractability

AI answers are assembled from passages. Structure content so a clean passage exists:

- Answer the question in the **first 40-60 words** under the relevant heading, then elaborate.
- Use headings phrased the way people ask ("How long does customs clearance take in Oman?").
- Put facts in lists and tables — they survive extraction better than prose.
- Keep one idea per paragraph.
- State specifics: numbers, timeframes, locations, prices, qualifications. Vague marketing copy
  gives an answer engine nothing to quote.
- Define terms explicitly ("A bill of lading is …") — definition sentences are quoted heavily.

## 3. Entity clarity

Models need to know who you are and what you do:

- Consistent business name everywhere, matching `Organization` schema and the footer
- An About page stating what the company does, where, since when, and for whom
- `sameAs` links to LinkedIn, directories, and any Wikipedia/Wikidata entry
- Named people with roles — anonymous companies are hard to cite confidently
- Consistent NAP across the site, GBP, and directories

## 4. Corroboration

Answer engines prefer claims that appear in more than one place. Presence in industry
directories, association member lists, chambers of commerce, credible press, and review
platforms increases the chance of being named. Note gaps here as off-page opportunities.

## 5. Structured data does double duty

The schema from `structured-data.md` also helps machines resolve entities and facts.
`Organization`, `LocalBusiness`, `FAQPage`, `Service`, and `Product` are the highest-value
types for answer engines.

## 6. llms.txt and other "AI markup" hacks

`/llms.txt` (and similar machine-readable summaries) are used by some non-Google tools and
agent products. **Google Search does not use `llms.txt`** for ranking or for generative AI
features such as AI Overviews and AI Mode — maintaining the file neither helps nor hurts
Google visibility.

Note in the technical audit if `/llms.txt` is present at the origin. If the client wants it
for other ecosystems (browser agents, third-party LLM crawlers), that is a business choice, not
a Google SEO requirement. Do not prioritize it over indexability, content, or technical basics.

Official framing: [Google's guide to optimizing for generative AI features](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide)
(updated 2026-12-02).

## 7. Search Console generative AI reporting

When the client grants Search Console access, prefer measured data over manual spot-checks:

- **Eligibility:** Properties must be included in **Search generative AI features** in Search
  Console settings to be eligible for display in AI Overviews / AI Mode on Google Search, in
  addition to normal index/snippet eligibility ([AI optimization guide](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide)).
- **Generative AI performance reports:** Impressions, clicks, and CTR for Search generative AI
  features (Search and Discover), including AI Overviews and AI Mode ([December 2026 expansion](https://developers.google.com/search/blog/2026/12/search-generative-ai-insights)).
- **Insights query groups:** Semantically grouped queries with impression share ranges for
  generative AI features — use for "which topics surface us in AI answers" when available.

### Search Analytics API (automated / monthly tracking)

From **9 December 2026**, the same generative AI metrics are available programmatically via
`searchanalytics.query` on the Search Analytics API — useful for dashboards, scheduled
reports, and month-over-month tracking without manual exports ([API announcement](https://developers.google.com/search/blog/2026/12/search-console-api-ai-platforms)).

- **Parameter:** optional `scope` set to `generativeAi` (existing requests are unchanged
  without it).
- **Metrics:** clicks, impressions, and CTR for generative AI features (AI Overviews, AI
  Mode in Search, generative AI in Discover), aligned with the Search and Discover generative
  AI performance reports.
- **Search types:** `web` (text-based Search), web multimodal, and `discover`.
- **History:** from **18 May 2026** onward.
- **Not included:** average position and query-level breakdowns — same limits as the UI
  reports. Supported dimensions and filters match those reports (see Search Console Help for
  generative AI reporting).
- **Empty periods:** if there are no generative AI impressions for the requested range, the
  response has no rows (same behaviour as Discover / Google News).

Example request body (top pages, one month):

```json
{
  "startDate": "2026-11-01",
  "endDate": "2026-11-30",
  "type": "web",
  "scope": "generativeAi",
  "dimensions": ["page"],
  "rowLimit": 10
}
```

Typical automated uses: pull by `page`, `country`, `device`, or `date` into an internal
dashboard; compare regional or site-section performance; combine `scope: generativeAi` pulls
with standard Performance API queries to contrast classic vs generative AI surfaces.

**Platform properties (same API release):** verified Instagram, TikTok, X, and YouTube
channels can appear as Search Console **platform properties**. Query them by passing the
`siteUrl` from the Sites API (prefix `sc-creator-profile:`) into `searchanalytics.query`, like
a URL-prefix property. In `sites.list` / `sites.get`, each platform entry may include
`platformProperty` with `platform` (YouTube, Instagram, TikTok, or X) and account `handle` when
available. Search, Discover, News, and generative AI (`scope: generativeAi`) performance are
supported; historical data starts from verification. Bulk export to BigQuery is also supported
for platform properties. Adding or deleting platform properties via API is not supported.

**Property groups:** when the client groups a website with related platform properties in Search
Console, the **property group** overview can show combined Search and generative AI performance
in one place ([December 2026 reporting expansion](https://developers.google.com/search/blog/2026/12/search-generative-ai-insights)).
Mention it in Phase 0 when multiple verified properties exist; crawl-only audits still cannot
see those totals without GSC access.

Record the property, date range, and whether AI Mode data is folded into Performance totals
(Google began counting AI Mode toward Performance report totals in 2026; see
[documentation updates](https://developers.google.com/search/updates)).

For Bing/Copilot-oriented clients, Bing Webmaster Guidelines (2026) treat **grounding and
citations** as separate eligibility outcomes from classic rankings; `NOARCHIVE` blocks Copilot
grounding and `NOCACHE` limits citation depth ([Bing Webmaster Guidelines](https://www.bing.com/webmasters/help/Webmaster-Guidelines-30fba23a)).

## 8. Assessing current AI visibility (no Search Console)

Without Search Console (or a paid monitoring tool), do this manually and report it as qualitative evidence:

1. Pick 5-10 real queries the business should own.
2. Run each in ChatGPT search, Perplexity, and Google (checking for an AI Overview).
3. Record: does an AI answer appear, is the client cited, which competitors are cited, and
   which page was used.
4. Note *why* competitors were cited — usually a clear, factual, well-structured page.

Present this as a table of observations with the date and tool used. It is a snapshot, not a
metric; AI answers vary by session and change frequently. Say so.

## Findings to expect

| Finding | Fix |
|---------|-----|
| Client-rendered content invisible to AI crawlers | Enable SSR/SSG |
| No entity markup or About substance | Add `Organization` schema, strengthen About |
| Marketing prose with no extractable facts | Add specifics, FAQs, comparison tables |
| Competitors cited, client absent | Build the specific answer pages competitors have |
| AI crawlers blocked unintentionally | Decide deliberately, then document the decision |

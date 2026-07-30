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

## 6. llms.txt

An emerging convention: `/llms.txt`, a markdown file summarising the site and pointing to key
pages, for LLM consumption. Adoption is not universal and it is not a ranking factor. Treat it
as a low-effort, low-risk experiment, never as a core recommendation.

## 7. Assessing current AI visibility

Without a paid monitoring tool, do this manually and report it as qualitative evidence:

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

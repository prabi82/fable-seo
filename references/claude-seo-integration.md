# Optional deep-dive library: claude-seo

[claude-seo](https://github.com/AgriciDaniel/claude-seo) is a large open-source SEO command
and skill library. fable-seo does not depend on it. When it is installed, use it the same way
fable-securityaudit uses the Anthropic library: **progressive disclosure** — load one or two
relevant pieces for a specific analysis, never the whole library.

## Division of responsibility

| Concern | Owner |
|---------|-------|
| Audit methodology and phase order | **fable-seo** |
| Crawling every page and per-page scoring | **fable-seo** (`scripts/crawl.mjs`) |
| The scoring model, grade, and verdict | **fable-seo** (`references/scoring-model.md`) |
| Deliverable format and action plan | **fable-seo** |
| Deep technique for a specific analysis | claude-seo, loaded on demand |

The score, the grade, and the report format always come from fable-seo, so results stay
comparable across audits and across sites. Never let an external tool's score replace the
fable-seo score — record it as a secondary data point instead.

## Install (only if you want the deep-dive library)

```bash
git clone https://github.com/AgriciDaniel/claude-seo.git
# Some claude-seo scripts require Python 3.10+; check its own README
```

## When to reach for it

| Situation | What to load |
|-----------|--------------|
| Keyword research or SERP gap analysis beyond the crawl | its keyword/competitor analysis skill |
| Detailed Schema.org generation for an unusual type | its schema skill |
| Local SEO or GBP deep dive | its local SEO skill |
| AI/GEO analysis beyond `ai-search-readiness.md` | its AI-search skill |
| Search Console data pulls | its API integration scripts |

## Rules when combining

1. **fable-seo phases still drive.** claude-seo supplements a phase; it does not reorder them.
2. **One or two loads at a time.** Do not read the whole library into context.
3. **Cite both.** If a recommendation came from claude-seo's technique, say so in the finding.
4. **One score.** Report the fable-seo score as the headline. Any external score is context.
5. **Same evidence bar.** Anything claude-seo suggests still needs affected URLs before it can
   appear as a finding.

## Without it

fable-seo is complete on its own: `scripts/crawl.mjs` and `scripts/score.mjs` need only Node
18+, and the reference files carry the methodology. The library is an accelerator for depth in
specific areas, not a prerequisite.

# Invocation prompts

## Cursor — full site audit

```
Use the fable-seo skill to audit https://example.com.

Business context: {industry, target market, languages, priority services}
Access: {Search Console? Analytics? staging credentials? none}

Phase 0 scope and recon → Phase 1 crawl every page (scripts/crawl.mjs) →
Phase 2 per-page audit → Phase 3 technical/indexability → Phase 4 content and E-E-A-T →
Phase 5 structured data + AI readiness → Phase 6 performance → Phase 7 score and plan.

Deliver:
- SEO-AUDIT.md — score out of 100, grade, pillar arithmetic, findings with affected URLs
- PAGE-INVENTORY.md (+ page-inventory.csv) — every page with score and issues
- SEO-ACTION-PLAN.md — prioritized fixes with effort, owner, expected score gain, verification

Audit only — do not edit the site. Mark anything you could not measure as "not measured";
do not estimate traffic, rankings, or backlinks.
```

## Cursor — quick health check

```
Use fable-seo for a rapid SEO health check on https://example.com.

Run scripts/crawl.mjs (--max 100) and scripts/score.mjs. Report the score, grade, pillar
breakdown, the 10 worst pages, and the 5 highest-value fixes. Skip the full report.
```

## Cursor — pre-launch gate

```
Use fable-seo to check https://staging.example.com before launch.

Priority: nothing blocks indexing at go-live. Verify robots.txt, noindex/X-Robots-Tag,
canonicals pointing at the production host, sitemap validity, HTTPS, redirects from the old
URLs, and that every page has a unique title and meta description.

Deliver a LAUNCH-READY / NOT-READY verdict with blocking items listed first.
Note that staging is intentionally noindex; judge the production configuration, not staging's.
```

## Cursor — re-audit after fixes

```
Use fable-seo to re-audit https://example.com after the fixes in SEO-ACTION-PLAN.md.

Re-crawl, re-score, and compare to the previous crawl-report.json. For each action-plan item,
run its verification step and mark IMPLEMENTED / PARTIAL / NOT DONE. Report score movement
per pillar and what regressed.
```

## Cursor — migration check

```
Use fable-seo to verify the migration from {old site} to {new site}.

Crawl both. For every old URL: confirm it 301s (not 302) to the closest equivalent, not the
homepage. List old URLs now 404ing, redirect chains, lost pages, titles/meta lost in
migration, and schema that did not carry over.
```

## Paperclip — hire an SEO Specialist

```
Hire an SEO Specialist agent that audits client websites end to end using the fable-seo skill
(github.com/prabi82/fable-seo).

The agent crawls every page of a site, audits each page against on-page, technical, content,
structured-data, and performance criteria, produces a weighted 0-100 SEO score with an A-F
grade and the arithmetic shown, and delivers a prioritized action plan where each item states
the affected URLs, effort, owner, expected score gain, and how to verify it landed.

Requires Node 18+ to run the crawler (no other dependencies). Audit-only by default —
implementation is a separate task. The agent never reports traffic, rankings, or backlink
figures it did not measure; it marks them "not measured".

Route post-build and pre-launch website tasks here, after design/development and before
launch. Optionally attach claude-seo (github.com/AgriciDaniel/claude-seo) as a deep-dive
library for keyword and competitor analysis.
```

## Paperclip — SEO task assignment

```
Use fable-seo to audit {client site URL}.

Context: {industry, market, languages, priority pages}
Access provided: {Search Console / Analytics / none}

Follow the fable-seo phases in order. Deliver SEO-AUDIT.md (score + grade + pillar breakdown
+ findings with URLs), PAGE-INVENTORY.md, and SEO-ACTION-PLAN.md (prioritized, with expected
score gain and a verification step per item).

Audit only. Do not modify the site. After the plan is approved, implementation goes to the
developer agent, and fable-qa verifies each item's verification step.
```

## Paperclip — agent configuration

| Field | Value |
|-------|-------|
| Name | SEO Specialist |
| Role | specialist |
| Title | Technical SEO & Search Visibility Lead |
| Skills | `fable-seo` (primary), `claude-seo` (optional deep dive) |
| Runtime | Node 18+ |
| Default mode | Audit-only; implementation on explicit request |
| Upstream | Design/dev agents (site must exist) |
| Downstream | Developer agent (fixes), `fable-qa` (verification) |

## Handoff to fable-qa

```
Use fable-qa to verify the SEO fixes from SEO-ACTION-PLAN.md.

For each item marked done: run its Verification step (re-crawl count, validator result, HTTP
response, or screenshot). Mark PASS/FAIL with evidence. Return any FAIL to the developer or
content owner named in the item. Do not fix anything.
```

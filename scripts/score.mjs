#!/usr/bin/env node
/**
 * fable-seo scoring engine — dependency-free.
 *
 * Consumes crawl-report.json from scripts/crawl.mjs and produces the weighted site score,
 * the per-pillar breakdown, the grade, and the ranked opportunity list (which pillar is
 * costing the most weighted points).
 *
 * Pillars that cannot be measured from a crawl (field Core Web Vitals, off-page authority)
 * are reported as NOT MEASURED and their weight is renormalised across the rest — never
 * padded with an assumed value. See references/scoring-model.md.
 *
 * Usage:
 *   node scripts/score.mjs crawl-report.json
 *   node scripts/score.mjs crawl-report.json --json
 *   node scripts/score.mjs crawl-report.json --cwv 62      # supply a real CWV score 0-100
 *   node scripts/score.mjs crawl-report.json --authority 40 # supply an off-page score 0-100
 */

import { readFileSync } from "node:fs";

const argv = process.argv.slice(2);
const flag = (name, fallback = null) => {
  const i = argv.indexOf(`--${name}`);
  return i !== -1 && argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[i + 1] : fallback;
};
const JSON_ONLY = argv.includes("--json");
const file = argv.find((a) => !a.startsWith("--")) || "crawl-report.json";

let report;
try {
  report = JSON.parse(readFileSync(file, "utf8"));
} catch (err) {
  console.error(`Cannot read crawl report "${file}": ${err.message}`);
  console.error("Run: node scripts/crawl.mjs <url> --out crawl-report.json");
  process.exit(1);
}

const pages = report.pages || [];
const htmlPages = pages.filter((p) => p.hasHtml && p.status === 200);
const pageCount = Math.max(1, htmlPages.length);

const SEVERITY = { critical: 15, high: 8, medium: 4, low: 2 };
const PER_PAGE_CAP = 30; // penalty per page at which a pillar scores 0

/** Issue codes owned by each pillar. Keep in sync with page-audit-checklist.md. */
const PILLARS = {
  indexability: {
    label: "Indexability and crawl health",
    weight: 20,
    codes: ["noindex", "canonical-offsite", "canonical-mismatch", "canonical-missing", "not-found", "server-error", "unreachable", "redirect", "redirect-chain"],
  },
  onpage: {
    label: "On-page optimisation",
    weight: 20,
    codes: ["title-missing", "title-short", "title-long", "title-duplicate", "meta-description-missing", "meta-description-short", "meta-description-long", "meta-description-duplicate", "h1-missing", "h1-multiple", "h2-missing", "alt-missing", "alt-partial", "url-format"],
  },
  technical: {
    label: "Technical health",
    weight: 15,
    codes: ["not-https", "viewport-missing", "lang-missing", "charset-missing", "img-dimensions"],
  },
  performance: {
    label: "Performance / Core Web Vitals",
    weight: 15,
    codes: ["slow-response"],
    estimated: true,
  },
  structuredData: {
    label: "Structured data and SERP presentation",
    weight: 10,
    codes: ["schema-missing", "schema-invalid", "og-incomplete"],
  },
  content: {
    label: "Content quality and intent match",
    weight: 10,
    codes: ["thin-content", "low-content", "duplicate-content"],
    partial: true,
  },
  architecture: {
    label: "Internal linking and site architecture",
    weight: 5,
    codes: ["orphan", "few-internal-links", "too-many-links", "deep-page"],
  },
  authority: {
    label: "Authority, local, and AI-search readiness",
    weight: 5,
    codes: [],
    requiresExternalData: true,
  },
};

/** Base pillar score from per-page issue penalties. */
function pillarBaseScore(codes) {
  if (!codes.length) return null;
  let penalty = 0;
  for (const p of htmlPages) {
    let pagePenalty = 0;
    for (const issue of p.issues || []) {
      if (codes.includes(issue.code)) pagePenalty += SEVERITY[issue.severity] || 0;
    }
    penalty += Math.min(PER_PAGE_CAP, pagePenalty);
  }
  const ratio = penalty / (pageCount * PER_PAGE_CAP);
  return Math.round(Math.max(0, Math.min(100, (1 - ratio) * 100)));
}

/** Site-level adjustments the per-page loop cannot see. */
function siteAdjustments() {
  const adj = { indexability: [], technical: [], structuredData: [], architecture: [], content: [] };
  const s = report.site || {};
  const sitemap = report.sitemap || {};

  if (!report.robots?.exists) adj.indexability.push({ delta: -10, why: "No robots.txt" });
  if (!sitemap.declared) adj.technical.push({ delta: -15, why: "No XML sitemap found" });
  else if (sitemap.gaps?.length) {
    const pct = Math.round((sitemap.gaps.length / pageCount) * 100);
    if (pct >= 10) adj.technical.push({ delta: -Math.min(12, Math.round(pct / 4)), why: `${sitemap.gaps.length} crawled pages missing from sitemap` });
  }
  if (!s.httpsOnly) adj.technical.push({ delta: -20, why: "Not all URLs served over HTTPS" });

  const broken = report.brokenLinks?.length || 0;
  if (broken) adj.technical.push({ delta: -Math.min(15, broken), why: `${broken} broken internal link(s)` });

  const orphans = sitemap.orphans?.length || 0;
  if (orphans) adj.architecture.push({ delta: -Math.min(20, orphans * 2), why: `${orphans} orphaned page(s)` });
  if ((s.maxDepth || 0) > 5) adj.architecture.push({ delta: -8, why: `Deepest page is ${s.maxDepth} clicks from home` });

  const coverage = s.schemaCoverage ?? 0;
  if (coverage < 100) adj.structuredData.push({ delta: -Math.round((100 - coverage) / 5), why: `Structured data on only ${coverage}% of pages` });

  const dupContent = report.duplicates?.content?.length || 0;
  if (dupContent) adj.content.push({ delta: -Math.min(20, dupContent * 4), why: `${dupContent} duplicate content group(s)` });

  return adj;
}

// --- Compute ---------------------------------------------------------------

const adjustments = siteAdjustments();
const overrides = {
  performance: flag("cwv") !== null ? Number(flag("cwv")) : null,
  authority: flag("authority") !== null ? Number(flag("authority")) : null,
};

const results = [];
for (const [key, def] of Object.entries(PILLARS)) {
  let score = null;
  let status = "measured";
  const notes = [];

  if (overrides[key] !== null && overrides[key] !== undefined && !Number.isNaN(overrides[key])) {
    score = Math.max(0, Math.min(100, overrides[key]));
    notes.push("supplied externally");
  } else if (def.requiresExternalData) {
    status = "not-measured";
    notes.push("needs backlink/GBP/rank data — supply with --authority");
  } else {
    score = pillarBaseScore(def.codes);
    if (score === null) status = "not-measured";
    for (const a of adjustments[key] || []) {
      score = Math.max(0, Math.min(100, score + a.delta));
      notes.push(`${a.delta} ${a.why}`);
    }
    if (def.estimated) {
      status = "estimated";
      notes.push("server response time only — run Lighthouse/PSI for real CWV, then --cwv");
    }
    if (def.partial) notes.push("mechanical signals only — intent match and E-E-A-T need manual review");
  }

  results.push({ key, label: def.label, weight: def.weight, score, status, notes });
}

const measured = results.filter((r) => r.score !== null);
const unmeasured = results.filter((r) => r.score === null);
const measuredWeight = measured.reduce((s, r) => s + r.weight, 0);

for (const r of measured) {
  r.effectiveWeight = Math.round((r.weight / measuredWeight) * 1000) / 10;
  r.weighted = Math.round(((r.score * r.weight) / measuredWeight) * 10) / 10;
  r.lostPoints = Math.round((((100 - r.score) * r.weight) / measuredWeight) * 10) / 10;
}

const siteScore = Math.round(measured.reduce((s, r) => s + r.weighted, 0));
const grade = siteScore >= 90 ? "A" : siteScore >= 75 ? "B" : siteScore >= 60 ? "C" : siteScore >= 40 ? "D" : "F";
const verdict =
  grade === "A" ? "Healthy — maintain and monitor"
  : grade === "B" ? "Solid foundation with fixable gaps"
  : grade === "C" ? "Underperforming — structural work needed"
  : grade === "D" ? "Poor — significant visibility loss"
  : "Critical — the site is largely invisible to search";

const opportunities = [...measured].sort((a, b) => b.lostPoints - a.lostPoints).filter((r) => r.lostPoints > 0);

// Most frequent issues, for the action plan.
const issueCounts = {};
for (const p of pages) {
  for (const i of p.issues || []) {
    const k = `${i.severity}:${i.code}`;
    issueCounts[k] = (issueCounts[k] || 0) + 1;
  }
}
const topIssues = Object.entries(issueCounts)
  .map(([k, count]) => ({ severity: k.split(":")[0], code: k.split(":")[1], pages: count }))
  .sort((a, b) => SEVERITY[b.severity] * b.pages - SEVERITY[a.severity] * a.pages)
  .slice(0, 15);

const output = {
  tool: "fable-seo/score.mjs",
  generatedAt: new Date().toISOString(),
  origin: report.origin,
  pagesScored: htmlPages.length,
  siteScore,
  grade,
  verdict,
  measuredWeight,
  pillars: results,
  unmeasured: unmeasured.map((r) => ({ label: r.label, weight: r.weight, notes: r.notes })),
  opportunities: opportunities.map((r) => ({ pillar: r.label, lostPoints: r.lostPoints, currentScore: r.score })),
  topIssues,
};

if (JSON_ONLY) {
  console.log(JSON.stringify(output, null, 2));
  process.exit(0);
}

// --- Human-readable scorecard ---------------------------------------------

const line = (s = "") => console.log(s);
const pad = (s, n) => String(s).padEnd(n);
const padL = (s, n) => String(s).padStart(n);

line("");
line("fable-seo — SEO scorecard");
line("=".repeat(72));
line(`Site:          ${report.origin}`);
line(`Pages scored:  ${htmlPages.length} of ${pages.length} crawled`);
line("");
line(`${pad("PILLAR", 42)}${padL("WT", 5)}${padL("SCORE", 7)}${padL("WEIGHTED", 10)}`);
line("-".repeat(72));
for (const r of results) {
  if (r.score === null) {
    line(`${pad(r.label, 42)}${padL(r.weight, 5)}${padL("n/m", 7)}${padL("excluded", 10)}`);
  } else {
    line(`${pad(r.label, 42)}${padL(r.weight, 5)}${padL(r.score, 7)}${padL(r.weighted.toFixed(1), 10)}`);
  }
}
line("-".repeat(72));
line(`${pad("SITE SCORE", 42)}${padL(measuredWeight, 5)}${padL("", 7)}${padL(siteScore, 10)}`);
line("");
line(`GRADE: ${grade}   (${siteScore}/100)   ${verdict}`);
line("");

if (unmeasured.length) {
  line("Not measured (weights renormalised over the rest):");
  for (const r of unmeasured) line(`  - ${r.label} (weight ${r.weight}): ${r.notes.join("; ")}`);
  line("");
}

const caveats = results.filter((r) => r.status === "estimated" || r.notes.some((n) => n.includes("manual review")));
if (caveats.length) {
  line("Caveats:");
  for (const r of caveats) for (const n of r.notes.filter((x) => !/^-?\d/.test(x))) line(`  - ${r.label}: ${n}`);
  line("");
}

line("Biggest opportunities (weighted points recoverable):");
for (const o of opportunities.slice(0, 5)) {
  line(`  +${o.lostPoints.toFixed(1).padStart(5)}  ${o.label} (currently ${o.score}/100)`);
}
line("");
line("Most impactful issues (severity x pages affected):");
for (const i of topIssues.slice(0, 10)) {
  line(`  ${pad(i.severity, 9)}${pad(i.code, 30)}${padL(i.pages, 5)} page(s)`);
}
line("");
line("Next: write SEO-AUDIT.md (references/report-template.md) and");
line("      SEO-ACTION-PLAN.md (references/action-plan.md) using this breakdown.");

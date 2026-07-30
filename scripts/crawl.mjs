#!/usr/bin/env node
/**
 * fable-seo site crawler — dependency-free (Node 18+, global fetch).
 *
 * Crawls every reachable same-origin HTML page, extracts the SEO signals needed for a
 * per-page audit, detects duplicates/orphans/broken internal links, scores each page, and
 * writes crawl-report.json for scripts/score.mjs.
 *
 * It gathers evidence. It does not fix anything and it does not judge intent — that is the
 * agent's job in Phase 2.
 *
 * Usage:
 *   node scripts/crawl.mjs https://example.com
 *   node scripts/crawl.mjs https://example.com --max 500 --delay 300 --out crawl-report.json
 *   node scripts/crawl.mjs https://example.com --csv page-inventory.csv
 *   node scripts/crawl.mjs https://example.com --json
 *
 * Options:
 *   --max N               max pages to crawl (default 200)
 *   --delay MS            delay between requests (default 250) — be polite to production
 *   --timeout MS          per-request timeout (default 15000)
 *   --include-subdomains  also crawl subdomains of the target host
 *   --ignore-robots       crawl paths robots.txt disallows (owner permission only)
 *   --ua STRING           override user agent
 *   --out FILE            write JSON report (default crawl-report.json)
 *   --csv FILE            also write a per-page CSV inventory
 *   --json                print the JSON report to stdout instead of a summary
 */

import { writeFileSync } from "node:fs";
import { createHash } from "node:crypto";

// --- Arguments -------------------------------------------------------------

const argv = process.argv.slice(2);
const flag = (name, fallback = null) => {
  const i = argv.indexOf(`--${name}`);
  return i !== -1 && argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[i + 1] : fallback;
};
const bool = (name) => argv.includes(`--${name}`);

const target = argv.find((a) => !a.startsWith("--"));
if (!target) {
  console.error("Usage: node scripts/crawl.mjs <url> [--max 200] [--delay 250] [--out crawl-report.json]");
  process.exit(1);
}

const MAX_PAGES = Number(flag("max", 200));
const DELAY_MS = Number(flag("delay", 250));
const TIMEOUT_MS = Number(flag("timeout", 15000));
const INCLUDE_SUBDOMAINS = bool("include-subdomains");
const IGNORE_ROBOTS = bool("ignore-robots");
const JSON_ONLY = bool("json");
const OUT_FILE = flag("out", "crawl-report.json");
const CSV_FILE = flag("csv", null);
const USER_AGENT = flag("ua", "Mozilla/5.0 (compatible; fable-seo/1.0; +https://github.com/prabi82/fable-seo)");

let startUrl;
try {
  startUrl = new URL(target.startsWith("http") ? target : `https://${target}`);
} catch {
  console.error(`Invalid URL: ${target}`);
  process.exit(1);
}
const ORIGIN = startUrl.origin;
const ROOT_HOST = startUrl.hostname.replace(/^www\./, "");

const log = (...m) => {
  if (!JSON_ONLY) console.error(...m);
};

// --- Helpers ---------------------------------------------------------------

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function normaliseUrl(raw, base) {
  try {
    const u = new URL(raw, base);
    if (!/^https?:$/.test(u.protocol)) return null;
    u.hash = "";
    // Strip common tracking params so they don't create phantom duplicate pages.
    for (const p of [...u.searchParams.keys()]) {
      if (/^(utm_|fbclid|gclid|msclkid|mc_cid|mc_eid|ref)$/i.test(p)) u.searchParams.delete(p);
    }
    if (u.pathname.length > 1 && u.pathname.endsWith("/")) u.pathname = u.pathname.slice(0, -1);
    return u.toString();
  } catch {
    return null;
  }
}

function sameSite(urlStr) {
  try {
    const h = new URL(urlStr).hostname.replace(/^www\./, "");
    return INCLUDE_SUBDOMAINS ? h === ROOT_HOST || h.endsWith(`.${ROOT_HOST}`) : h === ROOT_HOST;
  } catch {
    return false;
  }
}

const isAsset = (u) =>
  /\.(jpe?g|png|gif|webp|avif|svg|ico|css|js|mjs|json|xml|pdf|zip|rar|gz|mp4|webm|mp3|wav|woff2?|ttf|eot|doc|docx|xls|xlsx|ppt|pptx)(\?|$)/i.test(u);

const hash = (s) => createHash("sha1").update(s).digest("hex").slice(0, 16);

// --- Tiny HTML extraction (regex-based; no dependencies) -------------------

const stripBlocks = (html) =>
  html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ");

const decode = (s = "") =>
  s
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();

const textOf = (html) => decode(stripBlocks(html).replace(/<[^>]+>/g, " "));

function attr(tag, name) {
  const m = tag.match(new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s">]+))`, "i"));
  return m ? decode(m[2] ?? m[3] ?? m[4] ?? "") : null;
}

function metaContent(html, { name, property }) {
  const attrName = name ? "name" : "property";
  const value = name || property;
  const re = new RegExp(`<meta\\b[^>]*\\b${attrName}\\s*=\\s*["']?${value}["']?[^>]*>`, "i");
  const m = html.match(re);
  return m ? attr(m[0], "content") : null;
}

function extract(html, url) {
  const head = html.slice(0, 200000);

  const titleMatch = head.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? decode(titleMatch[1]) : null;

  const canonicalTag = head.match(/<link\b[^>]*\brel\s*=\s*["']?canonical["']?[^>]*>/i);
  const canonicalRaw = canonicalTag ? attr(canonicalTag[0], "href") : null;

  const headings = { h1: [], h2: [], h3: 0 };
  for (const m of html.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/gi)) headings.h1.push(decode(m[1].replace(/<[^>]+>/g, " ")));
  for (const m of html.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/gi)) headings.h2.push(decode(m[1].replace(/<[^>]+>/g, " ")));
  headings.h3 = [...html.matchAll(/<h3[^>]*>/gi)].length;

  const imgTags = [...html.matchAll(/<img\b[^>]*>/gi)].map((m) => m[0]);
  const images = {
    total: imgTags.length,
    missingAlt: imgTags.filter((t) => attr(t, "alt") === null).length,
    missingDimensions: imgTags.filter((t) => !attr(t, "width") || !attr(t, "height")).length,
    lazy: imgTags.filter((t) => (attr(t, "loading") || "").toLowerCase() === "lazy").length,
    modernFormats: imgTags.filter((t) => /\.(webp|avif)/i.test(attr(t, "src") || "")).length,
  };

  const links = { internal: [], external: 0, nofollow: 0, emptyAnchor: 0, total: 0 };
  for (const m of html.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/gi)) {
    const tag = m[0];
    const href = attr(tag, "href");
    if (!href || /^(#|mailto:|tel:|javascript:|data:)/i.test(href)) continue;
    links.total++;
    if (/\bnofollow\b/i.test(attr(tag, "rel") || "")) links.nofollow++;
    const anchorText = decode(m[1].replace(/<[^>]+>/g, " "));
    const abs = normaliseUrl(href, url);
    if (!abs) continue;
    if (sameSite(abs)) {
      if (!anchorText) links.emptyAnchor++;
      if (!isAsset(abs)) links.internal.push({ url: abs, anchor: anchorText });
    } else {
      links.external++;
    }
  }

  const jsonLd = [];
  let invalidJsonLd = 0;
  for (const m of html.matchAll(/<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const parsed = JSON.parse(m[1].trim());
      const collect = (node) => {
        if (Array.isArray(node)) return node.forEach(collect);
        if (node && typeof node === "object") {
          if (node["@type"]) jsonLd.push(...[].concat(node["@type"]));
          if (node["@graph"]) collect(node["@graph"]);
        }
      };
      collect(parsed);
    } catch {
      invalidJsonLd++;
    }
  }

  const hreflang = [...html.matchAll(/<link\b[^>]*\brel\s*=\s*["']?alternate["']?[^>]*>/gi)]
    .map((m) => attr(m[0], "hreflang"))
    .filter(Boolean);

  const body = textOf(html);
  const wordCount = body ? body.split(/\s+/).filter((w) => w.length > 1).length : 0;

  const htmlTag = head.match(/<html\b[^>]*>/i);

  return {
    title,
    titleLength: title ? title.length : 0,
    metaDescription: metaContent(head, { name: "description" }),
    metaRobots: (metaContent(head, { name: "robots" }) || "").toLowerCase(),
    canonical: canonicalRaw ? normaliseUrl(canonicalRaw, url) : null,
    canonicalRaw,
    lang: htmlTag ? attr(htmlTag[0], "lang") : null,
    dir: htmlTag ? attr(htmlTag[0], "dir") : null,
    viewport: Boolean(metaContent(head, { name: "viewport" })),
    charset: /<meta\b[^>]*charset/i.test(head),
    headings,
    images,
    links,
    jsonLdTypes: [...new Set(jsonLd)],
    invalidJsonLd,
    openGraph: {
      title: metaContent(head, { property: "og:title" }),
      description: metaContent(head, { property: "og:description" }),
      image: metaContent(head, { property: "og:image" }),
    },
    twitterCard: metaContent(head, { name: "twitter:card" }),
    hreflang,
    wordCount,
    contentHash: hash(body.slice(0, 5000).toLowerCase()),
    htmlBytes: html.length,
    inlineScripts: [...html.matchAll(/<script\b(?![^>]*\bsrc=)[^>]*>/gi)].length,
    externalScripts: [...html.matchAll(/<script\b[^>]*\bsrc=/gi)].length,
    stylesheets: [...html.matchAll(/<link\b[^>]*\brel\s*=\s*["']?stylesheet/gi)].length,
  };
}

// --- Network ---------------------------------------------------------------

async function request(url, method = "GET") {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  const started = Date.now();
  try {
    const res = await fetch(url, {
      method,
      redirect: "manual",
      signal: controller.signal,
      headers: { "User-Agent": USER_AGENT, Accept: "text/html,application/xhtml+xml,*/*" },
    });
    return { res, ms: Date.now() - started };
  } finally {
    clearTimeout(timer);
  }
}

async function fetchPage(url) {
  const chain = [];
  let current = url;
  let totalMs = 0;

  for (let hop = 0; hop < 6; hop++) {
    let res, ms;
    try {
      ({ res, ms } = await request(current));
    } catch (err) {
      return { url, finalUrl: current, status: 0, error: String(err.message || err), chain, ms: totalMs, html: null };
    }
    totalMs += ms;

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get("location");
      const next = location ? normaliseUrl(location, current) : null;
      chain.push({ from: current, status: res.status, to: next });
      if (!next || next === current) {
        return { url, finalUrl: current, status: res.status, chain, ms: totalMs, html: null };
      }
      current = next;
      continue;
    }

    const contentType = res.headers.get("content-type") || "";
    const isHtml = contentType.includes("html");
    const html = isHtml ? await res.text() : null;

    return {
      url,
      finalUrl: current,
      status: res.status,
      contentType,
      chain,
      ms: totalMs,
      html,
      headers: {
        xRobotsTag: res.headers.get("x-robots-tag"),
        cacheControl: res.headers.get("cache-control"),
        contentEncoding: res.headers.get("content-encoding"),
        hsts: res.headers.get("strict-transport-security"),
      },
    };
  }
  return { url, finalUrl: current, status: 508, error: "Redirect loop", chain, ms: totalMs, html: null };
}

// --- robots.txt + sitemaps -------------------------------------------------

async function loadRobots() {
  const out = { exists: false, disallow: [], sitemaps: [], raw: null };
  try {
    const { res } = await request(`${ORIGIN}/robots.txt`);
    if (!res.ok) return out;
    const text = await res.text();
    if (/<html/i.test(text)) return out; // soft 404 serving the site
    out.exists = true;
    out.raw = text;

    let appliesToUs = false;
    for (const line of text.split(/\r?\n/)) {
      const clean = line.replace(/#.*$/, "").trim();
      if (!clean) continue;
      const [rawKey, ...rest] = clean.split(":");
      const key = rawKey.trim().toLowerCase();
      const value = rest.join(":").trim();
      if (key === "user-agent") appliesToUs = value === "*";
      else if (key === "disallow" && appliesToUs && value) out.disallow.push(value);
      else if (key === "sitemap" && value) out.sitemaps.push(value);
    }
  } catch {
    /* robots is optional */
  }
  return out;
}

function robotsAllows(robots, urlStr) {
  if (IGNORE_ROBOTS || !robots.exists) return true;
  let path;
  try {
    const u = new URL(urlStr);
    path = u.pathname + u.search;
  } catch {
    return true;
  }
  return !robots.disallow.some((rule) => {
    const pattern = rule.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*");
    return new RegExp(`^${pattern}`).test(path);
  });
}

async function loadSitemaps(robots) {
  const candidates = robots.sitemaps.length ? robots.sitemaps : [`${ORIGIN}/sitemap.xml`];
  const seen = new Set();
  const urls = new Set();
  const sources = [];

  const walk = async (sitemapUrl, depth = 0) => {
    if (depth > 3 || seen.has(sitemapUrl) || urls.size > 5000) return;
    seen.add(sitemapUrl);
    try {
      const { res } = await request(sitemapUrl);
      if (!res.ok) return;
      const xml = await res.text();
      sources.push({ url: sitemapUrl, ok: true, entries: 0 });
      const locs = [...xml.matchAll(/<loc>\s*([\s\S]*?)\s*<\/loc>/gi)].map((m) => decode(m[1]));
      const isIndex = /<sitemapindex/i.test(xml);
      sources[sources.length - 1].entries = locs.length;
      for (const loc of locs) {
        if (isIndex) await walk(loc, depth + 1);
        else {
          const n = normaliseUrl(loc, ORIGIN);
          if (n) urls.add(n);
        }
      }
    } catch {
      sources.push({ url: sitemapUrl, ok: false, entries: 0 });
    }
  };

  for (const s of candidates) await walk(s);
  return { urls: [...urls], sources };
}

// --- Crawl -----------------------------------------------------------------

async function crawl() {
  log(`fable-seo crawl → ${ORIGIN}`);
  const robots = await loadRobots();
  log(`robots.txt: ${robots.exists ? `found (${robots.disallow.length} disallow rules)` : "not found"}`);

  const sitemap = await loadSitemaps(robots);
  log(`sitemap: ${sitemap.urls.length} URLs from ${sitemap.sources.filter((s) => s.ok).length} file(s)`);

  const startNorm = normaliseUrl(startUrl.toString(), ORIGIN);
  const queue = [{ url: startNorm, depth: 0 }];
  const queued = new Set([startNorm]);
  for (const u of sitemap.urls) {
    if (queued.size >= MAX_PAGES * 2) break;
    if (sameSite(u) && !queued.has(u) && !isAsset(u)) {
      queued.add(u);
      queue.push({ url: u, depth: 1 });
    }
  }

  const pages = [];
  const skipped = [];
  const visited = new Set();

  while (queue.length && pages.length < MAX_PAGES) {
    const { url, depth } = queue.shift();
    if (visited.has(url)) continue;
    visited.add(url);

    if (!robotsAllows(robots, url)) {
      skipped.push({ url, reason: "disallowed by robots.txt" });
      continue;
    }

    const result = await fetchPage(url);
    const page = {
      url,
      finalUrl: result.finalUrl,
      depth,
      status: result.status,
      responseMs: result.ms,
      redirectChain: result.chain,
      redirectHops: result.chain.length,
      error: result.error || null,
      headers: result.headers || {},
      ...(result.html ? extract(result.html, result.finalUrl) : {}),
      hasHtml: Boolean(result.html),
    };
    pages.push(page);
    log(`  [${pages.length}/${MAX_PAGES}] ${result.status} ${url}`);

    if (result.html && depth < 12) {
      for (const link of page.links?.internal || []) {
        if (queued.has(link.url) || isAsset(link.url)) continue;
        queued.add(link.url);
        queue.push({ url: link.url, depth: depth + 1 });
      }
    }
    if (DELAY_MS) await sleep(DELAY_MS);
  }

  return { robots, sitemap, pages, skipped, queuedTotal: queued.size };
}

// --- Post-crawl analysis + per-page scoring --------------------------------

function analyse({ robots, sitemap, pages, skipped, queuedTotal }) {
  const byUrl = new Map(pages.map((p) => [p.url, p]));

  // Inbound internal links
  const inlinks = new Map();
  for (const p of pages) {
    for (const l of p.links?.internal || []) {
      if (l.url === p.url) continue;
      inlinks.set(l.url, (inlinks.get(l.url) || 0) + 1);
    }
  }

  // Broken internal links (target crawled and 4xx/5xx/0)
  const brokenLinks = [];
  for (const p of pages) {
    for (const l of p.links?.internal || []) {
      const target = byUrl.get(l.url);
      if (target && (target.status >= 400 || target.status === 0)) {
        brokenLinks.push({ from: p.url, to: l.url, status: target.status });
      }
    }
  }

  // Duplicate groups
  const group = (keyFn) => {
    const m = new Map();
    for (const p of pages) {
      if (!p.hasHtml || p.status !== 200) continue;
      const k = keyFn(p);
      if (!k) continue;
      m.set(k, [...(m.get(k) || []), p.url]);
    }
    return [...m.entries()].filter(([, urls]) => urls.length > 1).map(([key, urls]) => ({ key, urls }));
  };
  const duplicateTitles = group((p) => (p.title || "").trim().toLowerCase());
  const duplicateDescriptions = group((p) => (p.metaDescription || "").trim().toLowerCase());
  const duplicateContent = group((p) => (p.wordCount > 50 ? p.contentHash : null));

  const dupTitleUrls = new Set(duplicateTitles.flatMap((g) => g.urls));
  const dupDescUrls = new Set(duplicateDescriptions.flatMap((g) => g.urls));
  const dupContentUrls = new Set(duplicateContent.flatMap((g) => g.urls));

  // Sitemap reconciliation
  const crawledSet = new Set(pages.map((p) => p.url));
  const sitemapSet = new Set(sitemap.urls.map((u) => normaliseUrl(u, ORIGIN)).filter(Boolean));
  const orphans = [...sitemapSet].filter((u) => crawledSet.has(u) && !(inlinks.get(u) > 0) && u !== [...crawledSet][0]);
  const sitemapGaps = [...crawledSet].filter(
    (u) => sitemapSet.size > 0 && !sitemapSet.has(u) && byUrl.get(u)?.status === 200 && byUrl.get(u)?.hasHtml
  );

  // --- Per-page scoring ---
  // Start at 100; each failed check subtracts its penalty. Mirrors
  // references/page-audit-checklist.md — keep the two in sync.
  const PENALTY = { critical: 15, high: 8, medium: 4, low: 2 };

  for (const p of pages) {
    const issues = [];
    const add = (severity, code, detail) => issues.push({ severity, code, detail });

    if (p.status === 0) add("critical", "unreachable", p.error || "Request failed");
    else if (p.status >= 500) add("critical", "server-error", `HTTP ${p.status}`);
    else if (p.status >= 400) add("critical", "not-found", `HTTP ${p.status}`);
    else if (p.status >= 300) add("high", "redirect", `HTTP ${p.status} → ${p.redirectChain.at(-1)?.to || "?"}`);

    if (p.redirectHops > 1) add("high", "redirect-chain", `${p.redirectHops} hops`);

    if (p.hasHtml && p.status === 200) {
      const noindex = /noindex/.test(p.metaRobots) || /noindex/i.test(p.headers?.xRobotsTag || "");
      if (noindex) add("critical", "noindex", "Page blocked from indexing");

      if (!p.title) add("critical", "title-missing", "No <title>");
      else if (p.titleLength < 30) add("medium", "title-short", `${p.titleLength} chars (aim 30-60)`);
      else if (p.titleLength > 65) add("medium", "title-long", `${p.titleLength} chars (aim 30-60)`);
      if (dupTitleUrls.has(p.url)) add("high", "title-duplicate", "Title shared with other pages");

      if (!p.metaDescription) add("high", "meta-description-missing", "No meta description");
      else {
        const len = p.metaDescription.length;
        if (len < 70) add("medium", "meta-description-short", `${len} chars (aim 70-160)`);
        else if (len > 165) add("medium", "meta-description-long", `${len} chars (aim 70-160)`);
        if (dupDescUrls.has(p.url)) add("medium", "meta-description-duplicate", "Description shared with other pages");
      }

      const h1s = p.headings?.h1?.length || 0;
      if (h1s === 0) add("high", "h1-missing", "No H1");
      else if (h1s > 1) add("medium", "h1-multiple", `${h1s} H1 elements`);
      if ((p.headings?.h2?.length || 0) === 0 && p.wordCount > 300) add("low", "h2-missing", "No H2 structure");

      if (!p.canonical) add("medium", "canonical-missing", "No canonical link");
      else if (!sameSite(p.canonical)) add("critical", "canonical-offsite", `Canonical points to ${p.canonical}`);
      else if (p.canonical !== p.url && p.canonical !== p.finalUrl) add("medium", "canonical-mismatch", `Canonical → ${p.canonical}`);

      if (p.wordCount < 150) add("high", "thin-content", `${p.wordCount} words`);
      else if (p.wordCount < 300) add("medium", "low-content", `${p.wordCount} words`);
      if (dupContentUrls.has(p.url)) add("high", "duplicate-content", "Near-identical body content on other URLs");

      if (p.images?.total > 0) {
        const missingPct = Math.round((p.images.missingAlt / p.images.total) * 100);
        if (missingPct >= 50) add("high", "alt-missing", `${p.images.missingAlt}/${p.images.total} images without alt`);
        else if (p.images.missingAlt > 0) add("medium", "alt-partial", `${p.images.missingAlt}/${p.images.total} images without alt`);
        if (p.images.missingDimensions > p.images.total / 2) add("low", "img-dimensions", "Images without width/height (CLS risk)");
      }

      if (!p.viewport) add("high", "viewport-missing", "No mobile viewport meta");
      if (!p.lang) add("medium", "lang-missing", "No lang attribute on <html>");
      if (!p.charset) add("low", "charset-missing", "No charset declared");

      if ((p.jsonLdTypes?.length || 0) === 0) add("medium", "schema-missing", "No JSON-LD structured data");
      if (p.invalidJsonLd > 0) add("high", "schema-invalid", `${p.invalidJsonLd} unparseable JSON-LD block(s)`);

      if (!p.openGraph?.title || !p.openGraph?.image) add("low", "og-incomplete", "Incomplete Open Graph tags");

      const internalOut = p.links?.internal?.length || 0;
      if (internalOut < 3) add("medium", "few-internal-links", `${internalOut} internal links out`);
      if (internalOut > 200) add("low", "too-many-links", `${internalOut} internal links out`);
      if ((inlinks.get(p.url) || 0) === 0 && p.depth > 0) add("high", "orphan", "No internal links point here");

      if (p.depth >= 4) add("medium", "deep-page", `${p.depth} clicks from home`);
      if (p.responseMs > 2500) add("high", "slow-response", `${p.responseMs}ms`);
      else if (p.responseMs > 1200) add("medium", "slow-response", `${p.responseMs}ms`);

      if (!p.url.startsWith("https://")) add("critical", "not-https", "Page served over HTTP");
      if (/[A-Z]|_|\s/.test(new URL(p.url).pathname)) add("low", "url-format", "Uppercase/underscore in URL path");
    }

    const penalty = issues.reduce((sum, i) => sum + PENALTY[i.severity], 0);
    p.issues = issues;
    p.inlinks = inlinks.get(p.url) || 0;
    p.score = Math.max(0, Math.min(100, 100 - penalty));
  }

  const html200 = pages.filter((p) => p.status === 200 && p.hasHtml);
  const avg = (arr, f) => (arr.length ? Math.round(arr.reduce((s, x) => s + f(x), 0) / arr.length) : 0);

  return {
    tool: "fable-seo/crawl.mjs",
    generatedAt: new Date().toISOString(),
    origin: ORIGIN,
    config: { maxPages: MAX_PAGES, delayMs: DELAY_MS, includeSubdomains: INCLUDE_SUBDOMAINS, ignoreRobots: IGNORE_ROBOTS },
    coverage: {
      discovered: queuedTotal,
      crawled: pages.length,
      indexablePages: html200.length,
      skipped: skipped.length,
      cappedAtMax: pages.length >= MAX_PAGES,
    },
    robots: { exists: robots.exists, disallowCount: robots.disallow.length, disallow: robots.disallow, sitemaps: robots.sitemaps },
    sitemap: { declared: sitemap.urls.length, sources: sitemap.sources, orphans, gaps: sitemapGaps },
    site: {
      avgPageScore: avg(html200, (p) => p.score),
      avgResponseMs: avg(html200, (p) => p.responseMs),
      avgWordCount: avg(html200, (p) => p.wordCount),
      maxDepth: pages.reduce((m, p) => Math.max(m, p.depth), 0),
      httpsOnly: pages.every((p) => p.url.startsWith("https://")),
      statusCounts: pages.reduce((acc, p) => ({ ...acc, [p.status]: (acc[p.status] || 0) + 1 }), {}),
      schemaCoverage: html200.length ? Math.round((html200.filter((p) => p.jsonLdTypes?.length).length / html200.length) * 100) : 0,
      schemaTypes: [...new Set(html200.flatMap((p) => p.jsonLdTypes || []))],
      hreflangUsed: html200.some((p) => p.hreflang?.length),
      languages: [...new Set(html200.map((p) => p.lang).filter(Boolean))],
    },
    duplicates: { titles: duplicateTitles, descriptions: duplicateDescriptions, content: duplicateContent },
    brokenLinks,
    skipped,
    pages,
  };
}

// --- Output ----------------------------------------------------------------

function toCsv(report) {
  const rows = [
    ["url", "status", "depth", "score", "inlinks", "words", "titleLength", "hasMetaDesc", "h1", "schema", "responseMs", "topIssues"],
  ];
  for (const p of report.pages) {
    rows.push([
      p.url,
      p.status,
      p.depth,
      p.score ?? "",
      p.inlinks ?? 0,
      p.wordCount ?? "",
      p.titleLength ?? "",
      p.metaDescription ? "yes" : "no",
      p.headings?.h1?.length ?? "",
      (p.jsonLdTypes || []).join("|"),
      p.responseMs,
      (p.issues || []).filter((i) => i.severity === "critical" || i.severity === "high").map((i) => i.code).join("|"),
    ]);
  }
  return rows.map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
}

function summarise(report) {
  const line = (s = "") => console.log(s);
  const worst = [...report.pages].filter((p) => p.hasHtml).sort((a, b) => a.score - b.score).slice(0, 10);

  const issueCounts = {};
  for (const p of report.pages) for (const i of p.issues || []) issueCounts[i.code] = (issueCounts[i.code] || 0) + 1;
  const topIssues = Object.entries(issueCounts).sort((a, b) => b[1] - a[1]).slice(0, 12);

  line("");
  line("fable-seo — crawl summary");
  line("=".repeat(52));
  line(`Origin:            ${report.origin}`);
  line(`Pages crawled:     ${report.coverage.crawled}${report.coverage.cappedAtMax ? " (hit --max cap)" : ""}`);
  line(`Indexable 200s:    ${report.coverage.indexablePages}`);
  line(`Avg page score:    ${report.site.avgPageScore}/100`);
  line(`Avg response:      ${report.site.avgResponseMs}ms`);
  line(`Avg word count:    ${report.site.avgWordCount}`);
  line(`Max click depth:   ${report.site.maxDepth}`);
  line(`Schema coverage:   ${report.site.schemaCoverage}%`);
  line(`robots.txt:        ${report.robots.exists ? "present" : "MISSING"}`);
  line(`Sitemap URLs:      ${report.sitemap.declared}`);
  line(`Sitemap gaps:      ${report.sitemap.gaps.length}   Orphans: ${report.sitemap.orphans.length}`);
  line(`Broken int. links: ${report.brokenLinks.length}`);
  line(`Duplicate titles:  ${report.duplicates.titles.length} group(s)`);
  line("");
  line("Most common issues:");
  for (const [code, count] of topIssues) line(`  ${String(count).padStart(4)}  ${code}`);
  line("");
  line("Lowest scoring pages:");
  for (const p of worst) line(`  ${String(p.score).padStart(3)}  ${p.url}`);
  line("");
  line(`Report written to ${OUT_FILE}`);
  line("Next: node scripts/score.mjs " + OUT_FILE);
}

// --- Main ------------------------------------------------------------------

const raw = await crawl();
const report = analyse(raw);

writeFileSync(OUT_FILE, JSON.stringify(report, null, 2));
if (CSV_FILE) writeFileSync(CSV_FILE, toCsv(report));

if (JSON_ONLY) console.log(JSON.stringify(report, null, 2));
else summarise(report);

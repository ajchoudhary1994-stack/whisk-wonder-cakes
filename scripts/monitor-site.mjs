#!/usr/bin/env node
/**
 * Continuous Site Monitoring & Audit Script for Whisk & Wonder Cakes.
 * Zero-dependency Node.js (>=22).
 *
 * Audits:
 *   1. Broken internal links & missing assets across all HTML files in site/
 *   2. Security headers & strict CSP compliance (site/_headers, inline scripts/handlers, secrets)
 *   3. Structured data (JSON-LD) & SEO health (title, description, canonical, sitemap.xml)
 *   4. Performance budgets (JS/CSS bundle sizes, image >500 KB, missing img width/height)
 *
 * Usage:
 *   node scripts/monitor-site.mjs [--json] [--json-out=<path>]
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const SITE_DIR = path.join(ROOT, "site");
const FUNCTIONS_DIR = path.join(ROOT, "functions");

const ORIGIN = "https://www.whiskandwondercakes.in";
const MAX_IMAGE_BYTES = 500 * 1024; // 500 KB
const MAX_JS_BUNDLE_BYTES = 350 * 1024; // 350 KB
const MAX_CSS_BUNDLE_BYTES = 150 * 1024; // 150 KB

const args = process.argv.slice(2);
const emitJson = args.includes("--json");
const jsonOutArg = args.find((a) => a.startsWith("--json-out="));
const jsonOutPath = jsonOutArg ? jsonOutArg.slice("--json-out=".length) : "";

const checks = [];
function record(category, name, passed, details = "") {
  checks.push({ category, name, passed: Boolean(passed), details });
}

function walkFiles(dir, predicate = () => true) {
  if (!fs.existsSync(dir)) return [];
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full, predicate));
    } else if (predicate(full, entry.name)) {
      results.push(full);
    }
  }
  return results.sort();
}

function relSite(absPath) {
  return path.relative(SITE_DIR, absPath).replace(/\\/g, "/");
}

function isGoogleVerificationFile(relPath) {
  return /^google[a-f0-9]+\.html$/i.test(path.basename(relPath));
}

function resolveSiteUrl(ref, htmlAbsPath) {
  const cleaned = ref.split("#")[0].split("?")[0].trim();
  if (!cleaned) return null;
  if (/^(https?:|mailto:|tel:|upi:|data:|javascript:)/i.test(cleaned)) return null;
  if (cleaned.startsWith("/api")) return null;

  let candidate;
  if (cleaned.startsWith("/")) {
    const sub = cleaned.slice(1);
    candidate = path.join(SITE_DIR, sub);
  } else {
    candidate = path.resolve(path.dirname(htmlAbsPath), cleaned);
  }

  // Ensure path stays within SITE_DIR
  const relativeToSite = path.relative(SITE_DIR, candidate);
  if (relativeToSite.startsWith("..")) return { exists: false, target: cleaned };

  if (cleaned === "/" || cleaned === "") {
    const idx = path.join(SITE_DIR, "index.html");
    return { exists: fs.existsSync(idx), target: "index.html" };
  }
  if (cleaned.endsWith("/")) {
    const idx = path.join(candidate, "index.html");
    return { exists: fs.existsSync(idx), target: relSite(idx) };
  }
  if (/\.[a-z0-9]+$/i.test(path.basename(candidate))) {
    return { exists: fs.existsSync(candidate), target: relSite(candidate) };
  }
  // Clean URLs (e.g. /privacy -> privacy.html, /terms -> terms.html) or directory index
  const htmlFile = candidate + ".html";
  if (fs.existsSync(htmlFile)) return { exists: true, target: relSite(htmlFile) };
  const dirIdx = path.join(candidate, "index.html");
  if (fs.existsSync(dirIdx)) return { exists: true, target: relSite(dirIdx) };
  return { exists: false, target: relSite(htmlFile) };
}

const allHtmlFiles = walkFiles(SITE_DIR, (_, name) => name.endsWith(".html"));
const contentHtmlFiles = allHtmlFiles.filter((f) => !isGoogleVerificationFile(relSite(f)));

// ============================================================================
// 1. Broken internal links & missing assets
// ============================================================================
{
  const broken = [];
  let totalChecked = 0;

  for (const file of contentHtmlFiles) {
    const html = fs.readFileSync(file, "utf8");
    const rel = relSite(file);
    for (const match of html.matchAll(/\s(?:href|src)="([^"]*)"/gi)) {
      const ref = match[1].trim();
      if (!ref || ref.startsWith("#")) continue;
      const res = resolveSiteUrl(ref, file);
      if (!res) continue;
      totalChecked++;
      if (!res.exists) {
        broken.push(`${rel} -> ${ref} (expected ${res.target})`);
      }
    }
  }

  record(
    "links",
    "Internal links & local assets resolve",
    broken.length === 0,
    broken.length === 0
      ? `Verified ${totalChecked} internal href/src references across ${contentHtmlFiles.length} HTML files`
      : `Broken references (${broken.length}): ${broken.join("; ")}`
  );
}

// ============================================================================
// 2. Security & CSP compliance
// ============================================================================
{
  const headersPath = path.join(SITE_DIR, "_headers");
  const headersExists = fs.existsSync(headersPath);
  const headers = headersExists ? fs.readFileSync(headersPath, "utf8") : "";

  const requiredHeaders = [
    "Content-Security-Policy",
    "X-Content-Type-Options",
    "Referrer-Policy",
    "Permissions-Policy",
    "Strict-Transport-Security",
  ];
  const missingHeaders = requiredHeaders.filter(
    (h) => !new RegExp(`^\\s*${h}:\\s*.+`, "mi").test(headers)
  );
  record(
    "security",
    "Required security headers present in site/_headers",
    headersExists && missingHeaders.length === 0,
    missingHeaders.length === 0
      ? `All ${requiredHeaders.length} required headers present`
      : `Missing headers: ${missingHeaders.join(", ")}`
  );

  const cspMatch = /Content-Security-Policy:\s*(.+)/i.exec(headers);
  const csp = cspMatch ? cspMatch[1].trim() : "";
  const cspIssues = [];
  if (!csp) cspIssues.push("missing Content-Security-Policy value");
  if (/unsafe-inline/i.test(csp)) cspIssues.push("contains unsafe-inline");
  if (/unsafe-eval/i.test(csp)) cspIssues.push("contains unsafe-eval");
  const imgSrc = csp.split(";").map((d) => d.trim()).find((d) => d.startsWith("img-src ")) || "";
  if (/\bdata:/i.test(imgSrc)) cspIssues.push("img-src allows data: URI");
  record(
    "security",
    "Strict CSP directives enforced",
    cspIssues.length === 0,
    cspIssues.length === 0 ? "No unsafe-inline, unsafe-eval, or data: in img-src" : cspIssues.join("; ")
  );

  const cspViolations = [];
  for (const file of allHtmlFiles) {
    const html = fs.readFileSync(file, "utf8");
    const rel = relSite(file);
    const inlineScripts = [...html.matchAll(/<script\b([^>]*)>/gi)].filter(
      (m) => !/\bsrc=/i.test(m[1]) && !/application\/ld\+json/i.test(m[1])
    );
    if (inlineScripts.length) cspViolations.push(`${rel}: ${inlineScripts.length} inline <script>`);
    if (/<style\b/i.test(html)) cspViolations.push(`${rel}: inline <style> block`);
    if (/\sstyle=/i.test(html)) cspViolations.push(`${rel}: style= attribute`);
    const handlers = html.match(/\son[a-z]+=/gi) || [];
    if (handlers.length) cspViolations.push(`${rel}: inline event handler (${handlers.join(", ")})`);
    if (/javascript:/i.test(html)) cspViolations.push(`${rel}: javascript: URL`);
    if (/data:image\//i.test(html)) cspViolations.push(`${rel}: data:image/ URI`);
  }
  record(
    "security",
    "Zero inline scripts, inline styles, event handlers, or data:image/ in site/ HTML",
    cspViolations.length === 0,
    cspViolations.length === 0
      ? `Scanned ${allHtmlFiles.length} HTML files cleanly`
      : cspViolations.join("; ")
  );

  // Scan site/ and functions/ for hardcoded secrets or API keys
  const textExts = new Set([".html", ".js", ".mjs", ".cjs", ".css", ".json", ".txt", ".xml", ".toml"]);
  const scanFiles = [
    ...walkFiles(SITE_DIR, (f) => textExts.has(path.extname(f).toLowerCase())),
    ...walkFiles(FUNCTIONS_DIR, (f) => textExts.has(path.extname(f).toLowerCase())),
  ];
  const secretPatterns = [
    { label: "Brevo API key", re: /\bxkeysib-[a-zA-Z0-9-]{20,}\b/ },
    { label: "AWS access key", re: /\bAKIA[0-9A-Z]{16}\b/ },
    { label: "GitHub token", re: /\b(?:ghp_[a-zA-Z0-9]{30,}|github_pat_[a-zA-Z0-9_]{30,})\b/ },
    { label: "Stripe live secret", re: /\bsk_live_[a-zA-Z0-9]{20,}\b/ },
    { label: "Private key block", re: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/ },
    { label: "Hardcoded secret assignment", re: /\b(?:REWARDS_SECRET|BREVO_API_KEY|NTFY_TOKEN|TURNSTILE_SECRET)\s*=\s*['"][^'"]{8,}['"]/ },
  ];
  const secretHits = [];
  for (const file of scanFiles) {
    const content = fs.readFileSync(file, "utf8");
    const rel = path.relative(ROOT, file).replace(/\\/g, "/");
    for (const { label, re } of secretPatterns) {
      if (re.test(content)) {
        secretHits.push(`${rel}: ${label}`);
      }
    }
  }
  record(
    "security",
    "Zero hardcoded API keys or secrets in site/ and functions/",
    secretHits.length === 0,
    secretHits.length === 0
      ? `Scanned ${scanFiles.length} text files across site/ and functions/`
      : `Potential secrets found: ${secretHits.join("; ")}`
  );
}

// ============================================================================
// 3. Structured data & SEO health
// ============================================================================
{
  let jsonLdCount = 0;
  const jsonLdErrors = [];
  for (const file of contentHtmlFiles) {
    const html = fs.readFileSync(file, "utf8");
    const rel = relSite(file);
    for (const m of html.matchAll(/<script\s+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)) {
      jsonLdCount++;
      try {
        JSON.parse(m[1]);
      } catch (err) {
        jsonLdErrors.push(`${rel}: ${err.message}`);
      }
    }
  }
  record(
    "seo",
    "All JSON-LD structured data blocks parse cleanly",
    jsonLdCount > 0 && jsonLdErrors.length === 0,
    jsonLdErrors.length === 0
      ? `Validated ${jsonLdCount} JSON-LD blocks`
      : `JSON-LD parse errors: ${jsonLdErrors.join("; ")}`
  );

  const seoErrors = [];
  const indexablePages = contentHtmlFiles.filter((f) => path.basename(f) !== "404.html");
  for (const file of indexablePages) {
    const html = fs.readFileSync(file, "utf8");
    const rel = relSite(file);
    const titleMatch = /<title>([^<]+)<\/title>/i.exec(html);
    if (!titleMatch || !titleMatch[1].trim()) seoErrors.push(`${rel}: missing <title>`);
    const descMatch = /<meta\s+name="description"\s+content="([^"]+)"/i.exec(html);
    if (!descMatch || !descMatch[1].trim()) seoErrors.push(`${rel}: missing <meta name="description">`);
    const canonicalMatch = /<link\s+rel="canonical"\s+href="([^"]+)"/i.exec(html);
    if (!canonicalMatch || !canonicalMatch[1].startsWith(ORIGIN + "/")) {
      seoErrors.push(`${rel}: missing or invalid canonical URL`);
    }
  }
  record(
    "seo",
    "Canonical URLs, <title>, and <meta name=\"description\"> present on all pages",
    seoErrors.length === 0,
    seoErrors.length === 0
      ? `Verified ${indexablePages.length} pages`
      : seoErrors.join("; ")
  );

  const sitemapPath = path.join(SITE_DIR, "sitemap.xml");
  const sitemapErrors = [];
  let sitemapUrlCount = 0;
  if (!fs.existsSync(sitemapPath)) {
    sitemapErrors.push("site/sitemap.xml is missing");
  } else {
    const xml = fs.readFileSync(sitemapPath, "utf8");
    const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/gi)].map((m) => m[1].trim());
    sitemapUrlCount = locs.length;
    if (locs.length === 0) sitemapErrors.push("sitemap.xml contains no <loc> URLs");
    for (const url of locs) {
      if (!url.startsWith(ORIGIN + "/")) {
        sitemapErrors.push(`Invalid origin in sitemap: ${url}`);
        continue;
      }
      if (/\.html$/i.test(url)) {
        sitemapErrors.push(`Non-clean .html URL in sitemap: ${url}`);
      }
      const urlPath = url.slice(ORIGIN.length);
      const res = resolveSiteUrl(urlPath, path.join(SITE_DIR, "index.html"));
      if (!res || !res.exists) {
        sitemapErrors.push(`Sitemap URL does not resolve to a file: ${url}`);
      }
    }
  }
  record(
    "seo",
    "sitemap.xml URLs are valid and resolve to existing pages",
    sitemapErrors.length === 0,
    sitemapErrors.length === 0
      ? `Verified ${sitemapUrlCount} sitemap URLs`
      : sitemapErrors.join("; ")
  );
}

// ============================================================================
// 4. Performance budgets
// ============================================================================
{
  const jsBundlePath = path.join(SITE_DIR, "js", "bundle.js");
  const cssBundlePath = path.join(SITE_DIR, "css", "bundle.css");
  const jsSize = fs.existsSync(jsBundlePath) ? fs.statSync(jsBundlePath).size : -1;
  const cssSize = fs.existsSync(cssBundlePath) ? fs.statSync(cssBundlePath).size : -1;

  const budgetErrors = [];
  if (jsSize < 0) budgetErrors.push("site/js/bundle.js missing");
  else if (jsSize > MAX_JS_BUNDLE_BYTES) {
    budgetErrors.push(`site/js/bundle.js is ${(jsSize / 1024).toFixed(1)} KB (budget ${(MAX_JS_BUNDLE_BYTES / 1024).toFixed(0)} KB)`);
  }
  if (cssSize < 0) budgetErrors.push("site/css/bundle.css missing");
  else if (cssSize > MAX_CSS_BUNDLE_BYTES) {
    budgetErrors.push(`site/css/bundle.css is ${(cssSize / 1024).toFixed(1)} KB (budget ${(MAX_CSS_BUNDLE_BYTES / 1024).toFixed(0)} KB)`);
  }
  record(
    "performance",
    "JS and CSS bundle sizes within performance budgets",
    budgetErrors.length === 0,
    budgetErrors.length === 0
      ? `bundle.js ${(jsSize / 1024).toFixed(1)} KB / ${(MAX_JS_BUNDLE_BYTES / 1024).toFixed(0)} KB; bundle.css ${(cssSize / 1024).toFixed(1)} KB / ${(MAX_CSS_BUNDLE_BYTES / 1024).toFixed(0)} KB`
      : budgetErrors.join("; ")
  );

  const imageExts = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif"]);
  const imageFiles = walkFiles(SITE_DIR, (f) => imageExts.has(path.extname(f).toLowerCase()));
  const oversizedImages = [];
  for (const img of imageFiles) {
    const size = fs.statSync(img).size;
    if (size > MAX_IMAGE_BYTES) {
      oversizedImages.push(`${relSite(img)} (${(size / 1024).toFixed(1)} KB)`);
    }
  }
  record(
    "performance",
    "No oversized unoptimised images (>500 KB)",
    oversizedImages.length === 0,
    oversizedImages.length === 0
      ? `Checked ${imageFiles.length} image files (all <= 500 KB)`
      : `Oversized images: ${oversizedImages.join(", ")}`
  );

  const missingDims = [];
  let imgCount = 0;
  for (const file of contentHtmlFiles) {
    const html = fs.readFileSync(file, "utf8");
    const rel = relSite(file);
    for (const m of html.matchAll(/<img\b[^>]*>/gi)) {
      const tag = m[0];
      // Skip empty dynamic placeholders like <img id="lightboxImg" src="" alt="">
      const srcMatch = /\bsrc="([^"]*)"/i.exec(tag);
      if (!srcMatch || !srcMatch[1].trim()) continue;
      imgCount++;
      const hasW = /\bwidth="\d+"/i.test(tag);
      const hasH = /\bheight="\d+"/i.test(tag);
      if (!hasW || !hasH) {
        missingDims.push(`${rel}: ${srcMatch[1]}`);
      }
    }
  }
  record(
    "performance",
    "All static <img> tags include explicit width and height attributes",
    missingDims.length === 0,
    missingDims.length === 0
      ? `Verified ${imgCount} static <img> tags across ${contentHtmlFiles.length} HTML files`
      : `Missing width/height: ${missingDims.join("; ")}`
  );
}

// ============================================================================
// Report output
// ============================================================================
const passedCount = checks.filter((c) => c.passed).length;
const failedCount = checks.length - passedCount;
const summary = {
  timestamp: new Date().toISOString(),
  siteDir: "site",
  passed: failedCount === 0,
  totalChecks: checks.length,
  passedChecks: passedCount,
  failedChecks: failedCount,
  checks,
};

if (jsonOutPath) {
  fs.writeFileSync(jsonOutPath, JSON.stringify(summary, null, 2) + "\n", "utf8");
}

if (emitJson) {
  console.log(JSON.stringify(summary, null, 2));
} else {
  console.log("Whisk & Wonder Cakes — Continuous Site Monitor");
  console.log("=".repeat(52));
  for (const c of checks) {
    const tag = c.passed ? "PASS" : "FAIL";
    console.log(`[${tag}] (${c.category}) ${c.name}`);
    if (c.details) console.log(`       ${c.details}`);
  }
  console.log("=".repeat(52));
  console.log(`Result: ${passedCount}/${checks.length} checks passed, ${failedCount} failed.`);
}

process.exit(failedCount === 0 ? 0 : 1);

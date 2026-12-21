#!/usr/bin/env node
// Discover and verify new genuinely-free AI tools.
// Zero external dependencies: uses Node 20 built-in fetch.
import fs from "node:fs";
import path from "node:path";
import os from "node:os";

const ROOT = process.cwd();
const DATA_FILE = path.join(ROOT, "src", "data", "models.json");
const SUMMARY_FILE = process.env.SUMMARY_FILE || path.join(os.tmpdir(), "discover-summary.md");

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_MODEL = "gemini-2.5-flash";
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

const ALLOWED_CATEGORIES = [
  "Coding & Agents",
  "Open Source & Dev",
  "Chat & Research",
  "Image & Video",
  "Music & Audio",
];
const ALLOWED_ACTION_TYPES = ["copy-setup", "share-status"];

const TIMEOUT_MS = 8000;
const MAX_SNIPPET = 5000;

function log(...args) {
  console.error(...args);
}

function normalizeUrl(u) {
  try {
    const x = new URL(u);
    return (x.origin + x.pathname).toLowerCase().replace(/\/$/, "");
  } catch {
    return String(u).toLowerCase().trim().replace(/\/$/, "");
  }
}

async function fetchWithTimeout(url, opts = {}) {
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, { ...opts, signal: controller.signal });
    return res;
  } finally {
    clearTimeout(t);
  }
}

function stripHtml(html) {
  return String(html || "")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_SNIPPET);
}

async function fetchPageSnippet(url) {
  try {
    const res = await fetchWithTimeout(url, { redirect: "follow" });
    if (!res.ok) {
      log(`skip (HTTP ${res.status}): ${url}`);
      return null;
    }
    const ct = res.headers.get("content-type") || "";
    const text = await res.text();
    if (ct.includes("text/html") || ct.includes("text/plain")) {
      return stripHtml(text);
    }
    // Non-html: use raw truncated
    return text.slice(0, MAX_SNIPPET);
  } catch (e) {
    log(`skip (fetch error): ${url} -> ${e?.message || e}`);
    return null;
  }
}

async function callGemini(prompt) {
  const res = await fetchWithTimeout(`${GEMINI_URL}?key=${encodeURIComponent(GEMINI_API_KEY)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.1,
        responseMimeType: "application/json",
      },
    }),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Gemini HTTP ${res.status}: ${body.slice(0, 300)}`);
  }
  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error("Gemini returned no text");
  // Strip code fences just in case
  const cleaned = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
  return JSON.parse(cleaned);
}

function buildPrompt(candidate, snippet) {
  return `You are a strict verifier for a directory of genuinely free AI tools with zero paywalls.

Candidate:
URL: ${candidate.url}
Title: ${candidate.title || ""}
Source: ${candidate.source}
Page snippet (truncated):
${snippet}

Decide if this is a REAL, ONGOING, $0 product (no credit card, no time-limited trial, no paywall) and not broken or spam.

Return ONLY valid JSON with this exact shape:
{
  "verified": boolean,
  "reason": string,
  "tool": {
    "id": string,
    "name": string,
    "category": "Coding & Agents" | "Open Source & Dev" | "Chat & Research" | "Image & Video" | "Music & Audio",
    "purpose": string,
    "freeReality": string,
    "status": "green",
    "statusText": string,
    "url": "${candidate.url}",
    "actionType": "copy-setup" | "share-status",
    "noSignup": boolean,
    "starterPrompt": string,
    "setupSnippet": string,
    "keywords": string[]
  }
}

Rules:
- verified must be false if any of: requires credit card, temporary free trial, no genuine ongoing free tier, broken, spam, or unclear.
- If verified, every field in "tool" is required.
- purpose: one jargon-free sentence starting with "Best for ".
- freeReality: short uppercase badge like "100% FREE • NO CARD".
- statusText: short like "100% Free • No Card".
- id: lowercase slug with hyphens, based on the tool name.
- keywords: 5-12 lowercase keywords.
- url must equal the candidate URL exactly.
- If not verified, set tool to null and explain in reason.`;
}

function validTool(tool, existingIds) {
  if (!tool || typeof tool !== "object") return false;
  const required = [
    "id", "name", "category", "purpose", "freeReality", "status", "statusText",
    "url", "actionType", "noSignup", "starterPrompt", "setupSnippet", "keywords",
  ];
  for (const k of required) {
    if (tool[k] === undefined || tool[k] === null) return false;
  }
  if (!ALLOWED_CATEGORIES.includes(tool.category)) return false;
  if (!ALLOWED_ACTION_TYPES.includes(tool.actionType)) return false;
  if (tool.status !== "green") return false;
  if (typeof tool.noSignup !== "boolean") return false;
  if (!Array.isArray(tool.keywords)) return false;
  if (existingIds.has(tool.id)) return false;
  return true;
}

async function discoverOpenRouter() {
  const out = [];
  try {
    const res = await fetchWithTimeout("https://openrouter.ai/api/v1/models");
    if (!res.ok) {
      log(`OpenRouter HTTP ${res.status}`);
      return out;
    }
    const data = await res.json();
    const models = Array.isArray(data?.data) ? data.data : [];
    for (const m of models) {
      if (!m?.id || !String(m.id).endsWith(":free")) continue;
      const url = `https://openrouter.ai/${m.id}`;
      out.push({
        source: "openrouter",
        title: m.name || m.id,
        url,
        hint: m.description || "",
      });
    }
    log(`OpenRouter: ${out.length} :free candidates`);
  } catch (e) {
    log(`OpenRouter error: ${e?.message || e}`);
  }
  return out;
}

async function discoverHackerNews() {
  const out = [];
  try {
    const res = await fetchWithTimeout(
      "https://hn.algolia.com/api/v1/search_by_date?tags=show_hn&query=free%20AI"
    );
    if (!res.ok) {
      log(`HN HTTP ${res.status}`);
      return out;
    }
    const data = await res.json();
    const hits = Array.isArray(data?.hits) ? data.hits : [];
    for (const h of hits) {
      if (!h?.url) continue;
      if (/news\.ycombinator\.com/i.test(h.url)) continue;
      out.push({
        source: "hackernews",
        title: h.title || "",
        url: h.url,
        hint: (h.story_text || "").slice(0, 1000),
      });
    }
    log(`Hacker News: ${out.length} candidates`);
  } catch (e) {
    log(`HN error: ${e?.message || e}`);
  }
  return out;
}

async function main() {
  if (!GEMINI_API_KEY) {
    log("GEMINI_API_KEY is not set. Nothing to do.");
    process.exit(1);
  }

  const raw = fs.readFileSync(DATA_FILE, "utf8");
  const data = JSON.parse(raw);
  if (!Array.isArray(data.models)) {
    throw new Error("models.json has no models array");
  }

  const existingIds = new Set(data.models.map((m) => m.id));
  const existingUrls = new Set(data.models.map((m) => normalizeUrl(m.url)));
  const existingNames = new Set(data.models.map((m) => String(m.name).toLowerCase()));

  const candidates = [];
  const seenUrls = new Set();
  const addCandidate = (c) => {
    const nu = normalizeUrl(c.url);
    if (existingUrls.has(nu)) return;
    if (seenUrls.has(nu)) return;
    seenUrls.add(nu);
    candidates.push(c);
  };

  for (const c of await discoverOpenRouter()) addCandidate(c);
  for (const c of await discoverHackerNews()) addCandidate(c);

  // Also dedup by name for OpenRouter/HN
  const filtered = candidates.filter((c) => {
    const n = (c.title || "").toLowerCase();
    if (existingNames.has(n)) return false;
    return true;
  });

  log(`Total unique new candidates: ${filtered.length}`);

  const batch = filtered.slice(0, 15);
  const added = [];
  for (let i = 0; i < batch.length; i++) {
    const c = batch[i];
    log(`\nProcessing: ${c.title} (${c.url})`);
    const snippet = await fetchPageSnippet(c.url);
    if (snippet === null) continue; // non-200 or error

    // Prepend hint if available
    const fullSnippet = c.hint ? `HINT: ${c.hint}\n\nPAGE:\n${snippet}` : snippet;

    let result;
    try {
      result = await callGemini(buildPrompt(c, fullSnippet));
    } catch (e) {
      log(`Gemini error for ${c.url}: ${e?.message || e}`);
      continue;
    } finally {
      if (i < batch.length - 1) {
        await new Promise((resolve) => setTimeout(resolve, 1500));
      }
    }

    if (!result || result.verified !== true) {
      log(`rejected: ${c.url} -> ${result?.reason || "not verified"}`);
      continue;
    }

    const tool = result.tool;
    // Force url to candidate url
    tool.url = c.url;

    if (!validTool(tool, existingIds)) {
      log(`invalid tool payload for ${c.url}; skipping`);
      continue;
    }

    // Ensure id not colliding (already checked). Add.
    existingIds.add(tool.id);
    existingUrls.add(normalizeUrl(tool.url));
    existingNames.add(String(tool.name).toLowerCase());

    data.models.push(tool);
    added.push(tool);
    log(`VERIFIED: ${tool.name} (${tool.id})`);
  }

  if (added.length > 0) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2) + "\n", "utf8");
    log(`Appended ${added.length} tool(s) to ${DATA_FILE}`);
  } else {
    log("No new tools verified. Dataset unchanged.");
  }

  // Summary
  let summary = "";
  if (added.length > 0) {
    summary += `## Newly Verified Free AI Tools (${added.length})\n\n`;
    for (const t of added) {
      summary += `- **${t.name}** — ${t.purpose} (${t.url})\n`;
    }
    summary += "\nAll entries appended to src/data/models.json. Existing entries untouched.\n";
  } else {
    summary = "No new verified free AI tools this run.\n";
  }

  try {
    fs.mkdirSync(path.dirname(SUMMARY_FILE), { recursive: true });
    fs.writeFileSync(SUMMARY_FILE, summary, "utf8");
  } catch (e) {
    log(`Could not write summary file: ${e?.message || e}`);
  }
  process.stdout.write(summary);
}

main().catch((e) => {
  log(`Fatal: ${e?.stack || e}`);
  process.exit(1);
});

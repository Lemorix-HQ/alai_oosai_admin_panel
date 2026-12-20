#!/usr/bin/env node
// Fails when a colour literal appears outside app/globals.css.
// Every colour in the panel is a token (see the TOKENS block in globals.css).
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, extname } from "node:path";

const ROOTS = ["app", "components", "src", "lib", "proxy.ts"];
const EXTS = new Set([".ts", ".tsx", ".css", ".mjs"]);
// Files allowed to hold literals. Each entry needs a reason.
// app/layout.tsx and app/manifest.ts: <meta theme-color> and the PWA manifest cannot read CSS variables.
const ALLOW = new Set(["app/globals.css", "app/layout.tsx", "app/manifest.ts"]);
const PATTERN = /#[0-9a-fA-F]{8}\b|#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b(?![\w-])|(?<![A-Za-z])rgba?\(|(?<![A-Za-z])hsla?\(/;

const hits = [];
function walk(p) {
  const st = statSync(p, { throwIfNoEntry: false });
  if (!st) return;
  if (st.isDirectory()) return readdirSync(p).forEach((f) => walk(join(p, f)));
  if (!EXTS.has(extname(p)) || ALLOW.has(p)) return;
  readFileSync(p, "utf8").split("\n").forEach((line, i) => {
    if (PATTERN.test(line)) hits.push(`${p}:${i + 1}: ${line.trim().slice(0, 100)}`);
  });
}
ROOTS.forEach(walk);
if (hits.length) {
  console.error(hits.join("\n"));
  console.error(`\n${hits.length} colour literal(s). Use a token from app/globals.css.`);
  process.exit(1);
}
console.log("No colour literals outside app/globals.css.");

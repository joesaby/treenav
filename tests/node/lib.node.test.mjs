// Runs the library build (dist/lib.js) under Node: `bun run test:node`.
// Mirrors tests/mdx-exclude-lines.test.ts so both runtimes agree.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

process.env.TREENAV_QUIET = "1";
const { DocumentStore, indexCollection } = await import("../../dist/lib.js");

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "fixtures", "mdx-corpus");
const lineOf = (file, needle) =>
  readFileSync(join(ROOT, file), "utf8").split("\n").findIndex((l) => l.includes(needle)) + 1;

const docs = await indexCollection({
  name: "pf",
  root: ROOT,
  weight: 1,
  glob_patterns: ["**/*.md", "**/*.mdx"],
  exclude_patterns: ["_state/**", "**/drafts/**"],
});
const store = new DocumentStore();
store.load(docs);

test("indexes .md and .mdx and honours exclude globs", () => {
  assert.deepEqual(docs.map((d) => d.meta.doc_id).sort(), ["pf:component", "pf:crlf", "pf:plain"]);
});

test("search finds prose inside JSX and reports file lines", () => {
  const [hit] = store.searchDocuments("number porting carrier gateway");
  assert.equal(hit.file_path, "component.mdx");
  const [rules] = store.searchDocuments("minutes billed tenant");
  assert.equal(rules.line_start, lineOf("plain.md", "## Commercial rules"));
});

test("grep line numbers match the file", () => {
  assert.equal(store.grepDocuments({ pattern: "never pooled" }).hits[0].line_no, lineOf("plain.md", "never pooled"));
  assert.equal(store.grepDocuments({ pattern: "Number porting" }).hits[0].line_no, lineOf("component.mdx", "Number porting"));
  assert.equal(store.grepDocuments({ pattern: "@astrojs/starlight" }).hits.length, 0);
});

test("path_glob filter works without Bun", () => {
  assert.equal(store.grepDocuments({ pattern: "porting", path_glob: "*.mdx" }).hits.length, 1);
});

test("CRLF pages index under Node's regex parser", () => {
  const doc = docs.find((d) => d.meta.doc_id === "pf:crlf");
  assert.equal(doc.meta.title, "CRLF page");
  assert.equal(doc.tree.find((n) => n.title === "Rules").line_start, 7);
  assert.equal(store.grepDocuments({ pattern: "midnight" }).hits[0].line_no, 9);
});

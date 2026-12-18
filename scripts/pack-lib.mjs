#!/usr/bin/env node
// Pack the Node library build (dist/lib.js) as a dependency-free package,
// treenav-lib-<version>.tgz, for projects that embed treenav's index and
// search and do not run the MCP server. The MCP SDK, zod and their
// transitive dependencies stay with the full treenav package.
//   node scripts/pack-lib.mjs   (after `bun run build:lib`)
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const out = join(root, "dist-lib");

rmSync(out, { recursive: true, force: true });
mkdirSync(out);
cpSync(join(root, "dist", "lib.js"), join(out, "lib.js"));
cpSync(join(root, "LICENSE"), join(out, "LICENSE"));
writeFileSync(join(out, "README.md"), [
  "# treenav-lib",
  "",
  "The treenav library (BM25 search, grep and tree navigation over markdown, code and CSV/JSONL)",
  "as one dependency-free ES module for Node 22.17+. No MCP server; for that, use the full",
  `\`treenav\` package. Source and docs: ${pkg.homepage}`,
  "",
].join("\n"));
writeFileSync(join(out, "package.json"), `${JSON.stringify({
  name: "treenav-lib",
  version: pkg.version,
  description: "treenav library build for Node: index and search without the MCP server.",
  type: "module",
  main: "./lib.js",
  exports: { ".": "./lib.js", "./package.json": "./package.json" },
  files: ["lib.js", "README.md", "LICENSE"],
  engines: { node: ">=22.17" },
  license: pkg.license,
  repository: pkg.repository,
  homepage: pkg.homepage,
}, null, 2)}\n`);

execFileSync("npm", ["pack", "--pack-destination", root], { cwd: out, stdio: "inherit" });

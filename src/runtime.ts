/**
 * Runtime shim: the few Bun APIs treenav's indexing core uses, with
 * Node.js fallbacks, so the library runs unchanged under Bun and under
 * Node 22+ (via the bundled dist/lib.js).
 *
 * Servers and CLIs may keep using Bun-only APIs (Bun.serve, Bun.argv);
 * everything reachable from src/lib.ts must go through this module.
 */

import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import * as nodeFs from "node:fs/promises";
import * as nodePath from "node:path";

declare const Bun: any;

export const isBun = typeof Bun !== "undefined";

export async function readText(filePath: string): Promise<string> {
  if (isBun) return Bun.file(filePath).text();
  return readFile(filePath, "utf8");
}

export async function readJson<T = unknown>(filePath: string): Promise<T> {
  return JSON.parse(await readText(filePath)) as T;
}

/**
 * Content hash for incremental re-indexing. Only compared within one
 * runtime, so Bun and Node producing different digests is fine.
 */
export function hashContent(content: string): string {
  if (isBun) return Bun.hash(content).toString(16);
  return createHash("sha1").update(content).digest("hex").slice(0, 16);
}

/** Normalise to forward slashes so globs match the same way on Windows. */
function toPosix(p: string): string {
  return p.split(nodePath.sep).join("/");
}

/** Compile a glob once for repeated matching. */
export function globMatcher(pattern: string): (relPath: string) => boolean {
  if (isBun) {
    const g = new Bun.Glob(pattern);
    return (relPath: string) => g.match(toPosix(relPath));
  }
  return (relPath: string) => (nodePath as any).matchesGlob(toPosix(relPath), pattern);
}

/**
 * Yield absolute paths of files under `root` matching `pattern`.
 * Dotfiles and dot-directories are skipped (Bun.Glob's default).
 */
export async function* globScan(pattern: string, root: string): AsyncGenerator<string> {
  if (isBun) {
    const g = new Bun.Glob(pattern);
    yield* g.scan({ cwd: root, absolute: true });
    return;
  }
  const glob = (nodeFs as any).glob;
  if (typeof glob !== "function") {
    throw new Error("treenav on Node needs fs.promises.glob (Node 22+)");
  }
  for await (const rel of glob(pattern, { cwd: root }) as AsyncIterable<string>) {
    const posix = toPosix(rel);
    if (posix.split("/").some((part) => part.startsWith("."))) continue;
    const abs = nodePath.resolve(root, rel);
    const st = await nodeFs.stat(abs).catch(() => null);
    if (st?.isFile()) yield abs;
  }
}

/**
 * Index-time progress output. Goes to stderr (stdout carries the MCP
 * stdio protocol and library callers' own output); TREENAV_QUIET=1
 * silences it.
 */
export function log(...args: unknown[]): void {
  if (process.env.TREENAV_QUIET === "1") return;
  console.error(...args);
}

/** Build a predicate from exclude globs, matched against root-relative paths. */
export function excludeMatcher(patterns: string[] | undefined): (relPath: string) => boolean {
  const matchers = (patterns ?? []).filter(Boolean).map(globMatcher);
  if (matchers.length === 0) return () => false;
  return (relPath: string) => matchers.some((m) => m(relPath));
}

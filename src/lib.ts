/**
 * treenav library entry point.
 *
 * Embed treenav's index and search in your own tool or MCP server:
 *
 *   import { DocumentStore, indexAllCollections } from "treenav";
 *   const store = new DocumentStore();
 *   store.load(await indexAllCollections({ collections: [{ name: "docs", root: "./docs", weight: 1,
 *     glob_patterns: ["**\/*.md", "**\/*.mdx"], exclude_patterns: ["_state/**"] }] }));
 *   store.searchDocuments("token refresh");
 *
 * Runs under Bun (from src/) and Node 22+ (from dist/lib.js). Only
 * modules that go through ./runtime belong here; the MCP servers and
 * CLIs stay Bun-only.
 */

export { DocumentStore } from "./store";
export type { DocumentStoreOptions } from "./store";
export {
  indexFile,
  indexCollection,
  indexAllCollections,
  indexCsvFile,
  indexJsonlFile,
  buildTree,
  stripMdxSyntax,
  extractGlossaryEntries,
  inferTypeFromPath,
} from "./indexer";
export { indexCodeFile, indexCodeCollection } from "./code-indexer";
export { refreshStore } from "./refresh";
export { compileContext, formatResult as formatCompileContext } from "./compile-context";
export { formatSearchResults } from "./search-formatter";
export { buildConfigFromEnv, parseDocsRoots, collectionWeights } from "./config";
export { excludeMatcher } from "./runtime";
export { DEFAULT_RANKING, singleRootConfig } from "./types";
export type * from "./types";

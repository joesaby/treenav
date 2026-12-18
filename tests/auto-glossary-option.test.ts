/** DocumentStore({ autoGlossary }) controls acronym extraction on load. */
import { describe, test, expect } from "bun:test";
import { DocumentStore } from "../src/store";
import { makeDoc, makeNode } from "./fixtures/helpers";

const docs = [
  makeDoc({
    meta: { doc_id: "d:defs", file_path: "defs.md", title: "Definitions" },
    tree: [makeNode({ node_id: "d:defs:n1", title: "Terms", content: "The service uses a CDN (Content Delivery Network) for assets." })],
  }),
  makeDoc({
    meta: { doc_id: "d:edge", file_path: "edge.md", title: "Edge caching" },
    tree: [makeNode({ node_id: "d:edge:n1", title: "Caching", content: "Static files are served from the content delivery network edge." })],
  }),
];

function filesFor(query: string, options?: { autoGlossary?: boolean }) {
  const store = new DocumentStore(options);
  store.load(docs);
  return store.searchDocuments(query).map((r) => r.file_path);
}

describe("autoGlossary option", () => {
  test("default: an acronym query also finds the spelled-out form", () => {
    expect(filesFor("cdn")).toContain("edge.md");
  });

  test("autoGlossary: false leaves the query unexpanded", () => {
    expect(filesFor("cdn", { autoGlossary: false })).not.toContain("edge.md");
  });

  test("TREENAV_AUTO_GLOSSARY=0 turns it off when no option is given", () => {
    process.env.TREENAV_AUTO_GLOSSARY = "0";
    try {
      expect(filesFor("cdn")).not.toContain("edge.md");
    } finally {
      delete process.env.TREENAV_AUTO_GLOSSARY;
    }
  });
});

/**
 * bonus_length_ratio: a very long section that mentions every query term
 * somewhere must not beat a short, focused section just by collecting the
 * flat co-occurrence bonuses.
 */
import { describe, test, expect } from "bun:test";
import { DocumentStore } from "../src/store";
import { makeDoc, makeNode } from "./fixtures/helpers";

const filler = (n: number) =>
  Array.from({ length: n }, (_, i) => `row ${i} owner status due pending review item`).join("\n");

function build(ratio?: number) {
  const docs = [
    makeDoc({
      meta: { doc_id: "pf:ledger", file_path: "ledger.md", title: "Review ledger" },
      tree: [makeNode({
        node_id: "pf:ledger:n1", title: "Open questions", level: 1,
        content: Array.from({ length: 5 }, () =>
          `${filler(40)}\nemergency\n${filler(40)}\nlocation\n${filler(40)}\ncalling`).join("\n"),
      })],
    }),
    makeDoc({
      meta: { doc_id: "pf:e911", file_path: "e911.md", title: "E911 support" },
      tree: [makeNode({
        node_id: "pf:e911:n1", title: "Overview", level: 1,
        content: "Emergency calling sends the caller location to the PSAP.",
      })],
    }),
    // Ordinary-length sections so the average reflects a real corpus.
    ...Array.from({ length: 20 }, (_, i) => makeDoc({
      meta: { doc_id: `pf:other${i}`, file_path: `other${i}.md`, title: `Other ${i}` },
      tree: [makeNode({ node_id: `pf:other${i}:n1`, title: "Notes", level: 1, content: filler(5) + (i % 3 === 0 ? " calling" : "") })],
    })),
  ];
  const store = new DocumentStore();
  store.load(docs);
  if (ratio !== undefined) store.setRanking({ bonus_length_ratio: ratio });
  return store;
}

describe("bonus_length_ratio", () => {
  const ratioOfScores = (ratio?: number) => {
    const rs = build(ratio).searchDocuments("emergency calling location");
    const score = (f: string) => rs.find((r) => r.file_path === f)!.score;
    return score("ledger.md") / score("e911.md");
  };

  test("without damping the huge section ties the focused one", () => {
    expect(ratioOfScores(0)).toBeGreaterThan(0.95);
  });

  test("the default damping drops the huge section well below the focused one", () => {
    const [top] = build().searchDocuments("emergency calling location");
    expect(top.file_path).toBe("e911.md");
    expect(ratioOfScores()).toBeLessThan(0.5);
  });

  test("the huge section still matches; it just ranks lower", () => {
    const files = build().searchDocuments("emergency calling location").map((r) => r.file_path);
    expect(files).toContain("ledger.md");
  });
});

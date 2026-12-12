/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { describe, vi } from "vitest";
import schema from "./schema";
import { contentHash, toRows } from "./ingest";
import { api, internal } from "./_generated/api";

const modules = import.meta.glob("./**/*.ts");

const doc = (hash: string) => ({
  docId: "operating-manual/x", source: "manual" as const, authority: "official" as const, collection: "operating-manual", title: "FTDX5000 Operating Manual — X",
  url: "/library/operating-manual/x", authorName: "Yaesu Musen Co., Ltd.", path: [], pages: [8], hash,
});
const chunk = (n: number, text: string) => ({ chunkId: `operating-manual/x#${n}`, heading: ["FTDX5000 Operating Manual — X", "Grounding"], text, anchor: "grounding", pages: [9] });

describe("corpus", () => {
  it("ingests a document and finds it by keyword, with its attribution", async () => {
    const t = convexTest(schema, modules);
    expect(await t.mutation(internal.ingest.upsertDocument, { doc: doc("a"), chunks: [chunk(0, "X › Grounding\nUse a heavy braided cable")] })).toBe("inserted");
    const hits = await t.query(api.search.search, { q: "braided" });
    expect(hits).toHaveLength(1);
    expect(hits[0]).toMatchObject({ docId: "operating-manual/x", authorName: "Yaesu Musen Co., Ltd.", url: "/library/operating-manual/x", anchor: "grounding", pages: [9], snippet: "Use a heavy braided cable" });
  });

  it("narrows keyword search to one collection", async () => {
    const t = convexTest(schema, modules);
    await t.mutation(internal.ingest.upsertDocument, { doc: doc("a"), chunks: [chunk(0, "X › Grounding\nUse a heavy braided cable")] });
    const cat = { ...doc("a"), docId: "cat-reference/y", collection: "cat-reference", url: "/library/cat-reference/y", containerTitle: "FTDX5000 Series CAT Operation Reference Book (1907-D)", containerUrl: "/library/cat-reference" };
    await t.mutation(internal.ingest.upsertDocument, { doc: cat, chunks: [{ ...chunk(0, "Y › FA\nbraided frequency command"), chunkId: "cat-reference/y#0" }] });
    expect(await t.query(api.search.search, { q: "braided" })).toHaveLength(2);
    const hits = await t.query(api.search.search, { q: "braided", collection: "cat-reference" });
    expect(hits.map((h) => h.docId)).toEqual(["cat-reference/y"]);
    expect(hits[0]).toMatchObject({ collection: "cat-reference", containerTitle: "FTDX5000 Series CAT Operation Reference Book (1907-D)", containerUrl: "/library/cat-reference" });
  });

  it("skips an unchanged document and replaces the chunks of a changed one", async () => {
    const t = convexTest(schema, modules);
    await t.mutation(internal.ingest.upsertDocument, { doc: doc("a"), chunks: [chunk(0, "X\nold words")] });
    expect(await t.mutation(internal.ingest.upsertDocument, { doc: doc("a"), chunks: [chunk(0, "X\nnew words")] })).toBe("unchanged");
    expect(await t.mutation(internal.ingest.upsertDocument, { doc: doc("b"), chunks: [chunk(0, "X\nnew words")] })).toBe("updated");
    expect(await t.query(api.search.search, { q: "old" })).toHaveLength(0);
    expect(await t.query(api.search.search, { q: "new" })).toHaveLength(1);
  });

  it("removes documents that are no longer in the source", async () => {
    const t = convexTest(schema, modules);
    await t.mutation(internal.ingest.upsertDocument, { doc: doc("a"), chunks: [chunk(0, "X\ngone soon")] });
    expect(await t.mutation(internal.ingest.removeMissing, { source: "manual", keep: [], max: 5 })).toBe(1);
    expect(await t.query(api.search.search, { q: "gone" })).toHaveLength(0);
  });

  it("loads the parts lists with the library, so a part can be searched for and cited", async () => {
    vi.useFakeTimers(); // keeps the scheduled embedding (a paid API) from running
    const t = convexTest(schema, modules);
    await t.action(internal.ingest.syncLibrary, {});
    const hits = await t.query(api.search.search, { q: "Q1010", collection: "technical-supplement" });
    expect(hits[0]).toMatchObject({ docId: "technical-supplement/parts-trx", url: "/parts/trx", authorName: "Vertex Standard Co., Ltd.", containerTitle: "FTDX5000 Series Technical Supplement (EH036H90C)", pages: [71] });
    vi.useRealTimers();
  }, 120_000);

  it("carries a document's deference to another into its search hits", async () => {
    const t = convexTest(schema, modules);
    const defersTo = { title: "FTDX5000 Operating Manual — Specifications", url: "/library/operating-manual/specifications" };
    await t.mutation(internal.ingest.upsertDocument, { doc: { ...doc("a"), defersTo }, chunks: [chunk(0, "X\nsupply voltage")] });
    expect((await t.query(api.search.search, { q: "voltage" }))[0]!.defersTo).toEqual(defersTo);
  });

  it("ignores queries shorter than two characters", async () => {
    const t = convexTest(schema, modules);
    expect(await t.query(api.search.search, { q: " a " })).toEqual([]);
  });
});

describe("a change to how documents are cut into chunks", () => {
  const section = (blocks: Parameters<typeof toRows>[0]["blocks"]): Parameters<typeof toRows>[0] => ({
    id: "p/s", source: "manual", authority: "official", collection: "p", path: [],
    attribution: { author: { name: "A" }, url: "/library/p/s", title: "T" }, blocks,
  });
  const drawing = [{ type: "heading", level: 2, id: "a", text: "A" }, { type: "figure", src: "figures/a.png", alt: "x" }] as const;
  const words = [{ type: "heading", level: 2, id: "b", text: "B" }, { type: "p", text: "Words." }] as const;
  const asStored = (d: Parameters<typeof toRows>[0]) => contentHash({ blocks: d.blocks, attribution: d.attribution, collection: d.collection });

  it("reloads a document with a drawing-only heading among its words, and no other", () => {
    const mixed = section([...drawing, ...words]);
    expect(toRows(mixed).doc.hash).not.toBe(asStored(mixed));
    for (const d of [section([...words]), section([...drawing])]) expect(toRows(d).doc.hash).toBe(asStored(d));
  });
});

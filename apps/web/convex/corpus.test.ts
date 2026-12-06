/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import schema from "./schema";
import { api, internal } from "./_generated/api";

const modules = import.meta.glob("./**/*.ts");

const doc = (hash: string) => ({
  docId: "manual/x", source: "manual" as const, authority: "official" as const, title: "FTDX5000 Operating Manual — X",
  url: "/manual/x", authorName: "Yaesu Musen Co., Ltd.", path: [], pages: [8], hash,
});
const chunk = (n: number, text: string) => ({ chunkId: `manual/x#${n}`, heading: ["FTDX5000 Operating Manual — X", "Grounding"], text, anchor: "grounding", pages: [9] });

describe("corpus", () => {
  it("ingests a document and finds it by keyword, with its attribution", async () => {
    const t = convexTest(schema, modules);
    expect(await t.mutation(internal.ingest.upsertDocument, { doc: doc("a"), chunks: [chunk(0, "X › Grounding\nUse a heavy braided cable")] })).toBe("inserted");
    const hits = await t.query(api.search.search, { q: "braided" });
    expect(hits).toHaveLength(1);
    expect(hits[0]).toMatchObject({ docId: "manual/x", authorName: "Yaesu Musen Co., Ltd.", url: "/manual/x", anchor: "grounding", pages: [9], snippet: "Use a heavy braided cable" });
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
    expect(await t.mutation(internal.ingest.removeMissing, { source: "manual", keep: [] })).toBe(1);
    expect(await t.query(api.search.search, { q: "gone" })).toHaveLength(0);
  });

  it("ignores queries shorter than two characters", async () => {
    const t = convexTest(schema, modules);
    expect(await t.query(api.search.search, { q: " a " })).toEqual([]);
  });
});

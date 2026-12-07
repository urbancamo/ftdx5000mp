import type Anthropic from "@anthropic-ai/sdk";
import { buildRequest, estimateCostUsd, fuse, parseAnswer, type Passage } from "./askCore";
import { ASK_MODEL } from "./askConfig";

const passage = (n: number): Passage => ({
  chunkId: `operating-manual/x#${n}`, title: "FTDX5000 Operating Manual — X", heading: ["FTDX5000 Operating Manual — X", `H${n}`],
  text: `X › H${n}\nbody ${n}`, url: "/library/operating-manual/x", anchor: `h${n}`, pages: [10 + n], authorName: "Yaesu Musen Co., Ltd.", authority: "official", containerTitle: "FTDX5000 Series Operating Manual (EH036H207)", containerUrl: "/library/operating-manual",
});

const message = (content: unknown[], stop_reason = "end_turn") =>
  ({ id: "msg", type: "message", role: "assistant", model: ASK_MODEL, content, stop_reason, stop_sequence: null,
     usage: { input_tokens: 1000, output_tokens: 200, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 } }) as unknown as Anthropic.Beta.BetaMessage;
const cite = (i: number) => ({ type: "char_location", document_index: i, cited_text: "x", document_title: "t", start_char_index: 0, end_char_index: 1, file_id: null });

describe("buildRequest", () => {
  it("sends one cited document per passage, then the question, on the configured model", () => {
    const r = buildRequest("How do I ground it?", [passage(0), passage(1)]);
    expect(r.model).toBe(ASK_MODEL);
    const content = r.messages[0]!.content as Anthropic.Beta.BetaContentBlockParam[];
    expect(content).toHaveLength(3);
    expect(content[0]).toMatchObject({ type: "document", citations: { enabled: true }, title: "FTDX5000 Operating Manual — X › H0" });
    expect(content[2]).toEqual({ type: "text", text: "How do I ground it?" });
  });

  it("tells the model which publication to prefer where a passage defers to another", () => {
    const deferring = { ...passage(0), defersTo: { title: "FTDX5000 Operating Manual — Specifications", url: "/library/operating-manual/specifications" } };
    const content = buildRequest("What supply voltage?", [deferring, passage(1)]).messages[0]!.content as Anthropic.Beta.BetaRequestDocumentBlock[];
    expect(content[0]!.context).toMatch(/Where it differs from “FTDX5000 Operating Manual — Specifications”, prefer that\.$/);
    expect(content[1]!.context).not.toContain("prefer");
  });
});

describe("parseAnswer", () => {
  it("maps citations to sources in order of first use, without duplicates", () => {
    const a = parseAnswer(message([
      { type: "text", text: "Use braid ", citations: [cite(1)] },
      { type: "text", text: "to the rod.", citations: [cite(0), cite(1)] },
      { type: "text", text: " Done.", citations: null },
    ]), [passage(0), passage(1)]);
    expect(a.status).toBe("answered");
    expect(a.sources.map((s) => s.chunkId)).toEqual(["operating-manual/x#1", "operating-manual/x#0"]);
    expect(a.segments).toEqual([{ text: "Use braid ", cites: [0] }, { text: "to the rod.", cites: [1, 0] }, { text: " Done.", cites: [] }]);
  });

  it("reports refusals and truncation, and ignores thinking blocks", () => {
    expect(parseAnswer(message([{ type: "thinking", thinking: "", signature: "s" }], "refusal"), []).status).toBe("refused");
    expect(parseAnswer(message([{ type: "text", text: "…", citations: null }], "max_tokens"), []).status).toBe("truncated");
  });

  it("records tokens and cost at list price", () => {
    expect(parseAnswer(message([]), []).usage).toEqual({ model: ASK_MODEL, inputTokens: 1000, outputTokens: 200, costUsd: estimateCostUsd(ASK_MODEL, 1000, 200) });
    expect(estimateCostUsd(ASK_MODEL, 1_000_000, 1_000_000)).toBe(24);
  });
});

describe("fuse", () => {
  it("ranks passages found by both retrievers first, then interleaves", () => {
    const [a, b, c, d] = [0, 1, 2, 3].map(passage);
    expect(fuse([[a!, b!], [c!, b!, d!]], 3).map((p) => p.chunkId)).toEqual(["operating-manual/x#1", "operating-manual/x#0", "operating-manual/x#2"]);
    expect(fuse([[], []], 8)).toEqual([]);
  });
});

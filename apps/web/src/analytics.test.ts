import { describe, expect, it } from "vitest";
import { stripQuery } from "./analytics";

const pageview = (url: string) => stripQuery({ type: "pageview", url });

describe("what is reported to analytics", () => {
  it("leaves out search terms and questions", () => {
    expect(pageview("https://example.test/search?q=my+callsign&in=scu-17").url).toBe("https://example.test/search");
    expect(pageview("https://example.test/ask?q=How%20do%20I").url).toBe("https://example.test/ask");
  });

  it("keeps the page and the place on it", () => {
    expect(pageview("https://example.test/library/operating-manual/x#page-12").url).toBe(
      "https://example.test/library/operating-manual/x#page-12",
    );
  });
});

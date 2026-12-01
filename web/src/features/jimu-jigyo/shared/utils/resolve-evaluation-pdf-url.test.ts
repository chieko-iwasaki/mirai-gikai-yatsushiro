import { describe, expect, it } from "vitest";
import { resolveEvaluationPdfUrl } from "./resolve-evaluation-pdf-url";

describe("resolveEvaluationPdfUrl", () => {
  it("joins a relative path with the base URL without duplicate slashes", () => {
    expect(
      resolveEvaluationPdfUrl("2026/a.pdf", "https://example.com/files/")
    ).toBe("https://example.com/files/2026/a.pdf");
    expect(
      resolveEvaluationPdfUrl("/2026/a.pdf", "https://example.com/files")
    ).toBe("https://example.com/files/2026/a.pdf");
  });

  it("keeps an absolute URL as-is", () => {
    expect(resolveEvaluationPdfUrl("https://example.org/a.pdf", "")).toBe(
      "https://example.org/a.pdf"
    );
  });

  it("returns null when it cannot be resolved", () => {
    expect(
      resolveEvaluationPdfUrl(undefined, "https://example.com")
    ).toBeNull();
    expect(resolveEvaluationPdfUrl("a.pdf", "")).toBeNull();
    expect(resolveEvaluationPdfUrl("a.pdf", undefined)).toBeNull();
  });
});

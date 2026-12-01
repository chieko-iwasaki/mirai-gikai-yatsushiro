import { describe, expect, it } from "vitest";
import { buildMayorTitle } from "./mayor-title";

describe("buildMayorTitle", () => {
  it.each([
    ["○○市", "市長", "○○市長"],
    ["○○町", "町長", "○○町長"],
    ["○○村", "村長", "○○村長"],
    ["○○県", "知事", "○○県知事"],
  ])("%s と %s から %s を組み立てる", (cityName, label, expected) => {
    expect(buildMayorTitle(cityName, label)).toBe(expected);
  });
});

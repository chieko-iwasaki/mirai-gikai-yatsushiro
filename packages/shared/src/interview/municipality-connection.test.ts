import { describe, expect, it } from "vitest";
import { siteConfig } from "../config/site-config";
import { getMunicipalityConnectionLabel } from "./municipality-connection";

describe("getMunicipalityConnectionLabel", () => {
  it.each([
    ["resident", "○○町在住"],
    ["connected", "○○町にゆかり"],
    ["other", "その他"],
  ] as const)("returns the label for %s", (connection, expected) => {
    expect(getMunicipalityConnectionLabel(connection, "○○町")).toBe(expected);
  });

  it("uses siteConfig.cityName by default", () => {
    expect(getMunicipalityConnectionLabel("resident")).toBe(
      `${siteConfig.cityName}在住`
    );
  });

  it("returns null when the connection is unknown", () => {
    expect(getMunicipalityConnectionLabel(null)).toBeNull();
    expect(getMunicipalityConnectionLabel(undefined)).toBeNull();
  });
});

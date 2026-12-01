import {
  type HomepageContent,
  homepageDefaults,
} from "@mirai-gikai/shared/homepage/content";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { siteConfig } from "@/config/site.config";
import { CityIntroduction } from "./city-introduction";

const content: HomepageContent = {
  ...homepageDefaults,
  cityBadge: "city-badge-text",
  cityTitle: "city-title-text",
  cityDescription: "city-description-text",
  cityImage: "/img/custom-city.webp",
  flowerTitle: "flower-title-text",
  flowerUrl: "https://example.com/flower",
  treeTitle: "tree-title-text",
  treeUrl: "https://example.com/tree",
  tourismTitle: "tourism-title-text",
  tourismImage: "/img/custom-tourism.webp",
  tourismUrl: "https://example.com/tourism",
  natureTitle: "nature-title-text",
  foodTitle: "food-title-text",
  citySourceUrl: "https://example.com/source",
};

describe("CityIntroduction", () => {
  it("renders the editable city, flower, tree, sightseeing and food content", () => {
    const html = renderToStaticMarkup(<CityIntroduction content={content} />);
    for (const text of [
      "city-badge-text",
      "city-title-text",
      "city-description-text",
      "flower-title-text",
      "tree-title-text",
      "tourism-title-text",
      "nature-title-text",
      "food-title-text",
    ]) {
      expect(html).toContain(text);
    }
    expect(html).toContain('aria-labelledby="city-heading"');
    expect(html).toContain('id="city-heading"');
    expect(html).toContain(encodeURIComponent("/img/custom-city.webp"));
    expect(html).toContain(encodeURIComponent("/img/custom-tourism.webp"));
  });

  it("links to source information and advises checking current visitor information", () => {
    const html = renderToStaticMarkup(<CityIntroduction content={content} />);
    for (const url of [
      "https://example.com/flower",
      "https://example.com/tree",
      "https://example.com/tourism",
      "https://example.com/source",
    ]) {
      expect(html).toContain(`href="${url}"`);
    }
    expect(html).toContain(siteConfig.cityName);
    expect(html).toContain("各施設の最新情報をご確認ください");
  });

  it("omits the optional links when their URLs are empty", () => {
    const html = renderToStaticMarkup(
      <CityIntroduction
        content={{
          ...content,
          flowerUrl: "",
          treeUrl: "",
          tourismUrl: "",
          citySourceUrl: "",
        }}
      />
    );
    expect(html).not.toContain("<a ");
  });
});

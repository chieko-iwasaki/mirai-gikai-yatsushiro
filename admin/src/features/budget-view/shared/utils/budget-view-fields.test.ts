import { homepageDefaults } from "@mirai-gikai/shared/homepage/content";
import { describe, expect, it } from "vitest";
import {
  extractBudgetContent,
  updateBudgetContent,
  validateBudgetViewInput,
} from "./budget-view-fields";

describe("budget-view-fields", () => {
  describe("extractBudgetContent", () => {
    it("extracts budget fields from homepage content", () => {
      const extracted = extractBudgetContent(homepageDefaults);
      expect(extracted).toEqual({
        title: homepageDefaults.budgetTitle,
        description: homepageDefaults.budgetDescription,
        url: homepageDefaults.budgetUrl,
      });
    });
  });

  describe("validateBudgetViewInput", () => {
    it("accepts valid input with empty url", () => {
      const result = validateBudgetViewInput({
        title: "予算ビュー",
        description: "説明文",
        url: "",
      });
      expect(result.valid).toBe(true);
      expect(result.error).toBeUndefined();
    });

    it("accepts valid input with internal url", () => {
      const result = validateBudgetViewInput({
        title: "予算ビュー",
        description: "説明文",
        url: "/budget",
      });
      expect(result.valid).toBe(true);
      expect(result.error).toBeUndefined();
    });

    it("accepts valid input with external https url", () => {
      const result = validateBudgetViewInput({
        title: "予算ビュー",
        description: "説明文",
        url: "https://example.com/budget-view",
      });
      expect(result.valid).toBe(true);
      expect(result.error).toBeUndefined();
    });

    it("rejects empty title", () => {
      const result = validateBudgetViewInput({
        title: "",
        description: "説明文",
        url: "/budget",
      });
      expect(result.valid).toBe(false);
      expect(result.error).toContain("見出し");
    });

    it("rejects title over 200 chars", () => {
      const result = validateBudgetViewInput({
        title: "a".repeat(201),
        description: "説明文",
        url: "/budget",
      });
      expect(result.valid).toBe(false);
      expect(result.error).toContain("200文字");
    });

    it("rejects empty description", () => {
      const result = validateBudgetViewInput({
        title: "予算ビュー",
        description: "",
        url: "/budget",
      });
      expect(result.valid).toBe(false);
      expect(result.error).toContain("説明文");
    });

    it("rejects invalid url scheme", () => {
      const result = validateBudgetViewInput({
        title: "予算ビュー",
        description: "説明文",
        url: "http://insecure.com",
      });
      expect(result.valid).toBe(false);
      expect(result.error).toContain("https");
    });
  });

  describe("updateBudgetContent", () => {
    it("updates budget fields and preserves other fields", () => {
      const updated = updateBudgetContent(homepageDefaults, {
        title: "新しい予算ビュー",
        description: "新しい説明文",
        url: "/budget/r8",
      });
      expect(updated.budgetTitle).toBe("新しい予算ビュー");
      expect(updated.budgetDescription).toBe("新しい説明文");
      expect(updated.budgetUrl).toBe("/budget/r8");
      expect(updated.heroTitle).toBe(homepageDefaults.heroTitle);
    });
  });
});

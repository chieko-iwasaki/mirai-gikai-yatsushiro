// @vitest-environment jsdom

import { homepageDefaults } from "@mirai-gikai/shared/homepage/content";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BudgetViewForm } from "./budget-view-form";

afterEach(cleanup);

describe("BudgetViewForm", () => {
  const initial = {
    content: {
      ...homepageDefaults,
      budgetTitle: "予算ビュー",
      budgetDescription:
        "大分市の予算の使い道や重点施策をわかりやすく解説します",
      budgetUrl: "",
    },
    revision: 1,
  };

  it("renders form with initial unpublished status when url is empty", () => {
    render(createElement(BudgetViewForm, { initial, onSave: vi.fn() }));
    expect(screen.getByText(/非公開/)).toBeTruthy();
    expect(screen.getByLabelText(/リンク先URL/)).toBeTruthy();
    expect(screen.getByDisplayValue("予算ビュー")).toBeTruthy();
  });

  it("shows published status and preview when url is provided", () => {
    const publishedInitial = {
      ...initial,
      content: { ...initial.content, budgetUrl: "/budget" },
    };
    render(
      createElement(BudgetViewForm, {
        initial: publishedInitial,
        onSave: vi.fn(),
      })
    );
    expect(screen.getByText(/公開中/)).toBeTruthy();
    expect(screen.getByText(/リンク先: \/budget/)).toBeTruthy();
  });

  it("calls onSave with updated content when submitted", async () => {
    const onSave = vi.fn().mockResolvedValue({
      data: {
        content: {
          ...initial.content,
          budgetUrl: "/budget",
        },
        revision: 2,
      },
    });

    render(createElement(BudgetViewForm, { initial, onSave }));

    const urlInput = screen.getByLabelText(/リンク先URL/);
    await act(async () => {
      fireEvent.change(urlInput, { target: { value: "/budget" } });
    });

    const submitButton = screen.getByRole("button", {
      name: "設定を保存して反映",
    });
    await act(async () => {
      fireEvent.click(submitButton);
    });

    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        budgetUrl: "/budget",
        budgetTitle: "予算ビュー",
      }),
      1
    );
  });

  it("shows error when invalid URL format is entered", async () => {
    const onSave = vi.fn();
    render(createElement(BudgetViewForm, { initial, onSave }));

    const urlInput = screen.getByLabelText(/リンク先URL/);
    await act(async () => {
      fireEvent.change(urlInput, { target: { value: "invalid-url" } });
    });

    const submitButton = screen.getByRole("button", {
      name: "設定を保存して反映",
    });
    await act(async () => {
      fireEvent.click(submitButton);
    });

    expect(onSave).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toBeTruthy();
  });
});

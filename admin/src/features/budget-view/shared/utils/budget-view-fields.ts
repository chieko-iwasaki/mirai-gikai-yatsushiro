import {
  type HomepageContent,
  homepageDefaults,
  isHomepageUrl,
} from "@mirai-gikai/shared/homepage/content";

export type BudgetViewInput = {
  title: string;
  description: string;
  url: string;
};

export function extractBudgetContent(
  content: HomepageContent
): BudgetViewInput {
  return {
    title: content.budgetTitle ?? "予算ビュー",
    description:
      content.budgetDescription ?? homepageDefaults.budgetDescription,
    url: content.budgetUrl ?? "",
  };
}

export function validateBudgetViewInput(input: {
  title?: string;
  description?: string;
  url?: string;
}): { valid: boolean; error?: string } {
  const title = input.title?.trim() ?? "";
  const description = input.description?.trim() ?? "";
  const url = input.url?.trim() ?? "";

  if (!title) {
    return { valid: false, error: "見出しを入力してください（1〜200文字）" };
  }
  if (title.length > 200) {
    return { valid: false, error: "見出しは200文字以内で入力してください" };
  }
  if (!description) {
    return { valid: false, error: "説明文を入力してください（1〜5000文字）" };
  }
  if (description.length > 5000) {
    return { valid: false, error: "説明文は5000文字以内で入力してください" };
  }
  if (url && !isHomepageUrl(url)) {
    return {
      valid: false,
      error:
        "リンク先はサイト内のパス（/で開始）か認証情報を含まないhttpsのURLを指定してください",
    };
  }
  return { valid: true };
}

export function updateBudgetContent(
  base: HomepageContent,
  input: BudgetViewInput
): HomepageContent {
  return {
    ...base,
    budgetTitle: input.title.trim(),
    budgetDescription: input.description.trim(),
    budgetUrl: input.url.trim(),
  };
}

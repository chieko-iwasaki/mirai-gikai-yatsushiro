"use client";

import type {
  HomepageContent,
  HomepageRecord,
} from "@mirai-gikai/shared/homepage/content";
import { homepageDefaults } from "@mirai-gikai/shared/homepage/content";
import { ArrowRight, BarChart3, CheckCircle2, EyeOff } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  type BudgetViewInput,
  extractBudgetContent,
  updateBudgetContent,
  validateBudgetViewInput,
} from "../../shared/utils/budget-view-fields";

export function BudgetViewForm({
  initial,
  onSave,
}: {
  initial: HomepageRecord;
  onSave: (
    content: HomepageContent,
    revision: number
  ) => Promise<{ data?: HomepageRecord; error?: string; warning?: string }>;
}) {
  const [saved, setSaved] = useState(initial);
  const [form, setForm] = useState<BudgetViewInput>(() =>
    extractBudgetContent(initial.content)
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const isPublished = Boolean(form.url.trim());

  function change<K extends keyof BudgetViewInput>(
    key: K,
    value: BudgetViewInput[K]
  ) {
    setForm((current) => ({ ...current, [key]: value }));
    setMessage("");
    setError("");
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validation = validateBudgetViewInput(form);
    if (!validation.valid) {
      setError(validation.error ?? "入力内容を確認してください");
      return;
    }

    setBusy(true);
    setError("");
    setMessage("");

    try {
      const updatedContent = updateBudgetContent(saved.content, form);
      const result = await onSave(updatedContent, saved.revision);

      if (!result.data) {
        setError(
          result.error ??
            "保存結果を確認できません。再読み込みして確認してください"
        );
        return;
      }

      setSaved(result.data);
      setForm(extractBudgetContent(result.data.content));
      setMessage(
        isPublished
          ? "予算ビューの設定を保存しました。公開サイトのトップページにバナーが反映されます。"
          : "予算ビューの設定を保存しました。リンク先が空欄のため、公開サイトには表示されません。"
      );
      if (result.warning) {
        setError(result.warning);
      }
    } catch (err) {
      console.error("Budget view save failed:", err);
      setError("予算ビューの設定を保存できませんでした");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div
          role="alert"
          className="rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive"
        >
          {error}
        </div>
      )}
      {message && (
        <div
          role="status"
          className="rounded-md border border-green-600/30 bg-green-50 p-3 text-sm text-green-700"
        >
          {message}
        </div>
      )}

      {/* 現在の公開状態 */}
      <div className="rounded-lg border bg-card p-4 space-y-2">
        <h2 className="text-sm font-semibold text-muted-foreground">
          トップページの表示状態
        </h2>
        <div className="flex items-center gap-2">
          {isPublished ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-green-600/30 bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">
              <CheckCircle2 className="size-3.5" aria-hidden="true" />
              公開中（トップページに案内バナーが表示されます）
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-muted-foreground/30 bg-muted px-3 py-1 text-xs font-semibold text-muted-foreground">
              <EyeOff className="size-3.5" aria-hidden="true" />
              非公開（リンク先が未入力のため、トップページには表示されません）
            </span>
          )}
        </div>
        <p className="text-xs text-muted-foreground">
          リンク先URLを入力して保存すると、トップページの案内バナー一覧に追加されます。未入力（空欄）のときはトップページに表示されません。
        </p>
      </div>

      <fieldset disabled={busy} className="space-y-4 rounded-lg border p-4">
        <legend className="px-2 text-base font-bold">予算ビューの設定</legend>

        <div className="space-y-2">
          <Label htmlFor="budget-url">
            リンク先URL
            <span className="ml-2 text-xs font-normal text-muted-foreground">
              （サイト内パス `/budget` または外部 `https://...`。空欄で非表示）
            </span>
          </Label>
          <Input
            id="budget-url"
            value={form.url}
            onChange={(e) => change("url", e.target.value)}
            placeholder="例: /budget または https://example.com/budget"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="budget-title">案内バナーの見出し</Label>
          <Input
            id="budget-title"
            value={form.title}
            onChange={(e) => change("title", e.target.value)}
            placeholder="予算ビュー"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="budget-description">案内バナーの説明文</Label>
          <Textarea
            id="budget-description"
            rows={3}
            value={form.description}
            onChange={(e) => change("description", e.target.value)}
            placeholder={homepageDefaults.budgetDescription}
          />
        </div>
      </fieldset>

      {/* プレビュー表示 */}
      <section
        aria-label="案内バナーのプレビュー"
        className="space-y-3 rounded-lg border bg-card p-4"
      >
        <h2 className="text-sm font-bold text-muted-foreground">
          トップページの案内バナー プレビュー
        </h2>
        {form.url.trim() ? (
          <div className="flex items-center justify-between gap-4 rounded-lg border border-border bg-card px-5 py-4">
            <div className="flex items-start gap-3">
              <BarChart3
                className="mt-0.5 size-6 shrink-0 text-primary"
                aria-hidden="true"
              />
              <div>
                <p className="font-bold">{form.title || "予算ビュー"}</p>
                <p className="mt-0.5 whitespace-pre-wrap text-sm text-muted-foreground">
                  {form.description || homepageDefaults.budgetDescription}
                </p>
                <p className="mt-1 text-xs text-primary underline">
                  リンク先: {form.url}
                </p>
              </div>
            </div>
            <ArrowRight
              className="size-5 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
          </div>
        ) : (
          <p className="text-sm text-muted-foreground py-2">
            ※
            リンク先URLが未入力のため、トップページには案内バナーが表示されません。
          </p>
        )}
      </section>

      <div className="flex gap-3">
        <Button type="submit" disabled={busy}>
          {busy ? "保存中..." : "設定を保存して反映"}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={busy}
          onClick={() => {
            setForm(extractBudgetContent(saved.content));
            setMessage("");
            setError("");
          }}
        >
          保存前の内容に戻す
        </Button>
      </div>
    </form>
  );
}

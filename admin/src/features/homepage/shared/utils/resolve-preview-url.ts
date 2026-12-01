/**
 * サイト内パス（/img/... など）は公開サイト側にしかないため、
 * 管理画面のプレビューでは公開サイトのURLを付けて表示する。
 */
export function resolvePreviewUrl(value: string, webUrl: string): string {
  if (!value.startsWith("/") || value.startsWith("//")) return value;
  return `${webUrl.replace(/\/+$/, "")}${value}`;
}

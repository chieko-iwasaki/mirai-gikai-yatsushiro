/**
 * 評価書PDFの閲覧URLを解決する。
 * - pdf が絶対URL（http/https）ならそのまま返す
 * - 相対パスなら baseUrl（自治体のPDF公開先）を前置して返す
 * - 解決できない場合（pdf未指定・相対パスなのに baseUrl 未設定）は null
 */
export function resolveEvaluationPdfUrl(
  pdf: string | null | undefined,
  baseUrl: string | null | undefined
): string | null {
  const path = pdf?.trim();
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) return path;
  const base = baseUrl?.trim().replace(/\/+$/, "");
  if (!base) return null;
  return `${base}/${path.replace(/^\/+/, "")}`;
}

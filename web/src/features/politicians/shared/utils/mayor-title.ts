/**
 * 自治体名と首長の役職名から正式な呼称を組み立てる
 * 例: (○○市, 市長) → ○○市長 / (○○町, 町長) → ○○町長 / (○○県, 知事) → ○○県知事
 */
export function buildMayorTitle(cityName: string, mayorLabel: string): string {
  if (mayorLabel === "知事") return `${cityName}${mayorLabel}`;
  return `${cityName.replace(/[市町村]$/, "")}${mayorLabel}`;
}

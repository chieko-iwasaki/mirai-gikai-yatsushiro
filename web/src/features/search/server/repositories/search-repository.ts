import "server-only";
import { createAdminClient } from "@mirai-gikai/supabase";
import type { BillSearchResult } from "../../shared/types/search-types";

export async function searchBills(query: string): Promise<BillSearchResult[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("bill_contents")
    .select(
      `
      bill_id,
      title,
      summary,
      bills!inner (
        id,
        publish_status,
        published_at,
        council_sessions (name),
        bills_tags (
          tags (label)
        )
      )
    `
    )
    .eq("difficulty_level", "normal")
    .or(`title.ilike.%${query}%,summary.ilike.%${query}%`)
    .limit(50);

  if (error) throw new Error(`Failed to search bills: ${error.message}`);

  return (data ?? [])
    .filter((row) => {
      const bill = row.bills as { publish_status: string };
      return bill.publish_status === "published";
    })
    .map((row) => {
      const bill = row.bills as {
        id: string;
        published_at: string | null;
        council_sessions: { name: string } | null;
        bills_tags: Array<{ tags: { label: string } | null }>;
      };
      return {
        id: bill.id,
        title: row.title,
        summary: row.summary,
        session: bill.council_sessions?.name ?? "",
        publishedAt: bill.published_at,
        tags: bill.bills_tags
          .map((bt) => bt.tags?.label)
          .filter((l): l is string => l != null),
      };
    });
}

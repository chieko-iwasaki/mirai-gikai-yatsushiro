import { createClient } from "@supabase/supabase-js";
import type { Database } from "@mirai-gikai/supabase";
import { assertLocalSeedResetAllowed } from "./assert-local-seed-reset";

export type AdminClient = ReturnType<typeof createAdminClient>;

export function createAdminClient() {
  return createClient<Database>(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
}

const TABLES_TO_CLEAR = [
  "interview_report",
  "interview_messages",
  "interview_sessions",
  "interview_questions",
  "interview_configs",
  "politician_factions",
  "politicians",
  "faction_stances",
  "bill_contents",
  "bills_tags",
  "bills",
  "tags",
  "factions",
  "committees",
  "council_sessions",
] as const;

export async function clearAllData(supabase: AdminClient) {
  assertLocalSeedResetAllowed(
    process.env.SUPABASE_URL,
    process.env.ALLOW_DESTRUCTIVE_SEED_RESET
  );

  console.log("🧹 Clearing existing data...");

  // 議員への参照を持つ履歴テーブル（id が bigint のため個別に削除）
  await supabase.from("office_terms").delete().gt("id", 0);
  await supabase
    .from("politician_speech_highlights")
    .delete()
    .neq("id", "00000000-0000-0000-0000-000000000000");

  for (const table of TABLES_TO_CLEAR) {
    await supabase
      .from(table)
      .delete()
      .neq("id", "00000000-0000-0000-0000-000000000000");
  }

  console.log("✅ Cleared existing data");
}

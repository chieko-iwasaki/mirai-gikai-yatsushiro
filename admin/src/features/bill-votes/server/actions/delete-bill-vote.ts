"use server";

import { createAdminClient } from "@mirai-gikai/supabase";
import { revalidatePath } from "next/cache";
import { invalidateWebCache } from "@/lib/utils/cache-invalidation";

export async function deleteBillVote(billId: string) {
  try {
    const supabase = createAdminClient();
    const { error } = await supabase
      .from("bill_votes")
      .delete()
      .eq("bill_id", billId);

    if (error) {
      console.error("Error deleting bill_votes:", error);
      throw new Error("議会の賛否データの削除に失敗しました");
    }

    revalidatePath("/bills", "layout");
    await invalidateWebCache();
    return { success: true };
  } catch (error) {
    console.error("Error in deleteBillVote:", error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "予期しないエラーが発生しました",
    };
  }
}

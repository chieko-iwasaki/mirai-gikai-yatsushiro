import "server-only";
import { siteConfig } from "@/config/site.config";
import { requireAdmin } from "@/features/auth/server/lib/auth-server";
import { saveHomepage } from "@/features/homepage/server/actions/save-homepage";
import { getHomepageForAdmin } from "@/features/homepage/server/repositories/homepage-repository";
import { BudgetViewForm } from "../../client/components/budget-view-form";

export async function BudgetViewAdmin() {
  await requireAdmin();
  const initial = await getHomepageForAdmin();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">予算ビュー設定</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {siteConfig.cityName}
          の予算ビューへのリンク先と案内文を設定します。リンク先URLを入力して保存すると、トップページの案内バナー一覧に自動で追加されます（未入力のときは表示されません）。
        </p>
      </div>
      <BudgetViewForm initial={initial} onSave={saveHomepage} />
    </div>
  );
}

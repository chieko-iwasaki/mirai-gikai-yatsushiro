import "server-only";
import { requireAdmin } from "@/features/auth/server/lib/auth-server";
import { getAdminSiteName } from "@/features/homepage/server/loaders/get-admin-site-name";
import { DashboardContent } from "../../shared/components/dashboard-content";

export async function Dashboard() {
  await requireAdmin();
  const { brandName } = await getAdminSiteName();
  return <DashboardContent brandName={brandName} />;
}

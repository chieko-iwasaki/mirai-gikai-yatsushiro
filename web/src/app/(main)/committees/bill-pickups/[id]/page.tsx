import { Container } from "@/components/layouts/container";
import { siteConfig } from "@/config/site.config";
import { BillPickupDetailView } from "@/features/committee-minutes/server/components/bill-pickup-detail-view";

export const metadata = { title: `議案詳細 | ${siteConfig.councilName}` };

export default async function BillPickupDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <Container className="py-8">
      <BillPickupDetailView id={id} />
    </Container>
  );
}

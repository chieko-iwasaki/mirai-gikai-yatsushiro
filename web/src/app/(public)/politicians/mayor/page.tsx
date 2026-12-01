import { siteConfig } from "@/config/site.config";
import { MayorDetail } from "@/features/politicians/server/components/mayor-detail";
import { buildMayorTitle } from "@/features/politicians/shared/utils/mayor-title";

export const dynamic = "force-dynamic";

export const metadata = {
  title: `市長紹介 | ${siteConfig.siteName}`,
  description: `${buildMayorTitle(siteConfig.cityName, siteConfig.mayorLabel)}のプロフィール、議会への提案理由、記者会見を紹介します。`,
};

export default function MayorPage() {
  return <MayorDetail />;
}

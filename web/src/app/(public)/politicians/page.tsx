import { siteConfig } from "@/config/site.config";
import { PoliticiansDirectory } from "@/features/politicians/server/components/politicians-directory";
import { buildMayorTitle } from "@/features/politicians/shared/utils/mayor-title";

export const metadata = {
  title: `市長・議員紹介 | ${siteConfig.siteName}`,
  description: `${buildMayorTitle(siteConfig.cityName, siteConfig.mayorLabel)}と${siteConfig.councilName}議員のプロフィールや所属会派を紹介します。`,
};

export const dynamic = "force-dynamic";

export default function PoliticiansPage() {
  return <PoliticiansDirectory />;
}

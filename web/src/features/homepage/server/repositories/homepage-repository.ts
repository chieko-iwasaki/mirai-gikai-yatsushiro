import "server-only";
import { siteConfig } from "@mirai-gikai/shared/config/site-config";
import {
  homepageDefaults,
  parseHomepageContent,
} from "@mirai-gikai/shared/homepage/content";
import {
  buildSiteTitle,
  resolveContentTokens,
} from "@mirai-gikai/shared/homepage/site-name";
import { createAdminClient } from "@mirai-gikai/supabase";
import { unstable_cache } from "next/cache";
import { CACHE_TAGS } from "@/lib/cache-tags";

export const getHomepageContent = unstable_cache(
  async () => {
    const { data, error } = await createAdminClient()
      .from("homepage_content")
      .select("content")
      .eq("id", true)
      .maybeSingle();
    if (error)
      throw new Error(`トップページを取得できません: ${error.message}`);
    const content = data
      ? parseHomepageContent(data.content)
      : { ...homepageDefaults };
    // 文章中の {siteName} / {brandName} をサイト名に置き換える（サイト名の変更に追従させる）
    return resolveContentTokens(content, {
      siteTitle: buildSiteTitle(content.siteBrandName, siteConfig.cityName),
      brandName: content.siteBrandName,
    });
  },
  ["homepage-content-v2"],
  { tags: [CACHE_TAGS.HOMEPAGE], revalidate: 300 }
);

"use client";

import {
  DEFAULT_SITE_SYMBOL,
  homepageDefaults,
} from "@mirai-gikai/shared/homepage/content";
import { createContext, type ReactNode, useContext } from "react";
import type { SiteAppearance } from "../../shared/types";

const defaultAppearance: SiteAppearance = {
  siteTitle: homepageDefaults.siteTitle,
  symbolUrl: DEFAULT_SITE_SYMBOL,
  brandColor: homepageDefaults.brandColor,
};

const SiteAppearanceContext = createContext<SiteAppearance>(defaultAppearance);

export function SiteAppearanceProvider({
  value,
  children,
}: {
  value: SiteAppearance;
  children: ReactNode;
}) {
  return (
    <SiteAppearanceContext.Provider value={value}>
      {children}
    </SiteAppearanceContext.Provider>
  );
}

/** Provider の外（テストなど）では既定値を返す */
export function useSiteAppearance(): SiteAppearance {
  return useContext(SiteAppearanceContext);
}

"use client";

import { homepageDefaults } from "@mirai-gikai/shared/homepage/content";
import { createContext, type ReactNode, useContext } from "react";
import { toSiteAppearance } from "../../shared/to-site-appearance";
import type { SiteAppearance } from "../../shared/types";

const defaultAppearance: SiteAppearance = toSiteAppearance(homepageDefaults);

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

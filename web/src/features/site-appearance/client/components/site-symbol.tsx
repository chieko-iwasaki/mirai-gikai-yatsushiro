"use client";

import Image from "next/image";
import { useSiteAppearance } from "./site-appearance-provider";

/** サイトのシンボル画像。管理画面で差し替えられる */
export function SiteSymbol({ className }: { className?: string }) {
  const { symbolUrl } = useSiteAppearance();
  return (
    <Image
      src={symbolUrl}
      alt=""
      width={44}
      height={40}
      unoptimized={symbolUrl.startsWith("https:")}
      className={`object-contain ${className ?? ""}`}
    />
  );
}

/** サイトの表示名 */
export function SiteTitle() {
  return <>{useSiteAppearance().siteTitle}</>;
}

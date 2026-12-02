import Link from "next/link";
import { siteConfig } from "@/config/site.config";
import {
  SiteSymbol,
  SiteTitle,
} from "@/features/site-appearance/client/components/site-symbol";

/**
 * デスクトップメニュー: ロゴ (画面左上)
 */
export function DesktopMenuLogo() {
  return (
    <Link
      href="/"
      className="fixed top-6 left-6 z-50 flex items-center gap-6 hover:opacity-90 transition-opacity"
    >
      {/* シンボル */}
      <div className="relative flex h-[98px] w-[116px] items-center justify-center">
        <SiteSymbol className="h-full w-full" />
      </div>

      {/* テキスト */}
      <div className="flex flex-col gap-1.5">
        <h1
          className="font-extrabold text-black"
          style={{
            fontSize: "36px",
            lineHeight: "1em",
            letterSpacing: "0.1em",
            whiteSpace: "nowrap",
          }}
        >
          <SiteTitle />
        </h1>
        <p
          className="font-bold text-black"
          style={{
            fontSize: "16px",
            lineHeight: "2em",
          }}
        >
          {siteConfig.councilShortLabel}の議論をわかりやすく
        </p>
      </div>
    </Link>
  );
}

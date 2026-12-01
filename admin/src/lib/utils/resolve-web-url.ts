const LOCAL_WEB_URL = "http://localhost:3000";

/**
 * 公開WebのURLを解決する。
 * Vercel上でURL未設定またはlocalhostの場合は productionWebUrl
 * （例: https://your-web.vercel.app）にフォールバックする。
 */
export function resolveWebUrl(
  configuredWebUrl: string | undefined,
  isVercel: boolean,
  productionWebUrl?: string
): string {
  if (!isVercel) {
    return configuredWebUrl || LOCAL_WEB_URL;
  }

  const PRODUCTION_WEB_URL = productionWebUrl || LOCAL_WEB_URL;

  if (!configuredWebUrl) {
    return PRODUCTION_WEB_URL;
  }

  const { hostname } = new URL(configuredWebUrl);
  if (
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "[::1]"
  ) {
    return PRODUCTION_WEB_URL;
  }

  return configuredWebUrl;
}

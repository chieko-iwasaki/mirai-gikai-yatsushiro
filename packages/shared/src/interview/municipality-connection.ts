import { siteConfig } from "../config/site-config";

export const MUNICIPALITY_CONNECTIONS = [
  "resident",
  "connected",
  "other",
] as const;

export type MunicipalityConnection = (typeof MUNICIPALITY_CONNECTIONS)[number];

export function buildMunicipalityConnectionLabels(
  cityName: string
): Record<MunicipalityConnection, string> {
  return {
    resident: `${cityName}在住`,
    connected: `${cityName}にゆかり`,
    other: "その他",
  };
}

export function getMunicipalityConnectionLabel(
  connection: MunicipalityConnection | null | undefined,
  cityName: string = siteConfig.cityName
): string | null {
  return connection
    ? buildMunicipalityConnectionLabels(cityName)[connection]
    : null;
}

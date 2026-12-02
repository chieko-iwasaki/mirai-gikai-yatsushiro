import { siteConfig } from "@/config/site.config";

export type FooterLink = {
  label: string;
  href: string;
  external?: boolean;
};

export type FooterPolicyLink = {
  label: string;
  href: string;
  external?: boolean;
};

/** サイト名の変更に追従させるため、表示名を受け取って組み立てる */
export function buildPrimaryLinks(siteTitle: string): FooterLink[] {
  return [
    {
      label: "TOP",
      href: "/",
    },

    ...(siteConfig.externalLinks.aboutNote
      ? [
          {
            label: `${siteTitle}とは`,
            href: siteConfig.externalLinks.aboutNote,
            external: true,
          },
        ]
      : []),
    ...(siteConfig.externalLinks.github
      ? [
          {
            label: "GitHub",
            href: siteConfig.externalLinks.github,
            external: true,
          },
        ]
      : []),
    ...(siteConfig.features.showTeamMiraiSection
      ? ([
          {
            label: "チームみらいについて",
            href: siteConfig.externalLinks.teamAbout,
            external: true,
          },
          {
            label: "寄附で応援する",
            href: siteConfig.externalLinks.donation,
            external: true,
          },
        ] as FooterLink[])
      : []),
  ];
}

export const policyLinks: FooterPolicyLink[] = [
  {
    label: "よくあるご質問",
    href: "/faq",
  },
  {
    label: "利用規約",
    href: "/terms",
  },
  {
    label: "プライバシーポリシー",
    href: "/privacy",
  },
];

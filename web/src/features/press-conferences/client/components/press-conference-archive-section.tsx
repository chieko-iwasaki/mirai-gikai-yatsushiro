"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { NewPostBadge } from "@/features/new-posts/client/components/new-post-provider";
import type { PressConference } from "../../shared/types";
import { siteConfig } from "@/config/site.config";

type Props = {
  pressConferences: PressConference[];
};

export function PressConferenceArchiveSection({ pressConferences }: Props) {
  if (pressConferences.length === 0) return null;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="text-[22px] font-bold text-black leading-[1.48]">
          {siteConfig.mayorLabel}記者会見
        </h2>
        <p className="text-xs text-mirai-text-secondary">
          {siteConfig.cityName}
          {siteConfig.mayorLabel}と記者のやりとりを紹介します
        </p>
      </div>

      <ul className="flex flex-col divide-y divide-mirai-border">
        {pressConferences.map((pc) => {
          const formattedDate = new Date(pc.heldAt).toLocaleDateString(
            "ja-JP",
            { year: "numeric", month: "long", day: "numeric" }
          );
          return (
            <li key={pc.id}>
              <Link
                href={`/press-conferences/${pc.slug}`}
                className="flex items-center justify-between py-4 px-2 hover:bg-mirai-surface-grouped rounded-lg transition-colors group"
              >
                <span className="font-bold text-mirai-text text-base">
                  <NewPostBadge
                    contentType="press_conferences"
                    contentId={pc.id}
                  />
                  {formattedDate} 定例記者会見
                </span>
                <ChevronRight className="h-5 w-5 text-mirai-text-muted group-hover:translate-x-0.5 transition-transform flex-shrink-0" />
              </Link>
            </li>
          );
        })}
      </ul>

      <div className="flex justify-center">
        <Button variant="outline" size="lg" asChild className="rounded-full">
          <Link href="/press-conferences">
            {siteConfig.mayorLabel}記者会見を一覧で表示
          </Link>
        </Button>
      </div>
    </div>
  );
}

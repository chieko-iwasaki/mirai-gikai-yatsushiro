"use client";

import { ExternalLink, Mic, PlayCircle } from "lucide-react";
import { NewPostBadge } from "@/features/new-posts/client/components/new-post-provider";
import type { PressConference } from "../../shared/types";
import { AnnouncementItem } from "./announcement-item";
import { QaItem } from "./qa-item";
import { siteConfig } from "@/config/site.config";

type Props = {
  pressConference: PressConference;
};

export function PressConferenceDetail({ pressConference }: Props) {
  const announcements = pressConference.items.filter(
    (item) => item.itemType === "announcement"
  );
  const qaItems = pressConference.items.filter(
    (item) => item.itemType === "qa"
  );

  const formattedDate = new Date(pressConference.heldAt).toLocaleDateString(
    "ja-JP",
    { year: "numeric", month: "long", day: "numeric", weekday: "short" }
  );

  return (
    <div className="flex flex-col gap-8">
      <div className="rounded-2xl bg-gradient-to-br from-mirai-gradient-start to-mirai-gradient-end px-6 py-6 flex flex-col gap-3">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-primary-accent bg-white/70 rounded-full px-3 py-1 w-fit">
          📅 {formattedDate}
        </span>
        <h1 className="text-lg font-bold text-mirai-text leading-snug">
          <NewPostBadge
            contentType="press_conferences"
            contentId={pressConference.id}
          />
          {pressConference.title}
        </h1>
        <p className="text-sm text-mirai-text-secondary leading-relaxed">
          {siteConfig.cityName}
          {siteConfig.mayorLabel}
          と記者のやりとりを紹介します（{siteConfig.records.since}
          からの記録のみ掲載しており、{siteConfig.records.before}
          の記録は掲載していません）。
        </p>
        {pressConference.youtubeUrl && (
          <a
            href={pressConference.youtubeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-sm font-medium text-white bg-primary-accent hover:bg-primary-accent/90 transition-colors rounded-full px-4 py-2 w-fit"
          >
            <PlayCircle className="w-4 h-4" />
            動画で見る
            <ExternalLink className="w-3 h-3 opacity-70" />
          </a>
        )}
      </div>

      {announcements.length > 0 && (
        <section className="flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <span className="text-xl">📣</span>
            <h2 className="text-base font-bold text-mirai-text">
              市からの発表
            </h2>
            <span className="text-xs text-mirai-text-muted bg-mirai-surface-muted rounded-full px-2 py-0.5">
              {announcements.length}件
            </span>
          </div>
          <div className="flex flex-col gap-3">
            {announcements.map((item, i) => (
              <AnnouncementItem key={item.id} item={item} index={i} />
            ))}
          </div>
        </section>
      )}

      <section className="flex flex-col gap-4">
        <div className="flex items-center gap-2">
          <Mic className="w-5 h-5 text-primary-accent" />
          <h2 className="text-base font-bold text-mirai-text">
            記者との質疑応答
          </h2>
          <span className="text-xs text-mirai-text-muted bg-mirai-surface-muted rounded-full px-2 py-0.5">
            {qaItems.length}件
          </span>
        </div>
        <p className="text-xs text-mirai-text-muted -mt-2">
          {qaItems.length > 0
            ? "タップすると要約や、登録されたやりとりを確認できます。"
            : "質疑の内容は準備中です。"}
        </p>
        <div className="flex flex-col gap-2">
          {qaItems.map((item, i) => (
            <QaItem key={item.id} item={item} defaultOpen={i === 0} />
          ))}
        </div>
      </section>
    </div>
  );
}

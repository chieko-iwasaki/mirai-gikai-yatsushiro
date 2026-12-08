import "server-only";
import Link from "next/link";
import type { CouncilSession } from "@/features/council-sessions/shared/types";

// 日付（YYYY-MM-DD）を「2026年11月30日」形式にする。終了日は同年内なら年を省く
function formatDay(date: string, withYear: boolean): string {
  const [y, m, d] = date.split("-").map(Number);
  return withYear ? `${y}年${m}月${d}日` : `${m}月${d}日`;
}

function formatPeriod(session: CouncilSession): string {
  const start = formatDay(session.start_date, true);
  if (!session.end_date) return `${start}〜`;
  const sameYear =
    session.start_date.slice(0, 4) === session.end_date.slice(0, 4);
  return `${start}〜${formatDay(session.end_date, !sameYear)}`;
}

export function CurrentSessionBillsHeading({
  session,
}: {
  session: CouncilSession;
}) {
  return (
    <section
      aria-labelledby="current-session-bills-heading"
      className="space-y-3"
    >
      <h2
        id="current-session-bills-heading"
        className="text-[22px] font-bold text-mirai-text leading-[1.48]"
      >
        いま審議中の議案
      </h2>
      <p className="text-sm text-mirai-text-secondary">
        {session.name}（{formatPeriod(session)}
        ）に出ている議案です。この会期が終わると結果が決まります。
      </p>
      {session.slug && (
        <p>
          <Link
            href={`/sessions/${session.slug}/bills`}
            className="text-sm font-semibold text-mirai-text underline underline-offset-4"
          >
            この会期の議案をすべて見る →
          </Link>
        </p>
      )}
    </section>
  );
}

export function PastSessionsSection({
  sessions,
}: {
  sessions: CouncilSession[];
}) {
  if (sessions.length === 0) return null;
  return (
    <section aria-labelledby="past-sessions-heading" className="space-y-3">
      <h2
        id="past-sessions-heading"
        className="text-[22px] font-bold text-mirai-text leading-[1.48]"
      >
        これまでの議会
      </h2>
      <p className="text-sm text-mirai-text-secondary">
        終わった議会の議案と、決まった結果はこちらです。
      </p>
      <ul className="divide-y divide-mirai-border rounded-xl border border-home-hero-border bg-home-hero-base px-5 sm:px-6">
        {sessions.map((s) => (
          <li key={s.id} className="py-3">
            {s.slug ? (
              <Link
                href={`/sessions/${s.slug}/bills`}
                className="flex items-baseline justify-between gap-3"
              >
                <span className="font-semibold text-mirai-text">{s.name}</span>
                <span className="shrink-0 text-xs text-mirai-text-muted">
                  {formatPeriod(s)}
                </span>
              </Link>
            ) : (
              <span className="flex items-baseline justify-between gap-3">
                <span className="font-semibold text-mirai-text">{s.name}</span>
                <span className="shrink-0 text-xs text-mirai-text-muted">
                  {formatPeriod(s)}
                </span>
              </span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

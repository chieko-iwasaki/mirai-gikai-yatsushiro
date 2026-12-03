import type { BillsByTag } from "../../shared/types";
import { BillCard } from "../../client/components/bill-list/bill-card";

interface BillsByTagSectionProps {
  billsByTag: BillsByTag[];
}

export function BillsByTagSection({ billsByTag }: BillsByTagSectionProps) {
  if (billsByTag.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-col gap-12">
      {/* テーマ選択タブ（選ぶとそのテーマの議案まで移動） */}
      <nav
        aria-label="テーマから議案を探す"
        className="sticky top-[88px] z-20"
      >
        <div className="flex gap-2 overflow-x-auto rounded-2xl bg-white/95 p-2 shadow-sm backdrop-blur">
          {billsByTag.map(({ tag }) => (
            <a
              key={tag.id}
              href={`#theme-${tag.id}`}
              className="shrink-0 rounded-full border border-black/10 bg-white px-3.5 py-1.5 text-[13px] font-bold text-black transition hover:bg-brand hover:text-white"
            >
              {tag.label}
            </a>
          ))}
        </div>
      </nav>

      {billsByTag.map(({ tag, bills }) => (
        <section
          key={tag.id}
          id={`theme-${tag.id}`}
          className="flex flex-col gap-6 scroll-mt-44"
        >
          {/* タグヘッダー */}
          <div className="flex flex-col gap-1.5">
            <h2 className="text-[22px] font-bold text-black leading-[1.48]">
              {tag.label}
            </h2>
            {tag.description && (
              <p className="text-xs text-mirai-text-secondary">
                {tag.description}
              </p>
            )}
          </div>

          {/* 議案カード一覧 */}
          <div className="flex flex-col gap-4">
            {bills.map((bill) => (
              <BillCard key={bill.id} bill={bill} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

import type { Database } from "@mirai-gikai/supabase";

// ローカル開発用の架空サンプルデータ。
// 実在の自治体・議会・人物・議案とは一切関係ありません。
// 本番環境には投入せず、自治体固有のデータは管理画面から登録してください。

type Tables = Database["public"]["Tables"];
type BillInsert = Tables["bills"]["Insert"];
type BillContentInsert = Tables["bill_contents"]["Insert"];
type BillsTagsInsert = Tables["bills_tags"]["Insert"];
type TagInsert = Tables["tags"]["Insert"];
type CouncilSessionInsert = Tables["council_sessions"]["Insert"];
type FactionInsert = Tables["factions"]["Insert"];
type FactionStanceInsert = Tables["faction_stances"]["Insert"];
type CommitteeInsert = Tables["committees"]["Insert"];
type PoliticianInsert = Tables["politicians"]["Insert"];
type InterviewConfigInsert = Tables["interview_configs"]["Insert"];
type InterviewQuestionInsert = Tables["interview_questions"]["Insert"];

export type InsertedBill = { id: string; name: string };
export type InsertedTag = { id: string; label: string };

export const councilSessions: CouncilSessionInsert[] = [
  {
    name: "令和8年 6月定例会",
    slug: "r8-6",
    council_url: "https://example.com/council/r8-6",
    start_date: "2026-06-08",
    end_date: "2026-06-25",
    is_active: true,
  },
  {
    name: "令和8年 3月定例会",
    slug: "r8-3",
    council_url: "https://example.com/council/r8-3",
    start_date: "2026-02-20",
    end_date: "2026-03-24",
    is_active: false,
  },
];

export const factions: FactionInsert[] = [
  {
    name: "sample-a",
    display_name: "サンプル会派A",
    sort_order: 1,
    is_active: true,
  },
  {
    name: "sample-b",
    display_name: "サンプル会派B",
    sort_order: 2,
    is_active: true,
  },
  {
    name: "sample-independent",
    display_name: "無所属（サンプル）",
    sort_order: 3,
    is_active: true,
  },
];

export const committees: CommitteeInsert[] = [
  {
    name: "総務委員会（サンプル）",
    description: "総務・財政などに関する議案の審査",
    sort_order: 1,
    is_active: true,
  },
  {
    name: "福祉保健委員会（サンプル）",
    description: "福祉・保健・子育てなどに関する議案の審査",
    sort_order: 2,
    is_active: true,
  },
  {
    name: "建設環境委員会（サンプル）",
    description: "都市整備・環境・防災などに関する議案の審査",
    sort_order: 3,
    is_active: true,
  },
];

// web の記事カテゴリフィルタ（ARTICLE_CATEGORIES）と同じラベルを使う
export const tags: TagInsert[] = [
  {
    label: "子育て・教育",
    description: "子育て支援、学校教育などに関する議案",
    featured_priority: 1,
  },
  {
    label: "安心・安全・防災",
    description: "防災、防犯、インフラ点検などに関する議案",
    featured_priority: 2,
  },
  {
    label: "まちづくり・暮らし",
    description: "地域活性化、公共交通、環境などに関する議案",
    featured_priority: 3,
  },
  {
    label: "まちの仕組み・選挙",
    description: "行政手続、条例改正、選挙などに関する議案",
    featured_priority: 4,
  },
];

export const politicians: PoliticianInsert[] = [
  {
    name: "市議 太郎",
    name_kana: "しぎ たろう",
    terms_count: 3,
    committee_names: ["総務委員会（サンプル）"],
    website_url: "https://example.com/politicians/taro",
    bio: "架空のサンプル議員です。",
  },
  {
    name: "議会 花子",
    name_kana: "ぎかい はなこ",
    terms_count: 1,
    committee_names: ["福祉保健委員会（サンプル）"],
    website_url: "https://example.com/politicians/hanako",
    bio: "架空のサンプル議員です。",
  },
  {
    name: "条例 次郎",
    name_kana: "じょうれい じろう",
    terms_count: 2,
    committee_names: ["建設環境委員会（サンプル）"],
    bio: "架空のサンプル議員です。",
  },
];

export const bills: BillInsert[] = [
  {
    name: "○○市子ども医療費助成条例の一部改正（サンプル）",
    bill_number: "議案第1号",
    bill_type: "条例案",
    status: "in_committee",
    status_note: "福祉保健委員会で審査中",
    source_url: "https://example.com/council/r8-6/bill-1",
    published_at: "2026-06-01T09:00:00+09:00",
    publish_status: "published",
    is_featured: true,
  },
  {
    name: "○○市防災対策基本条例の一部改正（サンプル）",
    bill_number: "議案第2号",
    bill_type: "条例案",
    status: "submitted",
    source_url: "https://example.com/council/r8-6/bill-2",
    published_at: "2026-06-01T09:00:00+09:00",
    publish_status: "published",
    is_featured: true,
  },
  {
    name: "○○市公園条例の一部改正（サンプル）",
    bill_number: "議案第3号",
    bill_type: "条例案",
    status: "approved",
    status_note: "本会議で可決",
    source_url: "https://example.com/council/r8-3/bill-3",
    published_at: "2026-02-25T09:00:00+09:00",
    publish_status: "published",
    is_featured: false,
  },
  {
    name: "○○市行政手続のオンライン化に関する条例（サンプル）",
    bill_number: "議案第4号",
    bill_type: "条例案",
    status: "rejected",
    status_note: "本会議で否決",
    source_url: "https://example.com/council/r8-3/bill-4",
    published_at: "2026-02-25T09:00:00+09:00",
    publish_status: "published",
    is_featured: false,
  },
];

// 議案名 → 紐づけるタグ・所属会期・所管委員会（インデックス）
const billRelations: {
  tagLabel: string;
  councilSessionIndex: number;
  committeeIndex: number;
}[] = [
  { tagLabel: "子育て・教育", councilSessionIndex: 0, committeeIndex: 1 },
  { tagLabel: "安心・安全・防災", councilSessionIndex: 0, committeeIndex: 2 },
  { tagLabel: "まちづくり・暮らし", councilSessionIndex: 1, committeeIndex: 2 },
  { tagLabel: "まちの仕組み・選挙", councilSessionIndex: 1, committeeIndex: 0 },
];

export function createBillsWithRelations(
  councilSessionIds: string[],
  committeeIds: string[]
): BillInsert[] {
  return bills.map((bill, index) => ({
    ...bill,
    council_session_id:
      councilSessionIds[billRelations[index]?.councilSessionIndex ?? 0] ?? null,
    committee_id: committeeIds[billRelations[index]?.committeeIndex ?? 0] ?? null,
  }));
}

export function createBillsTags(
  insertedBills: InsertedBill[],
  insertedTags: InsertedTag[]
): BillsTagsInsert[] {
  return insertedBills.flatMap((bill, index) => {
    const tagLabel = billRelations[index]?.tagLabel;
    const tag = insertedTags.find((t) => t.label === tagLabel);
    return tag ? [{ bill_id: bill.id, tag_id: tag.id }] : [];
  });
}

export function createBillContents(
  insertedBills: InsertedBill[]
): BillContentInsert[] {
  return insertedBills.flatMap((bill) => [
    {
      bill_id: bill.id,
      difficulty_level: "normal" as const,
      title: `${bill.name}のやさしい解説`,
      summary:
        "これは動作確認用のサンプルです。実際の議案の要約はここに表示されます。",
      content: `# ${bill.name}

## この議案について

これは**ローカル開発用の架空のサンプル**です。管理画面の議案編集から、実際の内容に置き換えてください。

## ポイント

- 議案の目的を、できるだけ平易な言葉で説明します
- 市民の暮らしへの影響を説明します
`,
    },
    {
      bill_id: bill.id,
      difficulty_level: "hard" as const,
      title: `${bill.name}の詳細`,
      summary:
        "これは動作確認用のサンプルです。実際の議案の詳細な要約はここに表示されます。",
      content: `# ${bill.name}

## 議案の概要

これはローカル開発用の架空のサンプルです。議案書の内容に沿った詳細な説明をここに記載します。

## 改正・制定の内容

1. 第1の変更点（サンプル）
2. 第2の変更点（サンプル）
`,
    },
  ]);
}

export function createFactionStances(
  insertedBills: InsertedBill[],
  factionId: string
): FactionStanceInsert[] {
  const stances: Pick<FactionStanceInsert, "type" | "comment">[] = [
    { type: "for", comment: "サンプル会派Aの見解（架空）です。" },
    { type: "considering", comment: "サンプル会派Aの見解（架空）です。" },
  ];
  return stances.map((stance, index) => ({
    ...stance,
    bill_id: insertedBills[index]?.id ?? "",
    faction_id: factionId,
  }));
}

export function createInterviewConfig(
  insertedBills: InsertedBill[]
): InterviewConfigInsert | null {
  const targetBill = insertedBills[0];
  if (!targetBill) return null;

  return {
    bill_id: targetBill.id,
    name: "デフォルト設定",
    status: "public",
    themes: ["賛否", "理由"],
    knowledge_source: "この議案についてあなたの意見を聞かせてください。",
  };
}

export function createInterviewQuestions(
  interviewConfigId: string
): InterviewQuestionInsert[] {
  return [
    {
      interview_config_id: interviewConfigId,
      question: "この議案に賛成ですか？反対ですか？",
      follow_up_guide: "ユーザーの立場を明確にしてください。",
      quick_replies: ["賛成", "反対", "どちらでもない"],
      question_order: 1,
    },
    {
      interview_config_id: interviewConfigId,
      question: "その理由を教えてください。",
      follow_up_guide: "具体的な理由を引き出してください。",
      quick_replies: null,
      question_order: 2,
    },
  ];
}

import {
  buildSiteTitle,
  normalizeBrandName,
} from "../homepage/site-name";
import {
  type InterviewToneConfig,
  localizeTone,
  resolveInterviewTone,
} from "./interview-tone";

/**
 * サイト設定（web / admin 共通）
 *
 * 自治体名・サイト名・口調などはこのファイルの既定値、または
 * 環境変数（NEXT_PUBLIC_*）で切り替えます。
 * 詳細は docs/20261201_1200_新規自治体セットアップ手順.md を参照してください。
 */

export type CouncilScheduleItem = {
  name: string;
  start_date: string;
  end_date: string | null;
};

export type SiteConfigEnv = {
  siteName?: string;
  brandName?: string;
  siteDescription?: string;
  cityName?: string;
  councilName?: string;
  councilBaseUrl?: string;
  councilBillsDetailUrl?: string;
  interviewTone?: string;
  recordsSince?: string;
  recordsBefore?: string;
};

function pick(value: string | undefined, fallback: string): string {
  const trimmed = value?.trim();
  return trimmed ? trimmed : fallback;
}

export function createSiteConfig(env: SiteConfigEnv = {}) {
  const cityName = pick(env.cityName, "○○市");
  const councilName = pick(env.councilName, `${cityName}議会`);
  // サイト名（ブランド名）。「みらいぎかいっち」の部分。管理画面から変更できる。
  // 旧設定 NEXT_PUBLIC_SITE_NAME（「サイト名＠自治体名」）だけが指定されている場合は、その「＠」より前を使う
  const brandName = pick(
    env.brandName,
    env.siteName
      ? pick(normalizeBrandName(env.siteName), "みらいぎかいっち")
      : "みらいぎかいっち"
  );
  // 画面に出る名前は「サイト名＠自治体名」
  const siteName = pick(env.siteName, buildSiteTitle(brandName, cityName));
  // 「大分市」→「大分市民」、「○○町」→「○○町民」、「○○県」→「○○県民」
  const residentLabel = `${cityName}民`;
  // 自治体の種類（市・町・村・県）。末尾で判定し、判定できない場合は「市」
  const municipalityKind = (["県", "町", "村"] as const).find((kind) =>
    cityName.endsWith(kind)
  ) ?? "市";
  // 「○○市」→「市長」、「○○町」→「町長」、「○○村」→「村長」、「○○県」→「知事」
  const mayorLabel = municipalityKind === "県" ? "知事" : `${municipalityKind}長`;
  const interviewTone: InterviewToneConfig = localizeTone(
    resolveInterviewTone(env.interviewTone),
    {
      resident: residentLabel,
      residentShort: `${municipalityKind}民`,
      councilName,
      cityName,
    }
  );

  return {
    siteName,
    /** サイト名（ブランド名）。「みらいぎかいっち」の部分。画面に出る名前は「サイト名＠自治体名」 */
    brandName,
    siteDescription: pick(
      env.siteDescription,
      `${councilName}の審議内容を暮らしの視点でやさしく伝えるプラットフォームです`
    ),
    cityName,
    councilName,
    /** 住民の呼称（AIプロンプト等で使用）例: 大分市民 / ○○町民 / ○○県民 */
    residentLabel,
    /** 首長の役職名 例: 市長 / 町長 / 村長 / 知事 */
    mayorLabel,
    /** 自治体の種類 市 / 町 / 村 / 県（cityName の末尾で判定） */
    municipalityKind: municipalityKind as "市" | "町" | "村" | "県",
    /** 議会の短い呼び方 例: 市議会 / 町議会 / 村議会 / 県議会 */
    councilShortLabel: `${municipalityKind}議会`,
    /** 議員の呼び方 例: 市議会議員 / 町議会議員 / 村議会議員 / 県議会議員 */
    councilMemberLabel: `${municipalityKind}議会議員`,
    /** 住民の短い呼び方 例: 市民 / 町民 / 村民 / 県民 */
    residentShortLabel: `${municipalityKind}民`,
    /**
     * 会期スケジュール（DBの定例会に加えて、トップの開会ステータスに使用）
     * 例: { name: "令和8年第4回", start_date: "2026-11-30", end_date: "2026-12-14" }
     */
    councilSchedule: [] as CouncilScheduleItem[],
    catchphrase: interviewTone.catchphrase,
    subCatchphrase: "むずかしい議会をわかりやすく。",
    keywords: [
      brandName,
      cityName,
      councilName,
      "議案",
      "地方政治",
      "政策",
      "解説",
    ],
    /** 議会公式サイトのトップURL（空の場合はリンクを表示しません） */
    councilBaseUrl: pick(env.councilBaseUrl, ""),
    /** 議案・議決結果の一覧ページ（空の場合はリンクを表示しません） */
    councilBillsDetailUrl: pick(env.councilBillsDetailUrl, ""),
    /** AI情報収集のプロンプトで使う会派名の例 */
    councilFactionExamples: "自民党、公明党、共産党、立憲民主党等",
    twitterHashtag: brandName, // # なし
    /** 公開用のOGP画像・アイコン（web/public からの相対パス。自治体ごとに差し替える） */
    assets: {
      ogpImage: "/ogp-default.png",
      icon: "/icons/pwa/icon_default.svg",
    },
    /** ブランドカラー（ブラウザのテーマ色・PWA） */
    themeColor: "#a495d6",
    backgroundColor: "#F7F4F0",
    externalLinks: {
      /** 誤り報告フォームなどのURL（空の場合は非表示） */
      report: "",
      aboutNote: "",
      /** AGPL-3.0: 公開サイトのソースコード（フォーク先のリポジトリURLに変更する）。フッターにリンク表示 */
      github: "https://github.com/shiosasa/mirai-gikai-template",
      /** 全国「地方版みらい議会」リンク集のURL（空にすると非表示） */
      localPortal: "https://mirai-gikai-portal.vercel.app/",
      /** 運営元（チームみらい）の紹介・寄附ページ。showTeamMiraiSection が true のときのみ使用 */
      teamAbout: "https://team-mir.ai/about",
      donation: "https://team-mir.ai/support/donation",
      /** 利用規約・プライバシーポリシー・FAQは本サイト内に用意している */
      terms: "/terms",
      privacy: "/privacy",
      faq: "/faq",
    },
    /**
     * ページを管理する政党名（空文字列の場合は政党名を省略した汎用表現を使用）
     */
    managingParty: "" as string,
    /**
     * サービス運営者情報
     * 利用規約や問い合わせ先に使用します。
     */
    operator: {
      name: "運営者" as string,
      contactUrl: "" as string,
      /** 利用規約の準拠法・管轄裁判所（第一審の専属的合意管轄） */
      jurisdiction: "運営者の所在地を管轄する地方裁判所" as string,
    },
    /** AIインタビュー（聞き役AI）の口調設定。NEXT_PUBLIC_INTERVIEW_TONE で切り替え */
    interviewTone,
    /**
     * 記録の掲載範囲の注記（議員・市長・会見・FAQなどに表示）
     * since: 掲載開始 例「令和8年」 / before: 掲載しない期間 例「令和7年以前」
     * サイトの運用開始に合わせて NEXT_PUBLIC_RECORDS_SINCE / NEXT_PUBLIC_RECORDS_BEFORE で変更する
     */
    records: {
      since: pick(env.recordsSince, "令和8年"),
      before: pick(env.recordsBefore, "令和7年以前"),
    },
    /**
     * AI機能の有効/無効設定
     * 本番環境のコスト管理のため、機能ごとにオン/オフを切り替えられます。
     */
    features: {
      /** AIチャット機能（議案への質問・テキスト選択からの質問）※八代版では無効化（2026-12-05 本人判断で削除。AI Gateway のカード登録をしないため） */
      aiChat: false,
      /** AIインタビュー機能（議案当事者へのヒアリング）※八代版では無効化（意見募集ボタンは表示しない） */
      aiInterview: false,
      /**
       * チームみらいセクションの表示（トップページ・フッター・デスクトップメニュー）
       * 非公式運営など、党の公式サービスとして出さない場合は false にする（既定）。
       * 「みらい議会」ベースである旨の帰属表示・非公式の免責は、この設定に関わらず常時表示する。
       */
      showTeamMiraiSection: false as boolean,
      /** 会派スタンス表示（採決結果の詳細が公開されていない議会では false にする） */
      showFactionStances: true as boolean,
    },
  };
}

// NEXT_PUBLIC_* は Next.js がビルド時に静的置換するため、参照は個別に記述する
export const siteConfig = createSiteConfig({
  siteName: process.env.NEXT_PUBLIC_SITE_NAME,
  brandName: process.env.NEXT_PUBLIC_SITE_BRAND_NAME,
  siteDescription: process.env.NEXT_PUBLIC_SITE_DESCRIPTION,
  cityName: process.env.NEXT_PUBLIC_CITY_NAME,
  councilName: process.env.NEXT_PUBLIC_COUNCIL_NAME,
  councilBaseUrl: process.env.NEXT_PUBLIC_COUNCIL_BASE_URL,
  councilBillsDetailUrl: process.env.NEXT_PUBLIC_COUNCIL_BILLS_URL,
  interviewTone: process.env.NEXT_PUBLIC_INTERVIEW_TONE,
  recordsSince: process.env.NEXT_PUBLIC_RECORDS_SINCE,
  recordsBefore: process.env.NEXT_PUBLIC_RECORDS_BEFORE,
});

export type SiteConfig = typeof siteConfig;

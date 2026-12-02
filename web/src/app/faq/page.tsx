import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/layouts/container";
import {
  LegalPageLayout,
  LegalParagraph,
  LegalSectionTitle,
} from "@/components/layouts/legal-page-layout";
import { siteConfig } from "@/config/site.config";
import { getSiteAppearance } from "@/features/site-appearance/server/loaders/get-site-appearance";

export async function generateMetadata(): Promise<Metadata> {
  const { siteTitle } = await getSiteAppearance();
  return {
    title: `よくあるご質問`,
    description: `${siteTitle}に関するよくあるご質問`,
  };
}

type FaqItem = {
  question: string;
  answer: React.ReactNode;
};

type FaqParams = {
  siteName: string;
  operatorName: string;
  operatorContactUrl: string;
  councilBaseUrl: string;
  councilBillsUrl: string;
};

function FaqExternalLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  if (!href) return <>{children}</>;
  return (
    <Link
      href={href}
      target="_blank"
      rel="noreferrer"
      className="underline underline-offset-2"
    >
      {children}
    </Link>
  );
}

const buildFaqs = ({
  siteName,
  operatorName,
  operatorContactUrl,
  councilBaseUrl,
  councilBillsUrl,
}: FaqParams): FaqItem[] => [
  {
    question: `${siteName}とは何ですか？`,
    answer: (
      <>
        {siteConfig.siteDescription}
        。議案の情報収集や解説にAIを活用し、{siteConfig.residentShortLabel}
        の皆さまが議会の動向を把握しやすくすることを目的としています。
      </>
    ),
  },
  {
    question: "チームみらいの公式サービスですか？",
    answer: (
      <>
        いいえ、{siteName}
        はチームみらいの公式サービスではありません。「チームみらい」が開発・公開した「みらい議会」をベースに、有志が独自に運営している非公式サービスです。
        <br />
        ご意見・不具合等は、チームみらい公式ではなく、開発者（
        <FaqExternalLink href={operatorContactUrl}>
          {operatorName}
        </FaqExternalLink>
        ）にご連絡ください。
      </>
    ),
  },
  {
    question: "議案の情報はどこから取得していますか？",
    answer: (
      <>
        <FaqExternalLink href={councilBillsUrl}>
          {siteConfig.councilName}公式サイト
        </FaqExternalLink>
        に公開されている情報をもとに掲載しています。最新情報や正確な内容については公式サイトをご確認ください。
      </>
    ),
  },
  {
    question: "掲載している記録はいつのものですか？",
    answer: (
      <>
        このサイトは、{siteConfig.records.since}
        からの記録をもとに掲載しています。{siteConfig.councilShortLabel}
        の会議や議案だけでなく、議員や{siteConfig.mayorLabel}の情報も対象です。
        {siteConfig.records.before}
        の記録は掲載していません。それより前の情報は、
        <FaqExternalLink href={councilBaseUrl}>
          {siteConfig.councilName}公式サイト
        </FaqExternalLink>
        をご確認ください。
      </>
    ),
  },
  {
    question: "AIによる解説・回答は正確ですか？",
    answer:
      "AIが生成する解説・回答は参考情報であり、正確性・完全性・最新性を保証するものではありません。重要な判断の際は必ず公式情報をご確認ください。",
  },
  {
    question: "個人情報はどのように扱われますか？",
    answer: (
      <>
        詳細は
        <Link href="/privacy" className="underline underline-offset-2">
          プライバシーポリシー
        </Link>
        をご確認ください。AIチャット・インタビュー機能への入力内容には個人情報を含めないようお願いします。
      </>
    ),
  },
  {
    question: "不具合や意見はどこに連絡すればいいですか？",
    answer: (
      <>
        開発者（
        <FaqExternalLink href={operatorContactUrl}>
          {operatorName}
        </FaqExternalLink>
        ）までご連絡ください。なお、チームみらいの公式窓口への連絡はご遠慮ください。
      </>
    ),
  },
  {
    question: "AIアシスタントとの対話履歴はサーバー上に残りますか？",
    answer: (
      <>
        AIアシスタントとの対話内容（質問や回答など）をサーバー上に保管しています。これは、以下の目的のために行っています。
        <ul>
          <li>・サービス品質の向上（回答内容の改善・バグ修正など）</li>
          <li>・不正利用やシステム障害の検知・防止</li>
        </ul>
        また、将来的には、対話履歴をもとに以下のような機能を提供する可能性があります。
        <ul>
          <li>
            ・利用者ごとの対話継続性の確保（過去の質問内容を踏まえた応答）
          </li>
          <li>・パーソナライズされた体験（おすすめ議案の提示など）</li>
        </ul>
        保存されたデータは、厳重なセキュリティのもと管理され、第三者に提供されることはありません。
      </>
    ),
  },
  {
    question: "「トピックス」はどのような基準で選ばれているのでしょうか？",
    answer: (
      <>
        議事録や議案の内容などをＡＩで分析しながら、暮らしに身近な記事をＡＩが作成したものから、開発者が選定しています。
        なお、記事の中の{siteConfig.residentShortLabel}
        の声などはＡＩが想定されるものを生成しています。{" "}
      </>
    ),
  },
  {
    question: "ふりがな（ルビ）はどのようにふっているのですか？",
    answer: (
      <>
        ふりがな（ルビ）は、一般財団法人ルビ財団の「ルビフルボタン」というサービスを使用して、自動で表示しています。
        固有名詞などふりがなが不正確な箇所については、今後手動で正しいふりがなに変更していく予定です。
      </>
    ),
  },
];

export default async function FaqPage() {
  const {
    siteTitle,
    operatorName,
    operatorContactUrl,
    councilBaseUrl,
    councilBillsUrl,
  } = await getSiteAppearance();
  const faqs = buildFaqs({
    siteName: siteTitle,
    operatorName,
    operatorContactUrl,
    councilBaseUrl,
    councilBillsUrl,
  });
  return (
    <LegalPageLayout
      title="よくあるご質問"
      description={`${siteTitle}に関するよくあるご質問をまとめています。`}
      className="pt-24 md:pt-12"
    >
      <Container className="space-y-10">
        {faqs.map((faq) => (
          <section key={faq.question} className="space-y-3">
            <LegalSectionTitle>{faq.question}</LegalSectionTitle>
            <LegalParagraph as="div">{faq.answer}</LegalParagraph>
          </section>
        ))}
      </Container>
    </LegalPageLayout>
  );
}

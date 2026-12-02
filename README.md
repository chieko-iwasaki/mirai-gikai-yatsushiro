# みらい議会（自治体議会向けテンプレート）

地方議会で「今どんな議案が検討されているか」を、AI を使って暮らしの視点でわかりやすく伝える市民向け情報サイトのテンプレートです。大分市版「みらいぎかいっち」をもとに、自治体名を差し替えて使えるようにしています（大分県内の自治体向けに大分弁の口調も標準で備えています）。
公開サイト（`web/`）と管理画面（`admin/`）の両方を含み、自治体名・サイト名・AI インタビューの口調などを 1 か所の設定で切り替えられます。

> このリポジトリは **「チームみらい」が開発・公開している「みらい議会」** をフォークしたものをベースにしています。
> 利用にあたっては、元プロジェクトの帰属表示・免責（下記「帰属表示・ライセンス」）を維持してください。

## 構成

| ディレクトリ | 内容 |
|---|---|
| `web/` | 公開用 Next.js アプリ（ポート 3002） |
| `admin/` | 管理用 Next.js アプリ（ポート 3001） |
| `packages/shared/` | web / admin 共通の設定（`siteConfig`・AI インタビューの口調プリセットなど） |
| `packages/supabase/` | Supabase クライアントと型定義 |
| `packages/seed/` | ローカル開発用のシードデータ |
| `supabase/` | 初期スキーマ（マイグレーション）と設定 |
| `docs/` | 設計ドキュメント |

## セットアップ

Node.js 24.x と pnpm、Docker（ローカルで Supabase を動かす場合）が必要です。

```bash
# Supabase の起動
npx supabase start

# 環境変数の設定（必要に応じて .env の内容を変更）
cp .env.example .env

# パッケージのインストール
pnpm install

# DB 初期化（スキーマ適用・型生成・開発用シード投入）
pnpm db:reset

# 開発サーバー起動（web: http://localhost:3002 / admin: http://localhost:3001）
pnpm dev
```

開発環境では `admin@example.com / admin123456` の管理者ユーザーが作成されます。

新しい Supabase プロジェクトに接続して自治体のデータを登録する手順（初期スキーマの適用、最初の管理者の作成、環境変数一覧、設定の切り替え方）は
[新規自治体セットアップ手順](docs/20261201_1200_新規自治体セットアップ手順.md) を参照してください。

**プログラミングの経験がない方**は、ブラウザだけで導入・公開・更新まで進められる
[はじめての導入・公開・更新マニュアル](docs/20261202_2230_はじめての導入・公開・更新マニュアル.md)（GitHub・Supabase・Vercel を使用）から始めてください。
読みやすい Web 版は <https://shiosasa.github.io/mirai-gikai-template/> です（GitHub Pages。`docs/` のマニュアルから自動で作られます）。

## 自治体ごとの設定

設定は [packages/shared/src/config/site-config.ts](packages/shared/src/config/site-config.ts) に集約されています。
サイト名・自治体名（○○市／○○町／○○県）・議会名・議会URL・口調は、環境変数 `NEXT_PUBLIC_*` でも切り替えられます。口調は大分弁（`oita`・既定）と標準語（`standard`）から選べます。トップページの画像・紹介文・ページの説明文は、管理画面から編集できます。

## 開発コマンド

```bash
pnpm lint        # Biome（format + lint）
pnpm typecheck   # TypeScript の型チェック
pnpm test        # 全ワークスペースのユニットテスト
pnpm db:migrate  # マイグレーション適用 + 型ファイル更新
```

スキーマを変更する場合は `npx supabase migration new <名前>` で新しいマイグレーションを追加し、`pnpm db:types:gen` で型を再生成します。

## 帰属表示・ライセンス

- このプロジェクトは「チームみらい」が開発・運営している「みらい議会」（https://github.com/team-mirai/mirai-gikai ／ https://team-mir.ai/ ）をフォークして開発したものです。
- 本テンプレートから作成したサイトは **非公式** です。不具合や気になる点は、党公式ではなく各サイトの運営者へ連絡してください。
- サイト上の帰属表示・免責（トップページ・FAQ・フッター）は削除しないでください。
- ライセンスは [LICENSE](LICENSE)、コントリビューションは [CLA](CLA.md) を参照してください。

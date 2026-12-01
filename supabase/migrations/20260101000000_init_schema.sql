-- ============================================================
-- 初期スキーマ（新規データベース向けに統合したマイグレーション）
--
-- 旧マイグレーション（89本）の最終結果を1本にまとめたものです。
-- 新しい Supabase プロジェクトにはこのファイルだけを適用してください。
--   npx supabase db push        （リモート）
--   pnpm db:reset               （ローカル）
--
-- ルール:
--   * すべてのテーブルで RLS を有効化し、ポリシーは定義しません（デフォルト全拒否）。
--     データアクセスは Service Role Key（createAdminClient）経由で行い、
--     認可はアプリケーション層で行います。
--   * 自治体固有のデータは含みません。
-- ============================================================

-- 関数本体の検証は、参照先テーブルの作成後に行われるようスキップする
set check_function_bodies = false;

CREATE TYPE public.article_category_enum AS ENUM (
    'childcare_education',
    'safety_disaster',
    'community_living',
    'governance_election'
);

CREATE TYPE public.bill_publish_status AS ENUM (
    'draft',
    'published',
    'coming_soon'
);

COMMENT ON TYPE public.bill_publish_status IS 'ENUM type for bill publication status';

CREATE TYPE public.bill_status_enum AS ENUM (
    'preparing',
    'submitted',
    'in_committee',
    'plenary_session',
    'approved',
    'rejected',
    'adopted',
    'partially_adopted',
    'reported'
);

CREATE TYPE public.difficulty_level_enum AS ENUM (
    'normal',
    'hard'
);

CREATE TYPE public.interview_config_status_enum AS ENUM (
    'public',
    'closed'
);

CREATE TYPE public.interview_mode_enum AS ENUM (
    'loop',
    'bulk'
);

CREATE TYPE public.interview_report_role_enum AS ENUM (
    'subject_expert',
    'work_related',
    'daily_life_affected',
    'general_citizen'
);

COMMENT ON TYPE public.interview_report_role_enum IS 'インタビュー対象者の役割・属性を表すENUM型';

CREATE TYPE public.interview_role_enum AS ENUM (
    'assistant',
    'user'
);

CREATE TYPE public.stance_type_enum AS ENUM (
    'for',
    'against',
    'neutral',
    'conditional_for',
    'conditional_against',
    'considering',
    'continued_deliberation'
);

CREATE FUNCTION public.count_reactions_by_report_ids(report_ids uuid[]) RETURNS TABLE(interview_report_id uuid, reaction_type text, cnt bigint)
    LANGUAGE sql STABLE
    AS $$
  select
    r.interview_report_id,
    r.reaction_type,
    count(*) as cnt
  from report_reactions r
  where r.interview_report_id = any(report_ids)
  group by r.interview_report_id, r.reaction_type;
$$;

CREATE FUNCTION public.get_admin_users() RETURNS TABLE(id uuid, email text, created_at timestamp with time zone, last_sign_in_at timestamp with time zone)
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO ''
    AS $$
  SELECT u.id, u.email, u.created_at, u.last_sign_in_at
  FROM auth.users u
  WHERE u.raw_app_meta_data->'roles' ? 'admin'
  ORDER BY u.created_at DESC;
$$;

CREATE FUNCTION public.get_interview_message_counts(session_ids uuid[]) RETURNS TABLE(interview_session_id uuid, message_count bigint)
    LANGUAGE plpgsql STABLE
    AS $$
BEGIN
  RETURN QUERY
  SELECT
    im.interview_session_id,
    COUNT(*)::BIGINT AS message_count
  FROM interview_messages im
  WHERE im.interview_session_id = ANY(session_ids)
  GROUP BY im.interview_session_id;
END;
$$;

CREATE FUNCTION public.is_admin() RETURNS boolean
    LANGUAGE plpgsql SECURITY DEFINER
    AS $$
BEGIN
  RETURN (
    EXISTS (
      SELECT 1
      FROM auth.users
      WHERE id = auth.uid()
      AND raw_app_meta_data->>'roles' LIKE '%admin%'
    )
  );
END;
$$;

CREATE FUNCTION public.record_topic_publication() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $$
begin
  if new.publish_status = 'published' and new.first_published_at is null then
    new.first_published_at := now();
    update public.proposals
    set published_date = (new.first_published_at at time zone 'Asia/Tokyo')::date
    where id = new.bill_id;
    if not found then
      raise exception 'Topic proposal does not exist';
    end if;
  end if;
  return new;
end;
$$;

CREATE FUNCTION public.set_active_council_session(target_session_id uuid) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
BEGIN
  UPDATE council_sessions
  SET is_active = (id = target_session_id)
  WHERE id IS NOT NULL;
END;
$$;

CREATE FUNCTION public.update_updated_at_column() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

CREATE TABLE public.bill_articles (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    bill_id bigint NOT NULL,
    proposal_id bigint,
    title text NOT NULL,
    status_label text NOT NULL,
    status_class text NOT NULL,
    category public.article_category_enum NOT NULL,
    summary_line_1 text NOT NULL,
    summary_line_2 text NOT NULL,
    summary_line_3 text NOT NULL,
    details text NOT NULL,
    reason text NOT NULL,
    point_1 text NOT NULL,
    point_2 text NOT NULL,
    point_3 text NOT NULL,
    target_audience text NOT NULL,
    positive_voice text NOT NULL,
    cautious_voice text NOT NULL,
    link_label text,
    link_url text,
    decision_date date,
    source_refs jsonb,
    publish_status text DEFAULT 'draft'::text NOT NULL,
    first_published_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT bill_articles_publish_status_check CHECK ((publish_status = ANY (ARRAY['draft'::text, 'published'::text])))
);

COMMENT ON TABLE public.bill_articles IS 'トピックス記事。proposals と 1:1 で紐付く';

COMMENT ON COLUMN public.bill_articles.category IS '記事分類：子育て・教育 / 安心・安全・防災 / まちづくり・暮らし / まちの仕組み・選挙';

COMMENT ON COLUMN public.bill_articles.positive_voice IS '賛成・期待の声';

COMMENT ON COLUMN public.bill_articles.cautious_voice IS '慎重・懸念の声';

COMMENT ON COLUMN public.bill_articles.source_refs IS 'トピックス記事の裏付けとなる会議・議案への参照（session_id/meeting_id/meeting_type/meeting_title/session_label/date/bill_number/bill_name/evidence_quote）';

CREATE TABLE public.bill_contents (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    bill_id uuid NOT NULL,
    difficulty_level public.difficulty_level_enum NOT NULL,
    title text NOT NULL,
    summary text NOT NULL,
    content text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);

COMMENT ON TABLE public.bill_contents IS '議案の難易度別コンテンツを管理するテーブル';

COMMENT ON COLUMN public.bill_contents.difficulty_level IS '難易度レベル（normal:ふつう, hard:難しい）';

COMMENT ON COLUMN public.bill_contents.content IS 'Markdown形式の議案内容';

CREATE TABLE public.bill_discussions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    bill_id uuid NOT NULL,
    session_day integer NOT NULL,
    questioner_name text NOT NULL,
    questioner_number text,
    questioner_party text,
    question_summary text,
    question_raw text,
    answerer_role text,
    answerer_name text,
    answer_summary text,
    answer_raw text,
    exchange_count integer DEFAULT 1 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    politician_id uuid,
    source_url text
);

CREATE TABLE public.bills (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    status public.bill_status_enum NOT NULL,
    status_note text,
    published_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    thumbnail_url text,
    publish_status public.bill_publish_status DEFAULT 'draft'::public.bill_publish_status NOT NULL,
    is_featured boolean DEFAULT false NOT NULL,
    share_thumbnail_url text,
    council_session_id uuid,
    committee_id uuid,
    publish_status_order integer GENERATED ALWAYS AS (
CASE publish_status
    WHEN 'draft'::public.bill_publish_status THEN 0
    WHEN 'coming_soon'::public.bill_publish_status THEN 1
    WHEN 'published'::public.bill_publish_status THEN 2
    ELSE NULL::integer
END) STORED,
    bill_number text DEFAULT ''::text NOT NULL,
    status_order integer GENERATED ALWAYS AS (
CASE status
    WHEN 'approved'::public.bill_status_enum THEN 0
    WHEN 'adopted'::public.bill_status_enum THEN 0
    WHEN 'reported'::public.bill_status_enum THEN 0
    WHEN 'partially_adopted'::public.bill_status_enum THEN 1
    WHEN 'rejected'::public.bill_status_enum THEN 2
    WHEN 'plenary_session'::public.bill_status_enum THEN 3
    WHEN 'in_committee'::public.bill_status_enum THEN 4
    WHEN 'submitted'::public.bill_status_enum THEN 5
    WHEN 'preparing'::public.bill_status_enum THEN 6
    ELSE NULL::integer
END) STORED,
    source_url text,
    bill_type text DEFAULT 'bill'::text NOT NULL,
    discussion_overview_points text[] DEFAULT '{}'::text[] NOT NULL,
    CONSTRAINT bills_bill_type_check CHECK ((bill_type = ANY (ARRAY['bill'::text, 'opinion'::text, 'resolution'::text, 'member_bill'::text])))
);

COMMENT ON TABLE public.bills IS '議案の基本情報を格納するテーブル。コンテンツはbill_contentsテーブルで管理。';

COMMENT ON COLUMN public.bills.status IS '議案のステータス';

COMMENT ON COLUMN public.bills.published_at IS 'サービスでの議案公開日時';

COMMENT ON COLUMN public.bills.thumbnail_url IS 'URL to the bill thumbnail image stored in Supabase Storage';

COMMENT ON COLUMN public.bills.publish_status IS 'Publication status: draft (private) or published (public)';

COMMENT ON COLUMN public.bills.is_featured IS 'Flag to indicate if this bill is featured on the homepage';

COMMENT ON COLUMN public.bills.share_thumbnail_url IS 'URL to the share/Twitter OGP image stored in Supabase Storage';

COMMENT ON COLUMN public.bills.council_session_id IS '紐付けられた国会会期ID';

COMMENT ON COLUMN public.bills.bill_number IS '議案番号（例: 「第1号」「報告第1号」など）。空文字は未設定を示す。';

CREATE TABLE public.bills_tags (
    bill_id uuid NOT NULL,
    tag_id uuid NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);

COMMENT ON TABLE public.bills_tags IS 'Junction table for bills and tags relationship';

COMMENT ON COLUMN public.bills_tags.bill_id IS 'Bill ID';

COMMENT ON COLUMN public.bills_tags.tag_id IS 'Tag ID';

CREATE TABLE public.chat_usage_events (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    session_id text,
    prompt_name text,
    model text NOT NULL,
    input_tokens integer DEFAULT 0 NOT NULL,
    output_tokens integer DEFAULT 0 NOT NULL,
    total_tokens integer DEFAULT 0 NOT NULL,
    cost_usd numeric(12,6) DEFAULT 0 NOT NULL,
    metadata jsonb,
    occurred_at timestamp with time zone DEFAULT now() NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.committees (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    description text,
    sort_order integer DEFAULT 0 NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.council_sessions (
    id uuid DEFAULT gen_random_uuid() CONSTRAINT diet_sessions_id_not_null NOT NULL,
    name text CONSTRAINT diet_sessions_name_not_null NOT NULL,
    start_date date CONSTRAINT diet_sessions_start_date_not_null NOT NULL,
    end_date date,
    created_at timestamp with time zone DEFAULT now() CONSTRAINT diet_sessions_created_at_not_null NOT NULL,
    updated_at timestamp with time zone DEFAULT now() CONSTRAINT diet_sessions_updated_at_not_null NOT NULL,
    slug text,
    council_url text,
    is_active boolean DEFAULT false CONSTRAINT diet_sessions_is_active_not_null NOT NULL,
    CONSTRAINT end_date_after_start_date CHECK ((end_date >= start_date))
);

COMMENT ON COLUMN public.council_sessions.slug IS 'URL用のスラッグ（例: 219-rinji, 218-jokai）';

COMMENT ON COLUMN public.council_sessions.council_url IS '衆議院の国会議案情報ページURL';

COMMENT ON COLUMN public.council_sessions.is_active IS 'Whether this session is the active one displayed on the top page. Only one session can be active at a time.';

CREATE TABLE public.expert_registrations (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    affiliation text NOT NULL,
    email text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    user_id uuid NOT NULL
);

COMMENT ON TABLE public.expert_registrations IS '有識者リスト登録情報を管理するテーブル';

COMMENT ON COLUMN public.expert_registrations.name IS '有識者の氏名';

COMMENT ON COLUMN public.expert_registrations.affiliation IS '所属・肩書';

COMMENT ON COLUMN public.expert_registrations.email IS 'メールアドレス';

COMMENT ON COLUMN public.expert_registrations.user_id IS '登録したユーザーのID';

CREATE TABLE public.faction_stances (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    bill_id uuid NOT NULL,
    faction_id uuid NOT NULL,
    type public.stance_type_enum NOT NULL,
    comment text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.factions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    display_name text NOT NULL,
    logo_url text,
    sort_order integer DEFAULT 0 NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    alternative_names text[] DEFAULT '{}'::text[] NOT NULL
);

CREATE TABLE public.interview_configs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    bill_id uuid NOT NULL,
    status public.interview_config_status_enum DEFAULT 'closed'::public.interview_config_status_enum NOT NULL,
    themes text[],
    knowledge_source text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    name text NOT NULL,
    mode public.interview_mode_enum DEFAULT 'loop'::public.interview_mode_enum NOT NULL,
    chat_model text,
    estimated_duration integer
);

COMMENT ON TABLE public.interview_configs IS '議案ごとのインタビュー設定を管理するテーブル';

COMMENT ON COLUMN public.interview_configs.bill_id IS '対象議案ID（複数設定可、ただしpublicは1つのみ）';

COMMENT ON COLUMN public.interview_configs.status IS '設定ステータス（public: 公開/有効, closed: 非公開/無効）';

COMMENT ON COLUMN public.interview_configs.themes IS 'テーマの配列';

COMMENT ON COLUMN public.interview_configs.knowledge_source IS '議案のコンテキスト情報';

COMMENT ON COLUMN public.interview_configs.name IS '設定名（識別用）';

COMMENT ON COLUMN public.interview_configs.mode IS 'インタビューモード: loop（逐次深掘り）または bulk（一括深掘り）';

CREATE TABLE public.interview_messages (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    interview_session_id uuid NOT NULL,
    role public.interview_role_enum NOT NULL,
    content text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);

COMMENT ON TABLE public.interview_messages IS 'インタビュー内の質問と回答を保存するテーブル';

COMMENT ON COLUMN public.interview_messages.interview_session_id IS 'インタビューセッションID';

COMMENT ON COLUMN public.interview_messages.role IS 'メッセージの役割（assistant: AIからの質問, user: ユーザーからの回答）';

COMMENT ON COLUMN public.interview_messages.content IS 'メッセージ内容';

CREATE TABLE public.interview_questions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    interview_config_id uuid NOT NULL,
    question text NOT NULL,
    follow_up_guide text,
    quick_replies text[],
    question_order integer NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);

COMMENT ON TABLE public.interview_questions IS '事前定義されたインタビュー質問を管理するテーブル';

COMMENT ON COLUMN public.interview_questions.interview_config_id IS 'インタビュー設定ID';

COMMENT ON COLUMN public.interview_questions.question IS '質問文';

COMMENT ON COLUMN public.interview_questions.follow_up_guide IS '回答後のフォローアップ指針（深掘り方法など）';

COMMENT ON COLUMN public.interview_questions.quick_replies IS 'ユーザーが選択できるクイックリプライ';

COMMENT ON COLUMN public.interview_questions.question_order IS '質問の順序';

CREATE TABLE public.interview_report (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    interview_session_id uuid NOT NULL,
    summary text,
    stance public.stance_type_enum,
    role public.interview_report_role_enum,
    role_description text,
    opinions jsonb,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    is_public_by_admin boolean DEFAULT false NOT NULL,
    scores jsonb,
    total_score integer GENERATED ALWAYS AS (
CASE
    WHEN ((scores IS NOT NULL) AND ((scores ->> 'total'::text) IS NOT NULL) AND ((scores ->> 'total'::text) ~ '^\d+$'::text)) THEN ((scores ->> 'total'::text))::integer
    ELSE NULL::integer
END) STORED,
    role_title text,
    is_public_by_user boolean DEFAULT false NOT NULL
);

COMMENT ON TABLE public.interview_report IS 'インタビュー結果のレポートを保存するテーブル（AIが自動生成）';

COMMENT ON COLUMN public.interview_report.interview_session_id IS 'インタビューセッションID（1セッション1レポート）';

COMMENT ON COLUMN public.interview_report.summary IS 'インタビュー要約';

COMMENT ON COLUMN public.interview_report.stance IS 'AIが分析したユーザーのスタンス';

COMMENT ON COLUMN public.interview_report.role IS 'AIが推論したユーザーの役割・属性（ENUM型）';

COMMENT ON COLUMN public.interview_report.role_description IS '役割の説明';

COMMENT ON COLUMN public.interview_report.opinions IS '意見の配列 [{title: string, content: string}, ...]';

COMMENT ON COLUMN public.interview_report.is_public_by_admin IS '管理者によるレポートの公開状態（true: 公開, false: 非公開）';

COMMENT ON COLUMN public.interview_report.scores IS 'インタビューの評価スコア（total, clarity, specificity, impact, constructiveness, reasoning）';

COMMENT ON COLUMN public.interview_report.total_score IS '総合スコア（0-100）- scoresから自動生成されるGenerated Column';

COMMENT ON COLUMN public.interview_report.role_title IS 'A short title (10 characters or less) summarizing the user role, e.g., "物流業者", "主婦"';

COMMENT ON COLUMN public.interview_report.is_public_by_user IS 'Whether the user has consented to making their interview report public';

CREATE TABLE public.interview_sessions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    interview_config_id uuid NOT NULL,
    user_id uuid NOT NULL,
    langfuse_session_id text,
    started_at timestamp with time zone DEFAULT now() NOT NULL,
    completed_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    archived_at timestamp with time zone,
    rating smallint,
    nickname text,
    CONSTRAINT interview_sessions_nickname_check CHECK (((nickname IS NULL) OR (char_length(nickname) <= 24))),
    CONSTRAINT interview_sessions_rating_check CHECK (((rating >= 1) AND (rating <= 5)))
);

COMMENT ON TABLE public.interview_sessions IS 'インタビューセッションを管理するテーブル';

COMMENT ON COLUMN public.interview_sessions.interview_config_id IS 'インタビュー設定ID';

COMMENT ON COLUMN public.interview_sessions.user_id IS 'ユーザーID（匿名認証）';

COMMENT ON COLUMN public.interview_sessions.langfuse_session_id IS 'LangfuseセッションID';

COMMENT ON COLUMN public.interview_sessions.started_at IS '開始日時';

COMMENT ON COLUMN public.interview_sessions.completed_at IS '完了日時';

COMMENT ON COLUMN public.interview_sessions.nickname IS '本人を特定しない任意の表示用ニックネーム';

CREATE TABLE public.meeting_sessions (
    id integer NOT NULL,
    meeting_id integer NOT NULL,
    session_title text NOT NULL,
    date date NOT NULL,
    content text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    attendees jsonb,
    bills jsonb,
    summary text,
    decisions text,
    detailed_summary text
);

COMMENT ON COLUMN public.meeting_sessions.attendees IS '出席者情報（chair/vice_chair/members/absent/officials）';

COMMENT ON COLUMN public.meeting_sessions.bills IS '審議された議案・条例のリスト（number/name/description/result）';

ALTER TABLE public.meeting_sessions ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.meeting_sessions_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);

CREATE TABLE public.meetings (
    id integer NOT NULL,
    title text NOT NULL,
    meeting_type text NOT NULL,
    date date NOT NULL,
    term text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT meeting_type_check CHECK ((meeting_type = ANY (ARRAY['本会議'::text, '委員会'::text])))
);

ALTER TABLE public.meetings ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.meetings_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);

CREATE TABLE public.politician_committees (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    politician_id uuid NOT NULL,
    committee_id uuid NOT NULL,
    started_on date,
    ended_on date,
    source_url text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT politician_committees_check CHECK (((ended_on IS NULL) OR (started_on IS NULL) OR (ended_on >= started_on)))
);

CREATE TABLE public.politician_factions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    politician_id uuid NOT NULL,
    faction_id uuid NOT NULL,
    started_on date,
    ended_on date,
    source_url text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT politician_factions_check CHECK (((ended_on IS NULL) OR (started_on IS NULL) OR (ended_on >= started_on)))
);

CREATE TABLE public.politicians (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    name_kana text NOT NULL,
    avatar_url text,
    terms_count integer DEFAULT 1,
    faction_id uuid,
    committee_names text[] DEFAULT '{}'::text[],
    website_url text,
    twitter_url text,
    contact_info text,
    bio text,
    profile_source_url text,
    is_published boolean DEFAULT false NOT NULL,
    data_verified_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    seat_number integer
);

COMMENT ON COLUMN public.politicians.seat_number IS '議席番号（欠番は NULL / レコード無し）';

CREATE TABLE public.preview_tokens (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    bill_id uuid NOT NULL,
    token text NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    created_by text
);

COMMENT ON TABLE public.preview_tokens IS 'Preview tokens for bill access management';

COMMENT ON COLUMN public.preview_tokens.token IS 'Unique preview access token';

COMMENT ON COLUMN public.preview_tokens.expires_at IS 'Token expiration date (30 days)';

CREATE TABLE public.proposals (
    id bigint NOT NULL,
    title text,
    badge text,
    status text,
    "statusClass" text,
    summary1 text,
    summary2 text,
    summary3 text,
    "gikaiDetail" text,
    reason text,
    point1 text,
    point2 text,
    point3 text,
    impact text,
    pro text,
    con text,
    link_label text,
    link_url text,
    giketu_date date,
    published_date date,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);

ALTER TABLE public.proposals ALTER COLUMN id ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME public.proposals_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);

CREATE TABLE public.report_reactions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    interview_report_id uuid NOT NULL,
    user_id uuid NOT NULL,
    reaction_type text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT report_reactions_reaction_type_check CHECK ((reaction_type = ANY (ARRAY['helpful'::text, 'hmm'::text])))
);

CREATE TABLE public.site_information (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    title text NOT NULL,
    body text DEFAULT ''::text NOT NULL,
    published_at timestamp with time zone DEFAULT now() NOT NULL,
    is_published boolean DEFAULT false NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT site_information_title_check CHECK ((length(TRIM(BOTH FROM title)) > 0))
);

CREATE TABLE public.tags (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    label text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    featured_priority integer,
    description text
);

COMMENT ON TABLE public.tags IS 'Master table for tags';

COMMENT ON COLUMN public.tags.label IS 'Tag label (display name)';

COMMENT ON COLUMN public.tags.featured_priority IS 'Featured表示の優先度（数値が小さいほど優先度が高い）。NULLの場合は非表示';

COMMENT ON COLUMN public.tags.description IS 'Tag description text';

CREATE TABLE public.topic_analysis_classifications (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    version_id uuid NOT NULL,
    interview_report_id uuid NOT NULL,
    topic_id uuid NOT NULL,
    opinion_index integer NOT NULL
);

COMMENT ON TABLE public.topic_analysis_classifications IS '意見とトピックの分類（多対多）';

COMMENT ON COLUMN public.topic_analysis_classifications.version_id IS '所属バージョンID';

COMMENT ON COLUMN public.topic_analysis_classifications.interview_report_id IS 'インタビューレポートID';

COMMENT ON COLUMN public.topic_analysis_classifications.topic_id IS 'トピックID';

COMMENT ON COLUMN public.topic_analysis_classifications.opinion_index IS 'レポート内の意見インデックス';

CREATE TABLE public.topic_analysis_topics (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    version_id uuid NOT NULL,
    name text NOT NULL,
    description_md text NOT NULL,
    representative_opinions jsonb DEFAULT '[]'::jsonb NOT NULL,
    sort_order integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);

COMMENT ON TABLE public.topic_analysis_topics IS 'トピック解析で抽出されたトピック';

COMMENT ON COLUMN public.topic_analysis_topics.version_id IS '所属バージョンID';

COMMENT ON COLUMN public.topic_analysis_topics.name IS 'トピック名';

COMMENT ON COLUMN public.topic_analysis_topics.description_md IS 'トピックの説明文（markdown形式）';

COMMENT ON COLUMN public.topic_analysis_topics.representative_opinions IS '代表的な意見（JSON配列、最大5件）';

COMMENT ON COLUMN public.topic_analysis_topics.sort_order IS '表示順';

CREATE TABLE public.topic_analysis_versions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    bill_id uuid NOT NULL,
    version integer NOT NULL,
    status text DEFAULT 'pending'::text NOT NULL,
    summary_md text,
    intermediate_results jsonb,
    error_message text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    current_step text,
    started_at timestamp with time zone,
    completed_at timestamp with time zone,
    phase_data jsonb,
    CONSTRAINT topic_analysis_versions_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'running'::text, 'completed'::text, 'failed'::text])))
);

COMMENT ON TABLE public.topic_analysis_versions IS 'トピック解析のバージョン管理';

COMMENT ON COLUMN public.topic_analysis_versions.bill_id IS '対象議案ID';

COMMENT ON COLUMN public.topic_analysis_versions.version IS 'バージョン番号（議案ごとにインクリメント）';

COMMENT ON COLUMN public.topic_analysis_versions.status IS '解析ステータス: pending, running, completed, failed';

COMMENT ON COLUMN public.topic_analysis_versions.summary_md IS '全体サマリ（markdown形式）';

COMMENT ON COLUMN public.topic_analysis_versions.intermediate_results IS '中間結果（デバッグ・参照用）';

COMMENT ON COLUMN public.topic_analysis_versions.error_message IS 'エラー時のメッセージ';

ALTER TABLE ONLY public.bill_articles
    ADD CONSTRAINT bill_articles_bill_id_key UNIQUE (bill_id);

ALTER TABLE ONLY public.bill_articles
    ADD CONSTRAINT bill_articles_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.bill_contents
    ADD CONSTRAINT bill_contents_bill_id_difficulty_level_key UNIQUE (bill_id, difficulty_level);

ALTER TABLE ONLY public.bill_contents
    ADD CONSTRAINT bill_contents_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.bill_discussions
    ADD CONSTRAINT bill_discussions_bill_id_questioner_name_key UNIQUE (bill_id, questioner_name);

ALTER TABLE ONLY public.bill_discussions
    ADD CONSTRAINT bill_discussions_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.bills
    ADD CONSTRAINT bills_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.bills_tags
    ADD CONSTRAINT bills_tags_pkey PRIMARY KEY (bill_id, tag_id);

ALTER TABLE ONLY public.chat_usage_events
    ADD CONSTRAINT chat_usage_events_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.committees
    ADD CONSTRAINT committees_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.council_sessions
    ADD CONSTRAINT diet_sessions_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.council_sessions
    ADD CONSTRAINT diet_sessions_slug_key UNIQUE (slug);

ALTER TABLE ONLY public.expert_registrations
    ADD CONSTRAINT expert_registrations_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.faction_stances
    ADD CONSTRAINT faction_stances_bill_id_faction_id_key UNIQUE (bill_id, faction_id);

ALTER TABLE ONLY public.faction_stances
    ADD CONSTRAINT faction_stances_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.factions
    ADD CONSTRAINT factions_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.interview_configs
    ADD CONSTRAINT interview_configs_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.interview_messages
    ADD CONSTRAINT interview_messages_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.interview_questions
    ADD CONSTRAINT interview_questions_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.interview_report
    ADD CONSTRAINT interview_report_interview_session_id_key UNIQUE (interview_session_id);

ALTER TABLE ONLY public.interview_report
    ADD CONSTRAINT interview_report_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.interview_sessions
    ADD CONSTRAINT interview_sessions_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.meeting_sessions
    ADD CONSTRAINT meeting_sessions_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.meetings
    ADD CONSTRAINT meetings_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.politician_committees
    ADD CONSTRAINT politician_committees_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.politician_committees
    ADD CONSTRAINT politician_committees_politician_id_committee_id_started_on_key UNIQUE (politician_id, committee_id, started_on);

ALTER TABLE ONLY public.politician_factions
    ADD CONSTRAINT politician_factions_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.politicians
    ADD CONSTRAINT politicians_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.preview_tokens
    ADD CONSTRAINT preview_tokens_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.preview_tokens
    ADD CONSTRAINT preview_tokens_token_key UNIQUE (token);

ALTER TABLE ONLY public.proposals
    ADD CONSTRAINT proposals_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.report_reactions
    ADD CONSTRAINT report_reactions_interview_report_id_user_id_key UNIQUE (interview_report_id, user_id);

ALTER TABLE ONLY public.report_reactions
    ADD CONSTRAINT report_reactions_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.site_information
    ADD CONSTRAINT site_information_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.tags
    ADD CONSTRAINT tags_label_key UNIQUE (label);

ALTER TABLE ONLY public.tags
    ADD CONSTRAINT tags_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.topic_analysis_classifications
    ADD CONSTRAINT topic_analysis_classification_version_id_interview_report_i_key UNIQUE (version_id, interview_report_id, topic_id, opinion_index);

ALTER TABLE ONLY public.topic_analysis_classifications
    ADD CONSTRAINT topic_analysis_classifications_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.topic_analysis_topics
    ADD CONSTRAINT topic_analysis_topics_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.topic_analysis_versions
    ADD CONSTRAINT topic_analysis_versions_bill_id_version_key UNIQUE (bill_id, version);

ALTER TABLE ONLY public.topic_analysis_versions
    ADD CONSTRAINT topic_analysis_versions_pkey PRIMARY KEY (id);

CREATE INDEX bill_discussions_bill_id_idx ON public.bill_discussions USING btree (bill_id);

CREATE INDEX bill_discussions_politician_id_idx ON public.bill_discussions USING btree (politician_id);

CREATE UNIQUE INDEX bills_session_number_type_unique ON public.bills USING btree (council_session_id, bill_number, bill_type) WHERE (bill_number <> ''::text);

CREATE INDEX chat_usage_events_user_id_occurred_at_idx ON public.chat_usage_events USING btree (user_id, occurred_at);

CREATE INDEX idx_bill_articles_bill_id ON public.bill_articles USING btree (bill_id);

CREATE INDEX idx_bill_articles_category ON public.bill_articles USING btree (category);

CREATE INDEX idx_bill_articles_created_at ON public.bill_articles USING btree (created_at DESC);

CREATE INDEX idx_bill_contents_bill_id ON public.bill_contents USING btree (bill_id);

CREATE INDEX idx_bill_contents_difficulty ON public.bill_contents USING btree (difficulty_level);

CREATE INDEX idx_bills_committee_id ON public.bills USING btree (committee_id);

CREATE INDEX idx_bills_council_session_id ON public.bills USING btree (council_session_id);

CREATE INDEX idx_bills_is_featured ON public.bills USING btree (is_featured) WHERE (is_featured = true);

CREATE INDEX idx_bills_publish_status ON public.bills USING btree (publish_status);

CREATE INDEX idx_bills_publish_status_order ON public.bills USING btree (publish_status_order);

CREATE INDEX idx_bills_published_at ON public.bills USING btree (published_at DESC);

CREATE INDEX idx_bills_status ON public.bills USING btree (status);

CREATE INDEX idx_bills_status_order ON public.bills USING btree (status_order);

CREATE INDEX idx_council_sessions_date_range ON public.council_sessions USING btree (start_date, end_date);

CREATE INDEX idx_diet_sessions_slug ON public.council_sessions USING btree (slug);

CREATE UNIQUE INDEX idx_expert_registrations_email ON public.expert_registrations USING btree (email);

CREATE UNIQUE INDEX idx_expert_registrations_user_id ON public.expert_registrations USING btree (user_id);

CREATE INDEX idx_faction_stances_bill_id ON public.faction_stances USING btree (bill_id);

CREATE INDEX idx_faction_stances_faction_id ON public.faction_stances USING btree (faction_id);

CREATE INDEX idx_interview_configs_bill_id ON public.interview_configs USING btree (bill_id);

CREATE UNIQUE INDEX idx_interview_configs_bill_public ON public.interview_configs USING btree (bill_id) WHERE (status = 'public'::public.interview_config_status_enum);

CREATE INDEX idx_interview_configs_status ON public.interview_configs USING btree (status);

CREATE INDEX idx_interview_messages_session_created ON public.interview_messages USING btree (interview_session_id, created_at);

CREATE INDEX idx_interview_messages_session_id ON public.interview_messages USING btree (interview_session_id);

CREATE INDEX idx_interview_questions_config_id ON public.interview_questions USING btree (interview_config_id);

CREATE INDEX idx_interview_questions_config_order ON public.interview_questions USING btree (interview_config_id, question_order);

CREATE INDEX idx_interview_report_is_public_by_admin ON public.interview_report USING btree (is_public_by_admin);

CREATE INDEX idx_interview_report_total_score ON public.interview_report USING btree (total_score DESC NULLS LAST);

CREATE INDEX idx_interview_sessions_config_id ON public.interview_sessions USING btree (interview_config_id);

CREATE INDEX idx_interview_sessions_config_user ON public.interview_sessions USING btree (interview_config_id, user_id);

CREATE INDEX idx_interview_sessions_started_at ON public.interview_sessions USING btree (started_at);

CREATE INDEX idx_interview_sessions_user_id ON public.interview_sessions USING btree (user_id);

CREATE INDEX idx_meeting_sessions_date ON public.meeting_sessions USING btree (date DESC);

CREATE INDEX idx_meeting_sessions_meeting_id ON public.meeting_sessions USING btree (meeting_id);

CREATE INDEX idx_meetings_date ON public.meetings USING btree (date DESC);

CREATE INDEX idx_meetings_meeting_type ON public.meetings USING btree (meeting_type);

CREATE INDEX idx_preview_tokens_bill_id ON public.preview_tokens USING btree (bill_id);

CREATE INDEX idx_preview_tokens_expires_at ON public.preview_tokens USING btree (expires_at);

CREATE INDEX idx_preview_tokens_token ON public.preview_tokens USING btree (token);

CREATE INDEX idx_report_reactions_report_id ON public.report_reactions USING btree (interview_report_id);

CREATE INDEX idx_report_reactions_user_id ON public.report_reactions USING btree (user_id);

CREATE INDEX idx_tags_featured_priority ON public.tags USING btree (featured_priority) WHERE (featured_priority IS NOT NULL);

CREATE INDEX idx_topic_analysis_classifications_topic_id ON public.topic_analysis_classifications USING btree (topic_id);

CREATE INDEX idx_topic_analysis_classifications_version_id ON public.topic_analysis_classifications USING btree (version_id);

CREATE INDEX idx_topic_analysis_topics_version_id ON public.topic_analysis_topics USING btree (version_id);

CREATE INDEX idx_topic_analysis_versions_bill_id ON public.topic_analysis_versions USING btree (bill_id);

CREATE INDEX politician_committees_committee_id_idx ON public.politician_committees USING btree (committee_id);

CREATE INDEX politician_factions_faction_id_idx ON public.politician_factions USING btree (faction_id);

CREATE UNIQUE INDEX politician_factions_one_current ON public.politician_factions USING btree (politician_id) WHERE (ended_on IS NULL);

CREATE INDEX politicians_seat_number_idx ON public.politicians USING btree (seat_number);

CREATE TRIGGER record_topic_publication BEFORE INSERT OR UPDATE OF publish_status ON public.bill_articles FOR EACH ROW EXECUTE FUNCTION public.record_topic_publication();

CREATE TRIGGER set_committees_updated_at BEFORE UPDATE ON public.committees FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER set_faction_stances_updated_at BEFORE UPDATE ON public.faction_stances FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER set_factions_updated_at BEFORE UPDATE ON public.factions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER set_meeting_sessions_updated_at BEFORE UPDATE ON public.meeting_sessions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER set_meetings_updated_at BEFORE UPDATE ON public.meetings FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER set_topic_analysis_versions_updated_at BEFORE UPDATE ON public.topic_analysis_versions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.council_sessions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_bill_articles_updated_at BEFORE UPDATE ON public.bill_articles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_bill_contents_updated_at BEFORE UPDATE ON public.bill_contents FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_bills_updated_at BEFORE UPDATE ON public.bills FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_expert_registrations_updated_at BEFORE UPDATE ON public.expert_registrations FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_interview_configs_updated_at BEFORE UPDATE ON public.interview_configs FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_interview_questions_updated_at BEFORE UPDATE ON public.interview_questions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_interview_report_updated_at BEFORE UPDATE ON public.interview_report FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_interview_sessions_updated_at BEFORE UPDATE ON public.interview_sessions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_tags_updated_at BEFORE UPDATE ON public.tags FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE ONLY public.bill_articles
    ADD CONSTRAINT bill_articles_bill_id_fkey FOREIGN KEY (bill_id) REFERENCES public.proposals(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.bill_contents
    ADD CONSTRAINT bill_contents_bill_id_fkey FOREIGN KEY (bill_id) REFERENCES public.bills(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.bill_discussions
    ADD CONSTRAINT bill_discussions_bill_id_fkey FOREIGN KEY (bill_id) REFERENCES public.bills(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.bill_discussions
    ADD CONSTRAINT bill_discussions_politician_id_fkey FOREIGN KEY (politician_id) REFERENCES public.politicians(id) ON DELETE SET NULL;

ALTER TABLE ONLY public.bills
    ADD CONSTRAINT bills_committee_id_fkey FOREIGN KEY (committee_id) REFERENCES public.committees(id);

ALTER TABLE ONLY public.bills
    ADD CONSTRAINT bills_diet_session_id_fkey FOREIGN KEY (council_session_id) REFERENCES public.council_sessions(id) ON DELETE SET NULL;

ALTER TABLE ONLY public.bills_tags
    ADD CONSTRAINT bills_tags_bill_id_fkey FOREIGN KEY (bill_id) REFERENCES public.bills(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.bills_tags
    ADD CONSTRAINT bills_tags_tag_id_fkey FOREIGN KEY (tag_id) REFERENCES public.tags(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.expert_registrations
    ADD CONSTRAINT expert_registrations_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.faction_stances
    ADD CONSTRAINT faction_stances_bill_id_fkey FOREIGN KEY (bill_id) REFERENCES public.bills(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.faction_stances
    ADD CONSTRAINT faction_stances_faction_id_fkey FOREIGN KEY (faction_id) REFERENCES public.factions(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.interview_configs
    ADD CONSTRAINT interview_configs_bill_id_fkey FOREIGN KEY (bill_id) REFERENCES public.bills(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.interview_messages
    ADD CONSTRAINT interview_messages_interview_session_id_fkey FOREIGN KEY (interview_session_id) REFERENCES public.interview_sessions(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.interview_questions
    ADD CONSTRAINT interview_questions_interview_config_id_fkey FOREIGN KEY (interview_config_id) REFERENCES public.interview_configs(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.interview_report
    ADD CONSTRAINT interview_report_interview_session_id_fkey FOREIGN KEY (interview_session_id) REFERENCES public.interview_sessions(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.interview_sessions
    ADD CONSTRAINT interview_sessions_interview_config_id_fkey FOREIGN KEY (interview_config_id) REFERENCES public.interview_configs(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.meeting_sessions
    ADD CONSTRAINT meeting_sessions_meeting_id_fkey FOREIGN KEY (meeting_id) REFERENCES public.meetings(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.politician_committees
    ADD CONSTRAINT politician_committees_committee_id_fkey FOREIGN KEY (committee_id) REFERENCES public.committees(id) ON DELETE RESTRICT;

ALTER TABLE ONLY public.politician_committees
    ADD CONSTRAINT politician_committees_politician_id_fkey FOREIGN KEY (politician_id) REFERENCES public.politicians(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.politician_factions
    ADD CONSTRAINT politician_factions_faction_id_fkey FOREIGN KEY (faction_id) REFERENCES public.factions(id) ON DELETE RESTRICT;

ALTER TABLE ONLY public.politician_factions
    ADD CONSTRAINT politician_factions_politician_id_fkey FOREIGN KEY (politician_id) REFERENCES public.politicians(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.politicians
    ADD CONSTRAINT politicians_faction_id_fkey FOREIGN KEY (faction_id) REFERENCES public.factions(id) ON DELETE SET NULL;

ALTER TABLE ONLY public.preview_tokens
    ADD CONSTRAINT preview_tokens_bill_id_fkey FOREIGN KEY (bill_id) REFERENCES public.bills(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.report_reactions
    ADD CONSTRAINT report_reactions_interview_report_id_fkey FOREIGN KEY (interview_report_id) REFERENCES public.interview_report(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.topic_analysis_classifications
    ADD CONSTRAINT topic_analysis_classifications_interview_report_id_fkey FOREIGN KEY (interview_report_id) REFERENCES public.interview_report(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.topic_analysis_classifications
    ADD CONSTRAINT topic_analysis_classifications_topic_id_fkey FOREIGN KEY (topic_id) REFERENCES public.topic_analysis_topics(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.topic_analysis_classifications
    ADD CONSTRAINT topic_analysis_classifications_version_id_fkey FOREIGN KEY (version_id) REFERENCES public.topic_analysis_versions(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.topic_analysis_topics
    ADD CONSTRAINT topic_analysis_topics_version_id_fkey FOREIGN KEY (version_id) REFERENCES public.topic_analysis_versions(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.topic_analysis_versions
    ADD CONSTRAINT topic_analysis_versions_bill_id_fkey FOREIGN KEY (bill_id) REFERENCES public.bills(id) ON DELETE CASCADE;

ALTER TABLE public.bill_articles ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.bill_contents ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.bill_discussions ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.bills ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.bills_tags ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.chat_usage_events ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.committees ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.council_sessions ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.expert_registrations ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.faction_stances ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.factions ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.interview_configs ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.interview_messages ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.interview_questions ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.interview_report ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.interview_sessions ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.meeting_sessions ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.meetings ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.politician_committees ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.politician_factions ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.politicians ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.preview_tokens ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.proposals ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.report_reactions ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.site_information ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.tags ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.topic_analysis_classifications ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.topic_analysis_topics ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.topic_analysis_versions ENABLE ROW LEVEL SECURITY;

--
-- PostgreSQL database dump complete
--

-- ============================================================
-- 関数の実行権限
-- ============================================================

-- get_admin_users は service_role のみ実行可能（anon / authenticated からの実行を遮断）
revoke execute on function public.get_admin_users() from public;
revoke execute on function public.get_admin_users() from anon;
revoke execute on function public.get_admin_users() from authenticated;
grant execute on function public.get_admin_users() to service_role;

-- ============================================================
-- Storage: 議案サムネイル用バケット
-- ============================================================

insert into storage.buckets (id, name, public)
values ('bill-thumbnails', 'bill-thumbnails', true);

-- 誰でも閲覧可能
create policy "Public Access"
on storage.objects
for select
using (bucket_id = 'bill-thumbnails');

-- アップロード・更新・削除は admin ロールのユーザーのみ
create policy "Admin users can upload bill thumbnails"
on storage.objects
for insert
with check (bucket_id = 'bill-thumbnails' and public.is_admin());

create policy "Admin users can update bill thumbnails"
on storage.objects
for update
using (bucket_id = 'bill-thumbnails' and public.is_admin());

create policy "Admin users can delete bill thumbnails"
on storage.objects
for delete
using (bucket_id = 'bill-thumbnails' and public.is_admin());

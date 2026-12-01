-- 議案ごとの議員賛否一覧（議決結果賛否一覧表）テーブル作成
create table if not exists bill_votes (
  id uuid primary key default gen_random_uuid(),
  bill_id uuid not null unique references bills(id) on delete cascade,
  bill_number text not null,
  target_title text not null,
  meeting text not null,
  decision_date text not null,
  source_url text not null,
  source_page integer not null default 1,
  scope_note text,
  votes jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default timezone('utc'::text, now()),
  updated_at timestamptz not null default timezone('utc'::text, now())
);

-- RLS有効化（ポリシーなし、Service Role経由で全アクセス）
alter table bill_votes enable row level security;

-- インデックス
create index if not exists idx_bill_votes_bill_id on bill_votes(bill_id);

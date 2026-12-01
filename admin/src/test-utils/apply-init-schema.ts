import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";

const INIT_SCHEMA_PATH = fileURLToPath(
  new URL(
    "../../../supabase/migrations/20260101000000_init_schema.sql",
    import.meta.url
  )
);

// 初期スキーマが参照する Supabase 提供のロール・スキーマ・関数の最小スタブ
const SUPABASE_STUBS = `
  create role anon;
  create role authenticated;
  create role service_role bypassrls;
  create schema auth;
  create schema storage;
  create table auth.users (
    id uuid primary key default gen_random_uuid(),
    email text,
    raw_app_meta_data jsonb default '{}'::jsonb,
    created_at timestamptz default now(),
    last_sign_in_at timestamptz
  );
  create function auth.uid() returns uuid language sql stable
    as $$ select null::uuid $$;
  create function auth.role() returns text language sql stable
    as $$ select null::text $$;
  create function auth.jwt() returns jsonb language sql stable
    as $$ select null::jsonb $$;
  create table storage.buckets (
    id text primary key,
    name text,
    public boolean default false,
    file_size_limit bigint,
    allowed_mime_types text[]
  );
  create table storage.objects (
    id uuid primary key default gen_random_uuid(),
    bucket_id text,
    name text,
    owner uuid
  );
  alter table storage.objects enable row level security;
`;

/** Supabase のスタブを用意した PGlite に、統合済みの初期スキーマを適用して返す */
export async function createInitSchemaDb(): Promise<PGlite> {
  const db = new PGlite();
  await db.exec(SUPABASE_STUBS);
  await db.exec(readFileSync(INIT_SCHEMA_PATH, "utf8"));
  return db;
}

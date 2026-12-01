-- ============================================================
-- テスト用 Supabase を「空の状態」に戻すための SQL
--
-- public スキーマのテーブル・ビュー・関数・型と、このアプリが作る
-- Storage のポリシーを削除します。登録済みのデータはすべて消えます。
-- 管理者ユーザー（auth.users）とアップロード済み画像は消えません。
--
-- 本番では絶対に実行しないでください。
-- 実行後に supabase/migrations/20260101000000_init_schema.sql を実行します。
-- ============================================================

do $$
declare
  r record;
begin
  for r in select viewname from pg_views where schemaname = 'public' loop
    execute format('drop view if exists public.%I cascade', r.viewname);
  end loop;

  for r in select tablename from pg_tables where schemaname = 'public' loop
    execute format('drop table if exists public.%I cascade', r.tablename);
  end loop;

  for r in
    select p.oid::regprocedure as fn
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.prokind in ('f', 'p')
      and not exists (
        select 1 from pg_depend d
        where d.objid = p.oid and d.deptype = 'e'
      )
  loop
    execute format('drop routine if exists %s cascade', r.fn);
  end loop;

  for r in
    select t.typname
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public' and t.typtype = 'e'
  loop
    execute format('drop type if exists public.%I cascade', r.typname);
  end loop;
end $$;

drop policy if exists "Public Access" on storage.objects;
drop policy if exists "Admin users can upload bill thumbnails" on storage.objects;
drop policy if exists "Admin users can update bill thumbnails" on storage.objects;
drop policy if exists "Admin users can delete bill thumbnails" on storage.objects;

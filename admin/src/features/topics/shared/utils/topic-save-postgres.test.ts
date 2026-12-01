import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createInitSchemaDb } from "@/test-utils/apply-init-schema";

const id = "00000000-0000-4000-8000-000000000001";
const interviewId = "00000000-0000-4000-8000-000000000002";
const originalTime = "2026-11-03T00:00:00Z";
const content = {
  title: "更新後のタイトル",
  category: "safety_disaster",
  status_label: "計画承認",
  status_class: "status-settled",
  summary_line_1: "要点",
  summary_line_2: "",
  summary_line_3: "",
  details: "",
  reason: "必要な理由",
  point_1: "重要",
  point_2: "",
  point_3: "",
  target_audience: "市民",
  positive_voice: "期待",
  cautious_voice: "懸念",
  link_label: "出典",
  link_url: "https://example.com",
  decision_date: "2026-11-03",
};
let db: PGlite;

beforeAll(async () => {
  db = await createInitSchemaDb();
}, 60000);

beforeEach(async () => {
  await db.exec(
    "truncate public.bill_articles, public.proposals, public.bills, public.meeting_sessions, public.meetings restart identity cascade;"
  );
  await insertTopicBill(interviewId, "元のタイトル");
  await db.exec(`
    insert into public.meetings (title,meeting_type,date,term)
      values ('文教委員会','委員会','2026-11-05','令和8年');
    insert into public.meeting_sessions (id,meeting_id,date,session_title,content,bills)
      overriding system value
      values (3,1,'2026-11-05','審査','原文の発言',
      '[{"name":"学校条例","number":"第1号"}]');
    insert into public.proposals (title,published_date,"gikaiDetail") values ('元のタイトル','2026-10-01','古い詳細');
    insert into public.bill_articles
      (id,bill_id,proposal_id,title,category,status_label,status_class,
       summary_line_1,summary_line_2,summary_line_3,details,reason,point_1,point_2,point_3,
       target_audience,positive_voice,cautious_voice,publish_status,first_published_at,source_refs,updated_at)
    values ('${id}',1,1,'元のタイトル','childcare_education','審議中','status-review',
      '旧要点','','','古い詳細','','','','','','','','published','2026-10-01',
      '[{"session_id":3,"other":"保持"}]','${originalTime}');
  `);
});

async function insertTopicBill(billId: string, name: string) {
  await db.query(
    "insert into public.bills (id,name,status,source) values ($1,$2,'preparing','topic')",
    [billId, name]
  );
}

const source = {
  session_id: 3,
  meeting_id: 1,
  meeting_type: "委員会",
  meeting_title: "古い表示名",
  session_label: "",
  date: "",
  bill_name: "学校条例",
  bill_number: "第1号",
  evidence_quote: "原文の発言",
  other: { keep: true },
};

async function saveSources(sources: unknown, time = originalTime) {
  await db.query("select public.save_admin_topic_with_sources($1,$2,$3)", [
    id,
    time,
    JSON.stringify({ ...content, source_refs: sources }),
  ]);
}

describe("manual topic creation and source saving", () => {
  it("saves ordered links atomically, supports removal and preserves legacy clients", async () => {
    const links = [
      { label: "資料2", url: "https://example.com/2" },
      { label: "資料1", url: "https://example.com/1" },
    ];
    await db.query("select public.save_admin_topic_with_sources($1,$2,$3)", [
      id,
      originalTime,
      JSON.stringify({
        ...content,
        source_refs: [source],
        related_links: links,
      }),
    ]);
    const saved = (
      await db.query<{
        related_links: unknown;
        link_url: string;
        updated_at: Date;
        first_published_at: Date;
      }>("select * from public.bill_articles")
    ).rows[0];
    expect(saved.related_links).toEqual(links);
    expect(saved.link_url).toBe(links[0].url);
    expect(saved.first_published_at.toISOString()).toBe(
      "2026-10-01T00:00:00.000Z"
    );
    await saveSources([source], saved.updated_at.toISOString());
    const afterLegacy = (
      await db.query<{ related_links: unknown; updated_at: Date }>(
        "select * from public.bill_articles"
      )
    ).rows[0];
    expect(afterLegacy.related_links).toEqual(links);
    await db.query("select public.save_admin_topic_with_sources($1,$2,$3)", [
      id,
      afterLegacy.updated_at.toISOString(),
      JSON.stringify({
        ...content,
        source_refs: [source],
        related_links: [],
      }),
    ]);
    expect(
      (
        await db.query(
          "select related_links,link_url,link_label from public.bill_articles"
        )
      ).rows[0]
    ).toEqual({
      related_links: [],
      link_url: null,
      link_label: null,
    });
  });
  it("rejects malformed or unsafe links without modifying content", async () => {
    for (const links of [
      {},
      null,
      [{ label: "", url: "javascript:alert(1)" }],
      [{ label: "", url: "https://user:pass@example.com" }],
      [{ url: "https://example.com" }],
    ]) {
      await expect(
        db.query("select public.save_admin_topic_with_sources($1,$2,$3)", [
          id,
          originalTime,
          JSON.stringify({
            ...content,
            source_refs: [source],
            related_links: links,
          }),
        ])
      ).rejects.toThrow();
    }
    expect(
      (await db.query("select title,related_links from public.bill_articles"))
        .rows[0]
    ).toEqual({ title: "元のタイトル", related_links: null });
  });
  it("creates a draft with multiple links through the same validated save path", async () => {
    const links = [
      { label: "資料", url: "https://example.com/a" },
      { label: "", url: "https://example.com/b" },
    ];
    const created = await db.query<{ id: string }>(
      "select public.create_admin_topic_content($1) as id",
      [
        JSON.stringify({
          ...content,
          source_refs: [source],
          related_links: links,
        }),
      ]
    );
    const row = (
      await db.query(
        "select related_links,publish_status,first_published_at from public.bill_articles where id=$1",
        [created.rows[0].id]
      )
    ).rows[0];
    expect(row).toEqual({
      related_links: links,
      publish_status: "draft",
      first_published_at: null,
    });
  });
  it("keeps legacy session-only sources with empty bill strings editable", async () => {
    await saveSources([{ ...source, bill_name: "", bill_number: "" }]);
    const saved = (
      await db.query<{ source_refs: { bill_name: null; bill_number: null }[] }>(
        "select source_refs from public.bill_articles"
      )
    ).rows[0].source_refs[0];
    expect(saved.bill_name).toBeNull();
    expect(saved.bill_number).toBeNull();
  });
  it("saves all public content and canonical source metadata atomically", async () => {
    await saveSources([source]);
    const result = await db.query<{
      source_refs: unknown;
      interview_bill_id: string;
      first_published_at: Date;
    }>("select * from public.bill_articles");
    expect(result.rows[0].source_refs).toEqual([
      {
        ...source,
        meeting_title: "文教委員会",
        session_label: "審査",
        date: "2026-11-05",
      },
    ]);
    expect(result.rows[0].interview_bill_id).toBe(interviewId);
    expect(result.rows[0].first_published_at.toISOString()).toBe(
      "2026-10-01T00:00:00.000Z"
    );
  });
  it("rejects nonexistent sessions, wrong parent, wrong bill and unsupported quotes", async () => {
    for (const invalid of [
      { ...source, session_id: 999 },
      { ...source, meeting_id: 999 },
      { ...source, bill_name: "別の議案" },
      { ...source, evidence_quote: "原文にない引用" },
    ]) {
      await expect(saveSources([invalid])).rejects.toThrow();
    }
    expect(
      (
        await db.query<{ title: string }>(
          "select title from public.bill_articles"
        )
      ).rows[0].title
    ).toBe("元のタイトル");
    expect(
      (
        await db.query<{ detail: string }>(
          'select "gikaiDetail" as detail from public.proposals'
        )
      ).rows[0].detail
    ).toBe("古い詳細");
  });
  it("supports source removal and rejects stale concurrent edits", async () => {
    await expect(saveSources([], "2020-01-01T00:00:00Z")).rejects.toThrow(
      "別の操作"
    );
    await saveSources([]);
    expect(
      (
        await db.query<{ source_refs: unknown }>(
          "select source_refs from public.bill_articles"
        )
      ).rows[0].source_refs
    ).toEqual([]);
    await expect(saveSources([])).rejects.toThrow("別の操作");
  });
  it("creates an unpublished article, proposal and distinct topic interview anchor", async () => {
    const result = await db.query<{ id: string }>(
      "select public.create_admin_topic_content($1) as id",
      [JSON.stringify({ ...content, source_refs: [source] })]
    );
    const created = (
      await db.query<{
        publish_status: string;
        first_published_at: Date | null;
        bill_id: number;
        interview_bill_id: string;
      }>("select * from public.bill_articles where id=$1", [result.rows[0].id])
    ).rows[0];
    expect(created.publish_status).toBe("draft");
    expect(created.bill_id).toBeGreaterThan(1);
    expect(created.first_published_at).toBeNull();
    expect(created.interview_bill_id).not.toBe(interviewId);
    const proposal = (
      await db.query<{ badge: string; published_date: string | null }>(
        "select * from public.proposals where id=$1",
        [created.bill_id]
      )
    ).rows[0];
    expect(proposal.badge).toBe("安心・安全・防災");
    expect(proposal.published_date).toBeNull();
    expect(
      (
        await db.query<{ source: string; publish_status: string }>(
          "select * from public.bills where id=$1",
          [created.interview_bill_id]
        )
      ).rows[0]
    ).toMatchObject({
      source: "topic",
      publish_status: "draft",
    });
  });
  it("does not leave orphan articles, proposals or interview anchors after creation fails", async () => {
    await expect(
      db.query("select public.create_admin_topic_content($1)", [
        JSON.stringify({
          ...content,
          source_refs: [{ ...source, session_id: 999 }],
        }),
      ])
    ).rejects.toThrow();
    for (const table of ["bill_articles", "proposals", "bills"]) {
      expect(
        (
          await db.query<{ count: number }>(
            `select count(*)::integer as count from public.${table}`
          )
        ).rows[0].count
      ).toBe(1);
    }
  });
  it("restricts both new operations to the service role", async () => {
    for (const signature of [
      "public.create_admin_topic_content(jsonb)",
      "public.save_admin_topic_with_sources(uuid,timestamptz,jsonb)",
    ]) {
      const result = await db.query<{
        anon: boolean;
        authenticated: boolean;
        service: boolean;
      }>(
        `select has_function_privilege('anon',$1,'execute') as anon,
          has_function_privilege('authenticated',$1,'execute') as authenticated,
          has_function_privilege('service_role',$1,'execute') as service`,
        [signature]
      );
      expect(result.rows[0]).toEqual({
        anon: false,
        authenticated: false,
        service: true,
      });
    }
  });
});
afterAll(async () => {
  await db?.close();
});

async function save(values = content, time = originalTime) {
  await db.query("select public.save_admin_topic_content($1,$2,$3)", [
    id,
    time,
    JSON.stringify(values),
  ]);
}

async function currentUpdatedAt() {
  const row = (
    await db.query<{ updated_at: Date }>(
      "select updated_at from public.bill_articles"
    )
  ).rows[0];
  return row.updated_at.toISOString();
}

describe("topic saving in real PostgreSQL", () => {
  it("atomically updates both public display sources and clears old fallback text", async () => {
    await save();
    const article = (
      await db.query<{ title: string; details: string }>(
        "select title,details from public.bill_articles"
      )
    ).rows[0];
    const proposal = (
      await db.query<{ detail: string; badge: string }>(
        'select "gikaiDetail" as detail,badge from public.proposals'
      )
    ).rows[0];
    expect(article).toEqual({ title: content.title, details: "" });
    expect(proposal).toEqual({ detail: "", badge: "安心・安全・防災" });
  });
  it("keeps publication dates, original proposal title, references and interview identities", async () => {
    await save();
    const article = (
      await db.query<{
        interview_bill_id: string;
        bill_id: number;
        proposal_id: number;
        publish_status: string;
        source_refs: unknown;
        first_published_at: Date;
      }>("select * from public.bill_articles")
    ).rows[0];
    expect(article.interview_bill_id).toBe(interviewId);
    expect(article.bill_id).toBe(1);
    expect(article.proposal_id).toBe(1);
    expect(article.publish_status).toBe("published");
    expect(article.source_refs).toEqual([{ session_id: 3, other: "保持" }]);
    expect(article.first_published_at.toISOString()).toBe(
      "2026-10-01T00:00:00.000Z"
    );
    const proposal = (
      await db.query<{ title: string }>("select title from public.proposals")
    ).rows[0];
    expect(proposal.title).toBe("元のタイトル");
  });
  it("does not replace an explicit interview association with a name match", async () => {
    const explicit = "00000000-0000-4000-8000-000000000003";
    await insertTopicBill(explicit, "別のタイトル");
    await db.query("update public.bill_articles set interview_bill_id=$1", [
      explicit,
    ]);
    await save(content, await currentUpdatedAt());
    expect(
      (
        await db.query<{ interview_bill_id: string }>(
          "select interview_bill_id from public.bill_articles"
        )
      ).rows[0].interview_bill_id
    ).toBe(explicit);
  });
  it("rejects stale edits without changing either source", async () => {
    await expect(save(content, "2026-10-01T00:00:00Z")).rejects.toThrow(
      "別の操作"
    );
    expect(
      (
        await db.query<{ details: string }>(
          "select details from public.bill_articles"
        )
      ).rows[0].details
    ).toBe("古い詳細");
  });
  it("rolls back the proposal update if the article update fails", async () => {
    await expect(
      save({ ...content, decision_date: "not-a-date" })
    ).rejects.toThrow();
    expect(
      (
        await db.query<{ detail: string }>(
          'select "gikaiDetail" as detail from public.proposals'
        )
      ).rows[0].detail
    ).toBe("古い詳細");
    expect(
      (
        await db.query<{ title: string }>(
          "select title from public.bill_articles"
        )
      ).rows[0].title
    ).toBe("元のタイトル");
  });
  it("rejects ambiguous legacy interview links", async () => {
    await insertTopicBill(
      "00000000-0000-4000-8000-000000000004",
      "元のタイトル"
    );
    await expect(save()).rejects.toThrow("複数");
  });
  it("updates the public bill_id relation even when proposal_id points elsewhere", async () => {
    await db.exec(`
      insert into public.proposals (title,"gikaiDetail") values ('別の出典','保持する詳細');
      update public.bill_articles set proposal_id=2;
    `);
    await save(content, await currentUpdatedAt());
    const result = await db.query<{ id: number; details: string }>(
      'select id,"gikaiDetail" as details from public.proposals order by id'
    );
    expect(result.rows).toEqual([
      { id: 1, details: "" },
      { id: 2, details: "保持する詳細" },
    ]);
  });
  it("updates the public source even without a provenance proposal_id", async () => {
    await db.exec("update public.bill_articles set proposal_id=null");
    await save(content, await currentUpdatedAt());
    expect(
      (
        await db.query<{ details: string }>(
          'select "gikaiDetail" as details from public.proposals'
        )
      ).rows[0].details
    ).toBe("");
  });
  it("restricts execution to the service role", async () => {
    const result = await db.query<{
      anon: boolean;
      authenticated: boolean;
      service: boolean;
    }>(`
      select
        has_function_privilege('anon','public.save_admin_topic_content(uuid,timestamptz,jsonb)','execute') as anon,
        has_function_privilege('authenticated','public.save_admin_topic_content(uuid,timestamptz,jsonb)','execute') as authenticated,
        has_function_privilege('service_role','public.save_admin_topic_content(uuid,timestamptz,jsonb)','execute') as service
    `);
    expect(result.rows[0]).toEqual({
      anon: false,
      authenticated: false,
      service: true,
    });
  });
});

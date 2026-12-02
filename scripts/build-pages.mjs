// GitHub Pages 用に、docs/ のマニュアルを公開サイトの素材（Jekyll のソース）に組み立てる。
// 元の docs/ のファイルは書き換えない。使い方: node scripts/build-pages.mjs [出力先]
//
// 公開するもの
//   /manual/        はじめての導入・公開・更新マニュアル（章ごとにページを分ける）
//   /setup/         新規自治体セットアップ手順
//   /guides/<slug>/ 運用ガイド（上級者向け）
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, posix } from "node:path";

const OUT = process.argv[2] ?? "_pages_src";
const DOCS_DIR = "docs";
const PAGES_DIR = "pages";
const REPO_BLOB_URL =
  "https://github.com/shiosasa/mirai-gikai-template/blob/main";

const MANUAL_TITLE = "はじめての導入・公開・更新マニュアル";
const GUIDES_TITLE = "運用ガイド（上級者向け）";

// docs/ のファイル名は日付が変わるので、名前の末尾で探す
const MANUAL = { match: /はじめての導入・公開・更新マニュアル\.md$/ };
const SETUP = {
  match: /新規自治体セットアップ手順\.md$/,
  title: "新規自治体セットアップ手順（技術者向け）",
  navOrder: 3,
  path: "/setup/",
};
const GUIDES = [
  { match: /全体共通ルールmaster-workflow\.md$/, slug: "master-workflow", title: "全体共通ルール（master-workflow）" },
  { match: /議事録要約ページ専用指示書committee-summary\.md$/, slug: "committee-summary", title: "議事録要約ページ専用指示書" },
  { match: /議案詳細ページ専用指示書bill-detail\.md$/, slug: "bill-detail", title: "議案詳細ページ専用指示書" },
  { match: /トピックス記事専用指示書topics-article\.md$/, slug: "topics-article", title: "トピックス記事専用指示書" },
  { match: /一般質問専用指示書general-questions\.md$/, slug: "general-questions", title: "一般質問専用指示書" },
  { match: /市長提案理由と記者会見の更新手順\.md$/, slug: "mayor-and-press", title: "市長提案理由と記者会見の更新手順" },
].map((guide, index) => ({ ...guide, navOrder: index + 1, path: `/guides/${guide.slug}/` }));

function findDoc(entry) {
  const name = readdirSync(DOCS_DIR).find((file) => entry.match.test(file));
  if (!name) throw new Error(`docs/ に ${entry.match} に一致するファイルがありません`);
  return name;
}

/** コードブロックの中かどうかを追跡しながら、行ごとに処理する */
function mapOutsideFences(body, fn) {
  let inFence = false;
  return body
    .split("\n")
    .map((line) => {
      if (/^\s*(```|~~~)/.test(line)) {
        inFence = !inFence;
        return line;
      }
      return inFence ? line : fn(line);
    })
    .join("\n");
}

/** 公開ページへの相対リンク（例: /manual/ch1/ から /setup/ → ../../setup/）。画像などのファイルは末尾に / を付けない */
function relativeLink(fromPath, toPath) {
  const rel = posix.relative(fromPath, toPath) || ".";
  return toPath.startsWith(ASSET_PREFIX) ? rel : `${rel}/`;
}

/** 画像は、サイトの assets/manual-images/ にコピーして使う */
const IMAGE_DIR = posix.join(DOCS_DIR, "images", "manual");
const ASSET_PREFIX = "/assets/manual-images/";

/**
 * Markdown のリンクを直す。
 * 公開するページへのリンクはサイト内の相対URLに、画像はサイト内のコピーに、
 * それ以外のファイルへのリンクは GitHub のURLにする。
 */
function rewriteLinks(body, fromPath, sourceDocName, docPaths) {
  return mapOutsideFences(body, (line) =>
    line.replace(/\]\((?!https?:\/\/|mailto:|#)([^)\s#]+)(#[^)\s]*)?\)/g, (all, target, hash = "") => {
      const normalized = posix.normalize(posix.join(DOCS_DIR, dirname(sourceDocName), target));
      if (normalized.startsWith(`${IMAGE_DIR}/`)) {
        return `](${relativeLink(fromPath, ASSET_PREFIX + posix.basename(normalized))})`;
      }
      const docName = posix.basename(normalized);
      const published = normalized === posix.join(DOCS_DIR, docName) ? docPaths.get(docName) : undefined;
      if (published) return `](${relativeLink(fromPath, published)}${hash})`;
      return `](${REPO_BLOB_URL}/${normalized}${hash})`;
    }),
  );
}

/** GitHub のチェックリスト記法は Jekyll では表示されないので、記号に置き換える */
function replaceTaskLists(body) {
  return body.replace(/^(\s*)- \[ \]/gm, "$1- ☐").replace(/^(\s*)- \[[xX]\]/gm, "$1- ☑");
}

/** 「5-7 章」「付録 A」などの章への言及を、その章のページへのリンクにする */
function linkChapterMentions(body, fromPath, chapterPaths) {
  return mapOutsideFences(body, (line) => {
    if (/^#{1,6} /.test(line)) return line;
    return line
      .replace(/(?<![\[\d-])(\d{1,2})(?:-\d{1,2})? ?章/g, (all, chapter) => {
        const target = chapterPaths.get(chapter);
        return target ? `[${all}](${relativeLink(fromPath, target)})` : all;
      })
      .replace(/付録 A(?![：:])/g, (all) => {
        const target = chapterPaths.get("A");
        return target ? `[${all}](${relativeLink(fromPath, target)})` : all;
      });
  });
}

/** 見出しを1段階上げる（### → ##）。コードブロックの中は変えない */
function promoteHeadings(body) {
  return mapOutsideFences(body, (line) => line.replace(/^#(#{2,5}) /, "$1 "));
}

/** 章の終わりにある区切り線（---）と、前後の空行を取り除く */
function trimSectionEdges(lines) {
  const copy = [...lines];
  while (copy.length > 0 && /^(\s*|---)$/.test(copy[copy.length - 1])) copy.pop();
  while (copy.length > 0 && /^\s*$/.test(copy[0])) copy.shift();
  return copy.join("\n");
}

const TOC = ["", "## 目次", "{: .no_toc .text-delta }", "", "1. TOC", "{:toc}", ""].join("\n");

function frontMatter(fields) {
  const lines = Object.entries(fields).map(([key, value]) => `${key}: ${value}`);
  return ["---", ...lines, "---", ""].join("\n");
}

/** 文中の {{ }} や {% %} を Jekyll(Liquid) に解釈させない */
function wrapRaw(body) {
  return `{% raw %}\n${body}\n{% endraw %}\n`;
}

function normalizeSource(source) {
  return source.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
}

/** マニュアルを「前書き」と「## の章」に分ける */
function splitManual(source) {
  const lines = normalizeSource(source).split("\n");
  const preamble = [];
  const sections = [];
  let current = null;
  let inFence = false;
  for (const line of lines) {
    if (/^\s*(```|~~~)/.test(line)) inFence = !inFence;
    const heading = !inFence ? /^## (.+)$/.exec(line) : null;
    if (heading) {
      current = { title: heading[1].trim(), lines: [] };
      sections.push(current);
    } else if (current) {
      current.lines.push(line);
    } else {
      preamble.push(line);
    }
  }
  return { preamble: trimSectionEdges(preamble), sections };
}

/** 章の見出しからページの識別子を作る（「5. …」→ 5、「付録 A：…」→ A） */
function chapterKey(title, index) {
  const number = /^(\d{1,2})\./.exec(title);
  if (number) return number[1];
  const appendix = /^付録 ([A-Z])/.exec(title);
  if (appendix) return appendix[1];
  return `x${index}`;
}

function chapterSlug(key) {
  return /^\d+$/.test(key) ? `ch${key}` : `appendix-${key.toLowerCase()}`;
}

function buildManual(source, docName, docPaths) {
  const { preamble, sections } = splitManual(source);
  const chapters = sections.map((section, index) => {
    const key = chapterKey(section.title, index);
    return { ...section, key, path: `/manual/${chapterSlug(key)}/`, navOrder: index + 1 };
  });
  const chapterPaths = new Map(chapters.map((chapter) => [chapter.key, chapter.path]));
  const files = [];

  const polish = (body, fromPath) =>
    linkChapterMentions(replaceTaskLists(rewriteLinks(body, fromPath, docName, docPaths)), fromPath, chapterPaths);

  // 目次ページ（前書き＋章の一覧）
  const h1 = /^# .+$/m.exec(preamble)?.[0] ?? `# ${MANUAL_TITLE}`;
  const intro = preamble.replace(/^# .+$/m, "").trim();
  const list = chapters.map((chapter) => `- [${chapter.title}](${chapter.path.replace("/manual/", "")})`).join("\n");
  const parentBody = [h1, "{: .no_toc }", "", polish(intro, "/manual/"), "", "## この順番で読み進めてください", "{: .no_toc }", "", list].join("\n");
  files.push({
    file: "manual.md",
    content:
      frontMatter({ title: MANUAL_TITLE, nav_order: 2, has_children: "true", permalink: "/manual/" }) +
      wrapRaw(parentBody),
  });

  // 章ごとのページ
  chapters.forEach((chapter, index) => {
    const previous = chapters[index - 1];
    const next = chapters[index + 1];
    const body = polish(promoteHeadings(trimSectionEdges(chapter.lines)), chapter.path);
    const pager = [
      previous ? `[← 前の章：${previous.title}](${relativeLink(chapter.path, previous.path)})` : "",
      next ? `[次の章：${next.title} →](${relativeLink(chapter.path, next.path)})` : "",
    ]
      .filter(Boolean)
      .join("\n\n");
    const content = [`# ${chapter.title}`, "{: .no_toc }", TOC, body, "", "---", "", pager].join("\n");
    files.push({
      file: `manual/${chapterSlug(chapter.key)}.md`,
      content:
        frontMatter({
          title: JSON.stringify(chapter.title),
          parent: MANUAL_TITLE,
          nav_order: chapter.navOrder,
          permalink: chapter.path,
        }) + wrapRaw(content),
    });
  });
  return { files, paths: chapters.map((chapter) => chapter.path) };
}

function buildSingle(entry, source, docName, docPaths, extraFields = {}) {
  let body = rewriteLinks(normalizeSource(source), entry.path, docName, docPaths);
  body = replaceTaskLists(body);
  body = body.replace(/^(# .+)$/m, `$1\n{: .no_toc }\n${TOC}`);
  return (
    frontMatter({ title: JSON.stringify(entry.title), nav_order: entry.navOrder, permalink: entry.path, ...extraFields }) +
    wrapRaw(body)
  );
}

/** 生成したリンクの行き先が、実際に作ったページにあるかを確かめる */
function assertLinksResolve(generated, publishedPaths) {
  for (const { file, content } of generated) {
    const from = /^permalink: (.+)$/m.exec(content)?.[1];
    if (!from) continue;
    for (const match of content.matchAll(/\]\(((?:\.\.?\/)[^)\s#]*)(?:#[^)]*)?\)/g)) {
      const resolved = posix.normalize(posix.join(from, match[1]));
      if (resolved.startsWith(ASSET_PREFIX)) {
        if (!existsSync(join(IMAGE_DIR, posix.basename(resolved)))) {
          throw new Error(`${file}: 画像 ${posix.basename(resolved)} が ${IMAGE_DIR}/ にありません`);
        }
        continue;
      }
      const target = resolved.replace(/\/?$/, "/");
      if (!publishedPaths.has(target)) {
        throw new Error(`${file}: リンク先 ${match[1]}（${target}）のページがありません`);
      }
    }
  }
}

function main() {
  if (!existsSync(PAGES_DIR)) throw new Error(`${PAGES_DIR}/ がありません`);
  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(OUT, { recursive: true });
  cpSync(PAGES_DIR, OUT, { recursive: true });
  if (existsSync(IMAGE_DIR)) cpSync(IMAGE_DIR, join(OUT, ASSET_PREFIX), { recursive: true });

  const manualName = findDoc(MANUAL);
  const setupName = findDoc(SETUP);
  const guideNames = GUIDES.map((guide) => findDoc(guide));

  // 公開するドキュメントの名前 → サイト内のURL（他のドキュメントからのリンクの書き換えに使う）
  const docPaths = new Map([
    [manualName, "/manual/"],
    [setupName, SETUP.path],
    ...GUIDES.map((guide, index) => [guideNames[index], guide.path]),
  ]);

  const generated = [];
  const manual = buildManual(readFileSync(join(DOCS_DIR, manualName), "utf8"), manualName, docPaths);
  generated.push(...manual.files);
  generated.push({
    file: "setup.md",
    content: buildSingle(SETUP, readFileSync(join(DOCS_DIR, setupName), "utf8"), setupName, docPaths),
  });
  GUIDES.forEach((guide, index) => {
    generated.push({
      file: `guides/${guide.slug}.md`,
      content: buildSingle(guide, readFileSync(join(DOCS_DIR, guideNames[index]), "utf8"), guideNames[index], docPaths, {
        parent: GUIDES_TITLE,
      }),
    });
  });

  const publishedPaths = new Set(["/", "/manual/", SETUP.path, "/guides/", ...manual.paths, ...GUIDES.map((guide) => guide.path)]);
  assertLinksResolve(generated, publishedPaths);

  for (const { file, content } of generated) {
    const target = join(OUT, file);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, content);
  }
  console.log(`${generated.length} ページを ${OUT}/ に作りました`);
}

main();

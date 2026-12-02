// GitHub Pages 用に、docs/ のマニュアルを公開サイトの素材（Jekyll のソース）に組み立てる。
// 元の docs/ のファイルは書き換えない。使い方: node scripts/build-pages.mjs [出力先]
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";

const OUT = process.argv[2] ?? "_pages_src";
const DOCS_DIR = "docs";
const PAGES_DIR = "pages";
const REPO_BLOB_URL = "https://github.com/shiosasa/mirai-gikai-template/blob/main";

// 公開するドキュメント。ファイル名の日付は変わるので、名前の末尾で探す
const PAGES = [
  {
    match: /はじめての導入・公開・更新マニュアル\.md$/,
    out: "manual",
    title: "はじめての導入・公開・更新マニュアル",
    navOrder: 2,
  },
  {
    match: /新規自治体セットアップ手順\.md$/,
    out: "setup",
    title: "新規自治体セットアップ手順（技術者向け）",
    navOrder: 3,
  },
];

function findDoc(page) {
  const name = readdirSync(DOCS_DIR).find((file) => page.match.test(file));
  if (!name) {
    throw new Error(`docs/ に ${page.match} に一致するファイルがありません`);
  }
  return name;
}

/** 公開ページ同士のリンクはサイト内のURLに、それ以外のファイルへのリンクはGitHubのURLに直す */
function rewriteLinks(body, docNames) {
  return body.replace(/\]\((\.\/)?([^)\s#:]+\.md)(#[^)]*)?\)/g, (all, _dot, file, hash = "") => {
    const published = PAGES.find((page) => docNames.get(page.out) === file);
    if (published) return `](../${published.out}/${hash})`;
    return `](${REPO_BLOB_URL}/${DOCS_DIR}/${file}${hash})`;
  });
}

/** GitHub のチェックリスト記法は Jekyll では表示されないので、記号に置き換える */
function replaceTaskLists(body) {
  return body.replace(/^(\s*)- \[ \]/gm, "$1- ☐").replace(/^(\s*)- \[[xX]\]/gm, "$1- ☑");
}

/** 最初の見出し（# …）の直後に、章だけの目次を入れる */
function insertToc(body) {
  const toc = ["", "{: .no_toc }", "", "## 目次", "{: .no_toc .text-delta }", "", "1. TOC", "{:toc}", ""].join("\n");
  return body.replace(/^(# .+)$/m, `$1${toc}`);
}

function buildPage(page, source, docNames) {
  let body = source.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
  body = rewriteLinks(body, docNames);
  body = replaceTaskLists(body);
  body = insertToc(body);
  const frontMatter = [
    "---",
    `title: ${page.title}`,
    `nav_order: ${page.navOrder}`,
    `permalink: /${page.out}/`,
    "---",
    "",
  ].join("\n");
  // 文中の {{ }} や {% %} を Jekyll(Liquid) に解釈させない
  return `${frontMatter}{% raw %}\n${body}\n{% endraw %}\n`;
}

function main() {
  if (!existsSync(PAGES_DIR)) throw new Error(`${PAGES_DIR}/ がありません`);
  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(OUT, { recursive: true });
  cpSync(PAGES_DIR, OUT, { recursive: true });

  const docNames = new Map(PAGES.map((page) => [page.out, findDoc(page)]));
  for (const page of PAGES) {
    const file = docNames.get(page.out);
    const source = readFileSync(join(DOCS_DIR, file), "utf8");
    writeFileSync(join(OUT, `${page.out}.md`), buildPage(page, source, docNames));
    console.log(`${DOCS_DIR}/${file} -> ${OUT}/${page.out}.md`);
  }
}

main();

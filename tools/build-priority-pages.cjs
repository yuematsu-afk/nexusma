const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.resolve(__dirname, "..");
const source = fs.readFileSync(path.join(root, "pages/news.jsx"), "utf8");
const articles = vm.runInNewContext(source.slice(0, source.indexOf("function ArticleBlock")) + ";NEWS", {}, { timeout: 5000 });
const esc = (s) => String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
function render(b, a) {
  switch (b.type) {
    case "heading": return `<h2>${esc(b.text)}</h2>`;
    case "quote": return `<blockquote>${esc(b.text)}</blockquote>`;
    case "point": return `<aside class="article-point-box"><h3>${esc(b.title)}</h3><ul>${b.items.map((v) => `<li>${esc(v)}</li>`).join("")}</ul></aside>`;
    case "checklist": return `<ul>${b.items.map((v) => `<li>${esc(v)}</li>`).join("")}</ul>`;
    case "numbered": return b.items.map((v) => `<section><h3>${esc(v.title)}</h3><p>${esc(v.text)}</p></section>`).join("");
    case "image": return a.summaryImage ? `<figure class="article-summary-figure"><img src="${esc(a.summaryImage)}" alt="${esc(a.summaryAlt)}" loading="lazy"></figure>` : "";
    case "detailImage": return `<figure class="article-summary-figure"><img src="${esc(b.src)}" alt="${esc(b.alt)}" loading="lazy"><figcaption>${esc(b.caption)}</figcaption></figure>`;
    case "source": return `<h2>参考にした公的情報</h2><ul>${b.items.map((v) => `<li><a href="${esc(v.url)}">${esc(v.label)}</a></li>`).join("")}</ul>`;
    case "related": return `<aside><h2>関連して読む</h2>${b.items.map((v) => `<p><a href="${esc(v.url)}">${esc(v.title)}</a></p>`).join("")}</aside>`;
    default: return `<p>${esc(b.text)}</p>`;
  }
}
const slugs = ["succession-local-successor-shortage", "senior-owner-retirement-planning"];
for (const slug of slugs) {
  const article = articles.find((a) => a.slug === slug);
  if (!article) throw new Error("Missing article " + slug);
  const file = path.join(root, "columns", slug, "index.html");
  let html = fs.readFileSync(file, "utf8");
  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(article.metaTitle)}</title>`)
    .replace(/<meta name="description"[^>]*>/, `<meta name="description" content="${esc(article.metaDescription)}" />`)
    .replace(/<meta property="og:title"[^>]*>/, `<meta property="og:title" content="${esc(article.metaTitle)}" />`)
    .replace(/<meta property="og:description"[^>]*>/, `<meta property="og:description" content="${esc(article.metaDescription)}" />`);
  const body = `<main class="container narrow"><article class="article-detail"><a href="/#/news">コラム一覧へ</a><h1>${esc(article.title)}</h1><p>更新：2026年12月2日</p>${article.body.map((b) => render(b, article)).join("")}<aside class="article-cta"><h2>売却を決める前に、選択肢を整理する</h2><p>後継者や引退時期が未定でも相談できます。売却・候補先への打診を決める前の段階からお知らせください。</p><a href="/#/contact">選択肢について相談する</a></aside></article></main>`;
  html = html.replace(/<div id="root">[\s\S]*?<\/div>(?=\s*<script)/, `<div id="root">${body}</div>`);
  fs.writeFileSync(file, html);
}
for (const rel of ["index.html", "owner-emergency-checklist/index.html", "columns/president-stay-after-ma/index.html", ...slugs.map((s) => `columns/${s}/index.html`)]) {
  const file = path.join(root, rel);
  let html = fs.readFileSync(file, "utf8");
  for (const entry of ["components/analytics.jsx", "pages/contact.jsx", "pages/news.jsx", "pages/owner_emergency.jsx"]) {
    html = html.replace(new RegExp(entry.replace(/\./g, "\\.") + "\\?v=[^\"\\s]+", "g"), `${entry}?v=20261202funnel`);
  }
  fs.writeFileSync(file, html);
}
console.log("Updated two priority article pages and funnel entry cache versions");

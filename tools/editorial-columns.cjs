const fs = require("node:fs");
const path = require("node:path");

const SOURCES = {
  guideline: { label: "中小企業庁：中小M&Aガイドライン（契約・情報管理・買い手調査の参考）", url: "https://www.chusho.meti.go.jp/zaimu/shoukei/m_and_a_guideline.html" },
  trouble: { label: "中小企業庁：M&Aに関するトラブルにご注意ください", url: "https://www.chusho.meti.go.jp/zaimu/shoukei/2024/240830_01.html" },
  succession: { label: "中小企業庁：事業承継を知る（承継類型の参考）", url: "https://www.chusho.meti.go.jp/zaimu/shoukei/know_business_succession.html" },
  supply: { label: "中小企業庁：事業承継を実施する（サプライチェーン事業承継の参考）", url: "https://www.chusho.meti.go.jp/zaimu/shoukei/implement_business_succession.html" },
  pmi: { label: "中小企業庁：中小PMIガイドライン（PDF）", url: "https://www.chusho.meti.go.jp/zaimu/shoukei/download/pmi_guideline.pdf" },
  price: { label: "中小企業庁：価格交渉・転嫁の支援ツール", url: "https://www.chusho.meti.go.jp/keiei/torihiki/shien_tool.html" },
  whitepaper: { label: "経済産業省：2026年版中小企業白書・小規模企業白書の公表", url: "https://www.meti.go.jp/press/2026/04/20260424005/20260424005.html" },
  support: { label: "中小企業庁：事業承継の支援策（保証・資金等の相談先）", url: "https://www.chusho.meti.go.jp/zaimu/shoukei/business_succession_support_measures.html" },
};

const escapeHtml = (value) => String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function validate(items) {
  if (items.length !== 12) throw new Error("Expected exactly 12 editorial articles");
  const slugs = new Set();
  const ids = new Set();
  const dates = new Set();
  const months = {};
  for (const item of items) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.slug) || slugs.has(item.slug) || ids.has(item.id)) throw new Error("Duplicate or invalid article identity");
    if (!/^202[67]-\d{2}-(10|24)$/.test(item.publishDate) || dates.has(item.publishDate) || new Date(item.publishDate).toISOString().slice(0, 10) !== item.publishDate) throw new Error("Invalid publication date");
    if (item.sections.length < 4 || !item.faq || !item.cta || item.points.length !== 3) throw new Error("Incomplete article " + item.slug);
    if (item.sources.some((key) => !SOURCES[key])) throw new Error("Unknown source");
    const bodyText = item.lead + item.sections.flatMap((s) => [...s.paragraphs, ...(s.items || [])]).join("") + (item.worksheet ? item.worksheet.text + item.worksheet.note + item.worksheet.items.join("") : "") + item.faq.answer;
    if (!item.worksheet || bodyText.length < 1100) throw new Error("Article too short " + item.slug);
    slugs.add(item.slug); ids.add(item.id); dates.add(item.publishDate);
    const month = item.publishDate.slice(0, 7);
    months[month] = (months[month] || 0) + 1;
  }
  if (Object.keys(months).length !== 6 || Object.values(months).some((n) => n !== 2)) throw new Error("Expected two articles per month for six months");
}

function diagram(item) {
  const lines = item.points.map((text, i) => `<g transform="translate(36 ${112 + i * 100})"><rect width="828" height="78" rx="12" fill="#ffffff"/><circle cx="40" cy="39" r="23" fill="#b38a48"/><text x="40" y="47" text-anchor="middle" fill="#ffffff" font-size="24">${i + 1}</text><text x="80" y="48" fill="#10243b" font-size="26">${escapeHtml(text)}</text></g>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 470" role="img" aria-labelledby="title desc"><title id="title">${escapeHtml(item.title)}の要点</title><desc id="desc">${escapeHtml(item.points.join("。"))}</desc><rect width="900" height="470" rx="18" fill="#f2eee6"/><g font-family="'Noto Sans JP', sans-serif"><text x="36" y="65" font-size="29" font-weight="700" fill="#10243b">判断の前に確認する3つのポイント</text>${lines}<text x="36" y="449" font-size="18" fill="#526071">NexusM&amp;A | 条件を整理して、選択肢を比較する</text></g></svg>\n`;
}

function blocks(item, publishedSlugs) {
  return [
    { type: "lead", text: item.lead },
    { type: "point", title: "この記事の要点", items: item.points },
    { type: "image" },
    ...item.sections.flatMap((s) => [
      { type: "heading", level: 2, text: s.heading },
      ...s.paragraphs.map((text) => ({ type: "paragraph", text })),
      ...(s.items ? [{ type: "checklist", items: s.items }] : []),
    ]),
    { type: "heading", level: 2, text: item.worksheet.heading },
    { type: "paragraph", text: item.worksheet.text },
    { type: "checklist", items: item.worksheet.items },
    { type: "paragraph", text: item.worksheet.note },
    { type: "heading", level: 2, text: "よくある質問" },
    { type: "point", title: item.faq.question, items: [item.faq.answer] },
    { type: "related", items: item.related.filter((slug) => publishedSlugs.has(slug)).map((slug) => ({ title: publishedSlugs.get(slug), issue: "関連テーマ", url: `/columns/${slug}/` })) },
    { type: "source", items: item.sources.map((key) => SOURCES[key]) },
    { type: "paragraph", text: "情報確認日：2026年11月30日。公的資料の紹介と、NexusM&Aによる実務上の整理・検討例を区別して記載しています。制度や契約条件は変更されることがあります。個別の法務・税務・労務判断は弁護士・税理士等へ確認してください。M&Aの成立・価格・雇用維持・保証解除を保証するものではありません。" },
  ];
}

function staticBody(item) {
  const e = escapeHtml;
  item = { ...item, sections: [...item.sections, { heading: item.worksheet.heading, paragraphs: [item.worksheet.text, item.worksheet.note], items: item.worksheet.items }] };
  return `<main class="container narrow"><article class="article-detail"><p>事業承継・M&amp;Aコラム / <time datetime="${item.publishDate}">${item.publishDate}</time></p><h1>${e(item.title)}</h1><p class="article-lead">${e(item.lead)}</p><figure class="article-summary-figure"><img src="assets/generated/editorial/${item.slug}.svg" width="900" height="470" alt="${e(item.points.join("。"))}"/><figcaption>本記事の要点を整理したNexusM&amp;Aのオリジナル図解</figcaption></figure>${item.sections.map((s) => `<h2>${e(s.heading)}</h2>${s.paragraphs.map((p) => `<p>${e(p)}</p>`).join("")}${s.items ? `<ul>${s.items.map((p) => `<li>${e(p)}</li>`).join("")}</ul>` : ""}`).join("")}<h2>よくある質問</h2><h3>${e(item.faq.question)}</h3><p>${e(item.faq.answer)}</p><aside class="article-point-box"><h2>${e(item.cta.title)}</h2><p>${e(item.cta.text)}</p><a href="/#/contact">${e(item.cta.primaryLabel)}</a></aside><h2>参考にした公的情報</h2><ul>${item.sources.map((key) => `<li><a href="${e(SOURCES[key].url)}">${e(SOURCES[key].label)}</a></li>`).join("")}</ul><p>情報確認日：2026年11月30日。実務上の整理はNexusM&amp;Aによるものです。個別の法務・税務・労務判断は専門家へ確認してください。</p><a href="/#/news">コラム一覧へ</a></article></main>`;
}

function buildEditorial(root, today) {
  const items = JSON.parse(fs.readFileSync(path.join(root, "data/editorial-2026-2027.json"), "utf8"));
  validate(items);
  const newsFile = path.join(root, "pages/news.jsx");
  let news = fs.readFileSync(newsFile, "utf8");
  const publishedSlugs = new Map(items.filter((i) => i.publishDate <= today).map((i) => [i.slug, i.title]));
  for (const slug of items.flatMap((i) => i.related)) {
    if (!items.some((i) => i.slug === slug)) {
      if (!fs.existsSync(path.join(root, "columns", slug, "index.html"))) throw new Error("Missing related page: " + slug);
      const html = fs.readFileSync(path.join(root, "columns", slug, "index.html"), "utf8");
      const title = html.match(/<title>(.*?)<\/title>/)[1].split(" | ")[0].replace(/&amp;/g, "&");
      publishedSlugs.set(slug, title);
    }
  }
  const articles = items.map((item) => ({
    id: item.id, slug: item.slug, publishDate: item.publishDate, releaseReady: item.publishDate <= today,
    tag: "コラム", date: item.publishDate.replace(/-/g, "."), title: item.title,
    metaTitle: `${item.title} | NexusM&A`, metaDescription: item.description, excerpt: item.description,
    summaryImage: `assets/generated/editorial/${item.slug}.svg`, summaryAlt: item.points.join("。"),
    summaryCaption: "本記事の要点を整理したNexusM&Aのオリジナル図解", cta: item.cta,
    consultationRole: [2103, 2112].includes(item.id) ? "buyer" : "seller",
    body: blocks(item, publishedSlugs),
  }));
  const generated = `/* EDITORIAL_START */\nconst EDITORIAL_COLUMNS = ${JSON.stringify(articles, null, 2)};\n/* EDITORIAL_END */`;
  if (!/\/\* EDITORIAL_START \*\/[\s\S]*?\/\* EDITORIAL_END \*\//.test(news)) throw new Error("Missing editorial marker");
  news = news.replace(/\/\* EDITORIAL_START \*\/[\s\S]*?\/\* EDITORIAL_END \*\//, generated);
  fs.writeFileSync(newsFile, news);
  const template = fs.readFileSync(path.join(root, "columns/president-stay-after-ma/index.html"), "utf8");
  const svgDir = path.join(root, "assets/generated/editorial");
  fs.mkdirSync(svgDir, { recursive: true });
  const sitemapFile = path.join(root, "sitemap.xml");
  let sitemap = fs.readFileSync(sitemapFile, "utf8");
  for (const item of items) {
    const published = item.publishDate <= today;
    const url = `https://sasa-eru.com/columns/${item.slug}/`;
    let html = template
      .replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(item.title)} | NexusM&amp;A</title>`)
      .replace(/<meta name="description"[^>]*>/, `<meta name="description" content="${escapeHtml(item.description)}" />`)
      .replace(/<link rel="canonical"[^>]*>/, `<link rel="canonical" href="${url}" />`)
      .replace(/<meta property="og:title"[^>]*>/, `<meta property="og:title" content="${escapeHtml(item.title)} | NexusM&amp;A" />`)
      .replace(/<meta property="og:description"[^>]*>/, `<meta property="og:description" content="${escapeHtml(item.description)}" />`)
      .replace(/<meta property="og:url"[^>]*>/, `<meta property="og:url" content="${url}" />`)
      .replace(/<meta property="og:image"[^>]*>/, '<meta property="og:image" content="https://sasa-eru.com/assets/generated/hero-advisory.webp" />')
      .replace(/\s*<meta name="robots"[^>]*>/g, "")
      .replace(/pages\/news.jsx\?v=[^"\s]+/g, "pages/news.jsx?v=20261130editorial");
    if (!published) html = html.replace("</head>", '  <meta name="robots" content="noindex, nofollow" />\n</head>');
    const schema = { "@context": "https://schema.org", "@type": "Article", headline: item.title, description: item.description, datePublished: `${item.publishDate}T00:15:00+09:00`, inLanguage: "ja", author: { "@type": "Organization", name: "NexusM&A", url: "https://sasa-eru.com/" }, publisher: { "@type": "Organization", name: "SASAERU合同会社", url: "https://sasa-eru.com/" }, mainEntityOfPage: url };
    if (published) html = html.replace("</head>", `  <script type="application/ld+json">${JSON.stringify(schema).replace(/</g, "\\u003c")}</script>\n</head>`);
    html = html.replace('<div id="root"></div>', `<div id="root">${published ? staticBody(item) : '<main class="container"><h1>公開準備中</h1><p>この記事はまだ公開されていません。</p><a href="/#/news">公開済みのコラム一覧へ</a></main>'}</div>`);
    const dir = path.join(root, "columns", item.slug);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "index.html"), html);
    fs.writeFileSync(path.join(svgDir, `${item.slug}.svg`), diagram(item));
    const escapedUrl = url.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    sitemap = sitemap.replace(new RegExp(`\\s*<url><loc>${escapedUrl}</loc><lastmod>[^<]+</lastmod></url>`), "");
    if (published) sitemap = sitemap.replace("</urlset>", `  <url><loc>${url}</loc><lastmod>${item.publishDate}</lastmod></url>\n</urlset>`);
  }
  fs.writeFileSync(sitemapFile, sitemap);
  console.log(`Editorial: ${articles.filter((a) => a.releaseReady).length}/12 released for ${today}`);
}

module.exports = { buildEditorial, validate };

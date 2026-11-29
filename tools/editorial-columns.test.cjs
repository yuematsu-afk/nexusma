const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { validate } = require("./editorial-columns.cjs");
const source = path.resolve(__dirname, "..");
const items = JSON.parse(fs.readFileSync(path.join(source, "data/editorial-2026-2027.json"), "utf8"));

function fixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "nexus-editorial-"));
  for (const dir of ["data", "tools", "pages"]) fs.mkdirSync(path.join(root, dir));
  for (const file of ["data/editorial-2026-2027.json", "data/scheduled-columns.json", "tools/editorial-columns.cjs", "tools/activate-scheduled-columns.cjs", "pages/news.jsx", "sitemap.xml"]) fs.copyFileSync(path.join(source, file), path.join(root, file));
  fs.cpSync(path.join(source, "columns"), path.join(root, "columns"), { recursive: true });
  return root;
}

function run(root, date) {
  const result = spawnSync(process.execPath, [path.join(root, "tools/activate-scheduled-columns.cjs")], { env: { ...process.env, PUBLISH_DATE: date }, encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
}

function generated(root) {
  const text = fs.readFileSync(path.join(root, "pages/news.jsx"), "utf8");
  return JSON.parse(text.match(/const EDITORIAL_COLUMNS = ([\s\S]*?);\n\/\* EDITORIAL_END/)[1]);
}

test("12 unique articles, two per month, complete content and real references", () => {
  validate(items);
  assert.equal(items[0].publishDate, "2026-12-10");
  assert.equal(items.at(-1).publishDate, "2027-05-24");
  assert.throws(() => validate([...items, items[0]]));
});

test("before first release: no visible article, no sitemap entry, noindex", () => {
  const root = fixture();
  try {
    run(root, "2026-12-09");
    assert.equal(generated(root).filter((i) => i.releaseReady).length, 0);
    const sitemap = fs.readFileSync(path.join(root, "sitemap.xml"), "utf8");
    for (const item of items) {
      assert.ok(!sitemap.includes(`/columns/${item.slug}/`));
      const html = fs.readFileSync(path.join(root, "columns", item.slug, "index.html"), "utf8");
      assert.ok(html.includes('content="noindex, nofollow"'));
      assert.ok(!html.includes(item.lead));
      assert.ok(!html.includes('"@type":"Article"'));
    }
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test("every release boundary: exactly due articles, complete static body, unique sitemap entries", () => {
  const root = fixture();
  try {
    items.forEach((item, index) => {
      run(root, item.publishDate);
      const articles = generated(root);
      assert.equal(articles.filter((a) => a.releaseReady).length, index + 1);
      const sitemap = fs.readFileSync(path.join(root, "sitemap.xml"), "utf8");
      items.forEach((entry, n) => {
        const url = `https://sasa-eru.com/columns/${entry.slug}/`;
        assert.equal(sitemap.split(`<loc>${url}</loc>`).length - 1, n <= index ? 1 : 0);
      });
      const html = fs.readFileSync(path.join(root, "columns", item.slug, "index.html"), "utf8");
      assert.ok(!html.includes('content="noindex, nofollow"'));
      assert.ok(html.includes(item.lead.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")));
      assert.ok(html.includes('"@type":"Article"'));
      assert.ok(html.includes('href="/#/contact"'));
      const article = articles.find((a) => a.slug === item.slug);
      assert.equal(article.cta.primaryLabel, item.cta.primaryLabel);
      assert.ok(fs.existsSync(path.join(root, article.summaryImage)));
      article.body.filter((b) => b.type === "related").flatMap((b) => b.items).forEach((link) => {
        const target = items.find((a) => link.url === `/columns/${a.slug}/`);
        if (target) assert.ok(target.publishDate <= item.publishDate);
      });
    });
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test("repeated run is idempotent and existing columns are retained", () => {
  const root = fixture();
  try {
    run(root, "2027-05-24");
    const first = ["pages/news.jsx", "sitemap.xml"].map((f) => fs.readFileSync(path.join(root, f), "utf8"));
    run(root, "2027-05-24");
    assert.deepEqual(["pages/news.jsx", "sitemap.xml"].map((f) => fs.readFileSync(path.join(root, f), "utf8")), first);
    assert.ok(first[1].includes("/columns/president-stay-after-ma/"));
    assert.ok(first[1].includes("/columns/owner-illness-company-management-cashflow/"));
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

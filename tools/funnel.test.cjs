const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.resolve(__dirname, "..");
const babel = require(process.env.NEXUS_BABEL || path.resolve(root, "../qa-babel.cjs"));
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
function environment() {
  const storage = new Map();
  const sessionStorage = { getItem: (k) => storage.get(k) || null, setItem: (k, v) => storage.set(k, v), removeItem: (k) => storage.delete(k) };
  const window = { location: { pathname: "/owner-emergency-checklist/", hash: "", origin: "https://sasa-eru.com", href: "https://sasa-eru.com/owner-emergency-checklist/" }, scrollTo() {} };
  const ctx = vm.createContext({ window, document: { title: "NexusM&A" }, sessionStorage, URL, Date, console });
  vm.runInContext(read("components/analytics.jsx"), ctx);
  return { ctx, window, storage, sessionStorage };
}
function form(fetchImpl) {
  const env = environment();
  env.window.NexusAnalytics.setContext("owner_emergency");
  env.sessionStorage.setItem("nexusma_diagnosis_prefill", JSON.stringify({ step: 1, data: { role: "seller", source: "owner_emergency" } }));
  let cursor = 0;
  let effects = [];
  const slots = [];
  const hooks = {
    useRef(value) { const i = cursor++; return slots[i] || (slots[i] = { current: value }); },
    useState(value) { const i = cursor++; if (!(i in slots)) slots[i] = typeof value === "function" ? value() : value; return [slots[i], (v) => { slots[i] = typeof v === "function" ? v(slots[i]) : v; }]; },
    useEffect(fn, deps) { const i = cursor++; if (!slots[i] || deps.some((v, n) => v !== slots[i][n])) { slots[i] = deps; effects.push(fn); } },
    createElement() { return null; },
  };
  Object.assign(env.ctx, { React: hooks, useState: hooks.useState, fetch: fetchImpl });
  const contact = read("pages/contact.jsx").replace("  const completeNextItems =", "  return { update, chooseRole, toggle, next, back, submitContactForm, data, step };\n  const completeNextItems =");
  vm.runInContext(babel.transform(contact, { presets: ["react"] }).code, env.ctx);
  return { ...env, render() { cursor = 0; effects = []; const view = vm.runInContext("PageContact({navigate(){}})", env.ctx); effects.forEach((f) => f()); return view; } };
}

test("all edited JSX parses", () => {
  for (const file of ["components/analytics.jsx", "pages/contact.jsx", "pages/news.jsx", "pages/owner_emergency.jsx"]) assert.ok(babel.transform(read(file), { presets: ["react"] }).code);
});

test("attribution persists, expires, and clears stale article fields; PII is omitted", () => {
  const { window, storage } = environment();
  const a = window.NexusAnalytics;
  a.setContext("column", "senior-owner-retirement-planning");
  a.trackCta("相談", "column", "contact");
  assert.equal(window.dataLayer.at(-1).entry_article, "senior-owner-retirement-planning");
  a.setContext("owner_emergency");
  a.track("contact_form_start", { name: "PRIVATE_NAME", email: "private@example.com", message: "PRIVATE_BODY", nested: { email: "private@example.com" } });
  assert.equal(window.dataLayer.at(-1).entry_article, "");
  assert.ok(!JSON.stringify(window.dataLayer).includes("private@example.com"));
  assert.ok(!JSON.stringify(window.dataLayer).includes("PRIVATE_"));
  storage.set("nexusma_analytics_context", JSON.stringify({ entry_source: "column", entry_article: "old", timestamp: Date.now() - 31 * 60 * 1000 }));
  a.track("contact_form_view");
  assert.equal(window.dataLayer.at(-1).entry_source, "direct");
  window.location.hash = "#/contact?email=private@example.com";
  window.location.href = "https://sasa-eru.com/?email=private@example.com#/contact?email=private@example.com";
  a.trackPageView("contact");
  assert.ok(!JSON.stringify(window.dataLayer.at(-1)).includes("private@example.com"));
});

test("prefill is not a start, invalid steps are blocked, first interaction starts once", () => {
  const f = form(async () => { throw Error("Unexpected real request"); });
  let v = f.render();
  assert.equal(f.window.dataLayer.filter((e) => e.event === "contact_form_start").length, 0);
  v.next();
  v = f.render();
  assert.equal(v.step, 1);
  v.update("industry", "社長不在時の対応"); v = f.render();
  v.update("timing", "早めに整理したい"); v = f.render();
  v.next(); v = f.render();
  assert.equal(v.step, 2);
  assert.equal(f.window.dataLayer.filter((e) => e.event === "contact_form_start").length, 1);
  assert.equal(f.window.dataLayer.find((e) => e.event === "contact_form_step_complete").step_number, 2);
});

test("success only follows API success; agreement and submitting guard prevent calls", async () => {
  let calls = 0;
  let finish;
  const f = form(() => { calls++; return new Promise((resolve) => { finish = resolve; }); });
  let v = f.render();
  await v.submitContactForm();
  assert.equal(calls, 0);
  v.update("agree", true); v = f.render();
  const request = v.submitContactForm();
  v = f.render(); await v.submitContactForm();
  assert.equal(calls, 1);
  assert.ok(!f.window.dataLayer.some((e) => e.event === "contact_form_submit_success"));
  finish({ ok: true, json: async () => ({ success: true }) });
  await request;
  assert.equal(f.render().step, 5);
  assert.equal(f.window.dataLayer.filter((e) => e.event === "contact_form_submit_success").length, 1);
  assert.equal(f.window.dataLayer.at(-1).entry_source, "owner_emergency");
});

test("failed submission records generic error without success or private API message", async () => {
  const f = form(async () => ({ ok: false, json: async () => ({ success: false, message: "private@example.com" }) }));
  let v = f.render(); v.update("agree", true); v = f.render();
  await v.submitContactForm();
  assert.equal(f.window.dataLayer.filter((e) => e.event === "contact_form_submit_error").length, 1);
  assert.ok(!f.window.dataLayer.some((e) => e.event === "contact_form_submit_success"));
  assert.ok(!JSON.stringify(f.window.dataLayer).includes("private@example.com"));
});

test("priority static pages match runtime title and include complete body", () => {
  const news = read("pages/news.jsx");
  const articles = vm.runInNewContext(news.slice(0, news.indexOf("function ArticleBlock")) + ";NEWS", {});
  for (const slug of ["succession-local-successor-shortage", "senior-owner-retirement-planning"]) {
    const a = articles.find((v) => v.slug === slug);
    const html = read(`columns/${slug}/index.html`);
    assert.ok(html.includes(a.metaTitle.replace(/&/g, "&amp;")));
    assert.ok(html.includes(a.body.find((b) => b.type === "lead").text.replace(/&/g, "&amp;")));
    assert.ok(!html.includes("noindex"));
  }
});

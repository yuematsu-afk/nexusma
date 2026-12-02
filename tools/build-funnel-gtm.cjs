const fs = require("node:fs");
const path = require("node:path");
const template = (key, value) => ({ type: "TEMPLATE", key, value });
const parameters = ["entry_source", "entry_article", "step_number", "cta_label", "cta_location", "destination", "route", "pdf_label", "pdf_url", "source", "prefilled", "role", "error_type"];
const variables = parameters.map((name) => ({ name: `Nexus DLV - ${name}`, type: "v", parameter: [template("name", name), { type: "INTEGER", key: "dataLayerVersion", value: "2" }] }));
const eventParameters = { type: "LIST", key: "eventParameters", list: parameters.map((name) => ({ type: "MAP", map: [template("name", name), template("value", `{{Nexus DLV - ${name}}}`)] })) };
const newEvents = ["nexus_page_view", "nexus_cta_click", "nexus_pdf_click", "contact_form_view", "contact_form_start", "contact_form_step_view", "contact_form_step_complete", "contact_form_submit_attempt", "contact_form_submit_error"];
function trigger(name, id, pattern, regex) {
  return { triggerId: id, name, type: "CUSTOM_EVENT", customEventFilter: [{ type: regex ? "MATCH_REGEX" : "EQUALS", parameter: [template("arg0", "{{_event}}"), template("arg1", pattern)] }] };
}
function tag(name, id, event, triggerId) {
  return { tagId: id, name, type: "gaawe", parameter: [template("measurementIdOverride", "G-Z9QF85NF6P"), template("eventName", event), eventParameters], firingTriggerId: [triggerId], tagFiringOption: "ONCE_PER_EVENT" };
}
const output = {
  exportFormatVersion: 2,
  containerVersion: {
    container: { name: "NexusM&A - funnel additions", publicId: "GTM-PBWXLDXG", usageContext: ["WEB"] },
    builtInVariable: [{ name: "Event", type: "EVENT" }],
    variable: variables,
    trigger: [trigger("Nexus funnel - new events", "1201", `^(${newEvents.join("|")})$`, true), trigger("Nexus funnel - completion attribution", "1202", "contact_form_submit_success", false)],
    tag: [tag("GA4 - Nexus funnel additions", "1201", "{{Event}}", "1201"), tag("GA4 - Nexus completion attribution (not a key event)", "1202", "nexus_contact_complete", "1202")],
  },
};
fs.writeFileSync(path.resolve(__dirname, "../../gtm-funnel-additions-20261202.json"), JSON.stringify(output, null, 2));
console.log("Created GTM import additions; existing success/diagnosis tags are not replaced");

/* Privacy-safe analytics event helper */

(function initNexusAnalytics() {
  window.dataLayer = window.dataLayer || [];
  const contextKey = "nexusma_analytics_context";
  const getContext = () => {
    try {
      const value = JSON.parse(sessionStorage.getItem(contextKey) || "null");
      if (!value || Date.now() - value.timestamp > 30 * 60 * 1000) return {};
      return {
        entry_source: /^[a-z_]{1,40}$/.test(value.entry_source || "") ? value.entry_source : "direct",
        entry_article: /^[a-z0-9-]{1,100}$/.test(value.entry_article || "") ? value.entry_article : "",
      };
    } catch (error) { return {}; }
  };
  const setContext = (source, slug = "") => {
    const value = {
      entry_source: /^[a-z_]{1,40}$/.test(source) ? source : "direct",
      entry_article: /^[a-z0-9-]{1,100}$/.test(slug) ? slug : "",
      timestamp: Date.now(),
    };
    try { sessionStorage.setItem(contextKey, JSON.stringify(value)); } catch (error) { /* Storage may be disabled. */ }
  };

  const safeParams = (params = {}) => {
    const blockedKeys = new Set(["name", "email", "phone", "message", "company", "position", "event", "page_path", "page_title"]);
    return Object.entries(params).reduce((acc, [key, value]) => {
      if (blockedKeys.has(key.toLowerCase())) return acc;
      if (value === undefined || value === null || value === "") return acc;
      if (!["string", "number", "boolean"].includes(typeof value)) return acc;
      if (["page_location", "pdf_url"].includes(key)) {
        try {
          const url = new URL(value, window.location.origin);
          url.search = "";
          url.hash = url.hash.split("?")[0];
          acc[key] = url.href;
        } catch (error) { /* Ignore invalid URLs. */ }
        return acc;
      }
      acc[key] = value;
      return acc;
    }, {});
  };

  const track = (eventName, params = {}) => {
    if (!eventName) return;
    window.dataLayer.push({
      event: eventName,
      page_path: window.location.pathname + window.location.hash.split("?")[0],
      page_title: document.title,
      entry_source: "direct",
      entry_article: "",
      step_number: null,
      cta_label: "",
      cta_location: "",
      destination: "",
      ...safeParams(getContext()),
      ...safeParams(params),
    });
  };

  window.NexusAnalytics = {
    track,
    setContext,
    getContext,
    trackPageView(route) {
      track("nexus_page_view", {
        route,
        page_location: window.location.href,
      });
    },
    trackCta(label, location, destination) {
      track("nexus_cta_click", {
        cta_label: label,
        cta_location: location,
        destination,
      });
    },
    trackPdf(label, href) {
      track("nexus_pdf_click", {
        pdf_label: label,
        pdf_url: href,
      });
    },
  };
})();

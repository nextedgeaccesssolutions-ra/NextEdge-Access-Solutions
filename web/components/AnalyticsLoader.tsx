"use client";

import { useEffect } from "react";

// Rybbit remains gated by the NEAS analytics-consent preference.
// Ahrefs Web Analytics is loaded independently based on the selected
// cookieless-analytics configuration; confirm applicable privacy notices
// and legal requirements before deploying this behavior in production.
const SITE_ID = "35ba1640697f";
const RYBBIT_SCRIPT_ID = "neas-rybbit";
const RYBBIT_SCRIPT_SRC = `https://app.rybbit.io/api/script.js?siteId=${SITE_ID}`;
const AHREFS_SCRIPT_ID = "neas-ahrefs-analytics";
const AHREFS_SCRIPT_SRC = "https://analytics.ahrefs.com/analytics.js";
const AHREFS_DATA_KEY = "5BqXp4p/pdzrKFpF0uWl0w";
const CONSENT_KEY = "neas_cookie_consent_v1";

function analyticsAllowed(): boolean {
  try {
    const consent = JSON.parse(localStorage.getItem(CONSENT_KEY) || "null");
    return !!consent?.analytics;
  } catch {
    return false;
  }
}

export default function AnalyticsLoader() {
  useEffect(() => {
    // Ahrefs is intentionally independent of the NEAS analytics-consent
    // toggle under the selected cookieless-analytics configuration.
    if (!document.getElementById(AHREFS_SCRIPT_ID)) {
      const ahrefs = document.createElement("script");
      ahrefs.id = AHREFS_SCRIPT_ID;
      ahrefs.src = AHREFS_SCRIPT_SRC;
      ahrefs.dataset.key = AHREFS_DATA_KEY;
      ahrefs.async = true;
      document.head.appendChild(ahrefs);
    }
  }, []);

  useEffect(() => {
    const injectRybbit = () => {
      if (!analyticsAllowed()) return;
      if (document.getElementById(RYBBIT_SCRIPT_ID)) return;

      const rybbit = document.createElement("script");
      rybbit.id = RYBBIT_SCRIPT_ID;
      rybbit.src = RYBBIT_SCRIPT_SRC;
      rybbit.defer = true;
      document.head.appendChild(rybbit);
    };

    injectRybbit();
    window.addEventListener("neas:consent-updated", injectRybbit);
    return () => window.removeEventListener("neas:consent-updated", injectRybbit);
  }, []);

  return null;
}

"use client";

import { useEffect } from "react";

// Analytics scripts load on every route only after the visitor grants
// analytics consent through the NEAS cookie preferences.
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
    const inject = () => {
      if (!analyticsAllowed()) return;

      if (!document.getElementById(RYBBIT_SCRIPT_ID)) {
        const rybbit = document.createElement("script");
        rybbit.id = RYBBIT_SCRIPT_ID;
        rybbit.src = RYBBIT_SCRIPT_SRC;
        rybbit.defer = true;
        document.head.appendChild(rybbit);
      }

      if (!document.getElementById(AHREFS_SCRIPT_ID)) {
        const ahrefs = document.createElement("script");
        ahrefs.id = AHREFS_SCRIPT_ID;
        ahrefs.src = AHREFS_SCRIPT_SRC;
        ahrefs.dataset.key = AHREFS_DATA_KEY;
        ahrefs.async = true;
        document.head.appendChild(ahrefs);
      }
    };

    inject();
    window.addEventListener("neas:consent-updated", inject);
    return () => window.removeEventListener("neas:consent-updated", inject);
  }, []);

  return null;
}

"use client";

import { useEffect } from "react";

// Rybbit loads on every route only after the visitor grants analytics consent
// through the NEAS cookie preferences. Ahrefs Web Analytics is cookieless and
// is loaded unconditionally from app/layout.tsx (outside this component), so
// it is intentionally not injected here. Confirm the site's privacy notices
// cover Ahrefs Web Analytics before relying on this in production.
const SITE_ID = "35ba1640697f";
const RYBBIT_SCRIPT_ID = "neas-rybbit";
const RYBBIT_SCRIPT_SRC = `https://app.rybbit.io/api/script.js?siteId=${SITE_ID}`;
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

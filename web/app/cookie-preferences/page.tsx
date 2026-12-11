import type { Metadata } from "next";
import CookiePreferencesPanel from "@/components/CookiePreferencesPanel";

export const metadata: Metadata = {
  title: "Cookie Preferences",
  description: "Turn optional analytics and marketing cookies on or off, or withdraw your consent, for the NextEdge Access Solutions (NEAS) website.",
  alternates: { canonical: "/cookie-preferences" },
  // A settings control, not content to rank: keep it out of search results
  // (this also clears the audit's thin-content warning) but let crawlers follow its links.
  robots: { index: false, follow: true },
};

export default function CookiePreferencesPage() {
  return <CookiePreferencesPanel />;
}

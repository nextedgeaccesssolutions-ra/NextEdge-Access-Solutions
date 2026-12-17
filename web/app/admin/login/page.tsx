import AuthForm from "@/components/AuthForm";
export const metadata = { title: "Admin Login — NEAS", description: "Authorized NEAS staff sign-in portal.", robots: { index: false, follow: false } };

const messages: Record<string, string> = {
  unavailable: "Google administrator sign-in is not configured yet. Use your existing email and password.",
  cancelled: "Google sign-in was cancelled.",
  expired: "Your Google sign-in session expired. Please try again.",
  verification: "Google could not verify this sign-in. Please try again.",
  denied: "This Google account is not authorized for NEAS administrator access.",
};

export default async function AdminLogin({ searchParams }: { searchParams: Promise<{ google_error?: string }> }) {
  const { google_error } = await searchParams;
  const googleError = google_error ? messages[google_error] || "Google sign-in could not be completed." : "";
  return <div className="wrap" style={{ padding: "50px 20px" }}>
    <div style={{ textAlign: "center", marginBottom: 22 }}><div className="eyebrow">Staff only</div><h1>Admin log in</h1><p className="muted">Manage prices, orders and customers.</p></div>
    <div className="card" style={{ maxWidth: 440, margin: "0 auto 12px", display: "grid", gap: 12 }}>
      <a className="sso sso-g" href="/api/auth/admin/google" style={{ justifyContent: "center" }}>
        <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
        Continue with Google
      </a>
      {googleError && <p className="err" role="alert">{googleError}</p>}
      <div className="sso-or"><span>or use your existing login</span></div>
    </div>
    <AuthForm portal="admin" next="/admin" />
    <p className="muted" style={{ maxWidth: 440, margin: "12px auto 0", textAlign: "center", fontSize: 14 }}>First time signing in since the move to the new sign-in system? Use <a href="/forgot-password">Forgot password</a> with your admin email to set a password, or use Continue with Google.</p>
  </div>;
}

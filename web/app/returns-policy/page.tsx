import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Return & Refund Policy — NextEdge Access Solutions (NEAS)",
  description: "NextEdge Access Solutions (NEAS) return and refund policy for products bought from our online store.",
  alternates: { canonical: "/returns-policy" },
};

export default function ReturnsPolicy() {
  return <article className="wrap" style={{ maxWidth: 860, paddingTop: 42, paddingBottom: 40, lineHeight: 1.75 }}>
    <div className="eyebrow">Legal</div>
    <h1>Return &amp; Refund Policy</h1>
    <p><b>NextEdge Access Solutions (NEAS) OPC</b></p>
    <p><b>Effective date:</b> December 10, 2026 · <b>Last updated:</b> December 10, 2026</p>
    <h2>1. No returns</h2>
    <p>NEAS does not accept returns or exchanges on products bought from our online store at <a href="https://www.nextedge-access-solutions.com/store">nextedge-access-solutions.com/store</a>. All sales are final. This applies to all countries we ship to.</p>
    <h2>2. Refunds</h2>
    <p>Because we do not accept returns, we do not issue refunds for change of mind. Nothing in this policy limits any rights you have under the consumer laws that apply to you.</p>
    <h2>3. Problems with your order</h2>
    <p>If your order arrives wrong, damaged or incomplete, contact us with your order number and photos and we will review it.</p>
    <h2>4. Contact NEAS</h2>
    <p>Email <a href="mailto:info@nextedge-access-solutions.com">info@nextedge-access-solutions.com</a> with the subject “ORDER CONCERN”.</p>
    <p><b>NextEdge Access Solutions (NEAS) OPC</b><br/>Marilao, Bulacan, Philippines<br/>+63 991 426 5886</p>
  </article>;
}

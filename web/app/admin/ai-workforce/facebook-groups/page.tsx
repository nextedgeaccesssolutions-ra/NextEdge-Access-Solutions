import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import FacebookGroupsClient from "./FacebookGroupsClient";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Facebook Group Acquisition | NEAS AI Workforce",
  robots: { index: false, follow: false },
};

export default async function FacebookGroupsPage() {
  const user = await getUser();
  if (!user || user.role !== "admin") redirect("/admin/login");
  return <FacebookGroupsClient />;
}

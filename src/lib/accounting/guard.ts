import { notFound, redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { userHasAdminRole } from "@/lib/requireAdmin";
import { getSession } from "@/lib/session";

/** Accounting pages: missing or non-admin sessions look like the page does not exist. */
export async function requireAccountingPage(): Promise<void> {
  const session = await getSession();
  if (!session.user) notFound();
  if (!(await userHasAdminRole(session.user.id, session.user.email))) notFound();
  if (session.user.mustChangePassword) redirect("/admin/change-password");
}

export async function accountingApiDenied(): Promise<NextResponse | null> {
  const session = await getSession();
  if (!session.user || session.user.mustChangePassword) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  if (!(await userHasAdminRole(session.user.id, session.user.email))) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return null;
}

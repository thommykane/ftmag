import type { Metadata } from "next";
import { AccountingShell } from "@/components/accounting/AccountingShell";
import { requireAccountingPage } from "@/lib/accounting/guard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Accounting",
  robots: { index: false, follow: false, nocache: true },
};

export default async function AccountingLayout({ children }: { children: React.ReactNode }) {
  await requireAccountingPage();
  return <AccountingShell>{children}</AccountingShell>;
}

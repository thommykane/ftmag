"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_LINKS } from "@/lib/accounting/categories";

export function AccountingShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="fixed inset-0 z-[80] overflow-auto bg-white text-black" style={{ fontFamily: "ui-sans-serif, system-ui, sans-serif" }}>
      <div className="mx-auto flex min-h-full max-w-7xl">
        <aside className="hidden w-56 shrink-0 border-r border-neutral-200 px-5 py-8 md:block">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-neutral-500">Private books</p>
          <h1 className="mt-2 text-xl font-semibold tracking-tight">Accounting</h1>
          <nav className="mt-8 space-y-1">
            {NAV_LINKS.map((item) => {
              const active = item.href === "/admin/accounting" ? pathname === item.href : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`block rounded px-2 py-1.5 text-sm ${active ? "bg-black text-white" : "text-neutral-700 hover:bg-neutral-100"}`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <Link href="/admin" className="mt-10 block text-xs text-neutral-500 underline">
            Back to admin
          </Link>
        </aside>
        <div className="min-w-0 flex-1 px-4 py-6 md:px-8 md:py-8">
          <div className="mb-6 flex gap-2 overflow-x-auto md:hidden">
            {NAV_LINKS.map((item) => (
              <Link key={item.href} href={item.href} className="shrink-0 rounded border border-neutral-300 px-2 py-1 text-xs">
                {item.label}
              </Link>
            ))}
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}

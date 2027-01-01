"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, useCallback, useEffect, useState } from "react";
import { BannerRotator } from "@/components/BannerRotator";
import { VideoBackground } from "@/components/VideoBackground";
import type { AdBannerDTO } from "@/lib/banners/queries";

function isNavActive(href: string, pathname: string): boolean {
  if (!href || href === "#") return false;
  if (href === "/") return pathname === "/";
  if (href === "/top-destinations") {
    return pathname === "/top-destinations" || pathname.startsWith("/visit/");
  }
  if (href === "/top-restaurants") {
    return pathname === "/top-restaurants" || pathname.startsWith("/top-restaurants/");
  }
  if (href === "/featured-articles") {
    return pathname === "/featured-articles" || pathname.startsWith("/featured-articles/");
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

const NAV_ITEMS: { label: string; href: string; ready: boolean; random?: boolean }[] = [
  { label: "Welcome", href: "/", ready: true },
  { label: "Our Magazine", href: "/magazines", ready: true },
  { label: "Featured Articles", href: "/featured-articles", ready: true },
  { label: "Discover & Explore", href: "/discover", ready: true, random: true },
  { label: "Top Destinations", href: "/top-destinations", ready: true },
  { label: "Top Restaurants", href: "/top-restaurants", ready: true },
  { label: "Top Chefs", href: "/top-chefs", ready: true },
  { label: "Vacation in a Box", href: "#", ready: false },
  { label: "Plan Your Trip", href: "#", ready: false },
  { label: "Our Products", href: "#", ready: false },
  { label: "Advertise", href: "#", ready: false },
];

function NavButton({
  label,
  href,
  active,
  ready,
  random,
  onNavigate,
}: {
  label: string;
  href: string;
  active: boolean;
  ready: boolean;
  random?: boolean;
  onNavigate?: () => void;
}) {
  const base =
    "block w-full min-w-0 rounded border px-3 py-2.5 text-left text-[11px] uppercase leading-snug tracking-[0.12em] transition lg:px-2.5 lg:py-2 lg:text-[10px] lg:leading-none lg:tracking-[0.1em]";
  const activeCls =
    "border-[#c9a227]/80 bg-white/10 text-white shadow-[inset_0_0_20px_rgba(201,162,39,0.06)]";
  const idleCls =
    "border-transparent text-white hover:border-white/20 hover:bg-white/5 hover:text-white";

  if (ready && random) {
    return (
      <a href={href} title={label} className={`${base} ${idleCls}`} onClick={onNavigate}>
        {label}
      </a>
    );
  }

  if (ready) {
    return (
      <Link href={href} title={label} className={`${base} ${active ? activeCls : idleCls}`} onClick={onNavigate}>
        {label}
      </Link>
    );
  }

  return (
    <button
      type="button"
      title="Coming soon"
      className={`${base} cursor-default border-transparent text-white/45`}
      disabled
    >
      {label}
    </button>
  );
}

const adminLinkClass =
  "block w-full text-center text-[10px] uppercase tracking-[0.22em] text-[#c9a227]/90 underline decoration-[#c9a227]/45 underline-offset-[3px] transition hover:text-[#e8d48b] hover:decoration-[#e8d48b]/55";

const loginBtnClass =
  "block w-full rounded border-2 border-[#c9a227] bg-[#6E0F1F] px-3 py-2 text-center text-[11px] font-semibold uppercase tracking-[0.2em] text-white shadow-[0_4px_20px_rgba(0,0,0,0.35)] transition hover:bg-[#5a0c19] hover:shadow-[0_0_22px_rgba(201,162,39,0.25)]";

const logoutBtnClass =
  "w-full rounded border-2 border-white/40 bg-black/40 px-3 py-2 text-center text-[11px] font-semibold uppercase tracking-[0.18em] text-white backdrop-blur-sm transition hover:border-[#c9a227]/50 hover:bg-black/55";

function useAuthUser() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<{ email: string } | null>(null);

  const refreshMe = useCallback(() => {
    void fetch("/api/auth/me", { credentials: "same-origin", cache: "no-store" })
      .then((r) => r.json())
      .then((d: { user?: { email: string } | null }) => {
        setUser(d.user ?? null);
      })
      .catch(() => setUser(null));
  }, []);

  useEffect(() => {
    refreshMe();
  }, [pathname, refreshMe]);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" });
    setUser(null);
    router.refresh();
  }

  return { user, logout, pathname };
}

function SidebarAuthBlock() {
  const { user, logout, pathname } = useAuthUser();
  const adminActive = pathname.startsWith("/admin");

  return (
    <div className="mb-3 flex flex-col gap-2">
      {user ? (
        <>
          <Link
            href="/admin"
            className={`${adminLinkClass} ${adminActive ? "text-[#e8d48b]" : ""}`}
          >
            Admin
          </Link>
          <button type="button" onClick={() => void logout()} className={logoutBtnClass}>
            Log out
          </button>
        </>
      ) : (
        <Link href="/admin/login" className={loginBtnClass}>
          Login
        </Link>
      )}
    </div>
  );
}

function CompactAuth({ onNavigate }: { onNavigate?: () => void }) {
  const { user, logout, pathname } = useAuthUser();
  const adminActive = pathname.startsWith("/admin");

  if (user) {
    return (
      <div className="flex items-center gap-2">
        <Link
          href="/admin"
          onClick={onNavigate}
          className={`text-[10px] uppercase tracking-[0.16em] text-[#c9a227]/90 underline decoration-[#c9a227]/45 underline-offset-2 ${adminActive ? "text-[#e8d48b]" : ""}`}
        >
          Admin
        </Link>
        <button
          type="button"
          onClick={() => void logout()}
          className="rounded border border-white/40 bg-black/40 px-2.5 py-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-white"
        >
          Log out
        </button>
      </div>
    );
  }

  return (
    <Link
      href="/admin/login"
      onClick={onNavigate}
      className="rounded border-2 border-[#c9a227] bg-[#6E0F1F] px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-white shadow-[0_4px_16px_rgba(0,0,0,0.35)]"
    >
      Login
    </Link>
  );
}

export function SiteChrome({
  children,
  banners = [],
}: {
  children: ReactNode;
  banners?: AdBannerDTO[];
}) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  return (
    <div className="relative min-h-dvh overflow-x-clip">
      <VideoBackground />

      <header className="sticky top-0 z-40 border-b border-[#6e0f1f]/70 bg-black/80 px-3 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))] backdrop-blur-md lg:hidden">
        <div className="flex items-center justify-between gap-3">
          <Link href="/" className="flex min-w-0 items-center gap-2" aria-label="Food and Travel Magazine home">
            <Image
              src="/logo.png"
              alt="Food and Travel Magazine"
              width={72}
              height={72}
              className="h-14 w-14 shrink-0 object-contain opacity-95 drop-shadow-[0_0_16px_rgba(0,0,0,0.45)] sm:h-16 sm:w-16"
              priority
            />
            <span className="hidden min-w-0 truncate text-[10px] uppercase tracking-[0.28em] text-white/80 sm:block">
              Eat. Stay. Explore.
            </span>
          </Link>
          <div className="flex shrink-0 items-center gap-2">
            <CompactAuth />
            <button
              type="button"
              className="inline-flex h-11 w-11 items-center justify-center rounded border border-white/25 bg-black/40 text-white"
              aria-expanded={menuOpen}
              aria-controls="mobile-site-menu"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              onClick={() => setMenuOpen((open) => !open)}
            >
              <span className="sr-only">{menuOpen ? "Close menu" : "Open menu"}</span>
              <span aria-hidden className="flex flex-col gap-1.5">
                <span className={`block h-0.5 w-5 bg-white transition ${menuOpen ? "translate-y-2 rotate-45" : ""}`} />
                <span className={`block h-0.5 w-5 bg-white transition ${menuOpen ? "opacity-0" : ""}`} />
                <span className={`block h-0.5 w-5 bg-white transition ${menuOpen ? "-translate-y-2 -rotate-45" : ""}`} />
              </span>
            </button>
          </div>
        </div>
      </header>

      {menuOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Site menu">
          <button
            type="button"
            className="absolute inset-0 bg-black/70"
            aria-label="Close menu"
            onClick={() => setMenuOpen(false)}
          />
          <nav
            id="mobile-site-menu"
            className="absolute inset-y-0 right-0 flex w-[min(100%,20rem)] flex-col overflow-y-auto border-l border-[#6e0f1f]/80 bg-[#0a0506] px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))] shadow-[-16px_0_40px_rgba(0,0,0,0.45)]"
            aria-label="Primary navigation"
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <p className="text-[10px] uppercase tracking-[0.28em] text-white/70">Menu</p>
              <button
                type="button"
                className="rounded border border-white/25 px-3 py-2 text-[10px] uppercase tracking-[0.16em] text-white"
                onClick={() => setMenuOpen(false)}
              >
                Close
              </button>
            </div>
            <div className="mb-4">
              <CompactAuth onNavigate={() => setMenuOpen(false)} />
            </div>
            <div className="space-y-1.5">
              {NAV_ITEMS.map((item) => (
                <NavButton
                  key={item.label}
                  label={item.label}
                  href={item.href}
                  ready={item.ready}
                  random={item.random}
                  active={item.ready && isNavActive(item.href, pathname)}
                  onNavigate={() => setMenuOpen(false)}
                />
              ))}
            </div>
          </nav>
        </div>
      ) : null}

      <div className="relative z-10 mx-auto flex min-h-dvh max-w-[1920px]">
        <nav
          className="hidden w-64 min-w-0 shrink-0 flex-col gap-1 p-4 text-white lg:sticky lg:top-0 lg:flex lg:h-dvh lg:overflow-y-auto xl:w-72"
          aria-label="Primary navigation"
        >
          <div className="mb-3 flex w-full flex-col items-center gap-2">
            <Image
              src="/logo.png"
              alt=""
              width={160}
              height={160}
              className="h-[140px] w-[140px] object-contain opacity-95 drop-shadow-[0_0_20px_rgba(0,0,0,0.45)] xl:h-[175px] xl:w-[175px]"
              priority
            />
            <p className="text-center text-[10px] font-normal uppercase tracking-[0.42em] text-white/90">
              Eat. Stay. Explore.
            </p>
          </div>

          <SidebarAuthBlock />

          <div className="min-w-0 space-y-1">
            {NAV_ITEMS.map((item) => (
              <NavButton
                key={item.label}
                label={item.label}
                href={item.href}
                ready={item.ready}
                random={item.random}
                active={item.ready && isNavActive(item.href, pathname)}
              />
            ))}
          </div>
        </nav>

        <main className="flex min-h-dvh min-w-0 flex-1 flex-col gap-4 px-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-4 lg:px-2 lg:pb-6 lg:pt-4">
          {banners.length > 0 ? <BannerRotator banners={banners} /> : null}
          {children}
        </main>
      </div>
    </div>
  );
}

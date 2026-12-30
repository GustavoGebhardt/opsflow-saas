"use client";

import { Boxes, ChartNoAxesColumn, MoreHorizontal, ReceiptText, Search, Users } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { roleLabel } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import { screens } from "@/lib/screens";
import { useCanWrite, useSession } from "@/lib/session";
import { CommandMenu } from "./CommandMenu";
import { LanguageButton } from "./ui";

/** The four screens a thumb needs on the shop floor. The rest sit under "Mais". */
const thumbBar = [
  { href: "/dashboard", key: "dashboard", icon: ChartNoAxesColumn },
  { href: "/orders", key: "orders", icon: ReceiptText },
  { href: "/inventory", key: "inventory", icon: Boxes },
  { href: "/customers", key: "customers", icon: Users },
] as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, ready, logout } = useSession();
  const { t, locale } = useI18n();
  const canWrite = useCanWrite();
  const pathname = usePathname();
  const router = useRouter();
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (ready && !user) router.replace("/login");
  }, [ready, user, router]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearching(true);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (!ready || !user) {
    return <div className="grid min-h-dvh place-items-center text-soft" role="status">{t("loading")}</div>;
  }

  return (
    <div className="max-md:pb-24">
      <header className="no-print sticky top-0 z-20 bg-ground/95">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-2 px-4 md:px-8 xl:px-14">
          <Link href="/dashboard" className="mr-4 text-[1.0625rem] font-semibold tracking-[-0.03em] lg:mr-7">OpsFlow</Link>
          <nav className="hidden md:flex" aria-label={t("goTo")}>
            {screens.map((screen) => {
              const active = pathname.startsWith(screen.href);
              return (
                <Link
                  key={screen.href}
                  href={screen.href}
                  aria-current={active ? "page" : undefined}
                  className={`rounded-md px-2.5 py-2 lg:px-3.5 ${active ? "font-medium text-ink" : "text-soft hover:text-ink"}`}
                >
                  {t(screen.key)}
                </Link>
              );
            })}
          </nav>
          <div className="ml-auto flex items-center gap-2 lg:gap-3">
            <button type="button" onClick={() => setSearching(true)} aria-label={t("searchHint")} className="flex min-h-10 items-center gap-2 rounded-md px-2 text-soft hover:text-ink">
              <Search size={20} aria-hidden className="lg:hidden" />
              <span className="hidden lg:inline">{t("search")}</span>
              <kbd className="hidden rounded-[5px] border border-line-strong px-1.5 py-0.5 font-sans text-xs font-medium lg:inline">⌘K</kbd>
            </button>
            {canWrite && <Link href="/orders/new" className="btn btn-primary">{t("newOrder")}</Link>}
            <button type="button" popoverTarget="account" aria-label={t("account")} className="btn btn-line !hidden !min-h-10 !px-2.5 md:!inline-flex">
              {initials(user.name)}
            </button>
          </div>
        </div>
      </header>

      <div
        id="account"
        popover="auto"
        className="raised inset-x-0 top-auto bottom-0 m-0 w-full p-5 max-md:rounded-b-none md:inset-x-auto md:top-15 md:right-8 md:bottom-auto md:w-76"
      >
        <p className="font-semibold">{user.name}</p>
        <p className="text-soft">{roleLabel(user.role, locale)}, {user.companyName}</p>
        <div className="mt-4 grid gap-1 border-t border-line pt-2 md:hidden">
          {screens
            .filter((screen) => !thumbBar.some((item) => item.href === screen.href))
            .map((screen) => (
              <Link key={screen.href} href={screen.href} className="flex min-h-12 items-center border-b border-line" onClick={closeAccount}>{t(screen.key)}</Link>
            ))}
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <LanguageButton className="btn btn-line" />
          <button type="button" className="btn btn-line" onClick={logout}>{t("logout")}</button>
        </div>
      </div>

      <main className="mx-auto max-w-[1440px] px-4 pt-5 pb-16 md:px-8 md:pt-8 xl:px-14">{children}</main>

      <nav className="no-print fixed inset-x-0 bottom-0 z-10 grid grid-cols-5 border-t border-line bg-paper pb-[env(safe-area-inset-bottom)] md:hidden" aria-label={t("goTo")}>
        {thumbBar.map(({ href, key, icon: Icon }) => {
          const active = pathname.startsWith(href);
          return (
            <Link key={href} href={href} aria-current={active ? "page" : undefined} className={`grid min-h-16 content-center justify-items-center gap-1 text-xs ${active ? "font-medium" : "text-soft"}`}>
              <Icon size={21} strokeWidth={active ? 2.2 : 1.7} aria-hidden />
              {t(key)}
            </Link>
          );
        })}
        <button type="button" popoverTarget="account" className="grid min-h-16 content-center justify-items-center gap-1 text-xs text-soft">
          <MoreHorizontal size={21} strokeWidth={1.7} aria-hidden />
          {t("more")}
        </button>
      </nav>

      {searching && <CommandMenu onClose={() => setSearching(false)} />}
    </div>
  );
}

function closeAccount() {
  document.getElementById("account")?.hidePopover();
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return `${parts[0]?.[0] ?? ""}${parts.length > 1 ? parts[parts.length - 1][0] : ""}`.toUpperCase();
}

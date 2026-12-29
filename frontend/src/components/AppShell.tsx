"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Boxes,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Menu,
  ShoppingBag,
  Users,
  UserRound,
  X,
} from "lucide-react";
import { roleLabel } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import { useSession } from "@/lib/session";

const links = [
  { href: "/dashboard", key: "dashboard" as const, icon: LayoutDashboard },
  { href: "/inventory", key: "inventory" as const, icon: Boxes },
  { href: "/customers", key: "customers" as const, icon: Users },
  { href: "/orders", key: "orders" as const, icon: ShoppingBag },
  { href: "/billing", key: "billing" as const, icon: CreditCard },
  { href: "/users", key: "users" as const, icon: UserRound },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, ready, logout } = useSession();
  const { t, locale, toggle } = useI18n();
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (ready && !user) router.replace("/login");
  }, [ready, user, router]);

  if (!ready || !user) {
    return <div className="grid min-h-screen place-items-center text-[var(--ink-soft)]">{t("loading")}</div>;
  }

  const nav = (
    <nav className="flex flex-col gap-1">
      {links.map((link) => {
        const Icon = link.icon;
        const active = pathname.startsWith(link.href);
        return (
          <Link
            key={link.href}
            href={link.href}
            onClick={() => setOpen(false)}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm ${
              active ? "bg-white/10 text-white" : "text-white/70 hover:bg-white/5 hover:text-white"
            }`}
          >
            <Icon size={18} />
            {t(link.key)}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[260px_1fr]">
      <aside className="hidden bg-[var(--sidebar)] p-5 text-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col">
        <div className="mb-8">
          <div className="display text-2xl">OpsFlow</div>
          <p className="mt-1 text-sm text-white/60">{user.companyName}</p>
        </div>
        {nav}
        <div className="mt-auto space-y-3 pt-8 text-sm text-white/70">
          <div>
            <div className="text-white">{user.name}</div>
            <div>{roleLabel(user.role, locale)}</div>
          </div>
          <button className="btn btn-on-dark w-full" onClick={toggle}>
            {locale === "pt-BR" ? "English" : "Português"}
          </button>
          <button
            className="flex items-center gap-2 text-white/70 hover:text-white"
            onClick={() => {
              logout();
              router.replace("/login");
            }}
          >
            <LogOut size={16} /> {t("logout")}
          </button>
        </div>
      </aside>

      <div className="flex min-h-screen flex-col">
        <header className="flex items-center justify-between border-b border-[var(--line)] bg-[var(--card)] px-4 py-3 lg:hidden">
          <div className="display text-xl">OpsFlow</div>
          <button onClick={() => setOpen((v) => !v)} aria-label="Menu">
            {open ? <X /> : <Menu />}
          </button>
        </header>
        {open && (
          <div className="space-y-4 bg-[var(--sidebar)] p-4 text-white lg:hidden">
            <p className="text-sm text-white/60">{user.companyName}</p>
            {nav}
            <button className="btn btn-on-dark w-full" onClick={toggle}>
              {locale === "pt-BR" ? "English" : "Português"}
            </button>
            <button
              className="flex items-center gap-2 text-sm text-white/70"
              onClick={() => {
                logout();
                router.replace("/login");
              }}
            >
              <LogOut size={16} /> {t("logout")}
            </button>
          </div>
        )}
        <main className="flex-1 p-4 md:p-8">{children}</main>
      </div>
    </div>
  );
}

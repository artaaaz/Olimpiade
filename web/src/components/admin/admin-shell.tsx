"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { adminNavGroups, type AdminNavGroup } from "@/lib/navigation";
import { adminNotifications } from "@/lib/sample/admin";
import { Icon } from "@/components/ui/icon";
import { cx } from "@/components/ui/primitives";
import { logout } from "@/server/auth/actions";
import { AccountMenu, NotificationBell } from "@/components/layout/page-header";
import { ThemeToggle } from "@/components/theme-toggle";
import { roleLabel, useSessionUser } from "@/components/layout/session-user";
import { ToastProvider } from "./kit";

/**
 * Shell panel admin (FSD D.4) — terpisah dari area peserta:
 * sidebar navy berkelompok (bisa diciutkan), top bar gelap, laci di HP.
 */

// "/admin" hanya aktif persis di dashboard; halaman lain pakai awalan.
const isActive = (pathname: string, href: string) =>
  href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(href + "/");

function useGroups(): AdminNavGroup[] {
  const user = useSessionUser();
  const isSuper = user.role === "SUPER_ADMIN";
  const isStaff = isSuper || user.role === "ADMIN";
  return adminNavGroups
    .map((g) => ({ ...g, items: g.items.filter((i) => (isSuper || !i.superOnly) && (isStaff || !i.staffOnly)) }))
    .filter((g) => g.items.length > 0);
}

function AdminNavList({
  collapsed = false,
  onNavigate,
  pillId,
}: {
  collapsed?: boolean;
  onNavigate?: () => void;
  pillId: string;
}) {
  const pathname = usePathname();
  const groups = useGroups();
  const reduce = useReducedMotion();
  return (
    <div className="flex flex-col gap-4">
      {groups.map((g) => (
        <div key={g.title} className="flex flex-col gap-0.5">
          {collapsed ? (
            <span aria-hidden className="mx-auto mb-1 h-px w-6 bg-white/15" />
          ) : (
            <span className="px-3 pb-1 text-[11px] font-semibold tracking-[0.08em] text-white/45 uppercase">
              {g.title}
            </span>
          )}
          {g.items.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                aria-label={collapsed ? item.label : undefined}
                title={collapsed ? item.label : undefined}
                className={cx(
                  "relative flex min-h-11 items-center gap-3 rounded-2xl text-sm font-medium transition-colors",
                  collapsed ? "mx-auto size-12 justify-center" : "px-3",
                  active ? "text-brand-navy" : "text-white/70 hover:bg-white/8 hover:text-white",
                )}
              >
                {active && (
                  <motion.span
                    layoutId={pillId}
                    className="absolute inset-0 rounded-2xl bg-brand-lime"
                    transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 36 }}
                  />
                )}
                <Icon name={item.icon} size={20} className="relative flex-none" />
                {!collapsed && <span className="relative truncate">{item.label}</span>}
                {!collapsed && item.superOnly && (
                  <span
                    className={cx(
                      "relative ml-auto rounded-full px-1.5 py-0.5 text-[10px] font-semibold",
                      active ? "bg-brand-navy/10" : "bg-white/10 text-white/60",
                    )}
                  >
                    SA
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      ))}
    </div>
  );
}

function Brand({ showText = true }: { showText?: boolean }) {
  return (
    <Link href="/admin" className="flex min-w-0 items-center gap-2.5" aria-label="Panel Admin, ke Dashboard">
      <span className="flex size-10 flex-none items-center justify-center rounded-[12px] bg-brand-lime text-[14px] font-semibold text-brand-navy">
        AC
      </span>
      {showText && (
        <span className="flex min-w-0 flex-col leading-tight">
          <span className="truncate text-[15px] font-semibold tracking-tight">Panel Admin</span>
          <span className="truncate text-xs text-white/55">Aksara Champion</span>
        </span>
      )}
    </Link>
  );
}

function UserFoot({ compact = false }: { compact?: boolean }) {
  const user = useSessionUser();
  return (
    <div className={cx("flex items-center gap-3", compact ? "justify-center" : "rounded-3xl bg-white/6 p-2 pl-2.5")}>
      {!compact && (
        <>
          <span className="flex size-10 flex-none items-center justify-center rounded-full bg-brand-blue text-sm font-semibold">
            {user.initials}
          </span>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-sm font-semibold">{user.name}</span>
            <span className="truncate text-xs text-white/55">{roleLabel[user.role]}</span>
          </span>
        </>
      )}
      <form action={logout}>
        <button
          type="submit"
          aria-label="Keluar"
          title="Keluar"
          className="flex size-11 items-center justify-center rounded-full text-white/70 transition hover:bg-danger/25 hover:text-white"
        >
          <Icon name="logout" size={20} />
        </button>
      </form>
    </div>
  );
}

export function AdminShell({ children }: { children: ReactNode }) {
  const user = useSessionUser();
  const reduce = useReducedMotion();
  const [collapsed, setCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const closeDrawer = useCallback(() => setDrawer(false), []);

  useEffect(() => {
    if (!drawer) return;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeDrawer();
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKey);
    };
  }, [drawer, closeDrawer]);

  return (
    <ToastProvider>
      <div className="flex min-h-screen w-full gap-4 bg-canvas p-2 sm:p-3 lg:gap-5">
        {/* Sidebar desktop */}
        <motion.aside
          aria-label="Menu admin"
          initial={false}
          animate={{ width: collapsed ? 88 : 272 }}
          transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 360, damping: 38 }}
          className="sticky top-3 hidden h-[calc(100dvh-24px)] flex-none flex-col overflow-hidden rounded-[32px] bg-brand-navy text-white shadow-[0_20px_50px_rgba(22,25,48,0.3)] lg:flex"
        >
          <div className={cx("flex items-center gap-2 p-4 pb-3", collapsed ? "flex-col" : "justify-between")}>
            <Brand showText={!collapsed} />
            <button
              type="button"
              onClick={() => setCollapsed((v) => !v)}
              aria-expanded={!collapsed}
              aria-label={collapsed ? "Lebarkan sidebar" : "Ciutkan sidebar"}
              className="flex size-10 flex-none items-center justify-center rounded-full bg-white/10 transition hover:bg-white/15 active:scale-95"
            >
              <motion.span animate={{ rotate: collapsed ? 0 : 180 }} className="flex">
                <Icon name="chevronRight" size={18} />
              </motion.span>
            </button>
          </div>
          <nav
            aria-label="Navigasi admin"
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-3 [scrollbar-color:rgba(255,255,255,.2)_transparent] [scrollbar-width:thin]"
          >
            <AdminNavList collapsed={collapsed} pillId="admin-pill" />
          </nav>
          <div className="flex-none border-t border-white/10 p-3">
            <UserFoot compact={collapsed} />
          </div>
        </motion.aside>

        <div className="flex min-w-0 flex-1 flex-col gap-5">
          {/* Top bar */}
          <header className="sticky top-2 z-40 sm:top-3">
            <div className="flex h-16 items-center justify-between gap-3 rounded-full bg-brand-navy py-2 pr-2 pl-2 text-white shadow-[0_12px_36px_rgba(22,25,48,0.25)] sm:pr-3 sm:pl-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <button
                  type="button"
                  aria-label="Buka menu admin"
                  aria-expanded={drawer}
                  onClick={() => setDrawer(true)}
                  className="flex size-11 flex-none items-center justify-center rounded-full bg-white/10 active:scale-95 lg:hidden"
                >
                  <Icon name="menu" size={20} />
                </button>
                <span className="hidden size-2 rounded-full bg-success sm:block" aria-hidden />
                <span className="truncate text-sm">
                  <span className="font-semibold">Aksara Champion Desember 2026</span>
                  <span className="hidden text-white/60 md:inline"> · Pendaftaran dibuka · {roleLabel[user.role]}</span>
                </span>
              </div>
              <div className="flex items-center gap-1.5 sm:gap-2">
                <span className="hidden rounded-full bg-white/10 px-3 py-1.5 text-xs text-white/75 xl:inline">
                  Mode demo · data contoh
                </span>
                <div className="text-ink">
                  <ThemeToggle />
                </div>
                <div className="text-ink">
                  <NotificationBell initial={adminNotifications} />
                </div>
                <div className="rounded-full bg-white text-ink">
                  <AccountMenu variant="admin" />
                </div>
              </div>
            </div>
          </header>

          <main className="flex min-w-0 flex-1 flex-col gap-6 px-1 pb-6">{children}</main>
        </div>

        {/* Laci HP/tablet */}
        <AnimatePresence>
          {drawer && (
            <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu admin">
              <motion.button
                type="button"
                aria-label="Tutup menu"
                className="absolute inset-0 bg-brand-navy/40 backdrop-blur-sm"
                onClick={closeDrawer}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              />
              <motion.div
                initial={{ x: "-105%" }}
                animate={{ x: 0 }}
                exit={{ x: "-105%" }}
                transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 380, damping: 40 }}
                className="absolute inset-y-2 left-2 flex w-[min(320px,calc(100vw-16px))] flex-col overflow-hidden rounded-[32px] bg-brand-navy text-white shadow-2xl"
              >
                <div className="flex items-center justify-between p-4 pb-3">
                  <Brand />
                  <button
                    type="button"
                    aria-label="Tutup menu"
                    onClick={closeDrawer}
                    className="flex size-11 items-center justify-center rounded-full bg-white/10"
                  >
                    <Icon name="close" size={20} />
                  </button>
                </div>
                <nav aria-label="Navigasi admin" className="min-h-0 flex-1 overflow-y-auto px-3 pb-3">
                  <AdminNavList onNavigate={closeDrawer} pillId="admin-drawer-pill" />
                </nav>
                <div className="flex-none border-t border-white/10 p-3">
                  <UserFoot />
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </ToastProvider>
  );
}

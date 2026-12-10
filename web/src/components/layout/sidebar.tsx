"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { pesertaNav, type NavItem } from "@/lib/navigation";
import { currentEvent, notifications } from "@/lib/sample-data";
import { Icon } from "@/components/ui/icon";
import { cx } from "@/components/ui/primitives";
import { logout } from "@/server/auth/actions";
import {
  AccountMenu,
  NotificationBell,
  SearchBox,
  useReadNotifications,
} from "./page-header";
import { roleLabel, useSessionUser } from "./session-user";

/*
 * Shell area peserta (FSD D.3):
 * - AppSidebar  : sidebar lengkap berkelompok (≥1024px), bisa diciutkan ke ikon.
 * - AppTopBar   : bar atas berisi pencarian, event aktif, lonceng, akun.
 * - MobileDrawer: isi sidebar yang sama untuk HP/tablet.
 */

// Nomor WhatsApp panitia: TBD (FC-06 kontak via WhatsApp).
const HELP_URL =
  "https://wa.me/?text=" +
  encodeURIComponent("Halo panitia Aksara Champion, saya butuh bantuan.");

const isActive = (pathname: string, href: string) =>
  pathname === href || pathname.startsWith(href + "/");

function useUnreadCount() {
  const [read] = useReadNotifications("peserta");
  return notifications.filter((n) => n.unread && !read.has(n.title)).length;
}

function Logo({ showText = true }: { showText?: boolean }) {
  return (
    <Link
      href="/beranda"
      aria-label="Aksara Champion, ke Beranda"
      className="flex min-w-0 items-center gap-2.5"
    >
      <span className="flex size-10 flex-none items-center justify-center rounded-[12px] bg-brand-navy text-[14px] font-semibold tracking-tight text-brand-lime">
        AC
      </span>
      {showText && (
        <span className="flex min-w-0 flex-col leading-tight">
          <span className="truncate text-[15px] font-semibold tracking-tight">
            Aksara Champion
          </span>
          <span className="truncate text-xs text-ink-muted">
            Olimpiade online
          </span>
        </span>
      )}
    </Link>
  );
}

/* ---------------------------------------------------------------- */
/* Isi navigasi (dipakai sidebar & laci HP)                         */
/* ---------------------------------------------------------------- */

function NavList({
  collapsed = false,
  onNavigate,
  pillId,
}: {
  collapsed?: boolean;
  onNavigate?: () => void;
  pillId: string;
}) {
  const pathname = usePathname();
  const unread = useUnreadCount();
  const reduce = useReducedMotion();

  return (
    <div className="flex flex-col gap-4">
      {pesertaNav.map((group) => (
        <div key={group.title} className="flex flex-col gap-0.5">
          {collapsed ? (
            <span aria-hidden className="mx-auto mb-1 h-px w-6 bg-line" />
          ) : (
            <span className="px-3 pb-1 text-[11px] font-semibold tracking-[0.08em] text-ink-muted uppercase">
              {group.title}
            </span>
          )}
          {group.items.map((item) => (
            <NavLink
              key={item.href}
              item={item}
              active={isActive(pathname, item.href)}
              collapsed={collapsed}
              onNavigate={onNavigate}
              pillId={pillId}
              reduce={!!reduce}
              badge={
                item.href === "/notifikasi" && unread > 0 ? unread : undefined
              }
            />
          ))}
        </div>
      ))}
    </div>
  );
}

function NavLink({
  item,
  active,
  collapsed,
  onNavigate,
  pillId,
  reduce,
  badge,
}: {
  item: NavItem;
  active: boolean;
  collapsed: boolean;
  onNavigate?: () => void;
  pillId: string;
  reduce: boolean;
  badge?: number;
}) {
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      aria-label={collapsed ? item.label : undefined}
      title={collapsed ? item.label : undefined}
      className={cx(
        "group relative flex min-h-11 items-center gap-3 rounded-2xl text-sm font-medium transition-colors",
        collapsed ? "mx-auto size-12 justify-center" : "px-3",
        active ? "text-white" : "text-ink-muted hover:bg-canvas hover:text-ink",
      )}
    >
      {active && (
        <motion.span
          layoutId={pillId}
          className="absolute inset-0 rounded-2xl bg-brand-navy"
          transition={
            reduce
              ? { duration: 0 }
              : { type: "spring", stiffness: 420, damping: 36 }
          }
        />
      )}
      <Icon
        name={item.icon}
        size={20}
        className={cx("relative flex-none", active && "text-brand-lime")}
      />
      {!collapsed && <span className="relative truncate">{item.label}</span>}
      {badge !== undefined &&
        (collapsed ? (
          <span className="absolute top-2 right-2 size-2.5 rounded-full border-2 border-white bg-danger" />
        ) : (
          <span
            className={cx(
              "relative ml-auto rounded-full px-2 py-0.5 text-[11px] font-semibold",
              active ? "bg-brand-lime text-brand-navy" : "bg-danger text-white",
            )}
          >
            {badge}
          </span>
        ))}
    </Link>
  );
}

/** Kartu event aktif: ringkas progres peserta + akses panduan. */
function EventCard({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="relative overflow-hidden rounded-3xl bg-brand-navy p-4 text-white">
      <span
        aria-hidden
        className="absolute -top-10 -right-8 size-28 rounded-full bg-brand-blue/50 blur-2xl"
      />
      <div className="relative flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-full bg-brand-lime px-2.5 py-0.5 text-[11px] font-semibold text-brand-navy">
            {currentEvent.tier} · {currentEvent.status}
          </span>
          <span className="text-[11px] text-white/60">
            {currentEvent.level}
          </span>
        </div>
        <span className="text-sm leading-snug font-semibold">
          {currentEvent.name}
        </span>
        <div className="flex flex-col gap-1.5 [@media(max-height:720px)]:hidden">
          <div className="flex justify-between text-[11px] text-white/70">
            <span>Mapel terdaftar</span>
            <span className="tabular">
              {currentEvent.subjectsChosen}/{currentEvent.subjectsMax}
            </span>
          </div>
          <span className="h-1.5 overflow-hidden rounded-full bg-white/15">
            <span
              className="block h-full rounded-full bg-brand-lime"
              style={{
                width: `${(currentEvent.subjectsChosen / currentEvent.subjectsMax) * 100}%`,
              }}
            />
          </span>
        </div>
        <Link
          href="/kompetisi#panduan"
          onClick={onNavigate}
          className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full bg-white/12 text-xs font-medium transition hover:bg-white/20"
        >
          <Icon name="book" size={16} /> Panduan ujian
        </Link>
      </div>
    </div>
  );
}

function HelpCard() {
  return (
    <a
      href={HELP_URL}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center gap-3 rounded-3xl bg-brand-lime-soft p-3.5 transition hover:brightness-[0.98]"
    >
      <span className="flex size-10 flex-none items-center justify-center rounded-2xl bg-brand-lime text-brand-navy">
        <Icon name="chat" size={20} />
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="text-sm font-semibold">Butuh bantuan?</span>
        <span className="truncate text-xs text-ink-muted">
          Chat panitia via WhatsApp
        </span>
      </span>
    </a>
  );
}

function UserRow({ compact = false }: { compact?: boolean }) {
  const user = useSessionUser();
  if (compact) {
    return (
      <form action={logout} className="flex justify-center">
        <button
          type="submit"
          aria-label="Keluar"
          title="Keluar"
          className="flex size-12 items-center justify-center rounded-2xl text-ink-muted transition hover:bg-danger-soft hover:text-danger"
        >
          <Icon name="logout" size={20} />
        </button>
      </form>
    );
  }
  return (
    <div className="flex items-center gap-3 rounded-3xl border border-line-soft p-2 pl-2.5">
      <Link
        href="/profil"
        className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl"
        aria-label={`Profil ${user.name}`}
      >
        <span className="flex size-10 flex-none items-center justify-center rounded-full bg-brand-blue-soft text-sm font-semibold text-brand-blue-deep">
          {user.initials}
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-sm font-semibold">{user.name}</span>
          <span className="truncate text-xs text-ink-muted">
            {roleLabel[user.role]}
          </span>
        </span>
      </Link>
      <form action={logout}>
        <button
          type="submit"
          aria-label="Keluar"
          title="Keluar"
          className="flex size-11 items-center justify-center rounded-full text-ink-muted transition hover:bg-danger-soft hover:text-danger"
        >
          <Icon name="logout" size={20} />
        </button>
      </form>
    </div>
  );
}

/* ---------------------------------------------------------------- */
/* Sidebar desktop                                                   */
/* ---------------------------------------------------------------- */

export function AppSidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const reduce = useReducedMotion();

  return (
    <motion.aside
      aria-label="Menu peserta"
      initial={false}
      animate={{ width: collapsed ? 88 : 280 }}
      transition={
        reduce
          ? { duration: 0 }
          : { type: "spring", stiffness: 360, damping: 38 }
      }
      className="sticky top-3 hidden h-[calc(100dvh-24px)] flex-none flex-col overflow-hidden rounded-[32px] border border-black/[0.04] bg-surface shadow-[0_8px_30px_rgba(37,41,67,0.05)] lg:flex"
    >
      <div
        className={cx(
          "flex items-center gap-2 p-4 pb-3",
          collapsed ? "flex-col" : "justify-between",
        )}
      >
        <Logo showText={!collapsed} />
        <button
          type="button"
          onClick={() => setCollapsed((v) => !v)}
          aria-expanded={!collapsed}
          aria-label={collapsed ? "Lebarkan sidebar" : "Ciutkan sidebar"}
          className="flex size-10 flex-none items-center justify-center rounded-full bg-canvas text-ink-muted transition hover:text-ink active:scale-95"
        >
          <motion.span
            animate={{ rotate: collapsed ? 0 : 180 }}
            className="flex"
          >
            <Icon name="chevronRight" size={18} />
          </motion.span>
        </button>
      </div>

      {/* Menu + kartu dalam SATU area scroll: menu selalu tampil utuh,
          kartu mengikuti di bawahnya (tidak lagi menjepit menu di layar pendek). */}
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-3 pb-3 [scrollbar-width:thin]">
        <nav aria-label="Navigasi peserta" className="flex-none">
          <NavList collapsed={collapsed} pillId="sidebar-pill" />
        </nav>
        <AnimatePresence initial={false}>
          {!collapsed && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-auto flex flex-none flex-col gap-3 overflow-hidden"
            >
              <EventCard />
              {/* Layar pendek: kartu bantuan disembunyikan (tetap ada di menu akun/footer). */}
              <div className="[@media(max-height:820px)]:hidden">
                <HelpCard />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Hanya profil yang menempel di bawah. */}
      <div className="flex-none border-t border-line-soft p-3">
        <UserRow compact={collapsed} />
      </div>
    </motion.aside>
  );
}

/* ---------------------------------------------------------------- */
/* Bar atas                                                          */
/* ---------------------------------------------------------------- */

export function AppTopBar() {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  return (
    <>
      <header className="sticky top-2 z-40 sm:top-3">
        <div className="flex h-16 items-center justify-between gap-3 rounded-full border border-black/[0.04] bg-surface/85 py-2 pr-2 pl-2 shadow-[0_8px_30px_rgba(37,41,67,0.06)] backdrop-blur-xl sm:pr-3 sm:pl-3">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              aria-label="Buka menu"
              aria-expanded={open}
              onClick={() => setOpen(true)}
              className="flex size-11 flex-none items-center justify-center rounded-full bg-brand-navy text-white active:scale-95 lg:hidden"
            >
              <Icon name="menu" size={20} />
            </button>
            <div className="lg:hidden">
              <Logo showText={false} />
            </div>
            <div className="hidden md:block">
              <SearchBox />
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <Link
              href="/kompetisi"
              className="hidden h-11 items-center gap-2 rounded-full bg-canvas pr-4 pl-1.5 text-sm transition hover:bg-line-soft xl:flex"
            >
              <span className="rounded-full bg-success px-2.5 py-1 text-[11px] font-semibold text-white">
                {currentEvent.status}
              </span>
              <span className="font-medium">{currentEvent.name}</span>
            </Link>
            <NotificationBell />
            <AccountMenu />
          </div>
        </div>
      </header>
      <MobileDrawer open={open} onClose={close} />
    </>
  );
}

/* ---------------------------------------------------------------- */
/* Laci HP/tablet                                                    */
/* ---------------------------------------------------------------- */

function MobileDrawer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const reduce = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu peserta"
        >
          <motion.button
            type="button"
            aria-label="Tutup menu"
            className="absolute inset-0 bg-brand-navy/30 backdrop-blur-sm"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />
          <motion.div
            initial={{ x: "-105%" }}
            animate={{ x: 0 }}
            exit={{ x: "-105%" }}
            transition={
              reduce
                ? { duration: 0 }
                : { type: "spring", stiffness: 380, damping: 40 }
            }
            className="absolute inset-y-2 left-2 flex w-[min(320px,calc(100vw-16px))] flex-col overflow-hidden rounded-[32px] bg-surface shadow-2xl"
          >
            <div className="flex items-center justify-between p-4 pb-3">
              <Logo />
              <button
                type="button"
                aria-label="Tutup menu"
                onClick={onClose}
                className="flex size-11 items-center justify-center rounded-full bg-canvas"
              >
                <Icon name="close" size={20} />
              </button>
            </div>
            <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-3 pb-3">
              <nav aria-label="Navigasi peserta" className="flex-none">
                <NavList onNavigate={onClose} pillId="drawer-pill" />
              </nav>
              <div className="mt-auto flex-none">
                <EventCard onNavigate={onClose} />
              </div>
            </div>
            <div className="flex-none border-t border-line-soft p-3">
              <UserRow />
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

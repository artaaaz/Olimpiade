"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
  type RefObject,
} from "react";
import { Icon } from "@/components/ui/icon";
import { usePopIn } from "@/components/motion/use-pop-in";
import { logout } from "@/server/auth/actions";
import { searchItems } from "@/lib/search-index";
import {
  notifications as initialNotifications,
  type AppNotification,
} from "@/lib/sample-data";
import { GiftModal } from "@/components/gift/gift-modal";
import { roleLabel, useSessionUser } from "./session-user";

/**
 * Judul halaman bergaya Apple: tombol kembali bulat + judul besar ringan.
 * Pencarian, notifikasi, dan menu akun kini berada di navbar atas (AppTopBar).
 * Prop showSearch dipertahankan untuk kompatibilitas dan tidak lagi dipakai.
 */
export function PageHeader({
  title,
  subtitle,
  showBack = true,
  children,
}: {
  title: string;
  subtitle?: ReactNode;
  showSearch?: boolean;
  /** Sembunyikan di halaman utama (Beranda / Ringkasan admin). */
  showBack?: boolean;
  children?: ReactNode;
}) {
  const router = useRouter();
  return (
    <header className="relative z-10 flex flex-wrap items-center justify-between gap-4">
      <div className="flex min-w-0 items-center gap-3 sm:gap-4">
        {showBack && (
          <button
            type="button"
            aria-label="Kembali"
            onClick={() => router.back()}
            className="flex size-11 flex-none items-center justify-center rounded-full border border-black/[0.06] bg-surface text-ink transition hover:bg-canvas hover:shadow-sm dark:border-white/10 active:scale-95"
          >
            <Icon name="chevronLeft" size={20} />
          </button>
        )}
        <div className="flex min-w-0 flex-col gap-0.5">
          <h1 className="truncate text-[26px] leading-tight font-semibold tracking-[-0.02em] sm:text-[32px]">
            {title}
          </h1>
          {subtitle && <p className="text-sm text-ink-muted">{subtitle}</p>}
        </div>
      </div>
      {children && (
        <div className="flex flex-wrap items-center gap-2.5">{children}</div>
      )}
    </header>
  );
}

/** Tutup panel saat klik di luar atau menekan Escape. */
function useDismiss(
  ref: RefObject<HTMLElement | null>,
  open: boolean,
  close: () => void,
) {
  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) close();
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [ref, open, close]);
}

const panelClass =
  "absolute top-[54px] right-0 z-50 rounded-3xl border border-black/[0.06] bg-surface/95 p-2 shadow-[0_24px_60px_rgba(37,41,67,0.16)] backdrop-blur-xl";

/* ---------- Pencarian ---------- */

export function SearchBox() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLUListElement>(null);
  const listId = useId();
  const results = searchItems(query);
  const showPanel = open && query.trim().length > 0;

  usePopIn(panelRef, showPanel);
  useDismiss(wrapRef, open, () => setOpen(false));

  const go = (href: string) => {
    setOpen(false);
    setQuery("");
    router.push(href);
  };

  return (
    <div ref={wrapRef} className="relative hidden md:block">
      <label className="flex h-11 items-center gap-2 rounded-full bg-canvas px-4 text-ink-muted focus-within:border-brand-blue">
        <Icon name="search" size={18} />
        <span className="sr-only">Cari</span>
        <input
          type="search"
          role="combobox"
          aria-expanded={showPanel}
          aria-controls={listId}
          aria-autocomplete="list"
          placeholder="Cari event atau mapel"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActive((a) => Math.min(a + 1, results.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((a) => Math.max(a - 1, 0));
            } else if (e.key === "Enter" && results[active]) {
              e.preventDefault();
              go(results[active].href);
            }
          }}
          className="w-44 bg-transparent text-sm text-ink outline-none placeholder:text-ink-muted"
        />
      </label>
      {showPanel && (
        <ul
          ref={panelRef}
          id={listId}
          role="listbox"
          className={panelClass + " left-0 w-[300px]"}
        >
          {results.length === 0 ? (
            <li className="px-3 py-3 text-sm text-ink-muted">
              Tidak ada hasil untuk &ldquo;{query}&rdquo;.
            </li>
          ) : (
            results.map((r, i) => (
              <li
                key={r.label + r.href}
                role="option"
                aria-selected={i === active}
              >
                <button
                  type="button"
                  onMouseEnter={() => setActive(i)}
                  onClick={() => go(r.href)}
                  className={
                    "flex min-h-11 w-full flex-col items-start rounded-xl px-3 py-2 text-left " +
                    (i === active ? "bg-canvas" : "")
                  }
                >
                  <span className="text-sm font-bold">{r.label}</span>
                  <span className="text-xs text-ink-muted">{r.hint}</span>
                </button>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}

/* ---------- Notifikasi ---------- */

// Status "sudah dibaca" disimpan di localStorage agar tidak hilang saat refresh
// (sementara, sampai notifikasi tersambung ke database).
const READ_EVENT = "aksara:notif-read";
const readKey = (scope: string) => `aksara.notif.read.${scope}`;

function subscribeRead(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(READ_EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(READ_EVENT, cb);
  };
}

export function useReadNotifications(
  scope: string,
): [Set<string>, (titles: string[]) => void] {
  const raw = useSyncExternalStore(
    subscribeRead,
    () => localStorage.getItem(readKey(scope)) ?? "[]",
    () => "[]",
  );
  let list: string[] = [];
  try {
    list = JSON.parse(raw);
  } catch {
    list = [];
  }
  const mark = (titles: string[]) => {
    const next = Array.from(new Set([...list, ...titles]));
    localStorage.setItem(readKey(scope), JSON.stringify(next));
    window.dispatchEvent(new Event(READ_EVENT));
  };
  return [new Set(list), mark];
}

export function NotificationBell({
  initial = initialNotifications,
}: {
  /** Peserta memakai notifikasi bawaan; panel admin mengirim daftarnya sendiri. */
  initial?: AppNotification[];
} = {}) {
  const [open, setOpen] = useState(false);
  const [readTitles, markTitles] = useReadNotifications(
    initial === initialNotifications ? "peserta" : "admin",
  );
  const items = initial.map((n) =>
    readTitles.has(n.title) ? { ...n, unread: false } : n,
  );
  const [giftOpen, setGiftOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const unread = items.filter((n) => n.unread).length;

  usePopIn(panelRef, open);
  useDismiss(ref, open, () => setOpen(false));

  const markRead = (title?: string) =>
    markTitles(title ? [title] : initial.map((n) => n.title));

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={`Notifikasi, ${unread} belum dibaca`}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="relative flex size-11 items-center justify-center rounded-full border border-black/[0.07] bg-surface transition hover:bg-canvas active:scale-95"
      >
        <Icon name="bell" />
        {unread > 0 && (
          <span className="absolute top-2 right-2.5 box-content size-2 rounded-full border-2 border-white bg-danger" />
        )}
      </button>
      {open && (
        <div
          ref={panelRef}
          role="dialog"
          aria-label="Notifikasi"
          className={panelClass + " w-[min(320px,calc(100vw-32px))]"}
        >
          <div className="flex items-center justify-between gap-2 px-3 py-2">
            <span className="text-[15px] font-bold">Notifikasi</span>
            {unread > 0 ? (
              <button
                type="button"
                onClick={() => markRead()}
                className="min-h-9 rounded-lg px-2 text-xs font-bold text-brand-blue-deep hover:bg-canvas"
              >
                Tandai semua dibaca
              </button>
            ) : (
              <span className="text-xs text-ink-muted">Semua sudah dibaca</span>
            )}
          </div>
          {items.map((n) => {
            const itemClass =
              "flex w-full gap-3 rounded-xl p-3 text-left transition hover:bg-canvas " +
              (n.unread ? "bg-canvas/60" : "");
            const pick = () => {
              markRead(n.title);
              setOpen(false);
            };
            return n.kind === "gift" ? (
              // Notifikasi hadiah: membuka modal kado 3D, bukan berpindah halaman.
              <button
                key={n.title}
                type="button"
                onClick={() => {
                  pick();
                  setGiftOpen(true);
                }}
                className={itemClass}
              >
                <NotificationContent n={n} />
              </button>
            ) : (
              <Link
                key={n.title}
                href={n.href ?? "/beranda"}
                onClick={pick}
                className={itemClass}
              >
                <NotificationContent n={n} />
              </Link>
            );
          })}
        </div>
      )}
      <GiftModal open={giftOpen} onClose={() => setGiftOpen(false)} />
    </div>
  );
}

function NotificationContent({ n }: { n: AppNotification }) {
  return (
    <>
      {n.kind === "gift" ? (
        <span
          aria-hidden="true"
          className="flex size-7 flex-none items-center justify-center rounded-lg bg-brand-lime text-brand-navy"
        >
          <GiftGlyph />
        </span>
      ) : (
        <span
          className={
            "mt-1.5 size-2 flex-none rounded-full " +
            (n.unread ? "bg-brand-blue" : "bg-brand-mist")
          }
        />
      )}
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="flex items-center gap-1.5 text-[13px] font-bold">
          {n.title}
          {n.kind === "gift" && n.unread && (
            <span className="rounded-full bg-brand-lime px-1.5 py-0.5 text-[10px] leading-none font-semibold text-brand-navy">
              BARU
            </span>
          )}
        </span>
        <span className="text-xs text-ink-muted">{n.body}</span>
      </span>
    </>
  );
}

/** Ikon kado kecil (SVG lokal). */
function GiftGlyph() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="8" width="18" height="4" rx="1" />
      <path d="M5 12v8h14v-8M12 8v12" />
      <path d="M12 8S10.5 4 8 4a2 2 0 0 0 0 4h4ZM12 8s1.5-4 4-4a2 2 0 0 1 0 4h-4Z" />
    </svg>
  );
}

/* ---------- Menu akun ---------- */

export function AccountMenu({
  variant = "peserta",
}: { variant?: "peserta" | "admin" } = {}) {
  const user = useSessionUser();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  usePopIn(panelRef, open);
  useDismiss(ref, open, () => setOpen(false));

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={`Menu akun ${user.name}`}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex h-11 items-center gap-1.5 rounded-full pr-2 pl-0 transition hover:bg-canvas"
      >
        <span className="flex size-11 items-center justify-center rounded-full bg-brand-blue-soft text-sm font-bold text-brand-blue-deep">
          {user.initials}
        </span>
        <Icon
          name="chevronRight"
          size={16}
          className="hidden rotate-90 text-ink-muted sm:block"
        />
      </button>
      {open && (
        <div
          ref={panelRef}
          role="menu"
          aria-label="Menu akun"
          className={panelClass + " w-64"}
        >
          <div className="flex flex-col gap-0.5 border-b border-line-soft px-3 pt-2 pb-3">
            <span className="truncate text-sm font-bold">{user.name}</span>
            <span className="truncate text-xs text-ink-muted">
              {user.email}
            </span>
            <span className="mt-1 self-start rounded-full bg-brand-lime px-2 py-0.5 text-[11px] font-bold text-brand-navy">
              {roleLabel[user.role]}
            </span>
          </div>
          <div className="flex flex-col pt-1.5">
            {variant === "admin" ? (
              <MenuLink href="/admin" icon="home" onPick={() => setOpen(false)}>
                Ringkasan
              </MenuLink>
            ) : (
              <>
                <MenuLink
                  href="/kompetisi"
                  icon="clipboard"
                  onPick={() => setOpen(false)}
                >
                  My Competition
                </MenuLink>
                <MenuLink
                  href="/hasil"
                  icon="medal"
                  onPick={() => setOpen(false)}
                >
                  Sertifikat saya
                </MenuLink>
                <MenuLink href="/profil" icon="user" onPick={() => setOpen(false)}>
                  Profil
                </MenuLink>
                <MenuLink href="/pengaturan" icon="lock" onPick={() => setOpen(false)}>
                  Pengaturan akun
                </MenuLink>
                
              </>
            )}
            <form action={logout}>
              <button
                type="submit"
                role="menuitem"
                className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-semibold text-danger hover:bg-danger-soft"
              >
                <Icon name="logout" size={18} />
                Keluar
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function MenuLink({
  href,
  icon,
  onPick,
  children,
}: {
  href: string;
  icon: "clipboard" | "medal" | "star" | "home" | "user" | "lock";
  onPick: () => void;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      role="menuitem"
      onClick={onPick}
      className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold hover:bg-canvas"
    >
      <Icon name={icon} size={18} className="text-ink-muted" />
      {children}
    </Link>
  );
}

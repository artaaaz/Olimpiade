"use client";

import { Fragment, useId, useRef, useState, type KeyboardEvent } from "react";
import { flushSync } from "react-dom";
import { motion, useReducedMotion } from "motion/react";
import { Icon } from "@/components/ui/icon";
import { Badge, Button, Card, IconTile, Note, cx } from "@/components/ui/primitives";
import {
  formatDuration,
  type BoardKey,
  type BoardMeta,
  type RankedRow,
} from "@/lib/sample/leaderboard";

const PAGE_SIZE = 10;

/** Nama ditampilkan lengkap (DEC-43). Fungsi maskName di data contoh disimpan bila keputusan berubah. */
const displayName = (r: RankedRow) => r.name;
const rowId = (key: BoardKey, r: RankedRow) => `lb-${key}-${r.rank}-${r.durationSec}`;

export function LeaderboardView({ boards }: { boards: BoardMeta[] }) {
  const reduce = useReducedMotion();
  const baseId = useId();
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [activeKey, setActiveKey] = useState<BoardKey>(boards[0].key);
  const [page, setPage] = useState(0);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [flashId, setFlashId] = useState<string | null>(null);
  // Pencarian: nama lengkap, sekolah, atau nomor peringkat.
  const [query, setQuery] = useState("");

  const board = boards.find((b) => b.key === activeKey) ?? boards[0];
  const activeIndex = boards.indexOf(board);
  const published = board.rows.length > 0;
  const needle = query.trim().toLowerCase();
  const visibleRows = needle
    ? board.rows.filter(
        (r) =>
          displayName(r).toLowerCase().includes(needle) ||
          r.school.toLowerCase().includes(needle) ||
          String(r.rank) === needle.replace(/^#/, ""),
      )
    : board.rows;
  const pageCount = Math.max(1, Math.ceil(visibleRows.length / PAGE_SIZE));
  const pageRows = visibleRows.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE);
  const meIndex = board.rows.findIndex((r) => r.isMe);
  const me = meIndex >= 0 ? board.rows[meIndex] : null;

  function selectBoard(key: BoardKey) {
    setActiveKey(key);
    setPage(0);
    setQuery("");
    setExpanded(null);
    setFlashId(null);
  }

  function onTabKey(e: KeyboardEvent<HTMLButtonElement>, i: number) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const next = (i + (e.key === "ArrowRight" ? 1 : -1) + boards.length) % boards.length;
    selectBoard(boards[next].key);
    tabRefs.current[next]?.focus();
  }

  function findMe() {
    if (!me) return;
    const id = rowId(board.key, me);
    // Pindah ke halaman yang memuat baris sendiri, lalu gulir ke sana.
    flushSync(() => {
      setQuery("");
      setPage(Math.floor(meIndex / PAGE_SIZE));
      setFlashId(id);
    });
    const el = document.getElementById(id);
    el?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
    el?.focus({ preventScroll: true });
    window.setTimeout(() => setFlashId((cur) => (cur === id ? null : cur)), 2200);
  }

  return (
    <>
      {/* Pemilih event-mapel */}
      <div className="-mx-1 overflow-x-auto px-1 pb-1">
        <div
          role="tablist"
          aria-label="Pilih event dan mata pelajaran"
          className="inline-flex gap-1 rounded-full border border-line bg-surface p-1"
        >
          {boards.map((b, i) => {
            const selected = b.key === board.key;
            return (
              <button
                key={b.key}
                ref={(el) => {
                  tabRefs.current[i] = el;
                }}
                id={`${baseId}-tab-${i}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={`${baseId}-panel`}
                tabIndex={selected ? 0 : -1}
                onClick={() => selectBoard(b.key)}
                onKeyDown={(e) => onTabKey(e, i)}
                className={cx(
                  "relative min-h-11 rounded-full px-4 text-[13px] font-semibold whitespace-nowrap transition-colors",
                  selected ? "text-white" : "text-ink-muted hover:text-ink",
                )}
              >
                {selected && (
                  <motion.span
                    layoutId={`${baseId}-pill`}
                    className="absolute inset-0 rounded-full bg-brand-navy"
                    transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 34 }}
                  />
                )}
                <span className="relative flex items-center gap-1.5">
                  {b.short}
                  {b.rows.length === 0 && (
                    <>
                      <Icon name="lock" size={13} />
                      <span className="sr-only">(belum dipublikasikan)</span>
                    </>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <motion.div
        key={board.key}
        id={`${baseId}-panel`}
        role="tabpanel"
        aria-labelledby={`${baseId}-tab-${activeIndex}`}
        initial={reduce ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: "easeOut" }}
        className="flex flex-col gap-6"
      >
        {!published ? (
          <EmptyBoard
            board={board}
            fallback={boards.find((b) => b.rows.length > 0)}
            onSwitch={selectBoard}
          />
        ) : (
          <>
            <Podium rows={board.rows.slice(0, 3)} reduce={!!reduce} />

            <Card className="flex min-w-0 flex-col gap-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex min-w-0 flex-col gap-1">
                  <h2 className="text-lg font-semibold tracking-tight">
                    {board.subject} · {board.level}
                  </h2>
                  <p className="text-sm text-ink-muted">
                    {board.event} · dipublikasikan {board.publishedLabel} ·{" "}
                    <span className="tabular">{board.rows.length}</span> peserta
                  </p>
                </div>
                {me && (
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-sm text-ink-muted">
                      Posisimu{" "}
                      <span className="tabular font-semibold text-ink">#{me.rank}</span>
                    </span>
                    <Button variant="blue" size="md" onClick={findMe}>
                      <Icon name="search" size={16} />
                      Cari posisi saya
                    </Button>
                  </div>
                )}
              </div>

              {/* Cari: nama, sekolah, atau nomor peringkat. */}
              <div className="flex flex-wrap items-center gap-2.5">
                <label className="flex h-11 min-w-0 flex-[1_1_260px] items-center gap-2 rounded-full bg-canvas px-4 text-ink-muted focus-within:ring-4 focus-within:ring-brand-blue/10">
                  <Icon name="search" size={18} />
                  <span className="sr-only">Cari di leaderboard</span>
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setPage(0);
                      setExpanded(null);
                    }}
                    placeholder="Cari nama, sekolah, atau peringkat (mis. #5)"
                    className="w-full bg-transparent text-sm text-ink outline-none placeholder:text-ink-muted"
                  />
                  {query && (
                    <button
                      type="button"
                      aria-label="Hapus pencarian"
                      onClick={() => setQuery("")}
                      className="flex size-8 flex-none items-center justify-center rounded-full hover:bg-line-soft"
                    >
                      <Icon name="close" size={14} />
                    </button>
                  )}
                </label>
                {me && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery(me.school);
                      setPage(0);
                    }}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line px-4 text-sm font-medium transition hover:bg-canvas"
                  >
                    <Icon name="flag" size={16} /> Sekolahku
                  </button>
                )}
                <span className="text-xs text-ink-muted" aria-live="polite">
                  {needle ? `${visibleRows.length} hasil` : ""}
                </span>
              </div>

              {needle && visibleRows.length === 0 && (
                <div className="flex flex-col items-center gap-2 rounded-2xl bg-canvas px-4 py-8 text-center">
                  <span className="text-sm font-medium">Tidak ada yang cocok dengan “{query}”</span>
                  <span className="max-w-[420px] text-xs text-ink-muted">
                    Coba kata kunci lain, misalnya sebagian nama atau nama kota sekolahnya.
                  </span>
                </div>
              )}

              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-sm">
                  <caption className="sr-only">
                    Leaderboard {board.subject} {board.level}, {board.event}. Halaman {page + 1} dari {pageCount}.
                  </caption>
                  <thead>
                    <tr className="text-left text-xs text-ink-muted">
                      <th scope="col" className="w-16 px-3 py-2.5 font-semibold">Peringkat</th>
                      <th scope="col" className="px-3 py-2.5 font-semibold">Nama</th>
                      <th scope="col" className="hidden px-3 py-2.5 font-semibold md:table-cell">Sekolah</th>
                      <th scope="col" className="px-3 py-2.5 text-right font-semibold">Poin</th>
                      <th scope="col" className="hidden px-3 py-2.5 text-right font-semibold md:table-cell">Durasi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pageRows.map((r) => {
                      const id = rowId(board.key, r);
                      const open = expanded === id;
                      const detailId = `${id}-detail`;
                      return (
                        <Fragment key={id}>
                          <tr
                            id={id}
                            tabIndex={r.isMe ? -1 : undefined}
                            aria-current={r.isMe ? "true" : undefined}
                            className={cx(
                              "border-t border-line-soft outline-none transition-[box-shadow,background-color] duration-500",
                              r.isMe && "bg-brand-lime-soft",
                              flashId === id && "shadow-[inset_0_0_0_2px_var(--color-brand-blue)]",
                            )}
                          >
                            <td className="px-3 py-3">
                              <span className="flex items-center gap-1.5">
                                <RankChip rank={r.rank} />
                                {r.shared && (
                                  <span
                                    title="Poin dan durasi sama, menunggu keputusan panitia"
                                    className="text-[11px] font-semibold text-ink-muted"
                                  >
                                    sama
                                  </span>
                                )}
                              </span>
                            </td>
                            <th scope="row" className="px-3 py-3 text-left font-normal">
                              <span className="flex items-center justify-between gap-2">
                                <span className="flex min-w-0 items-center gap-2">
                                  <span className={cx("truncate", r.isMe ? "font-semibold" : "font-medium")}>
                                    {displayName(r)}
                                  </span>
                                  {r.isMe && <Badge tone="navy">Kamu</Badge>}
                                </span>
                                <button
                                  type="button"
                                  aria-expanded={open}
                                  aria-controls={detailId}
                                  aria-label={`${open ? "Tutup" : "Lihat"} detail ${displayName(r)}`}
                                  onClick={() => setExpanded(open ? null : id)}
                                  className="-my-2 -mr-2 flex size-11 flex-none items-center justify-center rounded-full text-ink-muted transition hover:bg-canvas md:hidden"
                                >
                                  <Icon
                                    name="chevronRight"
                                    size={18}
                                    className={cx("transition-transform", open ? "-rotate-90" : "rotate-90")}
                                  />
                                </button>
                              </span>
                            </th>
                            <td className="hidden px-3 py-3 text-ink-muted md:table-cell">{r.school}</td>
                            <td className="tabular px-3 py-3 text-right font-semibold">{r.points}</td>
                            <td className="tabular hidden px-3 py-3 text-right text-ink-muted md:table-cell">
                              {formatDuration(r.durationSec)}
                            </td>
                          </tr>
                          {open && (
                            <tr id={detailId} className={cx("md:hidden", r.isMe && "bg-brand-lime-soft")}>
                              <td colSpan={3} className="px-3 pb-3">
                                <dl className="grid grid-cols-2 gap-3 rounded-2xl bg-canvas p-3 text-xs">
                                  <div className="flex flex-col gap-0.5">
                                    <dt className="text-ink-muted">Sekolah</dt>
                                    <dd className="font-semibold">{r.school}</dd>
                                  </div>
                                  <div className="flex flex-col gap-0.5">
                                    <dt className="text-ink-muted">Durasi</dt>
                                    <dd className="tabular font-semibold">{formatDuration(r.durationSec)}</dd>
                                  </div>
                                </dl>
                              </td>
                            </tr>
                          )}
                        </Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <Pagination
                page={page}
                pageCount={pageCount}
                total={visibleRows.length}
                onChange={(p) => {
                  setPage(p);
                  setExpanded(null);
                }}
              />
            </Card>

            <Note>
              Peringkat diurutkan dari total poin tertinggi. Jika poin sama, durasi
              pengerjaan tercepat (waktu server) berada di atas. Jika poin dan durasi
              masih sama, peserta mendapat peringkat yang sama. Leaderboard ini terpisah
              dari poin loyalti.
            </Note>
          </>
        )}
      </motion.div>
    </>
  );
}

/* ---------- Podium ---------- */

const podiumStyles = {
  1: { block: "h-28 sm:h-36 bg-brand-lime text-brand-navy", medal: "bg-brand-navy text-brand-lime", label: "Emas" },
  2: { block: "h-20 sm:h-28 bg-brand-blue-soft text-brand-blue-deep", medal: "bg-brand-blue text-white", label: "Perak" },
  3: { block: "h-16 sm:h-20 bg-warning-soft text-warning", medal: "bg-warning text-white", label: "Perunggu" },
} as const;

function Podium({ rows, reduce }: { rows: RankedRow[]; reduce: boolean }) {
  // Urutan visual 2 – 1 – 3 (juara satu di tengah).
  const order = [rows[1], rows[0], rows[2]].filter(Boolean);
  return (
    <section aria-label="Tiga besar">
      <ol className="grid grid-cols-3 items-end gap-2 sm:gap-4">
        {order.map((r, i) => {
          const pos = (Math.min(r.rank, 3) as 1 | 2 | 3);
          const s = podiumStyles[pos];
          return (
            <motion.li
              key={r.name + r.rank}
              initial={reduce ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: reduce ? 0 : [0.1, 0, 0.2][i], ease: "easeOut" }}
              className="flex min-w-0 flex-col items-center gap-2 text-center"
            >
              <span
                className={cx(
                  "flex size-11 items-center justify-center rounded-full sm:size-14",
                  s.medal,
                  pos === 1 && "sm:size-16",
                )}
              >
                <Icon name="medal" size={pos === 1 ? 26 : 22} />
              </span>
              <span className="flex w-full min-w-0 flex-col items-center gap-0.5">
                <span className="flex max-w-full items-center gap-1">
                  <span className="truncate text-[13px] font-semibold sm:text-[15px]">{displayName(r)}</span>
                </span>
                {r.isMe && <Badge tone="navy" className="mt-0.5">Kamu</Badge>}
                <span className="hidden truncate text-xs text-ink-muted sm:block">{r.school}</span>
              </span>
              <div
                className={cx(
                  "flex w-full flex-col items-center justify-start gap-0.5 rounded-t-3xl pt-3",
                  s.block,
                )}
              >
                <span className="tabular text-2xl leading-none font-semibold tracking-tight sm:text-3xl">
                  {r.rank}
                </span>
                <span className="tabular text-xs font-semibold">{r.points} poin</span>
                <span className="sr-only">Medali {s.label}</span>
              </div>
            </motion.li>
          );
        })}
      </ol>
    </section>
  );
}

function RankChip({ rank }: { rank: number }) {
  const tone =
    rank === 1
      ? "bg-brand-lime text-brand-navy"
      : rank === 2
        ? "bg-brand-blue-soft text-brand-blue-deep"
        : rank === 3
          ? "bg-warning-soft text-warning"
          : "text-ink";
  return (
    <span className={cx("tabular flex h-7 min-w-7 items-center justify-center rounded-full px-1.5 text-[13px] font-semibold", tone)}>
      {rank}
    </span>
  );
}

/* ---------- Paginasi ---------- */

function Pagination({
  page,
  pageCount,
  total,
  onChange,
}: {
  page: number;
  pageCount: number;
  total: number;
  onChange: (page: number) => void;
}) {
  const from = page * PAGE_SIZE + 1;
  const to = Math.min(total, from + PAGE_SIZE - 1);
  return (
    <nav aria-label="Halaman leaderboard" className="flex flex-wrap items-center justify-between gap-3">
      <span className="tabular text-xs text-ink-muted">
        {from}–{to} dari {total} peserta
      </span>
      <div className="flex items-center gap-1">
        <button
          type="button"
          aria-label="Halaman sebelumnya"
          disabled={page === 0}
          onClick={() => onChange(page - 1)}
          className="flex size-11 items-center justify-center rounded-full text-ink transition hover:bg-canvas disabled:opacity-35 disabled:hover:bg-transparent"
        >
          <Icon name="chevronLeft" size={18} />
        </button>
        {Array.from({ length: pageCount }, (_, i) => (
          <button
            key={i}
            type="button"
            aria-label={`Halaman ${i + 1}`}
            aria-current={i === page ? "page" : undefined}
            onClick={() => onChange(i)}
            className={cx(
              "tabular hidden size-11 items-center justify-center rounded-full text-[13px] font-semibold transition sm:flex",
              i === page ? "bg-brand-navy text-white" : "text-ink-muted hover:bg-canvas hover:text-ink",
            )}
          >
            {i + 1}
          </button>
        ))}
        <span className="tabular px-2 text-[13px] font-semibold sm:hidden">
          {page + 1} / {pageCount}
        </span>
        <button
          type="button"
          aria-label="Halaman berikutnya"
          disabled={page >= pageCount - 1}
          onClick={() => onChange(page + 1)}
          className="flex size-11 items-center justify-center rounded-full text-ink transition hover:bg-canvas disabled:opacity-35 disabled:hover:bg-transparent"
        >
          <Icon name="chevronRight" size={18} />
        </button>
      </div>
    </nav>
  );
}

/* ---------- Kosong ---------- */

function EmptyBoard({
  board,
  fallback,
  onSwitch,
}: {
  board: BoardMeta;
  fallback?: BoardMeta;
  onSwitch: (key: BoardKey) => void;
}) {
  return (
    <Card className="flex flex-col items-center gap-4 px-6 py-14 text-center sm:py-20">
      <IconTile tone="gray" className="size-14 rounded-2xl">
        <Icon name="clock" size={26} />
      </IconTile>
      <div className="flex max-w-md flex-col gap-1.5">
        <h2 className="text-xl font-semibold tracking-tight">Leaderboard belum dipublikasikan</h2>
        <p className="text-sm leading-relaxed text-ink-muted">
          Peringkat {board.subject} {board.level} untuk {board.event} akan tampil
          setelah panitia mempublikasikan hasil (H+1 setelah ujian). Kami akan
          mengirim notifikasi saat sudah tersedia.
        </p>
      </div>
      {fallback && (
        <Button variant="outline" onClick={() => onSwitch(fallback.key)}>
          Lihat {fallback.short}
          <Icon name="arrowRight" size={16} />
        </Button>
      )}
    </Card>
  );
}

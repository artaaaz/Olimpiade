"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import * as pdfjs from "pdfjs-dist";

pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();

export function PolicyPdfReader({ eventId, onClose, onOpened }: { eventId: string; onClose: () => void; onOpened: () => void }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const documentRef = useRef<pdfjs.PDFDocumentProxy | null>(null);
  const [loading, setLoading] = useState(true);
  const [documentLoaded, setDocumentLoaded] = useState(false);
  const [error, setError] = useState("");
  const [pageCount, setPageCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    const previousOverflow = window.document.body.style.overflow;
    window.document.body.style.overflow = "hidden";
    return () => { window.document.body.style.overflow = previousOverflow; };
  }, []);

  // Load the policy once. Zooming only rerenders the cached PDF and must not replace
  // the server read-session cookie with a new, incomplete session.
  useEffect(() => {
    let cancelled = false;
    let task: ReturnType<typeof pdfjs.getDocument> | undefined;
    const load = async () => {
      try {
        const response = await fetch(`/demo/buku-panduan?eventId=${encodeURIComponent(eventId)}`, { credentials: "same-origin", cache: "no-store" });
        if (!response.ok) throw new Error("PDF request failed");
        const data = new Uint8Array(await response.arrayBuffer());
        if (cancelled) return;
        task = pdfjs.getDocument({ data });
        const document = await task.promise;
        if (cancelled) { await task?.destroy(); return; }
        documentRef.current = document;
        setPageCount(document.numPages);
        setDocumentLoaded(true);
        setError("");
        onOpened();
      } catch {
        if (!cancelled) setError("Buku panduan gagal dimuat. Persetujuan tetap tidak tersedia.");
      }
    };
    void load();
    return () => {
      cancelled = true;
      documentRef.current = null;
      void task?.destroy();
    };
  }, [eventId, onOpened]);

  useEffect(() => {
    const document = documentRef.current;
    const container = scrollRef.current;
    if (!documentLoaded || !document || !container) return;
    let cancelled = false;
    setLoading(true);
    container.replaceChildren();
    const renderPages = async () => {
      try {
        for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
          const page = await document.getPage(pageNumber);
          if (cancelled) return;
          const baseViewport = page.getViewport({ scale: 1 });
          const fit = Math.max(0.1, Math.min(1, (container.clientWidth - 36) / baseViewport.width));
          const viewport = page.getViewport({ scale: fit * zoom });
          const wrapper = window.document.createElement("div");
          wrapper.className = "mb-4 flex justify-center rounded-lg bg-white p-2 shadow";
          wrapper.dataset.page = String(pageNumber);
          const canvas = window.document.createElement("canvas");
          const context = canvas.getContext("2d");
          if (!context) throw new Error("Browser tidak mendukung tampilan PDF.");
          const pixelRatio = window.devicePixelRatio || 1;
          canvas.width = Math.ceil(viewport.width * pixelRatio);
          canvas.height = Math.ceil(viewport.height * pixelRatio);
          canvas.style.width = `${Math.ceil(viewport.width)}px`;
          canvas.style.height = `${Math.ceil(viewport.height)}px`;
          wrapper.append(canvas);
          container.append(wrapper);
          await page.render({ canvas, canvasContext: context, viewport, transform: pixelRatio === 1 ? undefined : [pixelRatio, 0, 0, pixelRatio, 0, 0] }).promise;
        }
        if (!cancelled) {
          setLoading(false);
        }
      } catch {
        if (!cancelled) { setError("Halaman PDF gagal ditampilkan. Persetujuan tetap tidak tersedia."); setLoading(false); }
      }
    };
    void renderPages();
    return () => { cancelled = true; container.replaceChildren(); };
  }, [documentLoaded, zoom]);

  const handleScroll = useCallback(() => {
    const node = scrollRef.current;
    if (!node) return;
    const pages = Array.from(node.querySelectorAll<HTMLElement>("[data-page]"));
    const closest = pages.find((page) => page.offsetTop + page.offsetHeight >= node.scrollTop + 8);
    if (closest) setCurrentPage(Number(closest.dataset.page));
  }, []);

  const goToPage = (page: number) => {
    const target = scrollRef.current?.querySelector<HTMLElement>(`[data-page="${page}"]`);
    target?.scrollIntoView({ behavior: "smooth", block: "start" });
    setCurrentPage(page);
  };

  return (
    <div className="fixed inset-0 z-[100] flex flex-col bg-slate-950/95 p-2 text-white sm:p-4" role="dialog" aria-modal="true" aria-label="Buku panduan Aksara Champion">
      <header className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 border-b border-white/15 pb-3">
        <div className="min-w-0"><h2 className="font-bold">Buku Panduan Aksara Champion <span className="text-xs font-normal text-white/60">DEMO</span></h2><p className="text-xs text-white/65" aria-live="polite">{loading ? "Memuat PDF…" : error || `Halaman ${currentPage} dari ${pageCount}`}</p></div>
        <nav className="flex flex-wrap items-center gap-2" aria-label="Kontrol PDF">
          <button type="button" disabled={loading || currentPage <= 1} onClick={() => goToPage(Math.max(1, currentPage - 1))} className="rounded-lg border border-white/25 px-3 py-2 text-sm disabled:opacity-40">Sebelumnya</button>
          <button type="button" disabled={loading || !pageCount || currentPage >= pageCount} onClick={() => goToPage(Math.min(pageCount, currentPage + 1))} className="rounded-lg border border-white/25 px-3 py-2 text-sm disabled:opacity-40">Berikutnya</button>
          <button type="button" disabled={zoom <= 0.75} onClick={() => setZoom((value) => Math.max(0.75, Number((value - 0.15).toFixed(2))))} aria-label="Perkecil PDF" className="rounded-lg border border-white/25 px-3 py-2 text-sm disabled:opacity-40">−</button>
          <span className="min-w-12 text-center text-xs">{Math.round(zoom * 100)}%</span>
          <button type="button" disabled={zoom >= 1.75} onClick={() => setZoom((value) => Math.min(1.75, Number((value + 0.15).toFixed(2))))} aria-label="Perbesar PDF" className="rounded-lg border border-white/25 px-3 py-2 text-sm disabled:opacity-40">+</button>
          <a href={`/demo/buku-panduan?eventId=${encodeURIComponent(eventId)}&download=1`} className="rounded-lg border border-white/25 px-3 py-2 text-sm">Unduh</a>
          <button type="button" onClick={onClose} className="rounded-lg bg-white px-4 py-2 text-sm font-bold text-slate-900">Tutup</button>
        </nav>
      </header>
      <div ref={scrollRef} onScroll={handleScroll} className="mx-auto mt-3 min-h-0 w-full max-w-6xl flex-1 overflow-auto overscroll-contain rounded-lg bg-slate-800 p-2 sm:p-4" />
      {error && <p role="alert" className="mx-auto mt-2 w-full max-w-6xl text-sm text-red-200">{error}</p>}
    </div>
  );
}

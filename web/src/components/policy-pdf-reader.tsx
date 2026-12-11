"use client";

import { useEffect, useRef, useState } from "react";
import * as pdfjs from "pdfjs-dist";

pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();

export function PolicyPdfReader({ onClose, onCompleted }: { onClose: () => void; onCompleted: () => void }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const completionSent = useRef(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pageCount, setPageCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let task: ReturnType<typeof pdfjs.getDocument> | undefined;
    const container = scrollRef.current;
    const render = async () => {
      if (!container) return;
      try {
        const response = await fetch("/demo/buku-panduan", { credentials: "same-origin", cache: "no-store" });
        if (!response.ok) throw new Error("PDF request failed");
        const data = new Uint8Array(await response.arrayBuffer());
        if (cancelled) return;
        task = pdfjs.getDocument({ data });
        const document = await task.promise;
        if (cancelled) return;
        setPageCount(document.numPages);
        for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
          const page = await document.getPage(pageNumber);
          if (cancelled) return;
          const baseViewport = page.getViewport({ scale: 1 });
          const scale = Math.max(0.1, Math.min(1, (container.clientWidth - 24) / baseViewport.width));
          const viewport = page.getViewport({ scale });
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
        if (!cancelled) setLoading(false);
      } catch {
        if (!cancelled) {
          setError("Buku panduan gagal dimuat. Persetujuan tetap tidak tersedia.");
          setLoading(false);
        }
      }
    };
    void render();
    return () => {
      cancelled = true;
      void task?.destroy();
      container?.replaceChildren();
    };
  }, []);

  async function handleScroll() {
    const node = scrollRef.current;
    if (!node || loading || error || completionSent.current) return;
    if (node.scrollTop + node.clientHeight < node.scrollHeight - 8) return;
    completionSent.current = true;
    try {
      const response = await fetch("/api/policy/complete", { method: "POST", credentials: "same-origin" });
      if (!response.ok) throw new Error("Receipt rejected");
      onCompleted();
    } catch {
      completionSent.current = false;
      setError("Status penyelesaian dokumen gagal disimpan. Silakan coba lagi.");
    }
  }

  return (
    <section className="flex flex-col gap-2 rounded-xl border border-white/15 bg-black/15 p-3" aria-label="Pembaca buku panduan PDF">
      <div className="flex items-center justify-between gap-3 text-xs text-white/75">
        <span>{loading ? "Memuat PDF…" : error || `${pageCount} halaman · gulir sampai bagian akhir`}</span>
        <button type="button" onClick={onClose} className="shrink-0 underline">Tutup</button>
      </div>
      <div ref={scrollRef} onScroll={handleScroll} className="max-h-[40vh] min-h-48 overflow-y-auto overscroll-contain rounded-lg bg-white/5 p-2" />
      {error && <p role="alert" className="text-xs text-red-200">{error}</p>}
    </section>
  );
}

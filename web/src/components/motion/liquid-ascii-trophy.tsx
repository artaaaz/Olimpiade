"use client";

import { useEffect, useRef } from "react";

/**
 * Ilustrasi ASCII "cair": piala di tengah, medali di kiri, sertifikat di kanan.
 * Dibuat sendiri (bukan paket @reactbits-starter yang berbayar).
 *
 * Cara kerja: ketiga bentuk digambar sebagai siluet di kanvas tersembunyi
 * (kanal merah = piala, hijau = medali, biru = sertifikat). Setiap sel grid
 * mengambil sampel siluet pada posisi yang digeser gelombang + riak kursor,
 * lalu kecerahannya dipetakan ke karakter ASCII.
 */

const RAMP = " .,:;-=+*%#@";
const DESIGN_W = 1000;
const DESIGN_H = 380;

const COLORS = {
  trophy: [227, 255, 59], // lime
  medal: [51, 164, 250], // biru langit
  cert: [222, 224, 237], // mist
  ambient: [90, 102, 160],
} as const;

function drawShapes(ctx: CanvasRenderingContext2D) {
  const r = (v: number) => `rgb(${v},0,0)`;
  const g = (v: number) => `rgb(0,${v},0)`;
  const b = (v: number) => `rgb(0,0,${v})`;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  /* ---- Piala (tengah) ---- */
  ctx.fillStyle = r(255);
  ctx.beginPath();
  ctx.moveTo(410, 40);
  ctx.lineTo(590, 40);
  ctx.quadraticCurveTo(592, 205, 500, 222);
  ctx.quadraticCurveTo(408, 205, 410, 40);
  ctx.fill();
  ctx.strokeStyle = r(235);
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.arc(410, 100, 44, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(590, 100, 44, -Math.PI * 0.5, Math.PI * 0.5);
  ctx.stroke();
  ctx.fillRect(486, 218, 28, 52); // batang
  ctx.fillRect(448, 268, 104, 24); // dudukan
  ctx.fillRect(424, 292, 152, 30);
  // bintang di badan piala (lebih redup agar terlihat sebagai detail)
  ctx.fillStyle = r(120);
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? 34 : 14;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    ctx.lineTo(500 + Math.cos(a) * rad, 115 + Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fill();

  /* ---- Medali (kiri) ---- */
  ctx.fillStyle = g(150);
  ctx.beginPath();
  ctx.moveTo(170, 20);
  ctx.lineTo(210, 20);
  ctx.lineTo(250, 140);
  ctx.lineTo(214, 140);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(290, 20);
  ctx.lineTo(250, 20);
  ctx.lineTo(210, 140);
  ctx.lineTo(246, 140);
  ctx.fill();
  ctx.fillStyle = g(255);
  ctx.beginPath();
  ctx.arc(230, 205, 66, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = g(110);
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(230, 205, 46, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = g(110);
  ctx.font = "bold 62px Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("1", 230, 208);

  /* ---- Sertifikat (kanan) ---- */
  ctx.fillStyle = b(235);
  ctx.beginPath();
  ctx.roundRect(670, 60, 210, 170, 10);
  ctx.fill();
  ctx.fillStyle = b(95);
  for (const [y, w] of [
    [96, 150],
    [124, 120],
    [150, 140],
    [176, 90],
  ] as const) {
    ctx.fillRect(775 - w / 2, y, w, 8);
  }
  // segel + pita
  ctx.fillStyle = b(255);
  ctx.beginPath();
  ctx.moveTo(838, 236);
  ctx.lineTo(826, 290);
  ctx.lineTo(846, 276);
  ctx.lineTo(858, 296);
  ctx.lineTo(862, 236);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(848, 226, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = b(120);
  ctx.beginPath();
  ctx.arc(848, 226, 14, 0, Math.PI * 2);
  ctx.fill();
}

export function LiquidAsciiTrophy({ className }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mask = document.createElement("canvas");
    const mctx = mask.getContext("2d", { willReadFrequently: true })!;

    let w = 0;
    let h = 0;
    let cell = 12;
    let cols = 0;
    let rows = 0;
    let data: Uint8ClampedArray | null = null;
    let raf = 0;
    let visible = true;
    let last = 0;
    const pointer = { x: -9999, y: -9999, active: false };
    const ripples: Array<{ x: number; y: number; t: number }> = [];
    const start = performance.now();

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      w = Math.max(1, Math.round(rect.width));
      h = Math.max(1, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cell = w < 640 ? 8 : 11;
      cols = Math.ceil(w / (cell * 0.62));
      rows = Math.ceil(h / cell);

      // Gambar siluet di ruang desain lalu skalakan "contain" ke kanvas.
      mask.width = w;
      mask.height = h;
      mctx.fillStyle = "#000";
      mctx.fillRect(0, 0, w, h);
      const s = Math.min(w / DESIGN_W, h / DESIGN_H) * 0.92;
      mctx.save();
      mctx.translate((w - DESIGN_W * s) / 2, (h - DESIGN_H * s) / 2);
      mctx.scale(s, s);
      drawShapes(mctx);
      mctx.restore();
      data = mctx.getImageData(0, 0, w, h).data;
      draw(performance.now());
    };

    const draw = (now: number) => {
      if (!data) return;
      const t = reduced ? 0 : (now - start) / 1000;
      const cw = w / cols;
      ctx.clearRect(0, 0, w, h);
      ctx.font = `600 ${cell}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      // Buang riak yang sudah selesai.
      while (ripples.length && t - ripples[0].t > 2.2) ripples.shift();

      for (let row = 0; row < rows; row++) {
        const cy = row * cell + cell / 2;
        for (let col = 0; col < cols; col++) {
          const cx = col * cw + cw / 2;

          // Gelombang "cair" global.
          let dx = Math.sin(cy * 0.045 + t * 1.6) * 5 + Math.sin(cx * 0.02 - t) * 2;
          let dy = Math.cos(cx * 0.035 + t * 1.2) * 4;

          // Riak mengikuti kursor.
          if (pointer.active) {
            const px = cx - pointer.x;
            const py = cy - pointer.y;
            const d = Math.hypot(px, py) || 1;
            const amp = 14 * Math.exp(-d / 110) * Math.sin(d * 0.09 - t * 7);
            dx += (px / d) * amp;
            dy += (py / d) * amp;
          }
          // Riak klik yang menyebar.
          for (const rp of ripples) {
            const age = t - rp.t;
            const px = cx - rp.x;
            const py = cy - rp.y;
            const d = Math.hypot(px, py) || 1;
            const front = age * 260;
            const amp = 18 * Math.exp(-Math.abs(d - front) / 26) * Math.max(0, 1 - age / 2.2);
            dx += (px / d) * amp;
            dy += (py / d) * amp;
          }

          const sx = Math.min(w - 1, Math.max(0, Math.round(cx + dx)));
          const sy = Math.min(h - 1, Math.max(0, Math.round(cy + dy)));
          const i = (sy * w + sx) * 4;
          const rv = data[i];
          const gv = data[i + 1];
          const bv = data[i + 2];

          let v = Math.max(rv, gv, bv) / 255;
          let color: readonly number[] = COLORS.ambient;
          if (v > 0.02) {
            color = rv >= gv && rv >= bv ? COLORS.trophy : gv >= bv ? COLORS.medal : COLORS.cert;
            // kilau yang bergerak menyapu bentuk
            v = Math.min(1, v * (0.82 + 0.25 * Math.sin(cx * 0.03 - t * 2.4)));
          } else {
            // latar: titik-titik samar yang mengalir
            v = 0.12 + 0.1 * Math.sin(cx * 0.05 + cy * 0.04 - t * 1.4);
            if (v < 0.13) continue;
          }

          const ch = RAMP[Math.min(RAMP.length - 1, Math.floor(v * (RAMP.length - 1)))];
          if (ch === " ") continue;
          ctx.fillStyle = `rgba(${color[0]},${color[1]},${color[2]},${0.35 + v * 0.65})`;
          ctx.fillText(ch, cx, cy);
        }
      }
    };

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (!visible || now - last < 33) return; // ~30 fps
      last = now;
      draw(now);
    };

    const toLocal = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };
    const onMove = (e: PointerEvent) => {
      const p = toLocal(e);
      pointer.x = p.x;
      pointer.y = p.y;
      pointer.active = true;
    };
    const onLeave = () => {
      pointer.active = false;
    };
    const onDown = (e: PointerEvent) => {
      const p = toLocal(e);
      ripples.push({ x: p.x, y: p.y, t: (performance.now() - start) / 1000 });
    };

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const io = new IntersectionObserver((entries) => {
      visible = entries.some((en) => en.isIntersecting);
    });
    io.observe(canvas);
    resize();

    if (!reduced) {
      raf = requestAnimationFrame(loop);
      canvas.addEventListener("pointermove", onMove);
      canvas.addEventListener("pointerleave", onLeave);
      canvas.addEventListener("pointerdown", onDown);
    }

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("pointerdown", onDown);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label="Ilustrasi ASCII piala, medali, dan sertifikat"
      className={className}
    />
  );
}

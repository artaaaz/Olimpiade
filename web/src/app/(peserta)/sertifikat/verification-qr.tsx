import { cx } from "@/components/ui/primitives";

const SIZE = 21;

/** Titik pola deteksi (finder) di tiga sudut, seperti QR versi 1. */
function inFinder(x: number, y: number) {
  const corners = [
    [0, 0],
    [SIZE - 7, 0],
    [0, SIZE - 7],
  ];
  for (const [cx0, cy0] of corners) {
    const dx = x - cx0;
    const dy = y - cy0;
    if (dx >= -1 && dx <= 7 && dy >= -1 && dy <= 7) {
      if (dx < 0 || dy < 0 || dx > 6 || dy > 6) return { zone: true, on: false };
      const ring = dx === 0 || dy === 0 || dx === 6 || dy === 6;
      const core = dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4;
      return { zone: true, on: ring || core };
    }
  }
  return { zone: false, on: false };
}

/**
 * Visual mirip QR yang deterministik dari kode verifikasi.
 * DEMO: bukan QR yang dapat dipindai. Produksi: QR asli dari modul sertifikat.
 */
export function VerificationQr({ code, className }: { code: string; className?: string }) {
  let h = 2166136261;
  for (const ch of code) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);

  const cells: Array<[number, number]> = [];
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const f = inFinder(x, y);
      if (f.zone) {
        if (f.on) cells.push([x, y]);
        continue;
      }
      h = Math.imul(h ^ (x * 31 + y * 17), 2654435761) >>> 0;
      if ((h >>> 13) % 2 === 0) cells.push([x, y]);
    }
  }

  return (
    <svg
      viewBox={`-1 -1 ${SIZE + 2} ${SIZE + 2}`}
      className={cx("rounded-xl bg-white", className)}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {cells.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill="#252943" />
      ))}
    </svg>
  );
}

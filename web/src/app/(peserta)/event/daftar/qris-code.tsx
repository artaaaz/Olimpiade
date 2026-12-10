// Kode QR tiruan untuk tampilan (bukan QRIS sungguhan). QRIS asli dibuat
// oleh penyedia pembayaran (DEC-06) dan ditampilkan sebagai gambar.
const SIZE = 17;

function buildCells() {
  let seed = 7;
  const cells: boolean[] = [];
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      const finder = (r < 5 && c < 5) || (r < 5 && c > 11) || (r > 11 && c < 5);
      const ring =
        finder &&
        (r % 12 === 0 ||
          r % 12 === 4 ||
          c % 12 === 0 ||
          c % 12 === 4 ||
          (r % 12 === 2 && c % 12 === 2));
      seed = (seed * 31 + 11) % 97;
      cells.push(finder ? ring : seed % 3 === 0);
    }
  }
  return cells;
}

const cells = buildCells();

export function QrisCode() {
  return (
    <svg
      role="img"
      aria-label="Kode QRIS pembayaran (contoh)"
      viewBox={`-1 -1 ${SIZE + 2} ${SIZE + 2}`}
      className="size-[180px] bg-white sm:size-[190px]"
      shapeRendering="crispEdges"
    >
      {cells.map((on, i) =>
        on ? (
          <rect key={i} x={i % SIZE} y={Math.floor(i / SIZE)} width="1" height="1" fill="#252943" />
        ) : null,
      )}
    </svg>
  );
}

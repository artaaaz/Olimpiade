import "server-only";

/**
 * Pembuat PDF sederhana (1 halaman, font Helvetica bawaan PDF) untuk DEMO.
 * Produksi: sertifikat dibuat oleh worker dengan template resmi (FSD modul Sertifikat).
 */

type RGB = [number, number, number];

const hex = (h: string): RGB => {
  const n = parseInt(h.replace("#", ""), 16);
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};
const rgb = (c: RGB) => c.map((v) => v.toFixed(3)).join(" ");

// Font standar PDF hanya mendukung WinAnsi: ganti karakter khusus ke ASCII.
const clean = (s: string) =>
  s
    .replace(/[–—]/g, "-")
    .replace(/·/g, "-")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[^\x20-\x7E]/g, "")
    .replace(/([\\()])/g, "\\$1");

// Perkiraan lebar teks Helvetica (rata-rata 0,5 em) untuk perataan tengah.
const approxWidth = (s: string, size: number, bold: boolean) =>
  s.length * size * (bold ? 0.56 : 0.5);

export class PdfPage {
  private ops: string[] = [];
  constructor(
    readonly width: number,
    readonly height: number,
  ) {}

  rect(x: number, y: number, w: number, h: number, fill: string) {
    this.ops.push(`${rgb(hex(fill))} rg ${x} ${y} ${w} ${h} re f`);
    return this;
  }

  strokeRect(x: number, y: number, w: number, h: number, color: string, lineWidth = 1) {
    this.ops.push(`${rgb(hex(color))} RG ${lineWidth} w ${x} ${y} ${w} ${h} re S`);
    return this;
  }

  text(
    str: string,
    x: number | "center",
    y: number,
    size: number,
    opts: { bold?: boolean; color?: string } = {},
  ) {
    const bold = !!opts.bold;
    const s = clean(str);
    const px = x === "center" ? (this.width - approxWidth(s, size, bold)) / 2 : x;
    this.ops.push(
      `BT /${bold ? "F2" : "F1"} ${size} Tf ${rgb(hex(opts.color ?? "#252943"))} rg ${px.toFixed(1)} ${y} Td (${s}) Tj ET`,
    );
    return this;
  }

  toBuffer() {
    return pdfPagesBuffer([this]);
  }

  stream() { return this.ops.join("\n"); }
}

export function pdfPagesBuffer(pages: PdfPage[]) {
  if (!pages.length) throw new Error("PDF needs at least one page");
  const pageStart = 3;
  const fontRegular = pageStart + pages.length;
  const fontBold = fontRegular + 1;
  const streamStart = fontBold + 1;
  const kids = pages.map((_, index) => `${pageStart + index} 0 R`).join(" ");
  const objects = [
    `<< /Type /Catalog /Pages 2 0 R >>`,
    `<< /Type /Pages /Kids [${kids}] /Count ${pages.length} >>`,
    ...pages.map((page, index) => `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${page.width} ${page.height}] /Resources << /Font << /F1 ${fontRegular} 0 R /F2 ${fontBold} 0 R >> >> /Contents ${streamStart + index} 0 R >>`),
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>",
    ...pages.map((page) => {
      const stream = page.stream();
      return `<< /Length ${Buffer.byteLength(stream, "latin1")} >>\nstream\n${stream}\nendstream`;
    }),
  ];
  let out = "%PDF-1.4\n";
  const offsets: number[] = [];
  objects.forEach((body, index) => {
    offsets.push(Buffer.byteLength(out, "latin1"));
    out += `${index + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xref = Buffer.byteLength(out, "latin1");
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  out += offsets.map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`).join("");
  out += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(out, "latin1");
}

export function pdfResponse(buf: Buffer, filename: string, disposition: "inline" | "attachment" = "attachment") {
  return new Response(new Uint8Array(buf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${disposition}; filename="${filename}"`,
      "Cache-Control": "private, no-store",
    },
  });
}

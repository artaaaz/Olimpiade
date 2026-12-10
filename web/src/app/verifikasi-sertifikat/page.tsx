import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { Badge, Card, IconTile, cx } from "@/components/ui/primitives";
import {
  findCertificate,
  formatCode,
  sampleCodes,
  type Certificate,
} from "@/lib/sample/sertifikat";
import { SubmitButton } from "./submit-button";

export const metadata: Metadata = {
  title: "Verifikasi Sertifikat",
  description: "Periksa keaslian sertifikat dan piagam Aksara Champion.",
};

// UI-PAR-14: halaman publik (tanpa login). Data contoh; produksi memakai API-CERT-03 + rate limit per IP.
export default async function VerifikasiSertifikatPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { kode: raw } = await searchParams;
  const kode = (Array.isArray(raw) ? raw[0] : raw)?.trim() ?? "";
  const result = kode ? findCertificate(kode) : null;

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <header className="flex items-center justify-between gap-4 px-5 py-5 sm:px-8">
        <Link href="/" className="flex items-center gap-2.5" aria-label="Aksara Champion, beranda">
          <span className="flex size-10 items-center justify-center rounded-xl bg-brand-blue text-[15px] font-semibold text-white">
            AC
          </span>
          <span className="flex flex-col leading-tight">
            <span className="text-base font-semibold">Aksara</span>
            <span className="text-[13px] font-semibold text-ink-muted">Champion</span>
          </span>
        </Link>
        <Link
          href="/login"
          className="inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold text-ink-muted transition hover:bg-surface hover:text-ink"
        >
          Masuk
        </Link>
      </header>

      <main className="flex flex-1 justify-center px-4 pt-6 pb-16 sm:pt-12">
        <div className="flex w-full max-w-xl flex-col gap-6">
          <div className="flex flex-col items-center gap-3 text-center">
            <IconTile tone="navy" className="size-14 rounded-2xl">
              <Icon name="shield" size={26} />
            </IconTile>
            <h1 className="text-[28px] leading-tight font-semibold tracking-[-0.02em] sm:text-[34px]">
              Verifikasi Sertifikat
            </h1>
            <p className="max-w-md text-sm leading-relaxed text-ink-muted sm:text-[15px]">
              Masukkan kode verifikasi yang tertera di sertifikat atau pindai kode QR
              untuk memeriksa keasliannya.
            </p>
          </div>

          <Card>
            <Form action="/verifikasi-sertifikat" className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <label className="flex flex-1 flex-col gap-1.5">
                <span className="text-xs font-semibold text-ink-muted">Kode verifikasi</span>
                <input
                  key={kode}
                  name="kode"
                  defaultValue={kode}
                  required
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  placeholder="mis. K7QM-2XWP-9HDA-4RTE"
                  className="tabular min-h-11 rounded-xl border border-line bg-surface px-4 text-[15px] tracking-wide uppercase outline-none transition placeholder:tracking-normal placeholder:normal-case placeholder:text-ink-muted/70 focus:border-brand-blue focus:ring-4 focus:ring-brand-blue/15"
                />
              </label>
              <SubmitButton />
            </Form>
            {!kode && (
              <p className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-muted">
                Coba contoh:
                <Link href={`?kode=${sampleCodes.valid}`} className="inline-flex min-h-9 items-center font-semibold text-brand-blue-deep hover:underline">
                  sertifikat valid
                </Link>
                ·
                <Link href={`?kode=${sampleCodes.revoked}`} className="inline-flex min-h-9 items-center font-semibold text-brand-blue-deep hover:underline">
                  sertifikat dicabut
                </Link>
                ·
                <Link href="?kode=XXXX-0000-YYYY-1111" className="inline-flex min-h-9 items-center font-semibold text-brand-blue-deep hover:underline">
                  kode salah
                </Link>
              </p>
            )}
          </Card>

          {kode && (
            <section aria-live="polite" aria-label="Hasil verifikasi">
              {result ? <ResultCard cert={result} /> : <NotFound kode={kode} />}
            </section>
          )}

          <p className="text-center text-xs leading-relaxed text-ink-muted">
            Halaman ini hanya menampilkan data publik sertifikat, tanpa data kontak peserta.
          </p>
        </div>
      </main>
    </div>
  );
}

function ResultCard({ cert }: { cert: Certificate }) {
  const valid = cert.status === "VALID";
  const rows: Array<[string, string]> = [
    ["Nama", cert.holder],
    ["Event", cert.event],
    ["Mata pelajaran", `${cert.subject} · ${cert.level}`],
    ["Tipe", `${cert.title} (${cert.type})`],
    ["Nomor sertifikat", cert.number],
    ["Tanggal terbit", cert.issuedLabel],
  ];

  return (
    <Card className="flex flex-col gap-5 overflow-hidden p-0 sm:p-0">
      <div
        className={cx(
          "flex items-center gap-4 px-5 py-5 sm:px-6",
          valid ? "bg-success-soft" : "bg-danger-soft",
        )}
      >
        <span
          className={cx(
            "flex size-12 flex-none items-center justify-center rounded-full text-white",
            valid ? "bg-success" : "bg-danger",
          )}
        >
          <Icon name={valid ? "check" : "warning"} size={24} strokeWidth={2.4} />
        </span>
        <div className="flex min-w-0 flex-col gap-1">
          <Badge tone={valid ? "green" : "red"} className="self-start">
            {cert.status}
          </Badge>
          <span className={cx("text-[17px] font-semibold tracking-tight", valid ? "text-success" : "text-danger")}>
            {valid ? "Sertifikat asli dan berlaku" : "Sertifikat telah dicabut"}
          </span>
        </div>
      </div>

      <dl className="flex flex-col px-5 sm:px-6">
        {rows.map(([k, v]) => (
          <div key={k} className="flex flex-col gap-0.5 border-t border-line-soft py-3 first:border-t-0 sm:flex-row sm:justify-between sm:gap-4">
            <dt className="text-sm text-ink-muted">{k}</dt>
            <dd className={cx("text-sm font-semibold sm:text-right", k === "Nomor sertifikat" && "tabular")}>{v}</dd>
          </div>
        ))}
      </dl>

      <div className="px-5 pb-5 sm:px-6 sm:pb-6">
        {valid ? (
          <p className="flex items-center gap-2 text-xs text-ink-muted">
            <Icon name="qr" size={16} />
            Kode <span className="tabular font-semibold text-ink">{formatCode(cert.code)}</span>
          </p>
        ) : (
          <p className="rounded-2xl bg-canvas p-4 text-sm leading-relaxed text-ink-muted">
            {cert.revokedReason ?? "Sertifikat ini tidak lagi berlaku."} Mintalah pemilik
            sertifikat menunjukkan versi terbaru.
          </p>
        )}
      </div>
    </Card>
  );
}

function NotFound({ kode }: { kode: string }) {
  return (
    <Card className="flex flex-col items-center gap-3 py-10 text-center">
      <IconTile tone="gray" className="size-12 rounded-full">
        <Icon name="search" size={22} />
      </IconTile>
      <h2 className="text-lg font-semibold tracking-tight">Sertifikat tidak ditemukan</h2>
      <p className="max-w-sm text-sm leading-relaxed text-ink-muted">
        Tidak ada sertifikat dengan kode{" "}
        <span className="tabular font-semibold break-all text-ink">{kode.toUpperCase()}</span>.
        Periksa kembali penulisan kode.
      </p>
    </Card>
  );
}

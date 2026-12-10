import Link from "next/link";

// Halaman publik sementara. Landing page final mengikuti keputusan konten client.
export default function Home() {
  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="flex max-w-lg flex-col items-start gap-6 rounded-card bg-surface p-8 shadow-sm">
        <span className="bg-brand-gradient flex size-12 items-center justify-center rounded-[14px] text-lg font-semibold text-white">
          AC
        </span>
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-semibold tracking-tight">
            Aksara Champion
          </h1>
          <p className="text-ink-muted">
            Platform olimpiade online untuk pelajar Indonesia.
          </p>
        </div>
        <Link
          href="/login"
          className="inline-flex min-h-11 items-center rounded-xl bg-brand-lime px-5 text-sm font-bold text-brand-navy"
        >
          Masuk
        </Link>
      </div>
    </main>
  );
}

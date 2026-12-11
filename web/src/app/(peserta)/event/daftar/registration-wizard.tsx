"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { Badge, Button, ButtonLink, Card, cx } from "@/components/ui/primitives";
import {
  TWIBBON_URL,
  freeRequirements,
  formatRupiah,
  levels,
  openEvent,
  participantLevel,
  subjectsByLevel,
} from "@/lib/sample/event";
import { Steps, type Step } from "../steps";
import { VipCard } from "@/components/vip-card";
import { QrisCode } from "./qris-code";
import { vipPriceBreakdown } from "@/lib/pricing";

type WizardStep = 1 | 2 | 3 | 4;
type RegType = "FREE" | "VIP";
type FreeConfig = {
  competition: { id: string; name: string };
  requirements: Array<{ id: string; title: string; description: string | null; minFiles: number; sortOrder: number }>;
  subjects: Array<{ id: string; name: string }>;
  existingRegistration: null | {
    id: string;
    status: string;
    registrationType: "FREE" | "VIP";
    submissions: Array<{ freeRequirementId: string; status: string; reviewNote: string | null }>;
  };
};

const MAX_FREE = openEvent.maxSubjects;
const MAX = openEvent.maxSubjectsVip; // batas tertinggi (VIP)
const PRICING = {
  vipPrice: openEvent.vipPrice,
  vipIncludedSubjects: openEvent.vipIncluded,
  vipExtraSubjectPrice: openEvent.vipExtra,
};
const priceNote = `${formatRupiah(openEvent.vipPrice)} sudah dapat ${openEvent.vipIncluded} mapel, +${formatRupiah(openEvent.vipExtra)} tiap tambah 1 mapel`;
const levelLabel = levels.find((l) => l.key === participantLevel)!.label;

/**
 * Wizard pendaftaran (tampilan saja, data contoh):
 * 1 pilih mapel → 2 jenis (Gratis/VIP) → 3 syarat atau QRIS → 4 selesai.
 */
export function RegistrationWizard({
  initialType = "VIP",
  twibbonUrl = "",
}: {
  initialType?: RegType;
  /** Tautan twibbon dari pengaturan admin; kosong → halaman pembuat twibbon bawaan. */
  twibbonUrl?: string;
}) {
  const twibbonHref = twibbonUrl || TWIBBON_URL;
  const [step, setStep] = useState<WizardStep>(1);
  const [picked, setPicked] = useState<string[]>(["Matematika", "Fisika"]);
  const [type, setType] = useState<RegType>(initialType);
  const [freeConfig, setFreeConfig] = useState<FreeConfig | null>(null);
  const [freeConfigError, setFreeConfigError] = useState("");
  const [proofs, setProofs] = useState<Record<string, File[]>>({});
  const [submittingFree, setSubmittingFree] = useState(false);
  const [agreeFreeTerms, setAgreeFreeTerms] = useState(false);
  const [freeSubmissionError, setFreeSubmissionError] = useState("");
  const [freeRegistrationId, setFreeRegistrationId] = useState("");
  const requirements = type === "FREE" ? (freeConfig?.requirements ?? []) : freeRequirements;
  const reqDone = (r: { id: string; minFiles: number }) => (proofs[r.id]?.length ?? 0) >= r.minFiles;
  const existingSubmissions = new Map(freeConfig?.existingRegistration?.submissions.map((submission) => [submission.freeRequirementId, submission]) ?? []);
  const isResubmission = freeConfig?.existingRegistration?.registrationType === "FREE" && freeConfig.existingRegistration.status === "REJECTED";
  const allReqDone = requirements.length === 5 && requirements.every((requirement) => {
    const submitted = existingSubmissions.get(requirement.id);
    if (isResubmission) return submitted?.status !== "REJECTED" || reqDone(requirement);
    return !freeConfig?.existingRegistration && reqDone(requirement);
  });
  const addProofs = (id: string, files: FileList | null, max: number) => {
    if (!files?.length) return;
    const selected = Array.from(files);
    const invalid = selected.find((file) => !["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size < 1 || file.size > 4 * 1024 * 1024);
    if (invalid) {
      setFreeSubmissionError("Pilih gambar JPG, PNG, atau WebP dengan ukuran maksimal 4 MB.");
      return;
    }
    setFreeSubmissionError("");
    setProofs((p) => ({ ...p, [id]: [...(p[id] ?? []), ...selected].slice(0, max) }));
  };
  const removeProof = (id: string, i: number) =>
    setProofs((p) => ({ ...p, [id]: (p[id] ?? []).filter((_, k) => k !== i) }));

  useEffect(() => {
    let active = true;
    fetch("/api/registrations/free-config")
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) throw new Error(body.error ?? "Konfigurasi pendaftaran Gratis gagal dimuat.");
        return body as { config: FreeConfig | null; error?: string };
      })
      .then((body) => {
        if (!active) return;
        setFreeConfig(body.config);
        setFreeConfigError(body.error ?? (body.config ? "" : "Belum ada event Gratis yang sedang dibuka."));
      })
      .catch((error: unknown) => {
        if (active) setFreeConfigError(error instanceof Error ? error.message : "Konfigurasi Gratis gagal dimuat.");
      });
    return () => { active = false; };
  }, []);

  const submitFreeRegistration = async () => {
    if (!freeConfig || !allReqDone || !agreeFreeTerms || submittingFree) return;
    setSubmittingFree(true);
    setFreeSubmissionError("");
    try {
      const requirementsToSubmit = isResubmission
        ? freeConfig.requirements.filter((requirement) => existingSubmissions.get(requirement.id)?.status === "REJECTED")
        : freeConfig.requirements;
      const requirementsPayload = [];
      for (const requirement of requirementsToSubmit) {
        const fileKeys: string[] = [];
        for (const file of proofs[requirement.id] ?? []) {
          const form = new FormData();
          form.set("competitionId", freeConfig.competition.id);
          form.set("freeRequirementId", requirement.id);
          form.set("file", file);
          const uploaded = await fetch("/api/evidence-uploads", { method: "POST", body: form });
          const uploadBody = await uploaded.json();
          if (!uploaded.ok) throw new Error(uploadBody.error?.message ?? "Salah satu bukti gagal diunggah.");
          fileKeys.push(uploadBody.fileKey as string);
        }
        requirementsPayload.push({ freeRequirementId: requirement.id, fileKeys });
      }

      const retry = isResubmission && freeConfig.existingRegistration;
      const subjectIds = freeConfig.subjects.filter((subject) => picked.includes(subject.name)).map((subject) => subject.id);
      if (!retry && !subjectIds.length) throw new Error("Pilih mata pelajaran yang tersedia untuk jenjang pada profilmu.");
      const response = await fetch(retry ? `/api/registrations/${retry.id}/evidences` : "/api/registrations", {
        method: retry ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(retry ? requirementsPayload : {
          competitionId: freeConfig.competition.id,
          registrationType: "FREE",
          competitionSubjectIds: subjectIds,
          agreeTerms: true,
          requirements: requirementsPayload,
        }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error?.message ?? "Pendaftaran Gratis gagal dikirim.");
      setFreeRegistrationId(body.registration.id);
      setStep(4);
    } catch (error) {
      setFreeSubmissionError(error instanceof Error ? error.message : "Bukti gagal dikirim. Coba lagi.");
    } finally {
      setSubmittingFree(false);
    }
  };
  const headingRef = useRef<HTMLDivElement>(null);
  const firstRender = useRef(true);

  // Pindahkan fokus ke awal panel saat langkah berganti (pembaca layar & HP).
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    headingRef.current?.focus();
    headingRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [step]);

  // Batas mapel mengikuti jalur: Gratis 5 (tanpa biaya), VIP hingga 10 (+Rp10.000/mapel di atas 5).
  const isFree = type === "FREE";
  const limit = isFree ? MAX_FREE : MAX;
  const full = picked.length >= limit;
  const toggle = (name: string) =>
    setPicked((p) =>
      p.includes(name) ? p.filter((x) => x !== name) : p.length >= limit ? p : [...p, name],
    );

  const stepState = (n: number): Step["state"] =>
    step > n ? "done" : step === n ? "current" : "next";
  const steps: Step[] = [
    { label: "Pilih mapel", state: stepState(1) },
    { label: "Jenis pendaftaran", state: stepState(2) },
    { label: type === "VIP" ? "Pembayaran" : "Syarat gratis", state: stepState(3) },
  ];

  // Total VIP mengikuti jumlah mapel; nominal final tetap dihitung ulang di server.
  const vip = vipPriceBreakdown(picked.length, PRICING);
  // Gratis selalu bisa dipilih; bila mapel > batas Gratis, peserta diminta mengurangi dulu.
  const freeAllowed = picked.length <= MAX_FREE;
  const effType: RegType = type;
  const freeTooMany = effType === "FREE" && !freeAllowed;
  const availableSubjects = type === "FREE" && freeConfig
    ? freeConfig.subjects.map((subject) => subject.name)
    : subjectsByLevel[participantLevel];
  const total = effType === "VIP" ? vip.total : 0;

  return (
    <>
      <Steps label="Tahapan" steps={steps} />

      <div className="grid items-start gap-5 xl:grid-cols-[2fr_1fr]">
        <Card as="section" className="flex min-w-0 flex-col gap-5 sm:p-7">
          <div ref={headingRef} tabIndex={-1} className="scroll-mt-24 outline-none">
            {step === 1 && (
              <div className="flex flex-col gap-5">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div className="flex flex-col gap-1">
                    <h2 className="text-xl font-bold">Pilih mata pelajaran</h2>
                    <span className="text-sm text-ink-muted">
                      Jenjang {levelLabel} · {isFree ? `Jalur Gratis · maks. ${MAX_FREE} mapel` : `Jalur VIP · maks. ${MAX} mapel`}
                    </span>
                  </div>
                  <Badge tone={full ? "lime" : "blue"} className="px-3.5 py-2 text-sm text-brand-navy">
                    <span aria-live="polite">
                      {picked.length} / {limit} dipilih
                    </span>
                  </Badge>
                </div>

                <fieldset>
                  <legend className="sr-only">Mata pelajaran</legend>
                  <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-3">
                    {availableSubjects.map((name) => {
                      const on = picked.includes(name);
                      const dis = !on && full;
                      // Mapel ke-(N+1) dst. kena biaya tambahan: tandai yang sudah dipilih di urutan itu,
                      // atau yang belum dipilih bila kuota termasuk sudah habis.
                      // Hanya VIP: jalur Gratis tidak ada biaya sama sekali.
                      const extra =
                        !isFree &&
                        (on ? picked.indexOf(name) >= openEvent.vipIncluded : !dis && picked.length >= openEvent.vipIncluded);
                      return (
                        <label
                          key={name}
                          className={cx(
                            "flex min-h-14 items-center gap-3 rounded-[14px] border-2 px-4 text-sm font-semibold transition",
                            on ? "border-brand-blue bg-brand-blue-tint" : "border-line bg-surface",
                            dis ? "cursor-not-allowed opacity-55" : "cursor-pointer hover:border-brand-blue/50",
                          )}
                        >
                          <input
                            type="checkbox"
                            checked={on}
                            disabled={dis}
                            onChange={() => toggle(name)}
                            className="size-[18px] flex-none accent-brand-blue"
                          />
                          <span className="flex-1">{name}</span>
                          {extra && (
                            <span
                              className={cx(
                                "tabular flex-none rounded-full px-2 py-0.5 text-[11px] font-bold",
                                on ? "bg-brand-blue text-white" : "bg-brand-blue-soft text-brand-blue-deep",
                              )}
                            >
                              +{formatRupiah(openEvent.vipExtra)}
                            </span>
                          )}
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
                {isFree ? (
                  <div
                    aria-live="polite"
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-success/40 bg-success-soft px-4 py-3"
                  >
                    <span className="flex flex-col">
                      <span className="text-xs font-semibold text-ink-muted">Jalur Gratis · {picked.length} mapel</span>
                      <span className="text-[13px] text-ink-muted">Tanpa pembayaran — cukup lengkapi syarat (twibbon, IG, dll.).</span>
                    </span>
                    <span className="tabular text-2xl font-semibold text-success">Rp0</span>
                  </div>
                ) : (
                  <div
                    aria-live="polite"
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-brand-blue bg-brand-blue-tint px-4 py-3"
                  >
                    <span className="flex flex-col">
                      <span className="text-xs font-semibold text-ink-muted">Total VIP · {picked.length} mapel</span>
                      <span className="text-[13px] text-ink-muted">
                        {vip.extraSubjects > 0
                          ? `${formatRupiah(vip.base)} + ${vip.extraSubjects} mapel tambahan × ${formatRupiah(vip.extraUnitPrice)}`
                          : `Masih termasuk harga dasar (${vip.includedSubjects} mapel)`}
                      </span>
                    </span>
                    <span className="tabular text-2xl font-semibold text-brand-blue-deep">{formatRupiah(vip.total)}</span>
                  </div>
                )}
                <p className="text-[13px] text-ink-muted">
                  {isFree
                    ? `Jalur Gratis maksimal ${MAX_FREE} mapel. Setelah disetujui, mapel lain bisa ditambah di halaman Event.`
                    : "Pilihan mapel dapat diubah sampai pendaftaran aktif."}
                </p>
                <div className="flex justify-end">
                  <Button
                    variant="blue"
                    className="min-h-12 w-full px-6 text-[15px] sm:w-auto"
                    disabled={picked.length === 0}
                    onClick={() => setStep(2)}
                  >
                    Lanjut pilih jenis pendaftaran
                  </Button>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="flex flex-col gap-5">
                <div className="flex flex-col gap-1">
                  <h2 className="text-xl font-bold">Pilih jenis pendaftaran</h2>
                  <span className="text-sm text-ink-muted">
                    Gratis hingga {MAX_FREE} mapel. VIP: {priceNote}.
                  </span>
                </div>
                <div role="radiogroup" aria-label="Jenis pendaftaran" className="grid gap-4 sm:grid-cols-2">
                  <TypeOption
                    selected={effType === "FREE"}
                    onSelect={() => {
                      setType("FREE");
                      // Sesuaikan pilihan dengan mapel yang tersedia di event Gratis (data server).
                      if (freeConfig?.subjects.length) {
                        const names = new Set(freeConfig.subjects.map((subject) => subject.name));
                        setPicked((p) => {
                          const kept = p.filter((name) => names.has(name));
                          return kept.length ? kept : [freeConfig.subjects[0].name];
                        });
                      }
                    }}
                    disabled={!!freeConfig?.existingRegistration && !isResubmission}
                    title="Gratis"
                    price="Rp0"
                    desc={`${MAX_FREE} mapel. Syarat: follow Instagram, unggah twibbon, tag 5 teman di komentar, bagikan poster ke Story, dan share ke 3 grup. Aktif setelah ditinjau panitia.`}
                  />
                  <TypeOption
                    selected={effType === "VIP"}
                    onSelect={() => setType("VIP")}
                    title="VIP"
                    price={formatRupiah(vip.total)}
                    badge="Langsung aktif"
                    desc={`Untuk ${picked.length} mapel. Bayar dengan QRIS, aktif otomatis setelah lunas.`}
                  />
                </div>
                {freeTooMany && (
                  <div role="alert" className="flex flex-col gap-3 rounded-2xl border border-warning-line bg-warning-soft p-4 text-sm text-warning-ink">
                    <span>
                      Jalur Gratis berlaku untuk <b>{MAX_FREE} mapel</b>, kamu memilih <b>{picked.length}</b>. Pakai{" "}
                      {MAX_FREE} mapel dulu — mapel lainnya bisa ditambah +{formatRupiah(openEvent.vipExtra)}/mapel di halaman
                      Event setelah pendaftaranmu disetujui.
                    </span>
                    <span className="flex flex-wrap gap-2">
                      <Button variant="blue" className="min-h-11 px-4" onClick={() => setPicked((p) => p.slice(0, MAX_FREE))}>
                        Pakai {MAX_FREE} mapel pertama ({picked.slice(0, MAX_FREE).join(", ")})
                      </Button>
                      <Button variant="outline" className="min-h-11 px-4" onClick={() => setStep(1)}>
                        Pilih ulang mapel
                      </Button>
                    </span>
                  </div>
                )}
                {effType === "FREE" && !freeConfig && (
                  <p role="alert" className="rounded-xl bg-warning-soft p-3 text-sm text-warning">
                    {freeConfigError || "Memuat event dan persyaratan Gratis…"}
                  </p>
                )}
                <p className="flex items-start gap-2.5 rounded-2xl bg-brand-lime-soft px-4 py-3 text-[13px] text-brand-navy">
                  <Icon name="book" size={18} className="mt-0.5 flex-none" />
                  <span>
                    <b>Bonus {openEvent.kisi.quota} pendaftar pertama:</b> kisi-kisi gratis — VIP {openEvent.kisi.vip} mapel,
                    Gratis {openEvent.kisi.free} mapel. Sisa {openEvent.kisi.quota - openEvent.kisi.granted} kuota.
                  </span>
                </p>
                <NavRow
                  onBack={() => setStep(1)}
                  next={
                    <Button
                      variant="blue"
                      className="min-h-12 px-6 text-[15px]"
                      disabled={freeTooMany}
                      onClick={() => {
                        // Gratis: langsung diarahkan ke halaman twibbon (tab baru), lalu lanjut isi syarat.
                        if (effType === "FREE") window.open(twibbonHref, "_blank", "noopener");
                        setStep(3);
                      }}
                    >
                      {effType === "VIP" ? "Lanjut ke pembayaran" : "Lanjut & buka twibbon"}
                    </Button>
                  }
                />
              </div>
            )}

            {step === 3 && effType === "FREE" && (
              <div className="flex flex-col gap-[18px]">
                <div className="flex flex-col gap-1">
                  <h2 className="text-xl font-bold">Lengkapi syarat pendaftaran gratis</h2>
                  <span className="text-sm text-ink-muted">{freeConfig?.competition.name ?? "Event Gratis"} · Lengkapi seluruh bukti yang diminta. Panitia akan memeriksanya.</span>
                </div>
                <a
                  href={twibbonHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex flex-wrap items-center gap-3 rounded-2xl bg-brand-blue p-4 text-white transition hover:bg-brand-blue-deep dark:hover:text-brand-navy"
                >
                  <span className="flex size-10 flex-none items-center justify-center rounded-xl bg-white/15">
                    <Icon name="image" size={20} />
                  </span>
                  <span className="flex min-w-0 flex-[1_1_200px] flex-col">
                    <span className="text-sm font-bold">Langkah pertama: pasang twibbon</span>
                    <span className="text-[13px] text-white/80">Buat twibbon-mu, posting di Instagram, lalu kembali ke sini.</span>
                  </span>
                  <span className="inline-flex items-center gap-1 text-[13px] font-bold">
                    Buka twibbon <Icon name="arrowUpRight" size={16} />
                  </span>
                </a>
                {freeSubmissionError && <p role="alert" className="rounded-xl bg-danger-soft p-3 text-sm text-danger">{freeSubmissionError}</p>}
                {!freeConfig && (
                  <p role="alert" className="rounded-xl bg-warning-soft p-3 text-sm text-warning">
                    {freeConfigError || "Memuat event dan persyaratan Gratis…"}
                  </p>
                )}
                <div className="flex flex-col gap-3">
                  {freeConfig?.requirements.map((r, idx) => {
                    const files = proofs[r.id] ?? [];
                    const prior = existingSubmissions.get(r.id);
                    const done = prior?.status === "APPROVED" || (isResubmission && prior?.status !== "REJECTED") || reqDone(r);
                    const canReplace = !freeConfig.existingRegistration || (isResubmission && prior?.status === "REJECTED");
                    const max = r.minFiles;
                    const action = freeRequirements.find((item) => item.title === r.title);
                    return (
                      <div
                        key={r.id}
                        className={cx(
                          "flex flex-col gap-3 rounded-[14px] border p-4",
                          done ? "border-success bg-success-soft/40" : "border-dashed border-line-strong",
                        )}
                      >
                        <div className="flex flex-wrap items-start gap-3">
                          <span
                            className={cx(
                              "flex size-7 flex-none items-center justify-center rounded-full text-xs font-bold",
                              done ? "bg-success text-white dark:text-brand-navy" : "bg-brand-blue-soft text-brand-blue-deep",
                            )}
                          >
                            {done ? <Icon name="check" size={14} strokeWidth={3} /> : idx + 1}
                          </span>
                          <span className="flex min-w-0 flex-[1_1_200px] flex-col gap-0.5">
                            <span className="text-sm font-semibold">{r.title}</span>
                            <span className="text-xs leading-relaxed text-ink-muted">{r.description}</span>
                            {action?.actionUrl && (
                              <a
                                href={action.title === "Upload Twibbon" ? twibbonHref : action.actionUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 self-start text-xs font-bold text-brand-blue-deep underline underline-offset-2"
                              >
                                {action.actionLabel} <Icon name="arrowUpRight" size={13} />
                              </a>
                            )}
                            {prior && <span className="text-xs font-semibold text-ink-muted">Status bukti: {prior.status === "APPROVED" ? "Disetujui" : prior.status === "REJECTED" ? "Perlu unggah ulang" : "Sudah terkirim"}{prior.reviewNote ? ` · ${prior.reviewNote}` : ""}</span>}
                            <span className="text-xs text-ink-muted">
                              JPG/PNG/WebP · maks. 4 MB
                              {r.minFiles > 1 && (
                                <>
                                  {" "}
                                  ·{" "}
                                  <b className={done ? "text-success" : "text-ink"}>
                                    {files.length}/{r.minFiles} bukti
                                  </b>
                                </>
                              )}
                            </span>
                          </span>
                          {canReplace && files.length < max && (
                            <label className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border-[1.5px] border-brand-blue bg-surface px-4 text-[13px] font-bold text-brand-blue-deep focus-within:outline-3 focus-within:outline-brand-blue hover:bg-brand-blue-soft">
                              <Icon name="plus" size={15} />
                              {files.length ? "Tambah bukti" : r.minFiles > 1 ? `Unggah ${r.minFiles} bukti` : "Unggah bukti"}
                              <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                multiple={r.minFiles > 1}
                                className="sr-only"
                                aria-label={`Unggah bukti: ${r.title}`}
                                onChange={(e) => {
                                  addProofs(r.id, e.target.files, max);
                                  e.target.value = "";
                                }}
                              />
                            </label>
                          )}
                        </div>
                        {files.length > 0 && (
                          <ul className="flex flex-wrap gap-2 pl-10">
                            {files.map((file, i) => (
                              <li
                                key={`${file.name}-${i}`}
                                className="flex max-w-full items-center gap-1.5 rounded-full bg-surface px-3 py-1.5 text-xs font-semibold ring-1 ring-line"
                              >
                                <Icon name="image" size={13} />
                                <span className="max-w-[160px] truncate">{file.name}</span>
                                <button
                                  type="button"
                                  aria-label={`Hapus ${file.name}`}
                                  onClick={() => removeProof(r.id, i)}
                                  className="text-ink-muted hover:text-danger"
                                >
                                  <Icon name="close" size={13} />
                                </button>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    );
                  })}
                </div>
                <label className="flex items-start gap-2 text-sm text-ink-muted">
                  <input type="checkbox" checked={agreeFreeTerms} onChange={(event) => setAgreeFreeTerms(event.target.checked)} className="mt-1 accent-brand-blue" />
                  <span>Saya menyetujui syarat dan ketentuan pendaftaran event.</span>
                </label>
                {!allReqDone && freeConfig && (
                  <p className="text-[13px] text-ink-muted">
                    Tombol kirim aktif setelah semua syarat punya bukti (
                    {freeConfig.requirements.filter(reqDone).length}/{freeConfig.requirements.length} selesai).
                  </p>
                )}
                <NavRow
                  onBack={() => setStep(2)}
                  next={
                    <Button
                      variant="blue"
                      className="min-h-12 px-6 text-[15px]"
                      disabled={!allReqDone || !agreeFreeTerms || submittingFree || !freeConfig}
                      onClick={() => void submitFreeRegistration()}
                    >
                      {submittingFree ? "Mengirim bukti…" : "Kirim untuk ditinjau"}
                    </Button>
                  }
                />
              </div>
            )}

            {step === 3 && effType === "VIP" && (
              <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center">
                <div className="flex flex-none flex-col items-center gap-2.5 rounded-[20px] border border-line p-4">
                  <QrisCode />
                  <span className="text-xs font-bold tracking-[1px] text-ink-muted">QRIS</span>
                </div>
                <div className="flex w-full min-w-0 flex-1 flex-col gap-3.5">
                  <h2 className="text-xl font-bold">Bayar dengan QRIS</h2>
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[13px] text-ink-muted">Total pembayaran</span>
                    <span className="tabular text-[30px] leading-tight font-semibold">
                      {formatRupiah(vip.total)}
                    </span>
                    <PriceLines vip={vip} />
                  </div>
                  <PaymentCountdown />
                  <ol className="list-decimal pl-[18px] text-[13px] leading-[1.7] text-ink-muted">
                    <li>Buka aplikasi pembayaran yang mendukung QRIS.</li>
                    <li>Pindai kode QR dan periksa nominal.</li>
                    <li>Status berubah otomatis setelah pembayaran terverifikasi.</li>
                  </ol>
                  <div className="flex flex-wrap gap-2.5">
                    <Button variant="blue" className="min-h-12 flex-[1_1_auto] px-[22px] text-[15px] sm:flex-none" onClick={() => setStep(4)}>
                      Cek status pembayaran
                    </Button>
                    <Button variant="outline" className="min-h-12 flex-[1_1_auto] px-5 sm:flex-none" onClick={() => setStep(2)}>
                      Ganti jenis
                    </Button>
                  </div>
                  <p className="text-xs text-ink-muted">
                    Status pembayaran bisa dipantau kapan saja di menu Pembayaran. Pembayaran tidak dapat dikembalikan.
                  </p>
                </div>
              </div>
            )}

            {step === 4 && (
              <div role="status" className="flex flex-col items-center gap-3.5 py-6 text-center">
                <span className="flex size-[72px] items-center justify-center rounded-full bg-brand-lime text-brand-navy">
                  <Icon name="check" size={32} strokeWidth={2.5} />
                </span>
                <h2 className="text-[22px] font-semibold">
                  {effType === "VIP" ? "Pembayaran berhasil, pendaftaran aktif" : "Bukti pendaftaran terkirim"}
                </h2>
                <p className="max-w-[420px] text-sm leading-relaxed text-ink-muted">
                  {effType === "VIP"
                    ? "Mapel pilihanmu sudah tercatat. Jadwal ujian dapat dilihat di My Competition."
                    : `Bukti pendaftaran ${freeRegistrationId} menunggu verifikasi panitia. Status dapat dipantau di My Competition.`}
                </p>
                {effType === "VIP" && (
                  <div className="flex flex-col items-center gap-2 py-2">
                    <VipCard width={220} />
                    <span className="text-xs text-ink-muted">Kartu VIP-mu sudah aktif. Klik untuk membalik.</span>
                  </div>
                )}
                <ButtonLink href="/kompetisi" variant="blue" className="min-h-12 px-6 text-[15px]">
                  Masuk My Competition
                </ButtonLink>
              </div>
            )}
          </div>
        </Card>

        <Card as="section" aria-label="Ringkasan pendaftaran" className="flex flex-col gap-4">
          <h2 className="text-[17px] font-bold">Ringkasan</h2>
          <dl className="flex flex-col gap-2.5 text-[13px]">
            <SummaryRow label="Event" value={openEvent.shortName} />
            <SummaryRow label="Jenjang" value={levelLabel} />
            <SummaryRow label="Jenis" value={effType === "VIP" ? "VIP" : "Gratis"} />
          </dl>
          <div className="flex flex-col gap-2 border-t border-line-soft pt-3.5">
            <span className="text-[13px] font-semibold text-ink-muted">
              Mapel dipilih ({picked.length})
            </span>
            {picked.length === 0 ? (
              <span className="text-[13px] text-ink-muted">Belum ada mapel dipilih.</span>
            ) : (
              <ul className="flex flex-col gap-2">
                {picked.map((c) => (
                  <li key={c} className="flex items-center gap-2 text-sm font-semibold">
                    <span aria-hidden="true" className="size-1.5 rounded-full bg-brand-blue" />
                    {c}
                  </li>
                ))}
              </ul>
            )}
          </div>
          {effType === "VIP" && picked.length > 0 && (
            <div className="border-t border-line-soft pt-3.5">
              <PriceLines vip={vip} />
            </div>
          )}
          <div className="flex items-center justify-between border-t border-line-soft pt-3.5">
            <span className="text-sm font-semibold">Total</span>
            <span className="tabular text-[22px] font-semibold">{formatRupiah(total)}</span>
          </div>
        </Card>
      </div>
    </>
  );
}

function TypeOption({
  selected,
  onSelect,
  title,
  price,
  desc,
  badge,
  disabled,
}: {
  selected: boolean;
  onSelect: () => void;
  disabled?: boolean;
  title: string;
  price: string;
  desc: string;
  badge?: string;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      aria-disabled={disabled || undefined}
      disabled={disabled}
      onClick={onSelect}
      className={cx(
        "flex flex-col gap-2.5 rounded-[20px] border-2 p-5 text-left transition sm:p-[22px]",
        selected ? "border-brand-blue bg-brand-blue-tint" : "border-line bg-surface hover:border-brand-blue/50",
        disabled && "cursor-not-allowed opacity-55 hover:border-line",
      )}
    >
      <span className="flex items-center justify-between gap-2">
        <span className="text-lg font-semibold">{title}</span>
        {badge && <Badge tone="lime">{badge}</Badge>}
      </span>
      <span className="tabular text-[26px] leading-tight font-semibold">{price}</span>
      <span className="text-[13px] leading-normal text-ink-muted">{desc}</span>
    </button>
  );
}

function NavRow({ onBack, next }: { onBack: () => void; next: React.ReactNode }) {
  return (
    <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
      <Button variant="outline" className="min-h-12 px-5" onClick={onBack}>
        Kembali
      </Button>
      {next}
    </div>
  );
}

/** Rincian harga VIP: dasar + mapel tambahan. */
function PriceLines({ vip }: { vip: ReturnType<typeof vipPriceBreakdown> }) {
  return (
    <dl className="flex flex-col gap-1.5 text-[13px]">
      <div className="flex justify-between gap-3">
        <dt className="text-ink-muted">VIP (termasuk {vip.includedSubjects} mapel)</dt>
        <dd className="tabular font-semibold">{formatRupiah(vip.base)}</dd>
      </div>
      {vip.extraSubjects > 0 && (
        <div className="flex justify-between gap-3">
          <dt className="text-ink-muted">
            Mapel tambahan {vip.extraSubjects} × {formatRupiah(vip.extraUnitPrice)}
          </dt>
          <dd className="tabular font-semibold">{formatRupiah(vip.extraTotal)}</dd>
        </div>
      )}
    </dl>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-ink-muted">{label}</dt>
      <dd className="text-right font-bold">{value}</dd>
    </div>
  );
}

/** Hitung mundur masa berlaku tagihan QRIS (contoh: mulai 59:12). */
function PaymentCountdown() {
  const [left, setLeft] = useState(59 * 60 + 12);
  useEffect(() => {
    const t = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, []);
  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");
  return (
    <span className="self-start rounded-[10px] bg-warning-soft px-3 py-2 text-[13px] font-bold text-warning">
      Menunggu pembayaran · berlaku <span className="tabular">{mm}:{ss}</span>
    </span>
  );
}

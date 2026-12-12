"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { Button, cx } from "@/components/ui/primitives";
import { vipAddonPrice, type VipPricing } from "@/lib/pricing";
import { formatRupiah } from "@/lib/sample/event";

type AddonPayment = { id: string; qrPayload: string | null; amount: string; status: string; hasUploadedProof?: boolean };
type AddSubjectsProps = {
  registrationId: string;
  availableSubjects: Array<{ id: string; name: string }>;
  ownedSubjects: Array<{ id: string; name: string }>;
  maxSubjects: number;
  registrationType: "FREE" | "VIP";
  pricing: VipPricing;
  onClose: () => void;
  onChanged: () => void;
};

export function AddSubjects({ registrationId, availableSubjects, ownedSubjects, maxSubjects, registrationType, pricing, onClose, onChanged }: AddSubjectsProps) {
  const [picked, setPicked] = useState<string[]>([]);
  const [stage, setStage] = useState<"pick" | "pay" | "done">("pick");
  const [justAdded, setJustAdded] = useState<string[]>([]);
  const [payment, setPayment] = useState<AddonPayment | null>(null);
  const [proof, setProof] = useState<File | null>(null);
  const [proofUploaded, setProofUploaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const ownedIds = new Set(ownedSubjects.map((subject) => subject.id));
  const namesById = useMemo(() => new Map(availableSubjects.map((subject) => [subject.id, subject.name])), [availableSubjects]);
  const available = availableSubjects.filter((subject) => !ownedIds.has(subject.id));
  const room = Math.max(0, maxSubjects - ownedSubjects.length);
  const addonPricing = registrationType === "VIP" ? pricing : { ...pricing, vipPrice: 0 };
  const fee = vipAddonPrice(ownedSubjects.length, picked.length, addonPricing);
  const paymentId = payment?.id;
  const latest = useRef({ picked, namesById, onChanged });
  useEffect(() => { latest.current = { picked, namesById, onChanged }; }, [picked, namesById, onChanged]);

  const done = (ids: string[]) => {
    setJustAdded(ids.map((id) => namesById.get(id) ?? id));
    setPicked([]);
    setStage("done");
    onChanged();
  };

  useEffect(() => {
    if (!paymentId || stage === "done") return;
    const poll = async () => {
      try {
        const response = await fetch("/api/payments", { cache: "no-store" });
        const body = await response.json();
        if (!response.ok) return;
        const current = body.payments?.find((item: { id: string }) => item.id === paymentId);
        if (!current?.status) return;
        setPayment((value) => value ? { ...value, status: current.status, hasUploadedProof: current.hasUploadedProof } : value);
        if (current.status === "PAID") {
          setJustAdded(latest.current.picked.map((id) => latest.current.namesById.get(id) ?? id));
          setPicked([]);
          setStage("done");
          latest.current.onChanged();
        }
        if (current.status === "REJECTED") setProofUploaded(false);
      } catch { /* poll selanjutnya akan mencoba kembali */ }
    };
    void poll();
    const timer = window.setInterval(() => void poll(), 5000);
    return () => window.clearInterval(timer);
  }, [paymentId, stage]);

  const submitSelection = async () => {
    if (!picked.length || busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/registrations/${registrationId}/subjects`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ competitionSubjectIds: picked, idempotencyKey: crypto.randomUUID() }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error?.message ?? "Permintaan tambah mapel gagal.");
      if (body.added) done(picked);
      else if (body.payment) {
        setPayment(body.payment);
        setProofUploaded(Boolean(body.payment.hasUploadedProof) && body.payment.status !== "REJECTED");
        setStage("pay");
      } else throw new Error("Tagihan tambah mapel tidak tersedia.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Permintaan tambah mapel gagal.");
    } finally {
      setBusy(false);
    }
  };

  const uploadProof = async () => {
    if (!payment || !proof || busy) return;
    setBusy(true);
    setError("");
    try {
      const form = new FormData();
      form.set("intent", "UPLOAD");
      form.set("idempotencyKey", crypto.randomUUID());
      form.set("file", proof);
      const response = await fetch(`/api/payments/${payment.id}/proof`, { method: "POST", body: form });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error?.message ?? "Bukti pembayaran gagal diunggah.");
      setProofUploaded(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Bukti pembayaran gagal diunggah.");
    } finally {
      setBusy(false);
    }
  };

  const submitProof = async () => {
    if (!payment || !proofUploaded || busy) return;
    setBusy(true);
    setError("");
    try {
      const form = new FormData();
      form.set("intent", "SUBMIT");
      const response = await fetch(`/api/payments/${payment.id}/proof`, { method: "POST", body: form });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error?.message ?? "Submit bukti pembayaran gagal.");
      setPayment((current) => current ? { ...current, status: body.status } : current);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Submit bukti pembayaran gagal.");
    } finally {
      setBusy(false);
    }
  };

  if (stage === "done") {
    return (
      <div role="status" className="flex flex-col gap-3 rounded-2xl bg-success-soft p-4 text-sm text-success">
        <span className="flex items-start gap-2.5"><Icon name="check" size={18} strokeWidth={2.5} className="mt-0.5 flex-none" /><span><b>Mapel berhasil ditambahkan.</b> {justAdded.join(", ")} sudah masuk ke pendaftaranmu.</span></span>
        <span className="flex flex-wrap gap-2.5"><Link href="/kompetisi" className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-success px-4 text-[13px] font-bold text-white">Lihat di My Competition <Icon name="arrowRight" size={16} /></Link><button type="button" onClick={onClose} className="min-h-11 px-2 text-[13px] font-semibold underline underline-offset-2">Tutup</button></span>
      </div>
    );
  }

  if (stage === "pay" && payment) {
    return (
      <div className="flex flex-col items-center gap-5 rounded-2xl border border-line p-4 sm:flex-row">
        {payment.qrPayload && <div className="flex flex-none flex-col items-center gap-2 rounded-[20px] bg-white p-3">{payment.qrPayload.startsWith("https://") || payment.qrPayload.startsWith("/api/payments/qris") ? (
          // eslint-disable-next-line @next/next/no-img-element -- provider returns a dynamic QR image URL
          <img src={payment.qrPayload} alt="QRIS tambah mata pelajaran" className="size-56 object-contain" />
        ) : <code className="max-w-56 break-all text-xs text-brand-navy">{payment.qrPayload}</code>}<span className="text-xs font-bold tracking-[1px] text-brand-navy/70">QRIS</span></div>}
        <div className="flex w-full min-w-0 flex-1 flex-col gap-3">
          <span className="text-[13px] text-ink-muted">Tagihan tambah mapel · {payment.status === "PENDING_VERIFICATION" ? "menunggu verifikasi panitia" : payment.status === "REJECTED" ? "bukti ditolak, unggah ulang" : "menunggu pembayaran"}</span>
          <span className="tabular text-[28px] leading-tight font-semibold">{formatRupiah(Number(payment.amount))}</span>
          <span className="text-[13px]">{picked.map((id) => namesById.get(id) ?? id).join(", ")}</span>
          <p className="text-xs text-ink-muted">Mapel baru masuk ke My Competition setelah pembayaran dikonfirmasi. Pantau status di <Link href="/pembayaran" className="font-bold text-brand-blue-deep underline">Pembayaran</Link>.</p>
          {payment.status !== "PAID" && payment.status !== "PENDING_VERIFICATION" && <div className="flex flex-col gap-2 rounded-xl border border-line p-3"><label className="text-sm font-semibold">Bukti pembayaran · JPG/PNG/WebP maks. 4 MB</label><input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => { const file = event.target.files?.[0] ?? null; setProof(file); setProofUploaded(false); if (file && (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size < 1 || file.size > 4 * 1024 * 1024)) { setProof(null); setError("Pilih gambar JPG, PNG, atau WebP dengan ukuran maksimal 4 MB."); } else setError(""); }} /><div className="flex flex-wrap gap-2"><Button variant="outline" disabled={!proof || busy} className="min-h-11 px-4" onClick={() => void uploadProof()}>{busy ? "Memproses…" : proofUploaded ? "Bukti terunggah" : "Unggah bukti"}</Button><Button variant="blue" disabled={!proofUploaded || busy} className="min-h-11 px-4" onClick={() => void submitProof()}>Submit Bukti Pembayaran</Button></div></div>}
          {error && <p role="alert" className="rounded-xl bg-danger-soft p-3 text-sm text-danger">{error}</p>}
          <div className="flex flex-wrap gap-2.5"><Button variant="outline" className="min-h-12 px-5" onClick={onClose}>Tutup</Button></div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-line p-4">
      {room <= 0 || available.length === 0 ? <p className="text-[13px] text-ink-muted">Kamu sudah mencapai batas maksimal {maxSubjects} mapel atau tidak ada mapel lain tersedia.</p> : <fieldset className="flex flex-col"><legend className="mb-2.5 text-[13px] font-semibold">Pilih mapel yang mau ditambah · +{formatRupiah(pricing.vipExtraSubjectPrice)}/mapel setelah batas {pricing.vipIncludedSubjects}</legend><div className="grid grid-cols-1 gap-2.5 min-[420px]:grid-cols-2 lg:grid-cols-3">{available.map(({ id, name }) => { const on = picked.includes(id); const disabled = !on && picked.length >= room; return <label key={id} className={cx("flex min-h-12 items-center gap-3 rounded-[14px] border-2 px-3.5 text-sm font-semibold transition", on ? "border-brand-blue bg-brand-blue-tint" : "border-line bg-surface", disabled ? "cursor-not-allowed opacity-55" : "cursor-pointer hover:border-brand-blue/50")}><input type="checkbox" checked={on} disabled={disabled} onChange={() => setPicked((current) => on ? current.filter((value) => value !== id) : current.length >= room ? current : [...current, id])} className="size-[18px] flex-none accent-brand-blue" />{name}</label>; })}</div></fieldset>}
      {error && <p role="alert" className="rounded-xl bg-danger-soft p-3 text-sm text-danger">{error}</p>}
      <div aria-live="polite" className="flex flex-wrap items-center justify-between gap-3 border-t border-line-soft pt-3.5"><span className="flex flex-col"><span className="text-xs font-semibold text-ink-muted">Biaya tambahan</span><span className="tabular text-2xl font-semibold">{formatRupiah(fee)}</span><span className="text-xs text-ink-muted">{picked.length} mapel dipilih · nominal final dihitung server</span></span><span className="flex flex-wrap gap-2.5"><Button variant="outline" className="min-h-12 px-5" onClick={onClose}>Batal</Button><Button variant="blue" className="min-h-12 px-6 text-[15px]" disabled={picked.length === 0 || busy} onClick={() => void submitSelection()}>{busy ? "Memproses…" : fee === 0 ? "Tambahkan mapel" : `Bayar ${formatRupiah(fee)} dengan QRIS`}</Button></span></div>
    </div>
  );
}

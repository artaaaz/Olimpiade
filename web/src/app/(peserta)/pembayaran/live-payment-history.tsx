"use client";

import { useEffect, useRef, useState } from "react";
import { Badge, Button, Card, Note } from "@/components/ui/primitives";
import { formatRupiah } from "@/lib/sample/event";
import { isValidPaymentProofFile } from "@/lib/payment-proof";

type Payment = { id: string; invoiceNumber: string; reference: string; purpose: string; amount: string; status: string; expiresAt: string; paidAt: string | null; qrPayload: string | null; createdAt: string; hasProof: boolean; hasUploadedProof: boolean; failureReason: string | null; proofUrl: string | null; registration: { id: string; competition: { name: string } } };
type Registration = { id: string; amount: string; competition: { name: string } };
type ProofValidity = "checking" | "valid" | "invalid";
const labels: Record<string, string> = { PENDING: "Menunggu pembayaran", PROCESSING: "Diproses provider", PENDING_VERIFICATION: "Menunggu verifikasi", REJECTED: "Bukti ditolak", PAID: "Lunas", FAILED: "Gagal", EXPIRED: "Kedaluwarsa", CANCELLED: "Dibatalkan" };
const formatDate = (value: string) => new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" }).format(new Date(value)) + " WIB";

export function LivePaymentHistory() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [files, setFiles] = useState<Record<string, File | undefined>>({});
  const [validFiles, setValidFiles] = useState<Record<string, ProofValidity | undefined>>({});
  const [uploadKeys, setUploadKeys] = useState<Record<string, string | undefined>>({});
  const selectedFiles = useRef<Record<string, File | undefined>>({});

  const load = async () => {
    const response = await fetch("/api/payments");
    const body = await response.json();
    if (!response.ok) throw new Error(body.error?.message ?? "Riwayat pembayaran gagal dimuat.");
    setPayments(body.payments);
    setRegistrations(body.registrations);
  };
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- async API results synchronize this mounted history view.
    load().catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "Riwayat pembayaran gagal dimuat.")).finally(() => setLoading(false));
  }, []);

  const create = async (registrationId: string) => {
    setBusy(registrationId); setError("");
    try {
      const response = await fetch("/api/payments", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ registrationId, idempotencyKey: crypto.randomUUID() }) });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error?.message ?? "Tagihan QRIS gagal dibuat.");
      await load();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Tagihan gagal dibuat."); }
    finally { setBusy(""); }
  };

  const recheck = async (id: string) => {
    setBusy(id); setError("");
    try {
      const response = await fetch(`/api/payments/${id}/recheck`, { method: "POST" });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error?.message ?? "Status belum dapat diperiksa.");
      await load();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Status gagal diperiksa."); }
    finally { setBusy(""); }
  };

  const selectProof = (paymentId: string, file: File | undefined) => {
    selectedFiles.current[paymentId] = file;
    setFiles((current) => ({ ...current, [paymentId]: file }));
    setValidFiles((current) => ({ ...current, [paymentId]: file ? "checking" : undefined }));
    setUploadKeys((current) => ({ ...current, [paymentId]: file ? crypto.randomUUID() : undefined }));
    if (!file) return;
    void isValidPaymentProofFile(file).then((valid) => {
      if (selectedFiles.current[paymentId] === file) setValidFiles((current) => ({ ...current, [paymentId]: valid ? "valid" : "invalid" }));
    });
  };

  const submitProof = async (payment: Payment) => {
    const file = files[payment.id];
    if (!file || validFiles[payment.id] !== "valid") {
      setError("Pilih bukti pembayaran berupa gambar JPEG, PNG, atau WebP yang valid (maks. 4 MB).");
      return;
    }
    setBusy(payment.id); setError("");
    try {
      const uploadForm = new FormData(); uploadForm.set("intent", "UPLOAD"); uploadForm.set("file", file);
      uploadForm.set("idempotencyKey", uploadKeys[payment.id] ?? crypto.randomUUID());
      const uploadResponse = await fetch(`/api/payments/${payment.id}/proof`, { method: "POST", body: uploadForm });
      const uploadBody = await uploadResponse.json();
      if (!uploadResponse.ok) throw new Error(uploadBody.error?.message ?? "Bukti gagal diunggah.");

      const submitForm = new FormData(); submitForm.set("intent", "SUBMIT");
      const submitResponse = await fetch(`/api/payments/${payment.id}/proof`, { method: "POST", body: submitForm });
      const submitBody = await submitResponse.json();
      if (!submitResponse.ok) throw new Error(submitBody.error?.message ?? "Bukti gagal disubmit.");

      selectedFiles.current[payment.id] = undefined;
      setFiles((current) => ({ ...current, [payment.id]: undefined }));
      setValidFiles((current) => ({ ...current, [payment.id]: undefined }));
      setUploadKeys((current) => ({ ...current, [payment.id]: undefined }));
      await load();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Bukti gagal dikirim."); }
    finally { setBusy(""); }
  };

  return <div className="flex flex-col gap-5">
    {error && <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger">{error}</p>}
    {registrations.length > 0 && <Card className="flex flex-col gap-3"><div><h2 className="font-bold">Tagihan VIP</h2><p className="text-sm text-ink-muted">Buat tagihan QRIS dari pendaftaran VIP yang menunggu pembayaran.</p></div>{registrations.map((registration) => <div key={registration.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-canvas p-4"><div><p className="font-semibold">{registration.competition.name}</p><p className="text-sm text-ink-muted">{formatRupiah(Number(registration.amount))}</p></div><Button variant="blue" disabled={!!busy} onClick={() => void create(registration.id)}>{busy === registration.id ? "Membuat…" : "Buat tagihan QRIS"}</Button></div>)}</Card>}
    <Card as="section" className="flex flex-col gap-3">
      <h2 className="text-[17px] font-bold">Riwayat pembayaran</h2>
      {loading && <p className="py-6 text-center text-sm text-ink-muted">Memuat transaksi…</p>}
      {!loading && payments.length === 0 && <p className="py-6 text-center text-sm text-ink-muted">Belum ada transaksi.</p>}
      {payments.map((payment) => <article key={payment.id} className="flex flex-col gap-4 border-t border-line-soft py-4 first:border-t-0">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="font-semibold">{payment.purpose === "SUBJECT_ADDON" ? "Tambah mapel" : "Pendaftaran VIP"} · {payment.registration.competition.name}</p><p className="font-mono text-[11px] text-ink-muted">{payment.invoiceNumber}</p><p className="text-xs text-ink-muted">{formatDate(payment.createdAt)} · QRIS</p></div><div className="text-right"><p className="font-bold">{formatRupiah(Number(payment.amount))}</p><Badge tone={payment.status === "PAID" ? "green" : payment.status === "REJECTED" || payment.status === "FAILED" ? "red" : "amber"}>{labels[payment.status] ?? payment.status}</Badge></div></div>
        {payment.failureReason && !payment.failureReason.startsWith("ANOMALI") && <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger">{payment.failureReason}</p>}
        {payment.qrPayload && payment.status !== "PAID" && <div className="flex flex-col gap-2 rounded-2xl bg-canvas p-4"><p className="text-sm font-semibold">Instruksi QRIS</p>{payment.qrPayload.startsWith("data:image/") || payment.qrPayload.startsWith("https://") ? <img src={payment.qrPayload} alt="Kode QR pembayaran" className="size-48 rounded-xl bg-white object-contain p-2" /> : <p className="break-all rounded-xl bg-surface p-3 font-mono text-xs">{payment.qrPayload}</p>}<p className="text-xs text-ink-muted">Selesaikan pembayaran sesuai nominal. QRIS yang tampil bukan bukti pembayaran berhasil; status lunas menunggu konfirmasi provider atau panitia.</p></div>}
        {payment.proofUrl && <a href={payment.proofUrl} target="_blank" rel="noreferrer" className="text-sm font-semibold text-brand-blue-deep underline">Lihat bukti yang dikirim</a>}
        {payment.status === "REJECTED" && <p className="text-sm text-danger">Bukti ditolak. Unggah ulang bukti yang jelas dan sesuai transaksi.</p>}
        {(payment.status === "PENDING" || payment.status === "PROCESSING") && <Button variant="outline" disabled={!!busy} onClick={() => void recheck(payment.id)}>{busy === payment.id ? "Memeriksa…" : "Cek status ke provider"}</Button>}
        {(payment.status === "PENDING" || payment.status === "PROCESSING" || payment.status === "REJECTED") && new Date(payment.expiresAt) > new Date() && <div className="flex flex-wrap items-end gap-3"><label className="flex flex-col gap-1 text-xs font-semibold text-ink-muted">Bukti pembayaran (JPG, PNG, WebP · maks. 4 MB)<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => selectProof(payment.id, event.target.files?.[0])} /></label><Button variant="blue" disabled={!!busy || validFiles[payment.id] !== "valid"} onClick={() => void submitProof(payment)}>{busy === payment.id ? "Mengirim…" : "Submit Bukti Pembayaran"}</Button>{validFiles[payment.id] === "checking" && <span className="text-xs text-ink-muted">Memeriksa gambar…</span>}{validFiles[payment.id] === "invalid" && <span role="alert" className="text-xs text-danger">File harus gambar JPEG, PNG, atau WebP valid maksimal 4 MB.</span>}</div>}
        {payment.hasUploadedProof && payment.status !== "PENDING_VERIFICATION" && payment.status !== "PAID" && <Note tone="warning">Bukti sudah diunggah, tetapi status belum berubah. Submit bukti untuk mengirimkannya ke verifikasi panitia.</Note>}
        {payment.status === "PENDING_VERIFICATION" && <Note tone="warning">Bukti terkirim dan menunggu verifikasi panitia. Ini belum berarti pembayaran lunas.</Note>}
      </article>)}
    </Card>
  </div>;
}

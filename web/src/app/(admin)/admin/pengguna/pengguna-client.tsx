"use client";

import { useState } from "react";
import {
  AdminButton,
  AdminStat,
  ConfirmDialog,
  DataTable,
  Field,
  RowAction,
  Segmented,
  SelectInput,
  SidePanel,
  StatusPill,
  TextInput,
  Toggle,
  fmtDate,
  useToast,
  type Column,
} from "@/components/admin/kit";
import { PageHeader } from "@/components/layout/page-header";
import { Icon } from "@/components/ui/icon";
import { Note, cx } from "@/components/ui/primitives";
import { auditLog } from "@/lib/sample/admin-data/audit";
import {
  CURRENT_STAFF_ID,
  PERMISSIONS,
  STAFF_ROLE_DESC,
  STAFF_ROLE_LABEL,
  staffList,
  type Staff,
  type StaffRole,
} from "@/lib/sample/admin-data/staf";

const ROLES: StaffRole[] = ["SUPER_ADMIN", "PANITIA", "EXAMINER"];
const roleOptions = ROLES.map((r) => ({ value: r, label: STAFF_ROLE_LABEL[r] }));

const roleTone: Record<StaffRole, string> = {
  SUPER_ADMIN: "bg-brand-navy text-white",
  PANITIA: "bg-brand-blue-soft text-brand-blue-deep",
  EXAMINER: "bg-brand-lime-soft text-brand-navy",
};

function RoleBadge({ role }: { role: StaffRole }) {
  return (
    <span className={cx("inline-flex rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap", roleTone[role])}>
      {STAFF_ROLE_LABEL[role]}
    </span>
  );
}

const initials = (n: string) =>
  n
    .replace(/^(Dr\.|Ir\.)\s+/, "")
    .split(/[\s,]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");

function Avatar({ name, size = "md" }: { name: string; size?: "md" | "lg" }) {
  return (
    <span
      aria-hidden
      className={cx(
        "flex flex-none items-center justify-center rounded-full bg-brand-blue-soft font-semibold text-brand-blue-deep",
        size === "lg" ? "size-14 text-lg" : "size-9 text-xs",
      )}
    >
      {initials(name)}
    </span>
  );
}

type Pending =
  | { kind: "deactivate" | "activate" | "mfa" | "cancelInvite"; id: string }
  | { kind: "role"; id: string; role: StaffRole };

type Tab = "all" | StaffRole;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function PenggunaClient() {
  const toast = useToast();
  const [staff, setStaff] = useState<Staff[]>(staffList);
  const [tab, setTab] = useState<Tab>("all");
  const [detailId, setDetailId] = useState<string | null>(null);
  const [roleEditId, setRoleEditId] = useState<string | null>(null);
  const [roleDraft, setRoleDraft] = useState<StaffRole>("PANITIA");
  const [pending, setPending] = useState<Pending | null>(null);

  const [inviteOpen, setInviteOpen] = useState(false);
  const [inv, setInv] = useState({ name: "", email: "", role: "PANITIA" as StaffRole, unit: "", mfa: true });
  const [invTouched, setInvTouched] = useState(false);

  const byId = (id: string | null) => staff.find((s) => s.id === id) ?? null;
  const detail = byId(detailId);
  const roleEdit = byId(roleEditId);
  const pendingStaff = pending ? byId(pending.id) : null;

  const activeSuperAdmins = staff.filter((s) => s.role === "SUPER_ADMIN" && s.status === "ACTIVE");
  const isLastSuperAdmin = (s: Staff) => s.role === "SUPER_ADMIN" && s.status === "ACTIVE" && activeSuperAdmins.length <= 1;

  const update = (id: string, patch: Partial<Staff>) => setStaff((l) => l.map((s) => (s.id === id ? { ...s, ...patch } : s)));

  /* ---------- validasi undangan ---------- */
  const emailTaken = staff.some((s) => s.email.toLowerCase() === inv.email.trim().toLowerCase());
  const invErrors = {
    name: inv.name.trim().length < 3 ? "Nama minimal 3 karakter." : "",
    email: !EMAIL_RE.test(inv.email.trim()) ? "Format email tidak valid." : emailTaken ? "Email sudah terdaftar." : "",
  };
  const invValid = !invErrors.name && !invErrors.email;

  const submitInvite = () => {
    setInvTouched(true);
    if (!invValid) {
      toast(invErrors.email === "Email sudah terdaftar." ? "Email sudah terdaftar sebagai staf" : "Periksa kembali isian formulir", "danger");
      return;
    }
    const id = `stf-new-${inv.email.trim().toLowerCase()}`;
    const created = new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 19) + "+07:00";
    setStaff((l) => [
      {
        id,
        name: inv.name.trim(),
        email: inv.email.trim().toLowerCase(),
        role: inv.role,
        status: "INVITED",
        mfa: false,
        lastLogin: null,
        lastIp: null,
        createdAt: created,
        invitedBy: "Artha Pratama",
        unit: inv.unit.trim() || "—",
      },
      ...l,
    ]);
    toast(`Undangan ${STAFF_ROLE_LABEL[inv.role]} dikirim ke ${inv.email.trim()} · berlaku 72 jam`);
    setInviteOpen(false);
    setInv({ name: "", email: "", role: "PANITIA", unit: "", mfa: true });
    setInvTouched(false);
  };

  /* ---------- aksi dengan aturan bisnis ---------- */
  const askDeactivate = (s: Staff) => {
    if (s.id === CURRENT_STAFF_ID) return toast("Anda tidak dapat menonaktifkan akun sendiri", "danger");
    if (isLastSuperAdmin(s)) return toast("Super Admin terakhir tidak dapat dinonaktifkan", "danger");
    setPending({ kind: "deactivate", id: s.id });
  };
  const askMfaReset = (s: Staff) => {
    if (!s.mfa) return toast(`${s.name} belum mengaktifkan MFA; tidak ada yang perlu direset`, "warning");
    setPending({ kind: "mfa", id: s.id });
  };
  const openRoleEdit = (s: Staff) => {
    if (s.id === CURRENT_STAFF_ID) return toast("Staf tidak dapat mengubah perannya sendiri", "danger");
    setRoleDraft(s.role);
    setRoleEditId(s.id);
  };
  const saveRole = () => {
    if (!roleEdit) return;
    if (roleDraft === roleEdit.role) {
      toast("Peran tidak berubah", "info");
      return;
    }
    if (isLastSuperAdmin(roleEdit) && roleDraft !== "SUPER_ADMIN") {
      toast("Super Admin terakhir tidak dapat diturunkan perannya", "danger");
      return;
    }
    setPending({ kind: "role", id: roleEdit.id, role: roleDraft });
  };

  const confirmPending = (reason: string) => {
    if (!pending || !pendingStaff) return;
    const s = pendingStaff;
    switch (pending.kind) {
      case "deactivate":
        update(s.id, { status: "SUSPENDED", suspendReason: reason });
        toast(`${s.name} dinonaktifkan · sesi aktif dicabut, tercatat di audit log`, "warning");
        break;
      case "activate":
        update(s.id, { status: "ACTIVE", suspendReason: undefined });
        toast(`${s.name} diaktifkan kembali`);
        break;
      case "mfa":
        update(s.id, { mfa: false });
        toast(`MFA ${s.name} direset · wajib daftar ulang saat login berikutnya`);
        break;
      case "cancelInvite":
        setStaff((l) => l.filter((x) => x.id !== s.id));
        if (detailId === s.id) setDetailId(null);
        toast(`Undangan untuk ${s.email} dibatalkan`, "warning");
        break;
      case "role":
        update(s.id, { role: pending.role });
        setRoleEditId(null);
        toast(`Peran ${s.name}: ${STAFF_ROLE_LABEL[s.role]} → ${STAFF_ROLE_LABEL[pending.role]} · tercatat di audit log`);
        break;
    }
  };

  const resend = (s: Staff) => toast(`Undangan dikirim ulang ke ${s.email}`, "info");

  /* ---------- ringkasan ---------- */
  const active = staff.filter((s) => s.status === "ACTIVE");
  const mfaOn = active.filter((s) => s.mfa).length;
  const invited = staff.filter((s) => s.status === "INVITED").length;
  const visible = tab === "all" ? staff : staff.filter((s) => s.role === tab);

  const columns: Column<Staff>[] = [
    {
      key: "name",
      header: "Nama",
      sortable: true,
      render: (s) => (
        <span className="flex min-w-0 items-center gap-3">
          <Avatar name={s.name} />
          <span className="flex min-w-0 flex-col">
            <span className="truncate font-medium">
              {s.name}
              {s.id === CURRENT_STAFF_ID && <span className="ml-1.5 text-xs font-normal text-ink-muted">(Anda)</span>}
            </span>
            <span className="truncate text-xs text-ink-muted">{s.email}</span>
          </span>
        </span>
      ),
    },
    { key: "role", header: "Peran", sortable: true, value: (s) => STAFF_ROLE_LABEL[s.role], render: (s) => <RoleBadge role={s.role} /> },
    { key: "unit", header: "Unit", secondary: true },
    { key: "status", header: "Status", sortable: true, render: (s) => <StatusPill status={s.status} /> },
    {
      key: "mfa",
      header: "MFA",
      value: (s) => (s.mfa ? "Aktif" : "Belum"),
      render: (s) => (
        <span className={cx("inline-flex items-center gap-1.5 text-xs font-medium", s.mfa ? "text-success" : "text-warning")}>
          <Icon name={s.mfa ? "shield" : "warning"} size={15} />
          {s.mfa ? "Aktif" : "Belum"}
        </span>
      ),
    },
    {
      key: "lastLogin",
      header: "Login terakhir",
      sortable: true,
      value: (s) => s.lastLogin ?? "",
      render: (s) => <span className="tabular text-ink-muted">{s.lastLogin ? fmtDate(s.lastLogin, true) : "Belum pernah"}</span>,
    },
  ];

  const rowActions = (s: Staff) =>
    s.status === "INVITED" ? (
      <>
        <RowAction icon="send" label={`Kirim ulang undangan ${s.name}`} onClick={() => resend(s)} />
        <RowAction icon="trash" tone="danger" label={`Batalkan undangan ${s.name}`} onClick={() => setPending({ kind: "cancelInvite", id: s.id })} />
        <RowAction icon="eye" label={`Detail ${s.name}`} onClick={() => setDetailId(s.id)} />
      </>
    ) : (
      <>
        <RowAction icon="edit" label={`Ubah peran ${s.name}`} onClick={() => openRoleEdit(s)} />
        <RowAction icon="refresh" label={`Reset MFA ${s.name}`} onClick={() => askMfaReset(s)} />
        {s.status === "SUSPENDED" ? (
          <RowAction icon="check" label={`Aktifkan ${s.name}`} onClick={() => setPending({ kind: "activate", id: s.id })} />
        ) : (
          <RowAction icon="lock" tone="danger" label={`Nonaktifkan ${s.name}`} onClick={() => askDeactivate(s)} />
        )}
        <RowAction icon="eye" label={`Detail ${s.name}`} onClick={() => setDetailId(s.id)} />
      </>
    );

  const activity = detail ? auditLog.filter((a) => a.actor === detail.name).slice(0, 5) : [];

  const confirmCopy = (() => {
    if (!pending || !pendingStaff) return { title: "", text: "", label: "", danger: false, reason: false };
    const s = pendingStaff;
    switch (pending.kind) {
      case "deactivate":
        return {
          title: `Nonaktifkan ${s.name}?`,
          text: "Semua sesi aktif dicabut dan staf tidak dapat login hingga diaktifkan kembali.",
          label: "Nonaktifkan",
          danger: true,
          reason: true,
        };
      case "activate":
        return { title: `Aktifkan kembali ${s.name}?`, text: "Staf dapat login kembali dengan peran sebelumnya.", label: "Aktifkan", danger: false, reason: true };
      case "mfa":
        return {
          title: `Reset MFA ${s.name}?`,
          text: "Faktor kedua dihapus; staf wajib mendaftarkan ulang MFA saat login berikutnya. Pastikan identitas sudah diverifikasi.",
          label: "Reset MFA",
          danger: true,
          reason: true,
        };
      case "cancelInvite":
        return { title: `Batalkan undangan ${s.email}?`, text: "Tautan undangan langsung tidak berlaku.", label: "Batalkan undangan", danger: true, reason: false };
      case "role":
        return {
          title: "Konfirmasi perubahan peran",
          text: `${s.name}: ${STAFF_ROLE_LABEL[s.role]} → ${STAFF_ROLE_LABEL[pending.role]}. Nilai lama dan baru tercatat di audit log.`,
          label: "Ubah peran",
          danger: pending.role === "SUPER_ADMIN",
          reason: true,
        };
    }
  })();

  return (
    <>
      <PageHeader title="Manajemen Pengguna" subtitle="Kelola akun staf, peran, dan keamanan akses panel admin." showBack={false}>
        <AdminButton
          icon="shield"
          onClick={() => {
            const missing = active.filter((s) => !s.mfa).length;
            toast(missing ? `Pengingat aktivasi MFA dikirim ke ${missing} staf` : "Semua staf aktif sudah memakai MFA", missing ? "info" : "success");
          }}
        >
          Ingatkan MFA
        </AdminButton>
        <AdminButton variant="primary" icon="plus" onClick={() => setInviteOpen(true)}>
          Undang staf
        </AdminButton>
      </PageHeader>

      <section aria-label="Ringkasan staf" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStat label="Total staf" value={staff.length} hint={`${activeSuperAdmins.length} Super Admin aktif`} icon="user" tone="blue" />
        <AdminStat label="Aktif" value={active.length} hint={`${staff.filter((s) => s.status === "SUSPENDED").length} ditangguhkan`} icon="check" tone="green" />
        <AdminStat
          label="MFA aktif"
          value={`${active.length ? Math.round((mfaOn / active.length) * 100) : 0}%`}
          hint={`${mfaOn} dari ${active.length} staf aktif`}
          icon="shield"
          tone={mfaOn === active.length ? "navy" : "amber"}
        />
        <AdminStat label="Undangan tertunda" value={invited} hint="Berlaku 72 jam sejak dikirim" icon="mail" tone="lime" />
      </section>

      <div className="flex flex-col gap-4">
        <Segmented
          id="pengguna-role"
          label="Filter peran"
          value={tab}
          onChange={setTab}
          options={[
            { value: "all", label: "Semua", count: staff.length },
            ...ROLES.map((r) => ({ value: r as Tab, label: STAFF_ROLE_LABEL[r], count: staff.filter((s) => s.role === r).length })),
          ]}
        />
        <DataTable
          rows={visible}
          columns={columns}
          getKey={(s) => s.id}
          searchText={(s) => `${s.name} ${s.email} ${s.unit}`}
          searchPlaceholder="Cari nama, email, atau unit…"
          filters={[
            {
              key: "status",
              label: "Status",
              options: [
                { value: "ACTIVE", label: "Aktif" },
                { value: "INVITED", label: "Diundang" },
                { value: "SUSPENDED", label: "Ditangguhkan" },
              ],
              get: (s) => s.status,
            },
            { key: "mfa", label: "MFA", options: [{ value: "on", label: "Aktif" }, { value: "off", label: "Belum" }], get: (s) => (s.mfa ? "on" : "off") },
          ]}
          emptyText={staff.length <= 1 ? "Hanya Super Admin awal. Undang staf untuk mulai." : "Tidak ada staf sesuai filter"}
          rowActions={rowActions}
          onRowClick={(s) => setDetailId(s.id)}
          exportName="daftar-staf"
          selectable
          bulkActions={(sel, clear) => (
            <>
              <AdminButton
                variant="lime"
                icon="send"
                onClick={() => {
                  const n = sel.filter((s) => s.status === "INVITED").length;
                  toast(n ? `Undangan dikirim ulang ke ${n} staf` : "Tidak ada undangan tertunda di pilihan", n ? "info" : "warning");
                  clear();
                }}
              >
                Kirim ulang undangan
              </AdminButton>
              <AdminButton
                variant="secondary"
                icon="shield"
                onClick={() => {
                  const n = sel.filter((s) => !s.mfa && s.status === "ACTIVE").length;
                  toast(n ? `Pengingat MFA dikirim ke ${n} staf` : "Semua staf terpilih sudah memakai MFA", n ? "info" : "success");
                  clear();
                }}
              >
                Ingatkan MFA
              </AdminButton>
            </>
          )}
        />
        <p className="text-xs text-ink-muted">
          Data contoh. Pemeriksaan peran di UI hanya untuk tampilan; server tetap menegakkan matriks izin (FR-16-04).
        </p>
      </div>

      {/* ---------------- Undang staf ---------------- */}
      <SidePanel
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title="Undang staf"
        subtitle="Staf menerima email undangan untuk membuat kata sandi dan mengaktifkan MFA."
        footer={
          <>
            <AdminButton onClick={() => setInviteOpen(false)}>Batal</AdminButton>
            <AdminButton variant="primary" icon="send" onClick={submitInvite}>
              Kirim undangan
            </AdminButton>
          </>
        }
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            submitInvite();
          }}
        >
          <Field label="Nama lengkap" hint={invTouched && invErrors.name ? <span className="text-danger">{invErrors.name}</span> : undefined}>
            {(id) => (
              <TextInput id={id} value={inv.name} onChange={(e) => setInv({ ...inv, name: e.target.value })} placeholder="mis. Hendra Saputra" autoComplete="off" />
            )}
          </Field>
          <Field
            label="Email"
            hint={
              (invTouched || emailTaken) && invErrors.email ? <span className="text-danger">{invErrors.email}</span> : "Gunakan email domain panitia bila ada."
            }
          >
            {(id) => (
              <TextInput
                id={id}
                type="email"
                value={inv.email}
                onChange={(e) => setInv({ ...inv, email: e.target.value })}
                placeholder="nama@aksarachampions.com"
                aria-invalid={(invTouched || emailTaken) && !!invErrors.email}
                autoComplete="off"
              />
            )}
          </Field>
          <Field label="Peran" hint={STAFF_ROLE_DESC[inv.role]}>
            {(id) => <SelectInput id={id} value={inv.role} onChange={(e) => setInv({ ...inv, role: e.target.value as StaffRole })} options={roleOptions} />}
          </Field>
          <Field label="Unit / bidang" hint="Opsional, mis. Pembayaran atau Matematika.">
            {(id) => <TextInput id={id} value={inv.unit} onChange={(e) => setInv({ ...inv, unit: e.target.value })} />}
          </Field>
          <div className="flex items-center justify-between gap-4 rounded-2xl bg-canvas p-4">
            <span className="flex flex-col">
              <span className="text-sm font-medium">Wajibkan MFA saat login pertama</span>
              <span className="text-xs text-ink-muted">Sesuai kebijakan keamanan staf.</span>
            </span>
            <Toggle checked={inv.mfa} onChange={(v) => setInv({ ...inv, mfa: v })} label="Wajibkan MFA" />
          </div>
          {inv.role === "SUPER_ADMIN" && (
            <Note tone="warning">Super Admin dapat mengubah peran staf lain, pengaturan sistem, dan membaca audit log. Berikan seperlunya.</Note>
          )}
          <button type="submit" className="sr-only">
            Kirim undangan
          </button>
        </form>
      </SidePanel>

      {/* ---------------- Ubah peran ---------------- */}
      <SidePanel
        open={!!roleEdit}
        onClose={() => setRoleEditId(null)}
        title="Ubah peran"
        subtitle={roleEdit ? `${roleEdit.name} · saat ini ${STAFF_ROLE_LABEL[roleEdit.role]}` : undefined}
        footer={
          <>
            <AdminButton onClick={() => setRoleEditId(null)}>Batal</AdminButton>
            <AdminButton variant="primary" icon="check" onClick={saveRole}>
              Simpan peran
            </AdminButton>
          </>
        }
      >
        {roleEdit && (
          <div className="flex flex-col gap-3" role="radiogroup" aria-label="Pilih peran">
            {ROLES.map((r) => {
              const on = roleDraft === r;
              return (
                <button
                  key={r}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setRoleDraft(r)}
                  className={cx(
                    "flex items-start gap-3 rounded-2xl border p-4 text-left transition",
                    on ? "border-brand-navy bg-brand-blue-soft/50" : "border-line-soft hover:bg-canvas",
                  )}
                >
                  <span className={cx("mt-0.5 flex size-5 flex-none items-center justify-center rounded-full border-2", on ? "border-brand-navy" : "border-line")}>
                    {on && <span className="size-2.5 rounded-full bg-brand-navy" />}
                  </span>
                  <span className="flex flex-col gap-1">
                    <span className="flex items-center gap-2 text-sm font-semibold">
                      {STAFF_ROLE_LABEL[r]}
                      {r === roleEdit.role && <span className="text-xs font-normal text-ink-muted">(saat ini)</span>}
                    </span>
                    <span className="text-xs leading-relaxed text-ink-muted">{STAFF_ROLE_DESC[r]}</span>
                  </span>
                </button>
              );
            })}
            {isLastSuperAdmin(roleEdit) && (
              <Note tone="warning">Ini Super Admin aktif terakhir; perannya tidak dapat diturunkan.</Note>
            )}
            <PermissionMatrix role={roleDraft} />
          </div>
        )}
      </SidePanel>

      {/* ---------------- Detail ---------------- */}
      <SidePanel
        open={!!detail}
        onClose={() => setDetailId(null)}
        wide
        title={detail?.name ?? ""}
        subtitle={detail?.email}
        footer={
          detail &&
          (detail.status === "INVITED" ? (
            <>
              <AdminButton variant="danger" icon="trash" onClick={() => setPending({ kind: "cancelInvite", id: detail.id })}>
                Batalkan undangan
              </AdminButton>
              <AdminButton variant="primary" icon="send" onClick={() => resend(detail)}>
                Kirim ulang undangan
              </AdminButton>
            </>
          ) : (
            <>
              {detail.status === "SUSPENDED" ? (
                <AdminButton icon="check" onClick={() => setPending({ kind: "activate", id: detail.id })}>
                  Aktifkan kembali
                </AdminButton>
              ) : (
                <AdminButton variant="danger" icon="lock" onClick={() => askDeactivate(detail)}>
                  Nonaktifkan
                </AdminButton>
              )}
              <AdminButton icon="refresh" onClick={() => askMfaReset(detail)}>
                Reset MFA
              </AdminButton>
              <AdminButton variant="primary" icon="edit" onClick={() => openRoleEdit(detail)}>
                Ubah peran
              </AdminButton>
            </>
          ))
        }
      >
        {detail && (
          <div className="flex flex-col gap-6">
            <div className="flex items-center gap-4">
              <Avatar name={detail.name} size="lg" />
              <div className="flex flex-wrap items-center gap-2">
                <RoleBadge role={detail.role} />
                <StatusPill status={detail.status} />
                <span className={cx("inline-flex items-center gap-1 text-xs font-medium", detail.mfa ? "text-success" : "text-warning")}>
                  <Icon name={detail.mfa ? "shield" : "warning"} size={14} />
                  MFA {detail.mfa ? "aktif" : "belum aktif"}
                </span>
              </div>
            </div>
            {detail.suspendReason && detail.status === "SUSPENDED" && (
              <Note tone="warning">
                <strong>Alasan penonaktifan:</strong> {detail.suspendReason}
              </Note>
            )}
            <dl className="grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
              {[
                ["Unit", detail.unit],
                ["Diundang oleh", detail.invitedBy],
                ["Akun dibuat", fmtDate(detail.createdAt, true)],
                ["Login terakhir", detail.lastLogin ? fmtDate(detail.lastLogin, true) : "Belum pernah"],
                ["IP terakhir", detail.lastIp ?? "—"],
                ["ID akun", detail.id],
              ].map(([k, v]) => (
                <div key={k} className="flex flex-col gap-0.5">
                  <dt className="text-xs text-ink-muted">{k}</dt>
                  <dd className="font-medium break-words">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="flex flex-col gap-2">
              <h3 className="text-sm font-semibold">Hak akses peran</h3>
              <PermissionMatrix role={detail.role} />
            </div>
            <div className="flex flex-col gap-2">
              <h3 className="text-sm font-semibold">Aktivitas terakhir</h3>
              {activity.length ? (
                <ul className="flex flex-col divide-y divide-line-soft rounded-2xl border border-line-soft">
                  {activity.map((a) => (
                    <li key={a.id} className="flex items-start justify-between gap-3 p-3 text-sm">
                      <span className="min-w-0">{a.summary}</span>
                      <span className="tabular flex-none text-xs text-ink-muted">{fmtDate(a.at, true)}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="rounded-2xl bg-canvas p-4 text-sm text-ink-muted">Belum ada aktivitas tercatat.</p>
              )}
            </div>
          </div>
        )}
      </SidePanel>

      <ConfirmDialog
        open={!!pending}
        onClose={() => setPending(null)}
        title={confirmCopy.title}
        text={confirmCopy.text}
        confirmLabel={confirmCopy.label}
        danger={confirmCopy.danger}
        requireReason={confirmCopy.reason}
        onConfirm={confirmPending}
      />
    </>
  );
}

function PermissionMatrix({ role }: { role: StaffRole }) {
  return (
    <ul className="flex flex-col divide-y divide-line-soft rounded-2xl border border-line-soft">
      {PERMISSIONS.map((p) => {
        const ok = p.roles.includes(role);
        const limited = ok && role === "EXAMINER" && p.label.startsWith("Laporan");
        return (
          <li key={p.label} className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm">
            <span className={ok ? "text-ink" : "text-ink-muted"}>{p.label}</span>
            <span
              className={cx(
                "flex flex-none items-center gap-1 text-xs font-medium",
                ok ? (limited ? "text-warning" : "text-success") : "text-ink-muted",
              )}
            >
              <Icon name={ok ? "check" : "close"} size={14} />
              {limited ? "Terbatas" : ok ? "Ya" : "Tidak"}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

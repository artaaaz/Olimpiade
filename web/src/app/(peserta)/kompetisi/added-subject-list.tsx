"use client";

import { Badge } from "@/components/ui/primitives";
import { useAddedSubjects } from "@/lib/demo/added-subjects";
import { baseSubjectNames } from "@/lib/sample/kompetisi";
import { subjectDuration } from "@/lib/sample/event";

/** Mapel hasil "Tambah mapel" yang sudah lunas, tampil bersama mapel lain. */
export function AddedSubjectList() {
  const added = useAddedSubjects().filter((n) => !baseSubjectNames.includes(n));
  return added.map((name) => (
    <article
      key={name}
      className="flex flex-wrap items-center gap-4 rounded-[20px] border-2 border-brand-blue bg-surface px-5 py-[18px]"
    >
      <span className="flex size-12 flex-none items-center justify-center rounded-[14px] bg-brand-blue-soft text-[13px] font-semibold text-brand-blue-deep">
        {name.slice(0, 3).toUpperCase()}
      </span>
      <span className="flex min-w-0 flex-[1_1_200px] flex-col gap-1">
        <span className="text-base font-bold">{name}</span>
        <span className="text-[13px] text-ink-muted">
          Jadwal sesuai buku panduan · 30 soal · {subjectDuration(name)} menit
        </span>
      </span>
      <span className="flex flex-wrap items-center gap-2.5">
        <Badge tone="lime" className="px-3">
          Baru ditambahkan
        </Badge>
        <Badge tone="blue" className="px-3">
          Terjadwal
        </Badge>
      </span>
    </article>
  ));
}

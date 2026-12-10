"use client";

import { useFormStatus } from "react-dom";
import { Icon } from "@/components/ui/icon";
import { Button } from "@/components/ui/primitives";

/** Tombol verifikasi dengan indikator saat formulir sedang diproses. */
export function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="navy" disabled={pending} className="sm:w-36">
      {pending ? (
        <>
          <span
            aria-hidden="true"
            className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
          />
          Memeriksa…
        </>
      ) : (
        <>
          <Icon name="shield" size={18} />
          Verifikasi
        </>
      )}
    </Button>
  );
}

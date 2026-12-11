import type { Metadata } from "next";
import { requireSuperAdmin } from "@/server/auth/session";
import { PengaturanClient } from "./pengaturan-client";
import { TwibbonUrlSetting } from "./twibbon-url-setting";
import { LiveSettings } from "./live-settings";

export const metadata: Metadata = { title: "Pengaturan Sistem" };

/** UI-ADM-21 — System Settings (khusus SUPER_ADMIN). */
export default async function PengaturanPage() {
  await requireSuperAdmin();
  return (
    <>
      <PengaturanClient>
        <LiveSettings />
        <TwibbonUrlSetting />
      </PengaturanClient>
    </>
  );
}

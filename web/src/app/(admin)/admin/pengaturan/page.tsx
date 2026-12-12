import type { Metadata } from "next";
import { requireSuperAdmin } from "@/server/auth/session";
import { PengaturanClient } from "./pengaturan-client";
import { TwibbonUrlSetting } from "./twibbon-url-setting";
import { LiveSettings } from "./live-settings";
import { StaticQrisSetting } from "./static-qris-setting";

export const metadata: Metadata = { title: "Pengaturan Sistem" };

/** UI-ADM-21 — System Settings (khusus SUPER_ADMIN). */
export default async function PengaturanPage() {
  await requireSuperAdmin();
  return (
    <>
      <PengaturanClient>
        <LiveSettings />
        <StaticQrisSetting />
        <TwibbonUrlSetting />
      </PengaturanClient>
    </>
  );
}

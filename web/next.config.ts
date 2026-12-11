import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // cacheComponents sengaja tidak diaktifkan: hampir semua halaman peserta
  // bergantung pada sesi login, sehingga rendering dinamis lebih sederhana.
  turbopack: {
    // Kunci root ke package web agar lockfile di folder induk tidak membuat
    // Next.js memilih root workspace yang keliru.
    root: process.cwd(),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

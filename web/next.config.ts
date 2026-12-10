import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // cacheComponents sengaja tidak diaktifkan: hampir semua halaman peserta
  // bergantung pada sesi login, sehingga rendering dinamis lebih sederhana.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

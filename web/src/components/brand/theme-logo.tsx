/**
 * Logo Aksara Champion sesuai tema aktif. Kedua berkas dirender sekaligus dan
 * dipilih lewat kelas `dark:` (class-based, pada <html>), sehingga:
 * - tidak ada hydration mismatch (server dan klien merender markup yang sama);
 * - tidak ada kedipan gambar yang salah saat halaman pertama dimuat;
 * - pergantian tema langsung terlihat tanpa refresh, dengan transisi halus.
 */
/**
 * `framed` memberi bingkai putih di belakang logo. Dipakai di sidebar, footer, dan
 * panel bergradien agar logo gelap tetap kontras di latar apa pun.
 */
export function ThemeLogo({ className = "", framed = false }: { className?: string; framed?: boolean }) {
  const inset = framed ? "inset-1" : "inset-0";
  return (
    <span className={`relative inline-block shrink-0 ${framed ? "rounded-xl bg-white shadow-sm" : ""} ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- berkas statis dari folder public. */}
      <img
        src="/lightmode-logo.png"
        alt="Logo Aksara Champion"
        className={`absolute ${inset} size-auto object-contain transition-opacity duration-300 dark:opacity-0`}
      />
      {/* eslint-disable-next-line @next/next/no-img-element -- berkas statis dari folder public. */}
      <img
        src="/darkmode-logo.jpeg"
        alt=""
        aria-hidden="true"
        className={`absolute ${inset} rounded-[22%] object-contain opacity-0 transition-opacity duration-300 dark:opacity-100`}
      />
    </span>
  );
}

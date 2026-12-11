import { getAdminWhatsAppHref } from "@/lib/admin-whatsapp";

function WhatsAppIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32" className="size-7 fill-current">
      <path d="M16.02 3.2c-7.02 0-12.73 5.7-12.73 12.72 0 2.24.59 4.42 1.7 6.34L3.2 28.8l6.7-1.76a12.7 12.7 0 0 0 6.11 1.56h.01c7.02 0 12.73-5.71 12.73-12.73A12.64 12.64 0 0 0 25.02 6.9a12.64 12.64 0 0 0-9-3.7Zm0 23.24h-.01c-1.88 0-3.72-.5-5.33-1.45l-.38-.22-3.98 1.05 1.06-3.88-.25-.4a10.48 10.48 0 0 1-1.61-5.62c0-5.79 4.71-10.5 10.51-10.5 2.8 0 5.44 1.1 7.42 3.08a10.43 10.43 0 0 1 3.08 7.43c0 5.8-4.72 10.51-10.51 10.51Zm5.76-7.87c-.32-.16-1.88-.93-2.17-1.03-.29-.1-.5-.16-.71.16-.21.31-.82 1.03-1 1.24-.18.21-.37.24-.69.08-.32-.16-1.34-.49-2.55-1.56-.94-.84-1.57-1.88-1.76-2.2-.18-.31-.02-.49.14-.65.14-.14.32-.37.47-.55.16-.18.21-.31.32-.52.1-.21.05-.39-.03-.55-.08-.16-.71-1.72-.97-2.35-.26-.61-.52-.53-.71-.54l-.61-.01c-.21 0-.55.08-.84.39-.29.32-1.1 1.08-1.1 2.64s1.13 3.07 1.29 3.28c.16.21 2.22 3.39 5.37 4.75.75.32 1.33.51 1.79.65.75.24 1.43.2 1.97.12.6-.09 1.88-.77 2.14-1.51.26-.74.26-1.37.18-1.51-.08-.13-.29-.21-.61-.37Z" />
    </svg>
  );
}

export function AdminWhatsAppButton() {
  const href = getAdminWhatsAppHref();
  const buttonClass = "flex size-14 items-center justify-center rounded-full text-white shadow-[0_8px_24px_rgba(0,0,0,0.28)] transition duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-green-300/70 sm:size-15";

  return (
    <div
      className="group fixed z-[80]"
      style={{
        right: "max(1rem, env(safe-area-inset-right))",
        bottom: "calc(max(1.5rem, env(safe-area-inset-bottom)) + 4.5rem)",
      }}
    >
      {href ? (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Hubungi Admin melalui WhatsApp"
          className={`${buttonClass} bg-[#25D366] hover:scale-105 hover:bg-[#20bd5a] active:scale-95`}
        >
          <WhatsAppIcon />
        </a>
      ) : (
        <button
          type="button"
          disabled
          aria-label="Kontak WhatsApp admin belum dikonfigurasi"
          className={`${buttonClass} cursor-not-allowed bg-slate-500`}
        >
          <WhatsAppIcon />
        </button>
      )}
      <span
        role="tooltip"
        className="pointer-events-none absolute right-0 bottom-full mb-3 w-max max-w-[calc(100vw-2rem)] rounded-lg bg-slate-950 px-3 py-2 text-xs font-semibold text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus-within:opacity-100"
      >
        {href ? "Hubungi Admin" : "Nomor WhatsApp admin belum dikonfigurasi"}
      </span>
    </div>
  );
}

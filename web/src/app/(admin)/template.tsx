import { PageTransition } from "@/components/motion/page-transition";

// Template di-remount setiap navigasi, sehingga animasi masuk GSAP selalu diputar ulang.
export default function AdminTemplate({ children }: { children: React.ReactNode }) {
  return <PageTransition>{children}</PageTransition>;
}

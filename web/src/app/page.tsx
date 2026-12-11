import type { Metadata } from "next";
import { LandingPage } from "@/components/landing/landing-page";

export const metadata: Metadata = {
  title: "Aksara Champion — Olimpiade Nasional Online",
  description:
    "Wadah kompetisi akademik berskala nasional untuk SD/MI, SMP/MTs, SMA/MA, dan Perguruan Tinggi dari seluruh Indonesia.",
};

export default function Home() {
  return <LandingPage />;
}

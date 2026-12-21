"use client";

import dynamic from "next/dynamic";
import { Hero } from "@/components/marketing/Hero";
import { UserHeader } from "@/components/layouts/user-header";
import { UserSecurity } from "@/components/UserSecurity";

const Footer = dynamic(() => import("@/components/layouts/footer").then(mod => mod.Footer), { ssr: false });
const BottomNav = dynamic(() => import("@/components/layouts/bottom-nav").then(mod => mod.BottomNav), { ssr: false });
const InstallPwaBanner = dynamic(() => import("@/components/layouts/install-pwa-banner").then(mod => mod.InstallPwaBanner), { ssr: false });

export default function LandingPage() {
  return (
    <UserSecurity>
      <div className="flex flex-col min-h-screen font-sans antialiased text-white relative bg-[#09090b]">
        <UserHeader className="!bg-transparent bg-gradient-to-b from-black/50 to-transparent !border-none !shadow-none backdrop-blur-sm" />
        <main className="flex-1">
          <Hero />
        </main>
        <div className="hidden md:block">
          <Footer />
        </div>
        <BottomNav />
        <InstallPwaBanner />
      </div>
    </UserSecurity>
  );
}


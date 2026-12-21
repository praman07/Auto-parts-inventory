"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function AdminGate() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/dashboard/login");
  }, [router]);
  return <div className="min-h-screen bg-background" />;
}

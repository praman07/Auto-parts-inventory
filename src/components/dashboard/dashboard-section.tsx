"use client";

import React, { useState } from "react";
import { Maximize2, LucideIcon } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

interface DashboardSectionProps {
  title: string;
  subtitle?: string;
  icon: LucideIcon;
  children: React.ReactNode;
  details?: React.ReactNode;
  className?: string;
  gradient?: string;
}

export function DashboardSection({
  title,
  subtitle,
  icon: Icon,
  children,
  details,
  className,
}: DashboardSectionProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <section
      className={cn(
        "taste-card taste-card-interactive group relative overflow-hidden",
        className
      )}
    >
      <div className="p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="grid h-7 w-7 shrink-0 place-items-center rounded-[0.5rem] bg-[#f7f7f7] text-[#202020] transition-colors group-hover:bg-[#ededef]">
              <Icon className="h-3.5 w-3.5" strokeWidth={1.6} />
            </div>
            <div className="min-w-0">
              <h3 className="truncate text-[13px] font-medium leading-tight tracking-[-0.01em] text-[#202020]">
                {title}
              </h3>
              {subtitle && (
                <p className="mt-0.5 truncate text-[11px] text-[#71717a]">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          {details && (
            <Dialog open={isOpen} onOpenChange={setIsOpen}>
              <DialogTrigger asChild>
                <button
                  type="button"
                  aria-label={`Expand ${title}`}
                  className="grid h-7 w-7 shrink-0 cursor-pointer place-items-center rounded-full bg-[#f7f7f7] text-[#71717a] transition-all duration-200 [transition-timing-function:var(--taste-spring)] hover:-translate-y-0.5 hover:bg-[#ededef] hover:text-[#202020]"
                >
                  <Maximize2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                </button>
              </DialogTrigger>
              <DialogContent className="taste-scope flex h-[85vh] max-w-4xl flex-col gap-0 overflow-hidden rounded-[14px] border-black/[0.08] bg-[#ffffff] p-0 shadow-[0_0_0_1px_rgba(0,0,0,0.06),0_12px_32px_-8px_rgba(0,0,0,0.14)]">
                <DialogHeader className="shrink-0 border-b border-black/[0.08] bg-white/85 px-6 py-4 backdrop-blur-[10px]">
                  <div className="flex items-center gap-3">
                    <div className="grid h-8 w-8 place-items-center rounded-[0.625rem] bg-[#f7f7f7] text-[#202020]">
                      <Icon className="h-4 w-4" strokeWidth={1.6} />
                    </div>
                    <div>
                      <DialogTitle className="text-[16px] font-medium tracking-[-0.015em] text-[#202020]">
                        {title}
                      </DialogTitle>
                      <p className="text-[12px] text-[#71717a]">
                        Comprehensive breakdown and historical data
                      </p>
                    </div>
                  </div>
                </DialogHeader>
                <ScrollArea className="flex-1 p-6">
                  <div className="space-y-6">{details}</div>
                </ScrollArea>
              </DialogContent>
            </Dialog>
          )}
        </div>

        <div className="relative min-w-0">{children}</div>
      </div>
    </section>
  );
}

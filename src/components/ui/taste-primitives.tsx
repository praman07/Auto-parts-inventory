"use client";

import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Dimensional-locked morphing label: blurs & scales out the inactive state
 * while revealing the active state in-place without shifting button width.
 */
export function MorphingLabel({
  active,
  idle,
  done,
  className,
}: {
  active: boolean;
  idle: React.ReactNode;
  done: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn("taste-morph-label", className)}
      data-active={active ? "true" : "false"}
    >
      <span className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap">
        {idle}
      </span>
      <span className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap">
        {done}
      </span>
    </span>
  );
}

export interface PillOption<T extends string> {
  value: T;
  label: string;
}

/**
 * Compact #f7f7f7 pill track with a top-lit #3074fe spring glider.
 */
export function TastePillTrack<T extends string>({
  options,
  value,
  onChange,
  className,
}: {
  options: PillOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const btnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [glider, setGlider] = useState<{ left: number; top: number; width: number; height: number } | null>(null);

  const updateGlider = () => {
    const activeEl = btnRefs.current[value];
    if (!activeEl) return;
    setGlider({
      left: activeEl.offsetLeft,
      top: activeEl.offsetTop,
      width: activeEl.offsetWidth,
      height: activeEl.offsetHeight,
    });
  };

  useLayoutEffect(() => {
    updateGlider();
  }, [value, options.length]);

  useEffect(() => {
    const onResize = () => updateGlider();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [value]);

  return (
    <div
      ref={trackRef}
      className={cn("relative inline-flex flex-wrap items-center gap-1.5", className)}
    >
      {glider && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute z-0 rounded-full"
          style={{
            left: 0,
            top: 0,
            width: glider.width,
            height: glider.height,
            transform: `translate(${glider.left}px, ${glider.top}px)`,
            background: "linear-gradient(180deg, #4b87ff 0%, #3074fe 100%)",
            boxShadow:
              "inset 0 1px 0 rgba(255,255,255,0.28), 0 2px 5px -1px rgba(48,116,254,0.28)",
            transition:
              "transform 340ms var(--taste-spring), width 320ms var(--taste-morph)",
          }}
        />
      )}
      {options.map((opt) => {
        const isSelected = opt.value === value;
        return (
          <button
            key={opt.value}
            ref={(el) => {
              btnRefs.current[opt.value] = el;
            }}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onChange(opt.value)}
            className={cn(
              "relative z-10 cursor-pointer rounded-full px-3 py-1 text-[12.5px] font-medium leading-[1.35] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3074fe]",
              isSelected
                ? "bg-transparent text-white"
                : "bg-[#f7f7f7] text-[#71717a] hover:bg-[#ededef] hover:text-[#202020]"
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

/**
 * Gold featured star badge with breathing halo from vibrant-design.
 */
export function TasteGoldBadge({
  label = "Featured",
  className,
}: {
  label?: string;
  className?: string;
}) {
  return (
    <span
      title={label}
      aria-label={label}
      className={cn("relative inline-grid h-5 w-5 place-items-center", className)}
    >
      <span
        aria-hidden="true"
        className="taste-gold-halo pointer-events-none absolute -inset-1.5 rounded-full"
      />
      <span
        aria-hidden="true"
        className="taste-gold-star relative grid h-5 w-5 place-items-center rounded-full text-[10px] text-white"
      >
        ★
      </span>
    </span>
  );
}

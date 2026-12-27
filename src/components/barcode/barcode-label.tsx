"use client";

import { useMemo } from "react";
import bwipjs from "bwip-js";
import { Printer, Copy } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

/**
 * Renders a scannable Code 128 barcode on the client (bwip-js → SVG) and
 * offers print + copy. Generated codes look like `INT-3F9A0C21B7D4`.
 */
export function BarcodeLabel({
  code,
  productName,
  className,
  compact = false,
}: {
  code: string;
  productName: string;
  className?: string;
  compact?: boolean;
}) {
  const svg = useMemo(() => {
    try {
      return bwipjs.toSVG({
        bcid: "code128",
        text: code,
        scale: 2,
        height: compact ? 9 : 12,
        includetext: true,
        textxalign: "center",
        paddingwidth: 4,
        paddingheight: 2,
        backgroundcolor: "ffffff",
      });
    } catch {
      return null;
    }
  }, [code, compact]);

  const print = () => {
    if (!svg) return;
    const w = window.open("", "_blank", "width=420,height=320");
    if (!w) {
      toast.error("Allow pop-ups to print the label");
      return;
    }
    const safeName = productName.replace(/[<>&"']/g, "").slice(0, 40);
    w.document.write(`<!doctype html><title>Label ${code}</title>
      <style>@page{margin:4mm}body{margin:0;display:grid;place-items:center;height:100vh;font-family:system-ui,sans-serif}
      .l{text-align:center}.n{font-size:12px;font-weight:600;margin-bottom:4px}svg{width:240px;height:auto}</style>
      <div class="l"><div class="n">${safeName}</div>${svg}</div>
      <script>window.onload=()=>{window.print();setTimeout(()=>window.close(),300)}${"<"}/script>`);
    w.document.close();
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      toast.success("Barcode copied");
    } catch {
      toast.error("Could not copy");
    }
  };

  return (
    <div className={cn("space-y-3", className)}>
      <div
        className="mx-auto w-full max-w-[280px] rounded-[0.625rem] bg-white p-3 ring-1 ring-black/[0.06] [&_svg]:h-auto [&_svg]:w-full"
        aria-label={`Barcode ${code}`}
        role="img"
      >
        {svg ? (
          <div dangerouslySetInnerHTML={{ __html: svg }} />
        ) : (
          <p className="py-6 text-center font-mono text-[14px] text-zinc-900">{code}</p>
        )}
      </div>
      {!compact && (
        <div className="flex justify-center gap-2">
          <button
            type="button"
            onClick={print}
            className="taste-btn-secondary inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 px-3 text-[13px] font-medium active:scale-[0.97]"
          >
            <Printer className="h-3.5 w-3.5" /> Print label
          </button>
          <button
            type="button"
            onClick={() => void copy()}
            className="taste-btn-secondary inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 px-3 text-[13px] font-medium active:scale-[0.97]"
          >
            <Copy className="h-3.5 w-3.5" /> Copy code
          </button>
        </div>
      )}
    </div>
  );
}

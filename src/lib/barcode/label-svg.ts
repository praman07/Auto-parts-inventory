import bwipjs from "bwip-js";
import type { BarcodeSymbology } from "./validator";

const SYMBOLOGY_MAP: Record<BarcodeSymbology, string> = {
  "CODE-128": "code128",
  "EAN-13": "ean13",
  "EAN-8": "ean8",
  "UPC-A": "upca",
  "UPC-E": "upce",
  QR: "qrcode",
};

/**
 * Generates a standards-compliant, scannable SVG barcode label using bwip-js.
 * Never persisted in D1; rendered on demand.
 */
export function generateBarcodeLabelSvg(params: {
  barcode: string;
  productName: string;
  symbology: BarcodeSymbology;
}): string {
  const bcid = SYMBOLOGY_MAP[params.symbology] ?? "code128";
  const safeName = params.productName.replace(/[<>&"']/g, "").slice(0, 32);

  const barcodeSvg = bwipjs.toSVG({
    bcid,
    text: params.barcode,
    scale: 2,
    height: 12,
    includetext: true,
    textxalign: "center",
    paddingwidth: 6,
    paddingheight: 4,
    backgroundcolor: "ffffff",
  });

  // Wrap with product name header for thermal/label printing
  return `<div style="display:inline-block;background:#fff;padding:6px 8px;border:1px solid #e5e7eb;text-align:center;">
  <div style="font-family:sans-serif;font-size:11px;font-weight:600;color:#000;margin-bottom:2px;">${safeName}</div>
  ${barcodeSvg}
</div>`;
}

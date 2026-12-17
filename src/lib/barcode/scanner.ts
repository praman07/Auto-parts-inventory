"use client";

import { BrowserMultiFormatReader } from "@zxing/browser";
import {
  ChecksumException,
  FormatException,
  NotFoundException,
} from "@zxing/library";

function isTransientDecodeError(err: unknown): boolean {
  if (!err) return true;
  if (
    err instanceof NotFoundException ||
    err instanceof ChecksumException ||
    err instanceof FormatException
  ) {
    return true;
  }
  const anyErr = err as {
    name?: string;
    message?: string;
    getKind?: () => string;
  };
  const kind = typeof anyErr.getKind === "function" ? anyErr.getKind() : "";
  if (
    kind === "NotFoundException" ||
    kind === "ChecksumException" ||
    kind === "FormatException" ||
    kind === "ReaderException"
  ) {
    return true;
  }
  const name = anyErr.name ?? "";
  const msg = anyErr.message ?? "";
  return (
    name.includes("NotFound") ||
    name.includes("Checksum") ||
    name.includes("Format") ||
    msg.includes("No MultiFormat Readers") ||
    msg.includes("not ready")
  );
}

export function isNativeBarcodeDetectorSupported(): boolean {
  return typeof window !== "undefined" && "BarcodeDetector" in window;
}

export async function startCameraScanner(
  videoEl: HTMLVideoElement,
  onScan: (barcode: string) => void,
  onError?: (err: Error) => void
): Promise<() => void> {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error("Camera access (getUserMedia) is not supported in this browser");
  }

  let lastScanned = "";
  let lastScannedAt = 0;
  const emitScan = (code: string) => {
    const now = Date.now();
    if (code === lastScanned && now - lastScannedAt < 1500) return;
    lastScanned = code;
    lastScannedAt = now;
    onScan(code);
  };

  if (isNativeBarcodeDetectorSupported()) {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "environment" },
      audio: false,
    });
    videoEl.srcObject = stream;
    await videoEl.play();

    const Detector = (
      window as unknown as {
        BarcodeDetector: new (opts: { formats: string[] }) => {
          detect: (el: HTMLVideoElement) => Promise<Array<{ rawValue: string }>>;
        };
      }
    ).BarcodeDetector;
    const detector = new Detector({
      formats: ["ean_13", "ean_8", "upc_a", "upc_e", "code_128", "qr_code"],
    });

    let active = true;
    const tick = async () => {
      if (!active) return;
      try {
        if (videoEl.readyState >= 2) {
          const codes = await detector.detect(videoEl);
          if (codes.length > 0 && codes[0].rawValue) {
            emitScan(codes[0].rawValue);
          }
        }
      } catch (err) {
        if (onError && err instanceof Error && !isTransientDecodeError(err)) {
          onError(err);
        }
      }
      if (active) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);

    return () => {
      active = false;
      stream.getTracks().forEach((t) => t.stop());
      videoEl.srcObject = null;
    };
  }

  // Fallback for iOS Safari / browsers without native BarcodeDetector
  const reader = new BrowserMultiFormatReader();
  const controls = await reader.decodeFromConstraints(
    { video: { facingMode: "environment" } },
    videoEl,
    (result, err) => {
      if (result) {
        emitScan(result.getText());
      } else if (err && onError && !isTransientDecodeError(err)) {
        onError(err);
      }
    }
  );

  return () => {
    controls.stop();
    videoEl.srcObject = null;
  };
}

export function attachKeyboardScanner(
  onScan: (barcode: string) => void,
  options?: { minLength?: number; maxIntervalMs?: number }
): () => void {
  const minLength = options?.minLength ?? 4;
  const maxIntervalMs = options?.maxIntervalMs ?? 50;
  let buffer = "";
  let lastKeyTime = 0;

  const handler = (e: KeyboardEvent) => {
    const now = Date.now();
    if (now - lastKeyTime > maxIntervalMs) {
      buffer = "";
    }
    lastKeyTime = now;

    if (e.key === "Enter") {
      if (buffer.length >= minLength) {
        onScan(buffer);
      }
      buffer = "";
      return;
    }

    if (e.key.length === 1) {
      buffer += e.key;
    }
  };

  window.addEventListener("keydown", handler);
  return () => window.removeEventListener("keydown", handler);
}

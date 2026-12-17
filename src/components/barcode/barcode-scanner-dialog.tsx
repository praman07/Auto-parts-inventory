"use client";

import React, { useEffect, useRef, useState } from "react";
import { Camera, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { attachKeyboardScanner, startCameraScanner } from "@/lib/barcode/scanner";

interface BarcodeScannerPanelProps {
  onDetected: (barcode: string) => void;
  onClose?: () => void;
}

export function BarcodeScannerPanel({ onDetected, onClose }: BarcodeScannerPanelProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const onDetectedRef = useRef(onDetected);
  onDetectedRef.current = onDetected;
  const [error, setError] = useState<string | null>(null);
  const [scanning, setScanning] = useState(true);

  useEffect(() => {
    const detachUsb = attachKeyboardScanner((code) => onDetectedRef.current(code));
    let stopCamera: (() => void) | null = null;
    let cancelled = false;

    if (scanning && videoRef.current) {
      setError(null);
      startCameraScanner(
        videoRef.current,
        (code) => onDetectedRef.current(code),
        (err) => {
          if (!cancelled) setError(err.message);
        }
      )
        .then((stop) => {
          if (cancelled) {
            stop();
          } else {
            stopCamera = stop;
          }
        })
        .catch((err: unknown) => {
          if (cancelled) return;
          setError(err instanceof Error ? err.message : "Camera unavailable");
          setScanning(false);
        });
    }

    return () => {
      cancelled = true;
      detachUsb();
      if (stopCamera) stopCamera();
    };
  }, [scanning]);

  return (
    <div className="rounded-[0.625rem] border bg-card p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-medium">
          <Camera className="h-4 w-4" />
          <span>Barcode Scanner (Camera &amp; USB)</span>
        </div>
        {onClose && (
          <Button variant="ghost" size="sm" onClick={onClose} aria-label="Close scanner">
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      {scanning ? (
        <video
          ref={videoRef}
          className="w-full max-h-56 rounded-[0.625rem] bg-black object-cover"
          playsInline
          muted
        />
      ) : null}

      {error ? (
        <p className="text-xs text-destructive">{error} — USB/keyboard scanner remains active.</p>
      ) : (
        <p className="text-xs text-muted-foreground">
          Point camera at barcode or scan with USB scanner.
        </p>
      )}
    </div>
  );
}

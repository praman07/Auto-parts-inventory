"use client";

import React, { useEffect, useRef, useState } from "react";
import { Camera, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/keyframery/card";
import { toast } from "@/components/keyframery/toast";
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
  const lastErrorRef = useRef<string | null>(null);
  const [scanning, setScanning] = useState(true);

  const reportError = (message: string) => {
    setError(message);
    if (lastErrorRef.current !== message) {
      lastErrorRef.current = message;
      toast.error(message, {
        description: "USB/keyboard scanner remains active.",
      });
    }
  };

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
          if (!cancelled) reportError(err.message);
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
          reportError(err instanceof Error ? err.message : "Camera unavailable");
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
    <Card className="relative overflow-hidden [--card-padding:0px] [--card-gap:0px]">
      {onClose && (
        <Button
          variant="ghost"
          size="icon"
          onClick={onClose}
          aria-label="Close scanner"
          className="absolute top-2 right-2 z-10 h-7 w-7 bg-black/50 text-white hover:bg-black/70 hover:text-white"
        >
          <X className="h-4 w-4" />
        </Button>
      )}

      <video
        ref={videoRef}
        className="w-full max-h-56 bg-black object-cover block"
        autoPlay
        playsInline
        muted
      />
    </Card>
  );
}

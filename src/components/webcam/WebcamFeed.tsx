"use client";

import { useRef, useEffect, useState } from "react";

export function WebcamFeed() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hasPermission, setHasPermission] = useState(false);

  useEffect(() => {
    let mounted = true;

    const startCamera = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
          audio: false,
        });

        if (!mounted) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        setHasPermission(true);
        setError(null);
      } catch (err) {
        if (!mounted) return;
        if (err instanceof DOMException && err.name === "NotAllowedError") {
          setError("Camera permission denied. Please allow camera access in your browser settings.");
        } else if (err instanceof DOMException && err.name === "NotFoundError") {
          setError("No camera found. Please connect a webcam.");
        } else {
          setError("Could not access camera. Please check your browser permissions.");
        }
      }
    };

    startCamera();

    return () => {
      mounted = false;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  return (
    <div className="relative rounded-xl overflow-hidden border-2 border-[var(--jarvis-cyan)] shadow-lg" style={{ boxShadow: "0 0 20px var(--jarvis-glow)" }}>
      {/* Camera label */}
      <div className="absolute top-2 left-2 z-10 flex items-center gap-1.5 bg-black/60 px-2 py-1 rounded-full">
        <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
        <span className="text-xs text-white font-medium">LIVE</span>
      </div>

      {/* Jarvis AI label */}
      <div className="absolute bottom-2 left-2 z-10 bg-black/60 px-2 py-1 rounded-full">
        <span className="text-xs text-[var(--jarvis-cyan)]">JARVIS VISION</span>
      </div>

      {error ? (
        <div className="w-64 h-48 bg-[var(--jarvis-dark)] flex items-center justify-center">
          <div className="text-center p-4">
            <div className="text-2xl mb-2">📷</div>
            <div className="text-xs text-[var(--jarvis-muted)]">{error}</div>
          </div>
        </div>
      ) : (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="w-64 h-48 object-cover"
          style={{ transform: "scaleX(-1)" }}
        />
      )}

      {/* Scan line effect */}
      {hasPermission && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: "linear-gradient(transparent 50%, rgba(0, 212, 255, 0.03) 50%)",
            backgroundSize: "100% 4px",
          }}
        />
      )}
    </div>
  );
}

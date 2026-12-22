import { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, Loader2, X } from 'lucide-react';
import {
  LIVE_CAPTURE_JPEG_QUALITY,
  LIVE_CAPTURE_MAX_DIMENSION,
  captureVideoFrameToDataUrl,
} from '../lib/imageUtils';

interface LiveCameraViewfinderProps {
  facingMode: 'user' | 'environment';
  title: string;
  onCapture: (dataUrl: string) => void;
  onClose: () => void;
  onFallback: (reason: string) => void;
}

export function LiveCameraViewfinder({
  facingMode,
  title,
  onCapture,
  onClose,
  onFallback,
}: LiveCameraViewfinderProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [ready, setReady] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const onFallbackRef = useRef(onFallback);
  onFallbackRef.current = onFallback;

  const stopStream = useCallback(() => {
    const stream = streamRef.current;
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function startCamera() {
      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        onFallbackRef.current(
          'Live camera is not supported in this browser. Use the camera button below or select from your gallery.'
        );
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            facingMode,
            width: { ideal: 640 },
            height: { ideal: 480 },
          },
        });

        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        streamRef.current = stream;
        const video = videoRef.current;
        if (!video) {
          stopStream();
          return;
        }

        video.srcObject = stream;
        await video.play().catch(() => {
          // Some mobile browsers play automatically once muted + playsInline are set.
        });

        if (!cancelled) {
          setReady(true);
        }
      } catch (err) {
        if (cancelled) return;
        const name = err instanceof Error ? err.name : '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          onFallbackRef.current(
            'Camera permission was denied. Allow camera access in your browser, use the device camera option below, or select a photo from your gallery.'
          );
        } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
          onFallbackRef.current(
            'No camera was detected on this device. You can use the fallback button or select a photo from your gallery.'
          );
        } else {
          onFallbackRef.current(
            'Could not start the live camera preview here. Use the device camera fallback below or select a photo from your gallery.'
          );
        }
      }
    }

    void startCamera();

    return () => {
      cancelled = true;
      stopStream();
    };
  }, [facingMode, stopStream]);

  function handleCaptureClick() {
    const video = videoRef.current;
    if (!video || capturing) return;

    setCapturing(true);
    setLocalError(null);

    try {
      const dataUrl = captureVideoFrameToDataUrl(
        video,
        LIVE_CAPTURE_MAX_DIMENSION,
        LIVE_CAPTURE_JPEG_QUALITY,
        facingMode === 'user'
      );
      stopStream();
      onCapture(dataUrl);
    } catch (err) {
      setLocalError(
        err instanceof Error ? err.message : 'Could not capture photo. Please try again.'
      );
      setCapturing(false);
    }
  }

  function handleCloseClick() {
    stopStream();
    onClose();
  }

  return (
    <div className="space-y-3">
      <div className="relative overflow-hidden rounded-2xl bg-slate-900 h-56 sm:h-64 lg:h-auto lg:aspect-[4/3] border border-slate-200/80">
        <video
          ref={videoRef}
          playsInline
          muted
          autoPlay
          onLoadedData={() => setReady(true)}
          onPlaying={() => setReady(true)}
          aria-label={title}
          className={`h-full w-full object-cover ${facingMode === 'user' ? '-scale-x-100' : ''}`}
        />

        {!ready && (
          <div
            className="absolute inset-0 bg-slate-900/85 flex flex-col items-center justify-center gap-2 text-white"
            aria-live="polite"
          >
            <Loader2 className="h-6 w-6 animate-spin text-emerald-400" aria-hidden="true" />
            <span className="text-[13px] font-medium text-slate-200">Starting camera...</span>
          </div>
        )}

        <button
          type="button"
          onClick={handleCloseClick}
          aria-label="Close live camera"
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-slate-950/65 text-white backdrop-blur-sm hover:bg-slate-950/85 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <X className="h-4.5 w-4.5" aria-hidden="true" />
        </button>

        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-slate-950/60 to-transparent flex items-end justify-center pb-2.5">
          <span className="text-[11.5px] font-medium text-white/90">
            {facingMode === 'user'
              ? 'Center your face in bright light'
              : 'Align the ingredient list inside the frame'}
          </span>
        </div>
      </div>

      {localError && (
        <p role="alert" className="text-[12.5px] text-red-600 text-center">
          {localError}
        </p>
      )}

      <button
        type="button"
        onClick={handleCaptureClick}
        disabled={!ready || capturing}
        className="min-h-[50px] w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-5 text-[14px] font-semibold text-white shadow-sm hover:bg-emerald-700 active:scale-[0.98] transition-all disabled:opacity-55 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
      >
        <Camera className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
        {capturing ? 'Capturing...' : 'Capture Photo'}
      </button>
    </div>
  );
}

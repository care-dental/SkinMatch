export const DEFAULT_MAX_DIMENSION = 768;
export const DEFAULT_JPEG_QUALITY = 0.75;

/**
 * Resizes and compresses an uploaded/captured File or data URL using an offscreen
 * HTML canvas capped at maxDimension (default 768px) and JPEG quality (default 0.75).
 * For File inputs, uses URL.createObjectURL and revokes it immediately after drawing
 * so multi-megabyte mobile camera photos never spike JS heap RAM.
 */
export async function compressImageToDataUrl(
  fileOrDataUrl: File | string,
  maxDimension = DEFAULT_MAX_DIMENSION,
  quality = DEFAULT_JPEG_QUALITY
): Promise<string> {
  let objectUrl: string | null = null;
  let src: string;

  if (typeof fileOrDataUrl === 'string') {
    src = fileOrDataUrl;
  } else {
    objectUrl = URL.createObjectURL(fileOrDataUrl);
    src = objectUrl;
  }

  const revokeObjectUrl = () => {
    if (objectUrl) {
      URL.revokeObjectURL(objectUrl);
      objectUrl = null;
    }
  };

  let img: HTMLImageElement | null = null;
  const canvas = document.createElement('canvas');

  try {
    img = await loadImage(src);
    const { width, height } = fitInsideBounds(
      img.naturalWidth || img.width,
      img.naturalHeight || img.height,
      maxDimension
    );

    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize image compressor.');
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    // Revoke blob URL immediately after drawing to free camera image buffer ASAP.
    revokeObjectUrl();

    return canvas.toDataURL('image/jpeg', quality);
  } finally {
    revokeObjectUrl();
    if (img) {
      img.onload = null;
      img.onerror = null;
      img.src = '';
    }
    canvas.width = 0;
    canvas.height = 0;
  }
}

export const LIVE_CAPTURE_MAX_DIMENSION = 640;
export const LIVE_CAPTURE_JPEG_QUALITY = 0.75;

/**
 * Generates a small thumbnail (~360px) suitable for storing in localStorage history records.
 */
export async function createThumbnailDataUrl(dataUrl: string): Promise<string> {
  return compressImageToDataUrl(dataUrl, 360, 0.72);
}

/**
 * Captures the current frame from a live <video> element onto an offscreen canvas,
 * scaled to at most maxDimension (default 640px) and compressed as JPEG (default 0.75).
 * Clears canvas backing buffers immediately afterwards to keep mobile RAM usage low.
 */
export function captureVideoFrameToDataUrl(
  video: HTMLVideoElement,
  maxDimension = LIVE_CAPTURE_MAX_DIMENSION,
  quality = LIVE_CAPTURE_JPEG_QUALITY,
  mirror = false
): string {
  const sourceWidth = video.videoWidth;
  const sourceHeight = video.videoHeight;
  if (!sourceWidth || !sourceHeight) {
    throw new Error('Camera is still warming up. Please try capturing again.');
  }

  const { width, height } = fitInsideBounds(sourceWidth, sourceHeight, maxDimension);
  const canvas = document.createElement('canvas');

  try {
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not capture frame from camera.');
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);

    if (mirror) {
      ctx.translate(width, 0);
      ctx.scale(-1, 1);
    }

    ctx.drawImage(video, 0, 0, width, height);
    return canvas.toDataURL('image/jpeg', quality);
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Unsupported or corrupted image file.'));
    img.src = src;
  });
}

export function fitInsideBounds(
  width: number,
  height: number,
  maxDimension: number
): { width: number; height: number } {
  if (width <= 0 || height <= 0) {
    return { width: maxDimension, height: maxDimension };
  }
  const largest = Math.max(width, height);
  if (largest <= maxDimension) {
    return { width, height };
  }
  const ratio = maxDimension / largest;
  return {
    width: Math.max(1, Math.round(width * ratio)),
    height: Math.max(1, Math.round(height * ratio)),
  };
}

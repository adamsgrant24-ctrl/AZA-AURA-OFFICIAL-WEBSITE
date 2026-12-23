import { FilesetResolver, ImageSegmenter } from "@mediapipe/tasks-vision";

const WASM_CDN_URL = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0/wasm";
const MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/1/selfie_segmenter.tflite";

let segmenterPromise: Promise<ImageSegmenter> | null = null;

export function getOrCreatePersonSegmenter(): Promise<ImageSegmenter> {
  if (segmenterPromise) return segmenterPromise;

  segmenterPromise = (async () => {
    const vision = await FilesetResolver.forVisionTasks(WASM_CDN_URL);
    try {
      return await ImageSegmenter.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: MODEL_URL,
          delegate: "GPU",
        },
        runningMode: "VIDEO",
        outputCategoryMask: false,
        outputConfidenceMasks: true,
      });
    } catch {
      // Fall back cleanly to CPU delegate if WebGL is unavailable or restricted
      return await ImageSegmenter.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: MODEL_URL,
          delegate: "CPU",
        },
        runningMode: "VIDEO",
        outputCategoryMask: false,
        outputConfidenceMasks: true,
      });
    }
  })().catch((err) => {
    segmenterPromise = null;
    throw err;
  });

  return segmenterPromise;
}

function getPersonMaskIndex(segmenter: ImageSegmenter, maskCount: number): number {
  if (maskCount <= 1) return 0;
  try {
    const labels = segmenter.getLabels();
    const idx = labels.findIndex((l) => /person|selfie|foreground/i.test(l));
    if (idx >= 0 && idx < maskCount) return idx;
  } catch {
    // ignore label lookup errors
  }
  return 1;
}

/**
 * Runs real-time person segmentation on `video` and writes a smooth alpha mask
 * into `maskCanvas` (opaque white = presenter, transparent = room/environment).
 */
export function updatePersonAlphaMask(
  segmenter: ImageSegmenter,
  video: HTMLVideoElement,
  timestampMs: number,
  maskCanvas: HTMLCanvasElement,
  tightness: number,
  edgeSoftness: number,
  mirrored: boolean,
  crop: { sx: number; sy: number; sw: number; sh: number },
  scratchInputCanvas: HTMLCanvasElement,
): boolean {
  // Match crop aspect ratio at compact size for fast, crisp 30–60fps inference
  const targetRatio = crop.sw / Math.max(1, crop.sh);
  const inferW = 256;
  const inferH = Math.max(144, Math.min(384, Math.round(inferW / targetRatio)));
  if (scratchInputCanvas.width !== inferW || scratchInputCanvas.height !== inferH) {
    scratchInputCanvas.width = inferW;
    scratchInputCanvas.height = inferH;
  }
  const ictx = scratchInputCanvas.getContext("2d");
  if (!ictx) return false;

  ictx.save();
  ictx.clearRect(0, 0, inferW, inferH);
  if (mirrored) {
    ictx.translate(inferW, 0);
    ictx.scale(-1, 1);
  }
  ictx.drawImage(
    video,
    crop.sx,
    crop.sy,
    crop.sw,
    crop.sh,
    0,
    0,
    inferW,
    inferH,
  );
  ictx.restore();

  const result = segmenter.segmentForVideo(scratchInputCanvas, timestampMs);
  try {
    const masks = result.confidenceMasks;
    if (!masks || masks.length === 0) return false;

    const personIdx = getPersonMaskIndex(segmenter, masks.length);
    const mask = masks[personIdx];
    const mw = mask.width;
    const mh = mask.height;
    const probs = mask.getAsFloat32Array();

    if (maskCanvas.width !== mw || maskCanvas.height !== mh) {
      maskCanvas.width = mw;
      maskCanvas.height = mh;
    }
    const mctx = maskCanvas.getContext("2d");
    if (!mctx) return false;

    const imgData = mctx.createImageData(mw, mh);
    const out = imgData.data;

    // Map tightness (0–100) to mask threshold center (0.25–0.78)
    // and edgeSoftness (0–100) to smoothstep transition width (0.04–0.38)
    const center = 0.25 + (tightness / 100) * 0.53;
    const halfBand = 0.02 + (edgeSoftness / 100) * 0.19;
    const lo = Math.max(0, center - halfBand);
    const hi = Math.min(1, center + halfBand);
    const invRange = 1 / Math.max(0.001, hi - lo);

    for (let i = 0; i < probs.length; i++) {
      const p = probs[i];
      let a: number;
      if (p <= lo) {
        a = 0;
      } else if (p >= hi) {
        a = 1;
      } else {
        const t = (p - lo) * invRange;
        // Smoothstep avoids harsh jagged cutout halos
        a = t * t * (3 - 2 * t);
      }
      const o = i * 4;
      out[o] = 255;
      out[o + 1] = 255;
      out[o + 2] = 255;
      out[o + 3] = Math.round(a * 255);
    }

    mctx.putImageData(imgData, 0, 0);
    return true;
  } finally {
    result.close();
  }
}

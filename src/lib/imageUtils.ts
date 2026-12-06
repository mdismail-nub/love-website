import {
  getFrameBackgroundDataUrl,
  getFrameOverlaySvg,
  getFrameSpec,
  getFrameTextDefaults,
  type FrameId,
  type FrameSlot,
  type FrameSpec,
} from './frames';

const HALF_SIZE = 1000;
const SOLO_SIZE = 960;
const JPEG_QUALITY = 0.92;
const EXPORT_JPEG_QUALITY = 0.94;

export interface CropParams {
  zoom: number;
  panX: number;
  panY: number;
}

function drawSquarePrepared(
  ctx: CanvasRenderingContext2D,
  source: CanvasImageSource,
  srcWidth: number,
  srcHeight: number,
  mirror: boolean,
  targetSize: number,
  crop?: CropParams,
): void {
  const baseSide = Math.min(srcWidth, srcHeight);
  const zoom = crop ? Math.max(1, Math.min(2.5, crop.zoom)) : 1;
  const cropSide = baseSide / zoom;
  const maxOffsetX = (srcWidth - cropSide) / 2;
  const maxOffsetY = (srcHeight - cropSide) / 2;
  const sx = Math.max(
    0,
    Math.min(srcWidth - cropSide, (srcWidth - cropSide) / 2 + (crop?.panX ?? 0) * maxOffsetX),
  );
  const sy = Math.max(
    0,
    Math.min(srcHeight - cropSide, (srcHeight - cropSide) / 2 + (crop?.panY ?? 0) * maxOffsetY),
  );

  ctx.save();
  if (mirror) {
    ctx.translate(targetSize, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(source, sx, sy, cropSide, cropSide, 0, 0, targetSize, targetSize);
  ctx.restore();
}

function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Could not encode image.'));
          return;
        }
        resolve(blob);
      },
      mime,
      quality,
    );
  });
}

export async function captureVideoHalfFrame(video: HTMLVideoElement): Promise<Blob> {
  const width = video.videoWidth;
  const height = video.videoHeight;
  if (!width || !height) throw new Error('Camera feed is not ready yet.');

  const canvas = document.createElement('canvas');
  canvas.width = HALF_SIZE;
  canvas.height = HALF_SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context is unavailable.');
  drawSquarePrepared(ctx, video, width, height, true, HALF_SIZE);
  return canvasToBlob(canvas, 'image/jpeg', JPEG_QUALITY);
}

export async function captureVideoRawDataUrl(video: HTMLVideoElement): Promise<string> {
  const width = video.videoWidth;
  const height = video.videoHeight;
  if (!width || !height) throw new Error('Camera feed is not ready yet.');

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context is unavailable.');
  ctx.translate(width, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(video, 0, 0, width, height);
  return canvas.toDataURL('image/jpeg', JPEG_QUALITY);
}

export async function compressImageFile(file: File): Promise<Blob> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose an image file (JPEG, PNG, or WebP).');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImage(objectUrl);
    const width = img.naturalWidth || img.width;
    const height = img.naturalHeight || img.height;
    if (!width || !height) throw new Error('Selected image appears to be empty.');

    const canvas = document.createElement('canvas');
    canvas.width = HALF_SIZE;
    canvas.height = HALF_SIZE;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context is unavailable.');
    drawSquarePrepared(ctx, img, width, height, false, HALF_SIZE);
    return await canvasToBlob(canvas, 'image/jpeg', JPEG_QUALITY);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function renderCroppedSoloDataUrl(
  sourceUrl: string,
  crop: CropParams,
): Promise<string> {
  const img = await loadImage(sourceUrl);
  const width = img.naturalWidth || img.width;
  const height = img.naturalHeight || img.height;
  const canvas = document.createElement('canvas');
  canvas.width = SOLO_SIZE;
  canvas.height = SOLO_SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context is unavailable.');
  drawSquarePrepared(ctx, img, width, height, false, SOLO_SIZE, crop);
  return canvas.toDataURL('image/jpeg', JPEG_QUALITY);
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not load image for export.'));
    img.src = src;
  });
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: CanvasImageSource,
  sourceWidth: number,
  sourceHeight: number,
  x: number,
  y: number,
  width: number,
  height: number,
  tone: 'color' | 'mono' = 'color',
  cropBehavior: 'cover' | 'contain' = 'cover',
): void {
  const sourceRatio = sourceWidth / sourceHeight;
  const targetRatio = width / height;
  let sx = 0;
  let sy = 0;
  let sw = sourceWidth;
  let sh = sourceHeight;
  let dx = x;
  let dy = y;
  let dw = width;
  let dh = height;

  if (cropBehavior === 'contain') {
    if (sourceRatio > targetRatio) {
      dh = width / sourceRatio;
      dy += (height - dh) / 2;
    } else {
      dw = height * sourceRatio;
      dx += (width - dw) / 2;
    }
  } else if (sourceRatio > targetRatio) {
    sw = sourceHeight * targetRatio;
    sx = (sourceWidth - sw) / 2;
  } else {
    sh = sourceWidth / targetRatio;
    sy = (sourceHeight - sh) / 2;
  }

  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, width, height);
  ctx.clip();
  if (tone === 'mono') ctx.filter = 'grayscale(1)';
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
  ctx.restore();
}

function drawFramePhoto(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  slot: FrameSlot,
  frame: FrameSpec,
  boardWidth: number,
  boardHeight: number,
): void {
  const x = slot.x * boardWidth;
  const y = slot.y * boardHeight;
  const width = slot.width * boardWidth;
  const height = slot.height * boardHeight;
  const padding = slot.presentation === 'polaroid' ? width * 0.035 : 0;
  const filmPadding = slot.presentation === 'film' ? width * 0.12 : 0;

  ctx.save();
  ctx.translate(x + width / 2, y + height / 2);
  ctx.rotate(((slot.rotation ?? 0) * Math.PI) / 180);
  ctx.translate(-width / 2, -height / 2);

  if (!frame.backgroundImage || slot.presentation === 'polaroid') {
    ctx.fillStyle = slot.presentation === 'polaroid' ? '#fffdf7' : '#262421';
    ctx.fillRect(-2, -2, width + 4, height + 4);
  }

  const photoX = padding + filmPadding;
  const photoY = padding;
  const photoWidth = width - padding * 2 - filmPadding * 2;
  const photoHeight = height - padding * 2 - (slot.presentation === 'polaroid' ? height * 0.12 : 0);
  const cropBehavior = slot.cropBehavior ?? frame.cropBehavior;

  drawCoverImage(
    ctx,
    img,
    img.naturalWidth,
    img.naturalHeight,
    photoX,
    photoY,
    photoWidth,
    photoHeight,
    slot.tone,
    cropBehavior,
  );

  if (slot.presentation === 'film') {
    ctx.fillStyle = '#F3E5D7';
    const holeHeight = Math.max(8, height * 0.045);
    const holeWidth = Math.max(8, width * 0.055);
    for (let holeY = height * 0.06; holeY < height; holeY += height * 0.2) {
      ctx.fillRect(width * 0.025, holeY, holeWidth, holeHeight);
      ctx.fillRect(width - holeWidth - width * 0.025, holeY, holeWidth, holeHeight);
    }
  }
  ctx.restore();
}

async function renderFrameLayout(
  frame: FrameSpec,
  resolveSlotPhoto: (slot: FrameSlot, index: number) => HTMLImageElement | undefined,
  textValues: Record<string, string>,
): Promise<Blob> {
  const width = frame.width;
  const height = frame.height;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context is unavailable.');
  ctx.fillStyle = frame.bg;
  ctx.fillRect(0, 0, width, height);

  const background = await loadImage(getFrameBackgroundDataUrl(frame));
  drawCoverImage(ctx, background, background.naturalWidth || width, background.naturalHeight || height, 0, 0, width, height);

  frame.slots.forEach((slot, index) => {
    const photo = resolveSlotPhoto(slot, index);
    if (photo) drawFramePhoto(ctx, photo, slot, frame, width, height);
  });

  const overlay = await loadImage(
    `data:image/svg+xml;charset=utf-8,${encodeURIComponent(getFrameOverlaySvg(frame, textValues))}`,
  );
  ctx.drawImage(overlay, 0, 0, width, height);
  return canvasToBlob(canvas, 'image/jpeg', EXPORT_JPEG_QUALITY);
}

export async function renderStripToJpg(
  ownerUrls: string[],
  partnerUrls: string[],
  frameId: FrameId = 'couple-love-letter',
  textValues: Record<string, string> = {},
): Promise<Blob> {
  if (ownerUrls.length !== 1 || partnerUrls.length !== 1) {
    throw new Error('One photo from each person is required to export.');
  }
  const frame = getFrameSpec(frameId, 'couple');
  const [ownerImg, partnerImg] = await Promise.all([loadImage(ownerUrls[0]), loadImage(partnerUrls[0])]);
  return renderFrameLayout(
    frame,
    (slot, index) => {
      const side = slot.side ?? (index % 2 === 0 ? 'owner' : 'partner');
      return side === 'partner' ? partnerImg : ownerImg;
    },
    { ...getFrameTextDefaults(frame), ...textValues },
  );
}

export async function renderSoloToJpg(
  photoUrls: string[],
  frameId: FrameId,
  textValues: Record<string, string> = {},
): Promise<Blob> {
  const frame = getFrameSpec(frameId, 'solo');
  if (photoUrls.length !== 1) {
    throw new Error('Choose one photo to export.');
  }
  const photos = await Promise.all(photoUrls.map(loadImage));
  return renderFrameLayout(
    frame,
    (_slot, index) => photos[index] ?? photos[0],
    { ...getFrameTextDefaults(frame), ...textValues },
  );
}

import * as THREE from 'three';
import type {
  HoloCardConfig,
  RenderProgress,
  StickerResult,
  StickerSettings,
} from '../types/holocard';
import { buildHoloCardScene, getAnimationPose } from './cardScene';
import { renderBackCanvas, renderFrontCanvas } from './cardTextures';
import { inspectAnimatedWebP, muxAnimatedWebP } from './webpMuxer';

const STICKER_SIZE = 512;

function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error(`Browser could not encode ${mime}.`));
          return;
        }
        resolve(blob);
      },
      mime,
      quality
    );
  });
}

async function canvasToWebpBytes(canvas: HTMLCanvasElement, quality: number): Promise<Uint8Array> {
  const blob = await canvasToBlob(canvas, 'image/webp', quality);
  return new Uint8Array(await blob.arrayBuffer());
}

function nextFrame(): Promise<void> {
  return new Promise((resolve) => requestAnimationFrame(() => resolve()));
}

function drawRoundedPill(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

/**
 * Composites outline/die-cut sticker border and optional callout ribbon onto a frame canvas.
 */
function compositeStickerDecorations(
  sourceCanvas: HTMLCanvasElement,
  size: number,
  config: HoloCardConfig,
  settings: StickerSettings
): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = size;
  out.height = size;
  const ctx = out.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  if (settings.outlineStyle === 'white-diecut' || settings.outlineStyle === 'accent-rim') {
    const rimCanvas = document.createElement('canvas');
    rimCanvas.width = size;
    rimCanvas.height = size;
    const rctx = rimCanvas.getContext('2d')!;
    rctx.drawImage(sourceCanvas, 0, 0, size, size);
    rctx.globalCompositeOperation = 'source-in';
    rctx.fillStyle =
      settings.outlineStyle === 'white-diecut' ? '#FFFFFF' : config.design.accentColor || '#D4AF37';
    rctx.fillRect(0, 0, size, size);

    const thickness = Math.max(3, Math.round(size * 0.014));
    for (let angle = 0; angle < 12; angle += 1) {
      const a = (angle / 12) * Math.PI * 2;
      ctx.drawImage(
        rimCanvas,
        Math.cos(a) * thickness,
        Math.sin(a) * thickness,
        size,
        size
      );
    }
    ctx.shadowColor = 'rgba(0,0,0,0.32)';
    ctx.shadowBlur = Math.round(size * 0.028);
    ctx.shadowOffsetY = Math.round(size * 0.012);
  } else if (settings.outlineStyle === 'soft-shadow') {
    ctx.shadowColor = 'rgba(0,0,0,0.42)';
    ctx.shadowBlur = Math.round(size * 0.045);
    ctx.shadowOffsetY = Math.round(size * 0.022);
  }

  ctx.drawImage(sourceCanvas, 0, 0, size, size);
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  const badgeText = settings.badgeText.trim().toUpperCase().slice(0, 18);
  if (settings.showBadge && badgeText.length > 0) {
    const fontSize = Math.round(size * 0.048);
    ctx.font = `700 ${fontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
    const metrics = ctx.measureText(badgeText);
    const padX = Math.round(size * 0.055);
    const pillW = Math.min(size - 28, Math.round(metrics.width + padX * 2));
    const pillH = Math.round(size * 0.1);
    const pillX = (size - pillW) / 2;
    const pillY = size - pillH - Math.round(size * 0.045);

    ctx.fillStyle = settings.badgeBgColor || config.design.accentColor || '#25A55F';
    drawRoundedPill(ctx, pillX, pillY, pillW, pillH, pillH / 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = Math.max(1.5, Math.round(size * 0.005));
    ctx.stroke();

    ctx.fillStyle = settings.badgeTextColor || '#07190F';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeText, size / 2, pillY + pillH / 2 + 1);
  }

  return out;
}

function createStickerRenderer(size: number) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: true,
    powerPreference: 'high-performance',
  });
  renderer.setSize(size, size, false);
  renderer.setPixelRatio(1);
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  return { canvas, renderer };
}

/**
 * Generates a WhatsApp-compliant 512x512 animated RGBA WebP sticker under 500 KB.
 */
export async function generateAnimatedSticker(
  config: HoloCardConfig,
  qrTargetUrl: string,
  settings: StickerSettings,
  onProgress?: (progress: RenderProgress) => void
): Promise<StickerResult> {
  onProgress?.({
    phase: 'preparing',
    currentFrame: 0,
    totalFrames: settings.frameCount,
    message: 'Initializing 512x512 transparent 3D renderer...',
  });

  const { canvas, renderer } = createStickerRenderer(STICKER_SIZE);
  const sceneHandle = buildHoloCardScene(renderer, 1);
  sceneHandle.camera.position.set(0, settings.showBadge ? -0.14 : 0, 7.2);
  sceneHandle.camera.updateProjectionMatrix();

  try {
    await sceneHandle.updateTextures(config, qrTargetUrl);

    const frameCanvases: HTMLCanvasElement[] = [];

    for (let i = 0; i < settings.frameCount; i += 1) {
      const t = i / settings.frameCount;
      const pose = getAnimationPose(config.design.animationStyle, t);
      sceneHandle.cardGroup.rotation.set(pose.rotX, pose.rotY, pose.rotZ);
      sceneHandle.cardGroup.position.y = pose.posY + (settings.showBadge ? 0.16 : 0);

      const lightAngle = t * Math.PI * 2;
      sceneHandle.keyLight.position.set(Math.sin(lightAngle) * 5.2 + 2.2, 5.5, 6.8);
      renderer.render(sceneHandle.scene, sceneHandle.camera);

      const decorated = compositeStickerDecorations(canvas, STICKER_SIZE, config, settings);
      frameCanvases.push(decorated);

      onProgress?.({
        phase: 'rendering',
        currentFrame: i + 1,
        totalFrames: settings.frameCount,
        message: `Rendering 3D frame ${i + 1} of ${settings.frameCount}`,
      });
      await nextFrame();
    }

    const encodeAtQuality = async (
      framesToUse: HTMLCanvasElement[],
      quality: number,
      durationMs: number
    ): Promise<Uint8Array> => {
      const frameDuration = Math.max(30, Math.round(durationMs / framesToUse.length));
      const encodedFrames = [];
      for (let i = 0; i < framesToUse.length; i += 1) {
        const webpBytes = await canvasToWebpBytes(framesToUse[i], quality);
        encodedFrames.push({ webpBytes, durationMs: frameDuration });
      }
      return muxAnimatedWebP(encodedFrames, STICKER_SIZE, STICKER_SIZE, 0);
    };

    let activeFrames = frameCanvases.slice();
    let quality = settings.quality;
    let passesRun = 1;

    onProgress?.({
      phase: 'encoding',
      currentFrame: activeFrames.length,
      totalFrames: activeFrames.length,
      message: `Encoding ${activeFrames.length} frames into animated WebP...`,
    });

    let webpBytes = await encodeAtQuality(activeFrames, quality, settings.durationMs);

    if (settings.autoOptimize) {
      while (webpBytes.length > settings.maxBytes && quality > 0.28) {
        passesRun += 1;
        quality = Math.max(0.28, Number((quality - 0.1).toFixed(2)));
        onProgress?.({
          phase: 'optimizing',
          currentFrame: activeFrames.length,
          totalFrames: activeFrames.length,
          message: `Optimizing under 500 KB (pass ${passesRun}, quality ${Math.round(quality * 100)}%)`,
          currentBytes: webpBytes.length,
        });
        await nextFrame();
        webpBytes = await encodeAtQuality(activeFrames, quality, settings.durationMs);
      }

      const fallbackCounts = [16, 12, 10, 8].filter((c) => c < activeFrames.length);
      for (const targetCount of fallbackCounts) {
        if (webpBytes.length <= settings.maxBytes) break;
        passesRun += 1;
        const sampled: HTMLCanvasElement[] = [];
        for (let i = 0; i < targetCount; i += 1) {
          const idx = Math.floor((i / targetCount) * frameCanvases.length);
          sampled.push(frameCanvases[idx]);
        }
        activeFrames = sampled;
        onProgress?.({
          phase: 'optimizing',
          currentFrame: activeFrames.length,
          totalFrames: activeFrames.length,
          message: `Trimming to ${targetCount} frames to meet WhatsApp 500 KB limit...`,
          currentBytes: webpBytes.length,
        });
        await nextFrame();
        webpBytes = await encodeAtQuality(activeFrames, quality, settings.durationMs);
      }

      while (webpBytes.length > settings.maxBytes && quality > 0.15) {
        passesRun += 1;
        quality = Math.max(0.15, Number((quality - 0.06).toFixed(2)));
        webpBytes = await encodeAtQuality(activeFrames, quality, settings.durationMs);
      }
    }

    onProgress?.({
      phase: 'validating',
      currentFrame: activeFrames.length,
      totalFrames: activeFrames.length,
      message: 'Validating RIFF/WebP container and WhatsApp limits...',
      currentBytes: webpBytes.length,
    });

    const validation = inspectAnimatedWebP(webpBytes, settings.maxBytes);
    const blob = new Blob([webpBytes.slice().buffer], { type: 'image/webp' });
    const url = URL.createObjectURL(blob);
    const slug = config.profile.slug || 'holocard';

    return {
      blob,
      url,
      bytes: webpBytes,
      fileName: `${slug}-animated-sticker.webp`,
      formatLabel: 'WhatsApp Animated WebP',
      mimeType: 'image/webp',
      qualityUsed: quality,
      frameCountUsed: activeFrames.length,
      fps: Number((activeFrames.length / (settings.durationMs / 1000)).toFixed(1)),
      validation,
      passesRun,
      createdAt: Date.now(),
    };
  } finally {
    sceneHandle.dispose();
    renderer.dispose();
  }
}

/**
 * Generates a static 512x512 WhatsApp-compliant WebP sticker strictly under 100 KB.
 */
export async function generateStaticSticker(
  config: HoloCardConfig,
  qrTargetUrl: string,
  settings: StickerSettings,
  angle: 'front' | 'angled' | 'back' = 'angled',
  onProgress?: (progress: RenderProgress) => void
): Promise<StickerResult> {
  onProgress?.({
    phase: 'rendering',
    currentFrame: 1,
    totalFrames: 1,
    message: 'Rendering 512x512 static WebP sticker...',
  });

  const { canvas, renderer } = createStickerRenderer(STICKER_SIZE);
  const sceneHandle = buildHoloCardScene(renderer, 1);
  sceneHandle.camera.position.set(0, settings.showBadge ? -0.14 : 0, 7.1);
  sceneHandle.camera.updateProjectionMatrix();

  try {
    await sceneHandle.updateTextures(config, qrTargetUrl);
    if (angle === 'front') {
      sceneHandle.cardGroup.rotation.set(0.05, 0, 0);
    } else if (angle === 'back') {
      sceneHandle.cardGroup.rotation.set(0.06, Math.PI, 0);
    } else {
      sceneHandle.cardGroup.rotation.set(0.14, -0.34, 0.03);
    }
    sceneHandle.cardGroup.position.y = settings.showBadge ? 0.16 : 0;
    renderer.render(sceneHandle.scene, sceneHandle.camera);

    const decorated = compositeStickerDecorations(canvas, STICKER_SIZE, config, settings);

    let quality = Math.min(0.92, settings.quality + 0.08);
    let passesRun = 1;
    let bytes = await canvasToWebpBytes(decorated, quality);
    const STATIC_LIMIT = 100_000;

    while (bytes.length > STATIC_LIMIT && quality > 0.25) {
      passesRun += 1;
      quality = Math.max(0.25, Number((quality - 0.1).toFixed(2)));
      bytes = await canvasToWebpBytes(decorated, quality);
    }

    const blob = new Blob([bytes.slice().buffer], { type: 'image/webp' });
    const url = URL.createObjectURL(blob);
    const slug = config.profile.slug || 'holocard';

    return {
      blob,
      url,
      bytes,
      fileName: `${slug}-static-${angle}.webp`,
      formatLabel: 'WhatsApp Static WebP',
      mimeType: 'image/webp',
      qualityUsed: quality,
      frameCountUsed: 1,
      fps: 0,
      validation: {
        isValidWebp: true,
        hasAnimationFlag: false,
        hasAlphaFlag: true,
        width: STICKER_SIZE,
        height: STICKER_SIZE,
        frameCount: 1,
        loopCount: 0,
        durationMs: 0,
        byteLength: bytes.length,
        underSizeLimit: bytes.length <= STATIC_LIMIT,
      },
      passesRun,
      createdAt: Date.now(),
    };
  } finally {
    sceneHandle.dispose();
    renderer.dispose();
  }
}

/**
 * Generates a crisp 1080x1080 transparent 3D hero PNG for social posts or catalogs.
 */
export async function generateHeroPng(
  config: HoloCardConfig,
  qrTargetUrl: string,
  settings: StickerSettings
): Promise<Blob> {
  const size = 1080;
  const { canvas, renderer } = createStickerRenderer(size);
  const sceneHandle = buildHoloCardScene(renderer, 1);
  sceneHandle.camera.position.set(0, settings.showBadge ? -0.1 : 0, 6.7);
  sceneHandle.camera.updateProjectionMatrix();

  try {
    await sceneHandle.updateTextures(config, qrTargetUrl);
    sceneHandle.cardGroup.rotation.set(0.16, -0.36, 0.04);
    sceneHandle.cardGroup.position.y = settings.showBadge ? 0.14 : 0;
    renderer.render(sceneHandle.scene, sceneHandle.camera);
    const decorated = compositeStickerDecorations(canvas, size, config, settings);
    return await canvasToBlob(decorated, 'image/png');
  } finally {
    sceneHandle.dispose();
    renderer.dispose();
  }
}

/**
 * Generates a 96x96 transparent PNG tray icon required by WhatsApp Sticker Packs.
 */
export async function generateTrayIconPng(
  config: HoloCardConfig,
  qrTargetUrl: string
): Promise<Blob> {
  const size = 96;
  const { canvas, renderer } = createStickerRenderer(size);
  const sceneHandle = buildHoloCardScene(renderer, 1);
  sceneHandle.camera.position.set(0, 0, 6.6);
  sceneHandle.camera.updateProjectionMatrix();

  try {
    await sceneHandle.updateTextures(config, qrTargetUrl);
    sceneHandle.cardGroup.rotation.set(0.12, -0.28, 0.02);
    renderer.render(sceneHandle.scene, sceneHandle.camera);
    return await canvasToBlob(canvas, 'image/png');
  } finally {
    sceneHandle.dispose();
    renderer.dispose();
  }
}

/**
 * Records a smooth looping 720x720 WebM video clip for WhatsApp Status / Reels / LinkedIn.
 */
export async function generateLoopWebm(
  config: HoloCardConfig,
  qrTargetUrl: string,
  durationMs: number,
  bgHex: string,
  onProgress?: (progress: RenderProgress) => void
): Promise<Blob> {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('Video recording (MediaRecorder) is unavailable in this browser.');
  }

  const size = 720;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    preserveDrawingBuffer: true,
  });
  renderer.setSize(size, size, false);
  renderer.setPixelRatio(1);
  renderer.setClearColor(new THREE.Color(bgHex), 1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const sceneHandle = buildHoloCardScene(renderer, 1);
  sceneHandle.camera.position.set(0, 0, 6.9);
  sceneHandle.camera.updateProjectionMatrix();

  try {
    await sceneHandle.updateTextures(config, qrTargetUrl);

    const mimeOptions = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
    const mimeType = mimeOptions.find((m) => MediaRecorder.isTypeSupported(m)) || '';
    const stream = canvas.captureStream(30);
    const recorder = new MediaRecorder(stream, mimeType ? { mimeType, videoBitsPerSecond: 2_200_000 } : undefined);
    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (ev) => {
      if (ev.data.size > 0) chunks.push(ev.data);
    };

    const donePromise = new Promise<Blob>((resolve, reject) => {
      recorder.onstop = () => resolve(new Blob(chunks, { type: 'video/webm' }));
      recorder.onerror = () => reject(new Error('Could not record WebM loop video.'));
    });

    recorder.start();
    const start = performance.now();
    const total = Math.max(1800, Math.min(durationMs, 4500));

    await new Promise<void>((resolve) => {
      const tick = (now: number) => {
        const elapsed = now - start;
        const t = Math.min(1, elapsed / total);
        const pose = getAnimationPose(config.design.animationStyle, t);
        sceneHandle.cardGroup.rotation.set(pose.rotX, pose.rotY, pose.rotZ);
        sceneHandle.cardGroup.position.y = pose.posY;
        const lightAngle = t * Math.PI * 2;
        sceneHandle.keyLight.position.set(Math.sin(lightAngle) * 5 + 2, 5.5, 6.8);
        renderer.render(sceneHandle.scene, sceneHandle.camera);

        onProgress?.({
          phase: 'rendering',
          currentFrame: Math.round(t * 100),
          totalFrames: 100,
          message: `Recording looping WebM video (${Math.round(t * 100)}%)`,
        });

        if (elapsed < total) {
          requestAnimationFrame(tick);
        } else {
          recorder.stop();
          resolve();
        }
      };
      requestAnimationFrame(tick);
    });

    return await donePromise;
  } finally {
    sceneHandle.dispose();
    renderer.dispose();
  }
}

export async function downloadCardFacePng(
  config: HoloCardConfig,
  side: 'front' | 'back',
  qrTargetUrl: string
): Promise<void> {
  const faceCanvas =
    side === 'front'
      ? await renderFrontCanvas(config)
      : await renderBackCanvas(config, qrTargetUrl);
  const blob = await canvasToBlob(faceCanvas, 'image/png');
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${config.profile.slug || 'holocard'}-${side}.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadWhatsAppPackManifest(config: HoloCardConfig, shareUrl: string): void {
  const slug = config.profile.slug || 'holocard';
  const manifest = {
    android_play_store_link: '',
    ios_app_store_link: '',
    sticker_packs: [
      {
        identifier: `sandbox-holocard-${slug}`,
        name: `${config.profile.businessName || 'HoloCard'} Identity`,
        publisher: 'Sandbox Studio',
        tray_image_file: `${slug}-tray-96.png`,
        image_data_version: '1',
        avoid_cache: false,
        publisher_email: config.profile.email || '',
        publisher_website: config.profile.website || shareUrl,
        animated_sticker_pack: true,
        stickers: [
          {
            image_file: `${slug}-animated-sticker.webp`,
            emojis: ['💼', '📇'],
          },
        ],
      },
    ],
  };

  const blob = new Blob([JSON.stringify(manifest, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${slug}-whatsapp-pack.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

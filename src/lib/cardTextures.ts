import QRCode from 'qrcode';
import type { CardDesign, HoloCardConfig, PatternStyleId } from '../types/holocard';
import { getBestContrastText, hexLuminance } from './cardTemplates';

const TEX_W = 1400;
const TEX_H = 800;

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function getFontFamily(style: CardDesign['fontStyle'], isHeading: boolean): string {
  if (style === 'classic') {
    return isHeading
      ? 'Georgia, "Times New Roman", serif'
      : '"DM Sans", system-ui, sans-serif';
  }
  if (style === 'geometric') {
    return '"Plus Jakarta Sans", system-ui, sans-serif';
  }
  return isHeading
    ? '"Plus Jakarta Sans", system-ui, sans-serif'
    : '"DM Sans", system-ui, sans-serif';
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = (hex || '#000000').replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function fillCardBackground(
  ctx: CanvasRenderingContext2D,
  design: CardDesign,
  isBack: boolean
): string {
  const primary = isBack && !design.backMatchesFront ? design.backPrimaryColor : design.primaryColor;
  const secondary = isBack && !design.backMatchesFront ? design.backSecondaryColor : design.secondaryColor;
  const tertiary = design.tertiaryColor || primary;

  if (design.gradientMode === 'solid') {
    ctx.fillStyle = primary;
    ctx.fillRect(0, 0, TEX_W, TEX_H);
    return primary;
  }

  if (design.gradientMode === 'radial') {
    const rad = ctx.createRadialGradient(
      TEX_W * 0.28,
      TEX_H * 0.22,
      60,
      TEX_W * 0.5,
      TEX_H * 0.5,
      TEX_W * 0.78
    );
    rad.addColorStop(0, isBack && !design.backMatchesFront ? primary : tertiary);
    rad.addColorStop(0.5, primary);
    rad.addColorStop(1, secondary);
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, TEX_W, TEX_H);
    return primary;
  }

  const angleRad = ((design.gradientAngle ?? 135) * Math.PI) / 180;
  const cos = Math.cos(angleRad);
  const sin = Math.sin(angleRad);
  const halfDiag = Math.sqrt(TEX_W * TEX_W + TEX_H * TEX_H) / 2;
  const cx = TEX_W / 2;
  const cy = TEX_H / 2;

  const grad = ctx.createLinearGradient(
    cx - cos * halfDiag,
    cy - sin * halfDiag,
    cx + cos * halfDiag,
    cy + sin * halfDiag
  );

  if (design.gradientMode === 'tri-tone' && !(isBack && !design.backMatchesFront)) {
    grad.addColorStop(0, primary);
    grad.addColorStop(0.52, tertiary);
    grad.addColorStop(1, secondary);
  } else {
    grad.addColorStop(0, primary);
    grad.addColorStop(1, secondary);
  }

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, TEX_W, TEX_H);
  return primary;
}

function drawSurfacePattern(
  ctx: CanvasRenderingContext2D,
  pattern: PatternStyleId,
  accent: string,
  opacityScale: number
): void {
  if (pattern === 'none' || opacityScale <= 0.01) return;

  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, opacityScale));

  if (pattern === 'diagonal-foil') {
    ctx.strokeStyle = hexToRgba(accent, 0.16);
    ctx.lineWidth = 2;
    for (let i = -TEX_H; i < TEX_W + TEX_H; i += 60) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i - TEX_H * 0.65, TEX_H);
      ctx.stroke();
    }
    const glint = ctx.createLinearGradient(0, 0, TEX_W, TEX_H);
    glint.addColorStop(0, 'rgba(255,255,255,0)');
    glint.addColorStop(0.45, hexToRgba(accent, 0.12));
    glint.addColorStop(0.56, hexToRgba(accent, 0.04));
    glint.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glint;
    ctx.fillRect(0, 0, TEX_W, TEX_H);
  } else if (pattern === 'prism') {
    const holo = ctx.createLinearGradient(0, 0, TEX_W, TEX_H);
    holo.addColorStop(0, hexToRgba('#5CE1E6', 0.24));
    holo.addColorStop(0.32, hexToRgba('#A29BFE', 0.2));
    holo.addColorStop(0.65, hexToRgba('#F6B93B', 0.18));
    holo.addColorStop(1, hexToRgba('#4ECDC4', 0.24));
    ctx.fillStyle = holo;
    ctx.fillRect(0, 0, TEX_W, TEX_H);

    ctx.strokeStyle = hexToRgba(accent, 0.22);
    ctx.lineWidth = 1.6;
    const cx = TEX_W * 0.84;
    const cy = TEX_H * 0.24;
    for (let r = 80; r < 980; r += 34) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (pattern === 'brushed') {
    for (let y = 0; y < TEX_H; y += 3) {
      const alpha = ((y * 17) % 10) * 0.007 + 0.02;
      ctx.fillStyle = y % 2 === 0 ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha * 0.8})`;
      ctx.fillRect(0, y, TEX_W, 1.5);
    }
    const sheen = ctx.createLinearGradient(0, 0, TEX_W, TEX_H);
    sheen.addColorStop(0, 'rgba(255,255,255,0.22)');
    sheen.addColorStop(0.45, 'rgba(255,255,255,0.02)');
    sheen.addColorStop(0.6, 'rgba(255,255,255,0.24)');
    sheen.addColorStop(1, 'rgba(0,0,0,0.08)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, TEX_W, TEX_H);
  } else if (pattern === 'pinstripe') {
    ctx.fillStyle = hexToRgba(accent, 0.11);
    for (let x = 0; x < TEX_W; x += 28) {
      ctx.fillRect(x, 0, 1.6, TEX_H);
    }
  } else if (pattern === 'grain') {
    for (let i = 0; i < 3600; i += 1) {
      const gx = (i * 2654435761) % TEX_W;
      const gy = (i * 1597334677) % TEX_H;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.03)' : 'rgba(255,255,255,0.05)';
      ctx.fillRect(gx, gy, 2, 2);
    }
  } else if (pattern === 'geometric-grid') {
    ctx.strokeStyle = hexToRgba(accent, 0.14);
    ctx.lineWidth = 1.4;
    for (let x = 0; x < TEX_W; x += 70) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, TEX_H);
      ctx.stroke();
    }
    for (let y = 0; y < TEX_H; y += 70) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(TEX_W, y);
      ctx.stroke();
    }
  }

  ctx.restore();
}

function drawRegistrationFrame(
  ctx: CanvasRenderingContext2D,
  accent: string,
  isLightBase: boolean
): void {
  const inset = 36;
  ctx.strokeStyle = hexToRgba(accent, isLightBase ? 0.42 : 0.52);
  ctx.lineWidth = 2.4;
  drawRoundedRect(ctx, inset, inset, TEX_W - inset * 2, TEX_H - inset * 2, 34);
  ctx.stroke();

  const tick = 22;
  ctx.strokeStyle = hexToRgba(accent, isLightBase ? 0.72 : 0.9);
  ctx.lineWidth = 4;
  const corners = [
    [inset + 18, inset + 18, 1, 1],
    [TEX_W - inset - 18, inset + 18, -1, 1],
    [inset + 18, TEX_H - inset - 18, 1, -1],
    [TEX_W - inset - 18, TEX_H - inset - 18, -1, -1],
  ];
  for (const [cx, cy, dx, dy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx + dx * tick, cy);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx, cy + dy * tick);
    ctx.stroke();
  }
}

function getInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'HC';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

function fitText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  font: string
): string {
  ctx.font = font;
  if (ctx.measureText(text).width <= maxWidth) return text;
  let trimmed = text;
  while (trimmed.length > 1 && ctx.measureText(`${trimmed}...`).width > maxWidth) {
    trimmed = trimmed.slice(0, -1);
  }
  return `${trimmed}...`;
}

function drawLogoBox(
  ctx: CanvasRenderingContext2D,
  logoImg: HTMLImageElement | null,
  config: HoloCardConfig,
  x: number,
  y: number,
  size: number,
  accent: string,
  textPrimary: string,
  textSecondary: string,
  isDarkBase: boolean
): void {
  if (logoImg) {
    ctx.save();
    if (config.profile.logoFit === 'badge') {
      ctx.fillStyle = isDarkBase ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.98)';
      drawRoundedRect(ctx, x, y, size, size, Math.round(size * 0.16));
      ctx.fill();
      ctx.strokeStyle = hexToRgba(accent, 0.55);
      ctx.lineWidth = 3;
      ctx.stroke();

      const pad = Math.round(size * 0.13);
      const inner = size - pad * 2;
      const scale = Math.min(inner / logoImg.width, inner / logoImg.height);
      const dw = logoImg.width * scale;
      const dh = logoImg.height * scale;
      ctx.drawImage(logoImg, x + (size - dw) / 2, y + (size - dh) / 2, dw, dh);
    } else if (config.profile.logoFit === 'cover') {
      drawRoundedRect(ctx, x, y, size, size, Math.round(size * 0.16));
      ctx.clip();
      const scale = Math.max(size / logoImg.width, size / logoImg.height);
      const dw = logoImg.width * scale;
      const dh = logoImg.height * scale;
      ctx.drawImage(logoImg, x + (size - dw) / 2, y + (size - dh) / 2, dw, dh);
    } else {
      const scale = Math.min(size / logoImg.width, size / logoImg.height);
      const dw = logoImg.width * scale;
      const dh = logoImg.height * scale;
      ctx.drawImage(logoImg, x + (size - dw) / 2, y + (size - dh) / 2, dw, dh);
    }
    ctx.restore();
    return;
  }

  if (config.profile.isDraftPlaceholder) {
    ctx.save();
    drawRoundedRect(ctx, x, y, size, size, Math.round(size * 0.16));
    ctx.setLineDash([12, 10]);
    ctx.strokeStyle = hexToRgba(accent, 0.68);
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = hexToRgba(accent, 0.08);
    ctx.fill();
    ctx.fillStyle = textSecondary;
    ctx.font = `600 ${Math.round(size * 0.16)}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('LOGO', x + size / 2, y + size / 2);
    ctx.restore();
    return;
  }

  ctx.save();
  drawRoundedRect(ctx, x, y, size, size, Math.round(size * 0.17));
  ctx.fillStyle = hexToRgba(accent, isDarkBase ? 0.16 : 0.12);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = isDarkBase ? accent : textPrimary;
  ctx.font = `700 ${Math.round(size * 0.42)}px ${getFontFamily(config.design.fontStyle, true)}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(getInitials(config.profile.businessName), x + size / 2, y + size / 2 + 2);
  ctx.restore();
}

export async function renderFrontCanvas(config: HoloCardConfig): Promise<HTMLCanvasElement> {
  const canvas = document.createElement('canvas');
  canvas.width = TEX_W;
  canvas.height = TEX_H;
  const ctx = canvas.getContext('2d')!;

  const { design, profile } = config;
  const basePrimary = fillCardBackground(ctx, design, false);
  const isLightBase = hexLuminance(basePrimary) >= 0.36;
  const isDarkBase = !isLightBase;
  const accent = design.accentColor;

  const textPrimary = design.autoTextColor
    ? getBestContrastText(basePrimary)
    : design.textColor || getBestContrastText(basePrimary);
  const textSecondary = hexToRgba(textPrimary, 0.74);

  drawSurfacePattern(ctx, design.patternStyle, accent, design.patternOpacity ?? 0.75);

  if (design.layoutId === 'split-band') {
    ctx.fillStyle = hexToRgba(accent, isDarkBase ? 0.2 : 0.14);
    ctx.fillRect(0, 0, 128, TEX_H);
    ctx.fillStyle = accent;
    ctx.fillRect(124, 0, 5, TEX_H);
  }

  drawRegistrationFrame(ctx, accent, isLightBase);

  const logoImg = profile.logoDataUrl ? await loadImage(profile.logoDataUrl) : null;
  const logoScale = Math.max(0.6, Math.min(1.4, profile.logoScale ?? 1));
  const headingFont = getFontFamily(design.fontStyle, true);
  const bodyFont = getFontFamily(design.fontStyle, false);
  const displayName = profile.businessName.trim() || 'Your Business';

  if (design.layoutId === 'centered') {
    const logoSize = Math.round(168 * logoScale);
    drawLogoBox(
      ctx,
      logoImg,
      config,
      (TEX_W - logoSize) / 2,
      118,
      logoSize,
      accent,
      textPrimary,
      textSecondary,
      isDarkBase
    );

    const nameSize = displayName.length > 22 ? 60 : displayName.length > 14 ? 72 : 84;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = textPrimary;
    ctx.font = `700 ${nameSize}px ${headingFont}`;
    ctx.fillText(
      fitText(ctx, displayName, TEX_W - 220, `700 ${nameSize}px ${headingFont}`),
      TEX_W / 2,
      118 + logoSize + 96
    );

    if (profile.tagline.trim()) {
      ctx.fillStyle = textSecondary;
      ctx.font = `500 30px ${bodyFont}`;
      ctx.fillText(
        fitText(ctx, profile.tagline.trim(), TEX_W - 240, `500 30px ${bodyFont}`),
        TEX_W / 2,
        118 + logoSize + 150
      );
    }

    ctx.fillStyle = accent;
    drawRoundedRect(ctx, TEX_W / 2 - 58, TEX_H - 178, 116, 4, 2);
    ctx.fill();

    const line = [profile.contactName.trim(), profile.roleTitle.trim()].filter(Boolean).join(' / ');
    ctx.fillStyle = textPrimary;
    ctx.font = `500 26px ${bodyFont}`;
    ctx.fillText(
      fitText(
        ctx,
        line || profile.website.trim().replace(/^https?:\/\//, '') || `card.sandboxstudio.co.in/${profile.slug || 'card'}`,
        TEX_W - 260,
        `500 26px ${bodyFont}`
      ),
      TEX_W / 2,
      TEX_H - 120
    );
    return canvas;
  }

  if (design.layoutId === 'minimal-corner') {
    const logoSize = Math.round(138 * logoScale);
    drawLogoBox(
      ctx,
      logoImg,
      config,
      96,
      96,
      logoSize,
      accent,
      textPrimary,
      textSecondary,
      isDarkBase
    );

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = accent;
    ctx.font = `600 22px "JetBrains Mono", monospace`;
    ctx.fillText(
      (profile.slug || 'holocard').toUpperCase(),
      TEX_W - 96 - ctx.measureText((profile.slug || 'holocard').toUpperCase()).width,
      138
    );

    const nameSize = displayName.length > 22 ? 66 : displayName.length > 14 ? 78 : 92;
    ctx.fillStyle = textPrimary;
    ctx.font = `700 ${nameSize}px ${headingFont}`;
    ctx.fillText(
      fitText(ctx, displayName, TEX_W - 220, `700 ${nameSize}px ${headingFont}`),
      96,
      TEX_H - 196
    );

    if (profile.tagline.trim()) {
      ctx.fillStyle = textSecondary;
      ctx.font = `500 32px ${bodyFont}`;
      ctx.fillText(
        fitText(ctx, profile.tagline.trim(), TEX_W - 240, `500 32px ${bodyFont}`),
        96,
        TEX_H - 134
      );
    }

    ctx.fillStyle = accent;
    drawRoundedRect(ctx, 96, TEX_H - 102, 140, 6, 3);
    ctx.fill();
    return canvas;
  }

  // Classic-left and Split-band layouts
  const contentX = design.layoutId === 'split-band' ? 184 : 96;
  const logoSize = Math.round(192 * logoScale);
  const logoX = TEX_W - 96 - logoSize;
  const logoY = 104;

  ctx.fillStyle = accent;
  drawRoundedRect(ctx, contentX, 108, 72, 7, 4);
  ctx.fill();

  drawLogoBox(
    ctx,
    logoImg,
    config,
    logoX,
    logoY,
    logoSize,
    accent,
    textPrimary,
    textSecondary,
    isDarkBase
  );

  const nameMaxWidth = TEX_W - contentX - logoSize - 140;
  let nameSize = displayName.length > 20 ? 64 : displayName.length > 14 ? 76 : 90;
  ctx.font = `700 ${nameSize}px ${headingFont}`;
  while (nameSize > 46 && ctx.measureText(displayName).width > nameMaxWidth) {
    nameSize -= 4;
    ctx.font = `700 ${nameSize}px ${headingFont}`;
  }

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = textPrimary;
  ctx.fillText(fitText(ctx, displayName, nameMaxWidth, `700 ${nameSize}px ${headingFont}`), contentX, 388);

  if (profile.tagline.trim()) {
    ctx.fillStyle = textSecondary;
    ctx.font = `500 31px ${bodyFont}`;
    ctx.fillText(
      fitText(ctx, profile.tagline.trim(), TEX_W - contentX - 120, `500 31px ${bodyFont}`),
      contentX,
      446
    );
  }

  const ruleY = 588;
  ctx.strokeStyle = hexToRgba(accent, 0.36);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(contentX, ruleY);
  ctx.lineTo(TEX_W - 96, ruleY);
  ctx.stroke();

  const personLine = [profile.contactName.trim(), profile.roleTitle.trim()]
    .filter(Boolean)
    .join(' / ');

  if (personLine) {
    ctx.fillStyle = textPrimary;
    ctx.font = `600 29px ${bodyFont}`;
    ctx.fillText(fitText(ctx, personLine, 760, `600 29px ${bodyFont}`), contentX, 648);
  } else if (profile.phone.trim()) {
    ctx.fillStyle = textPrimary;
    ctx.font = `600 29px "JetBrains Mono", monospace`;
    ctx.fillText(fitText(ctx, profile.phone.trim(), 740, `600 29px "JetBrains Mono", monospace`), contentX, 648);
  } else {
    ctx.fillStyle = textSecondary;
    ctx.font = `500 26px ${bodyFont}`;
    ctx.fillText('Interactive 3D business identity', contentX, 648);
  }

  const secondaryLine =
    profile.website.trim().replace(/^https?:\/\//, '') ||
    profile.email.trim() ||
    profile.phone.trim() ||
    `sandboxstudio.co.in/${profile.slug || 'card'}`;

  ctx.fillStyle = accent;
  ctx.font = `500 24px "JetBrains Mono", monospace`;
  ctx.fillText(
    fitText(ctx, secondaryLine, 840, `500 24px "JetBrains Mono", monospace`),
    contentX,
    694
  );

  // Subtle geometric chip mark representing interactive card identity
  const markX = TEX_W - 210;
  const markY = 626;
  ctx.strokeStyle = hexToRgba(accent, 0.72);
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, markX, markY, 112, 70, 14);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(markX + 35, markY);
  ctx.lineTo(markX + 35, markY + 70);
  ctx.moveTo(markX + 77, markY);
  ctx.lineTo(markX + 77, markY + 70);
  ctx.moveTo(markX, markY + 35);
  ctx.lineTo(markX + 112, markY + 35);
  ctx.stroke();

  return canvas;
}

export async function renderBackCanvas(
  config: HoloCardConfig,
  qrTargetUrl: string
): Promise<HTMLCanvasElement> {
  const canvas = document.createElement('canvas');
  canvas.width = TEX_W;
  canvas.height = TEX_H;
  const ctx = canvas.getContext('2d')!;

  const { design, profile } = config;
  const basePrimary = fillCardBackground(ctx, design, true);
  const isLightBase = hexLuminance(basePrimary) >= 0.36;
  const accent = design.accentColor;

  const textPrimary = design.autoTextColor
    ? getBestContrastText(basePrimary)
    : design.textColor || getBestContrastText(basePrimary);
  const textSecondary = hexToRgba(textPrimary, 0.74);

  drawSurfacePattern(ctx, design.patternStyle, accent, (design.patternOpacity ?? 0.75) * 0.85);
  drawRegistrationFrame(ctx, accent, isLightBase);

  const headingFont = getFontFamily(design.fontStyle, true);
  const bodyFont = getFontFamily(design.fontStyle, false);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = accent;
  ctx.font = `600 22px "JetBrains Mono", monospace`;
  ctx.fillText('DIRECT CONTACT', 96, 138);

  ctx.fillStyle = textPrimary;
  ctx.font = `700 52px ${headingFont}`;
  ctx.fillText(
    fitText(ctx, profile.businessName.trim() || 'Your Business', 760, `700 52px ${headingFont}`),
    96,
    210
  );

  const rows: { label: string; value: string }[] = [];
  if (profile.phone.trim()) rows.push({ label: 'PHONE', value: profile.phone.trim() });
  if (profile.email.trim()) rows.push({ label: 'EMAIL', value: profile.email.trim() });
  if (profile.website.trim()) {
    rows.push({ label: 'WEB', value: profile.website.trim().replace(/^https?:\/\//, '') });
  }
  if (profile.upiId?.trim()) rows.push({ label: 'UPI', value: profile.upiId.trim() });
  if (profile.address.trim()) rows.push({ label: 'LOCATION', value: profile.address.trim() });

  let rowY = 304;
  if (rows.length === 0) {
    ctx.fillStyle = textSecondary;
    ctx.font = `500 28px ${bodyFont}`;
    ctx.fillText('Add phone, email, website, or UPI', 96, rowY);
    ctx.fillText('in the Profile tab to populate this side.', 96, rowY + 44);
  } else {
    const step = rows.length >= 5 ? 74 : 92;
    for (const row of rows.slice(0, 5)) {
      ctx.fillStyle = accent;
      ctx.font = `600 18px "JetBrains Mono", monospace`;
      ctx.fillText(row.label, 96, rowY);

      ctx.fillStyle = textPrimary;
      ctx.font = `500 26px ${bodyFont}`;
      ctx.fillText(fitText(ctx, row.value, 740, `500 26px ${bodyFont}`), 96, rowY + 34);
      rowY += step;
    }
  }

  if (design.showQrOnBack) {
    const qrBoxSize = 356;
    const qrX = TEX_W - 96 - qrBoxSize;
    const qrY = 186;

    ctx.fillStyle = '#FFFFFF';
    drawRoundedRect(ctx, qrX, qrY, qrBoxSize, qrBoxSize, 26);
    ctx.fill();
    ctx.strokeStyle = hexToRgba(accent, 0.72);
    ctx.lineWidth = 4;
    ctx.stroke();

    const qrCanvas = document.createElement('canvas');
    const urlToEncode =
      qrTargetUrl && qrTargetUrl.length < 1800
        ? qrTargetUrl
        : `https://card.sandboxstudio.co.in/${profile.slug || 'card'}`;

    try {
      await QRCode.toCanvas(qrCanvas, urlToEncode, {
        width: 296,
        margin: 1,
        color: { dark: '#14171C', light: '#FFFFFF' },
        errorCorrectionLevel: 'M',
      });
      ctx.drawImage(qrCanvas, qrX + 30, qrY + 30, 296, 296);
    } catch {
      ctx.fillStyle = '#14171C';
      ctx.font = '600 22px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('QR READY', qrX + qrBoxSize / 2, qrY + qrBoxSize / 2);
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = textSecondary;
    ctx.font = `500 21px "JetBrains Mono", monospace`;
    ctx.fillText('SCAN FOR 3D CARD', qrX + qrBoxSize / 2, qrY + qrBoxSize + 42);
  }

  ctx.textAlign = 'left';
  ctx.fillStyle = textSecondary;
  ctx.font = `500 22px "JetBrains Mono", monospace`;
  ctx.fillText(`card.sandboxstudio.co.in/${profile.slug || 'your-business'}`, 96, 706);

  return canvas;
}

export function createRoughnessMap(pattern: PatternStyleId): HTMLCanvasElement {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = pattern === 'brushed' ? '#606060' : pattern === 'prism' ? '#404040' : '#808080';
  ctx.fillRect(0, 0, size, size);

  if (pattern === 'brushed') {
    for (let y = 0; y < size; y += 2) {
      const shade = 70 + ((y * 37) % 60);
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.fillRect(0, y, size, 1);
    }
  } else if (pattern === 'grain') {
    for (let i = 0; i < 2000; i += 1) {
      const x = (i * 1973) % size;
      const y = (i * 9277) % size;
      const shade = 145 + (i % 45);
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.fillRect(x, y, 2, 2);
    }
  } else if (pattern === 'diagonal-foil') {
    ctx.strokeStyle = '#4A4A4A';
    ctx.lineWidth = 2;
    for (let i = -size; i < size * 2; i += 18) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i - size * 0.65, size);
      ctx.stroke();
    }
  } else if (pattern === 'geometric-grid') {
    ctx.strokeStyle = '#555555';
    ctx.lineWidth = 2;
    for (let k = 0; k < size; k += 24) {
      ctx.beginPath();
      ctx.moveTo(k, 0);
      ctx.lineTo(k, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, k);
      ctx.lineTo(size, k);
      ctx.stroke();
    }
  }

  return canvas;
}

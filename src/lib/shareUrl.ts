import type { HoloCardConfig } from '../types/holocard';
import { normalizeHoloCardConfig } from './cardTemplates';

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(b64: string): Uint8Array {
  const padded = b64.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function compressBytes(input: Uint8Array): Promise<Uint8Array | null> {
  if (typeof CompressionStream === 'undefined') return null;
  try {
    const cs = new CompressionStream('deflate-raw');
    const writer = cs.writable.getWriter();
    await writer.write(input.slice());
    await writer.close();
    const out = await new Response(cs.readable).arrayBuffer();
    return new Uint8Array(out);
  } catch {
    return null;
  }
}

async function decompressBytes(input: Uint8Array): Promise<Uint8Array | null> {
  if (typeof DecompressionStream === 'undefined') return null;
  try {
    const ds = new DecompressionStream('deflate-raw');
    const writer = ds.writable.getWriter();
    await writer.write(input.slice());
    await writer.close();
    const out = await new Response(ds.readable).arrayBuffer();
    return new Uint8Array(out);
  } catch {
    return null;
  }
}

const LOCAL_LOGO_KEY_PREFIX = 'holocard_logo_';

export async function compactLogoForUrl(
  dataUrl: string | null,
  maxEdge = 96
): Promise<string | null> {
  if (!dataUrl) return null;
  if (dataUrl.length <= 12_000) return dataUrl;

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const ratio = Math.min(maxEdge / img.width, maxEdge / img.height, 1);
      const w = Math.max(1, Math.round(img.width * ratio));
      const h = Math.max(1, Math.round(img.height * ratio));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(null);
        return;
      }
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      const webp = canvas.toDataURL('image/webp', 0.68);
      resolve(webp.length <= 18_000 ? webp : null);
    };
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });
}

export interface EncodedCardLink {
  url: string;
  slugPath: string;
  logoEmbeddedInUrl: boolean;
  compressed: boolean;
}

export async function buildShareableCardUrl(
  config: HoloCardConfig
): Promise<EncodedCardLink> {
  const safeSlug =
    config.profile.slug
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'card';

  const compactLogo = await compactLogoForUrl(config.profile.logoDataUrl);
  const payload: HoloCardConfig = {
    ...config,
    profile: {
      ...config.profile,
      slug: safeSlug,
      logoDataUrl: compactLogo,
    },
  };

  try {
    if (config.profile.logoDataUrl) {
      localStorage.setItem(`${LOCAL_LOGO_KEY_PREFIX}${safeSlug}`, config.profile.logoDataUrl);
    } else {
      localStorage.removeItem(`${LOCAL_LOGO_KEY_PREFIX}${safeSlug}`);
    }
  } catch {
    // Ignore storage quota errors
  }

  const jsonBytes = new TextEncoder().encode(JSON.stringify(payload));
  const deflated = await compressBytes(jsonBytes);
  const base = `${window.location.origin}${window.location.pathname}`;

  const useCompressed = Boolean(deflated && deflated.length < jsonBytes.length);
  const query = useCompressed
    ? `?z=${toBase64Url(deflated!)}`
    : `?d=${toBase64Url(jsonBytes)}`;

  return {
    url: `${base}#/card/${safeSlug}${query}`,
    slugPath: `card.sandboxstudio.co.in/${safeSlug}`,
    logoEmbeddedInUrl: Boolean(compactLogo) || !config.profile.logoDataUrl,
    compressed: useCompressed,
  };
}

export async function parseCardFromHashAsync(): Promise<HoloCardConfig | null> {
  const hash = window.location.hash;
  if (!hash.startsWith('#/card/')) return null;

  const zIndex = hash.indexOf('?z=');
  const dIndex = hash.indexOf('?d=');
  const hasZ = zIndex !== -1;
  const queryIndex = hasZ ? zIndex : dIndex;
  if (queryIndex === -1) return null;

  const slugPart = hash.slice('#/card/'.length, queryIndex);
  const dataPart = hash.slice(queryIndex + 3);

  try {
    const rawBytes = fromBase64Url(dataPart);
    let jsonBytes: Uint8Array | null = rawBytes;
    if (hasZ) {
      jsonBytes = await decompressBytes(rawBytes);
      if (!jsonBytes) return null;
    }

    const parsed = JSON.parse(new TextDecoder().decode(jsonBytes)) as Partial<HoloCardConfig>;
    const normalized = normalizeHoloCardConfig(parsed);

    if (!normalized.profile.logoDataUrl) {
      try {
        const cached = localStorage.getItem(`${LOCAL_LOGO_KEY_PREFIX}${slugPart}`);
        if (cached) normalized.profile.logoDataUrl = cached;
      } catch {
        // Ignore storage errors
      }
    }

    return normalized;
  } catch {
    return null;
  }
}

export function slugifyBusinessName(name: string): string {
  return (
    name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'your-business'
  );
}

export function buildWhatsAppShareUrl(messageText: string, recipientPhone?: string): string {
  const cleanPhone = (recipientPhone || '').replace(/[^\d]/g, '');
  const encoded = encodeURIComponent(messageText);
  return cleanPhone
    ? `https://wa.me/${cleanPhone}?text=${encoded}`
    : `https://wa.me/?text=${encoded}`;
}

export function buildEmbedSnippet(url: string, businessName: string): string {
  const safeTitle = (businessName || 'HoloCard').replace(/"/g, '&quot;');
  return `<iframe src="${url}" title="${safeTitle} 3D Card" width="420" height="540" style="border:0;border-radius:14px;overflow:hidden;" loading="lazy" allow="clipboard-write"></iframe>`;
}

import type { StickerValidation } from '../types/holocard';

/**
 * Pure TypeScript RIFF/WebP animated container muxer and validator.
 * Wraps individual browser-encoded WebP frames (VP8 / VP8L + optional ALPH)
 * into a single spec-compliant looping animated WebP with transparency.
 */

export interface MuxFrame {
  webpBytes: Uint8Array;
  durationMs: number;
}

const encoder = new TextEncoder();

function fourCC(tag: string): Uint8Array {
  return encoder.encode(tag);
}

function readFourCC(bytes: Uint8Array, offset: number): string {
  return String.fromCharCode(
    bytes[offset],
    bytes[offset + 1],
    bytes[offset + 2],
    bytes[offset + 3]
  );
}

function writeUInt32LE(arr: Uint8Array, offset: number, val: number): void {
  arr[offset] = val & 0xff;
  arr[offset + 1] = (val >>> 8) & 0xff;
  arr[offset + 2] = (val >>> 16) & 0xff;
  arr[offset + 3] = (val >>> 24) & 0xff;
}

function readUInt32LE(arr: Uint8Array, offset: number): number {
  return (
    (arr[offset] |
      (arr[offset + 1] << 8) |
      (arr[offset + 2] << 16) |
      (arr[offset + 3] << 24)) >>>
    0
  );
}

function writeUInt24LE(arr: Uint8Array, offset: number, val: number): void {
  arr[offset] = val & 0xff;
  arr[offset + 1] = (val >>> 8) & 0xff;
  arr[offset + 2] = (val >>> 16) & 0xff;
}

function readUInt24LE(arr: Uint8Array, offset: number): number {
  return arr[offset] | (arr[offset + 1] << 8) | (arr[offset + 2] << 16);
}

function writeUInt16LE(arr: Uint8Array, offset: number, val: number): void {
  arr[offset] = val & 0xff;
  arr[offset + 1] = (val >>> 8) & 0xff;
}

function readUInt16LE(arr: Uint8Array, offset: number): number {
  return arr[offset] | (arr[offset + 1] << 8);
}

interface FrameChunks {
  payload: Uint8Array;
  hasAlpha: boolean;
}

function extractFrameChunks(webpBytes: Uint8Array): FrameChunks {
  if (
    webpBytes.length < 12 ||
    readFourCC(webpBytes, 0) !== 'RIFF' ||
    readFourCC(webpBytes, 8) !== 'WEBP'
  ) {
    throw new Error('Browser did not return a valid WebP frame.');
  }

  const kept: Uint8Array[] = [];
  let hasAlpha = false;
  let offset = 12;

  while (offset + 8 <= webpBytes.length) {
    const tag = readFourCC(webpBytes, offset);
    const size = readUInt32LE(webpBytes, offset + 4);
    const paddedSize = size + (size & 1);
    const chunkEnd = offset + 8 + paddedSize;

    if (offset + 8 + size > webpBytes.length) {
      break;
    }

    if (tag === 'ALPH') {
      hasAlpha = true;
      kept.push(webpBytes.slice(offset, Math.min(chunkEnd, webpBytes.length)));
    } else if (tag === 'VP8 ') {
      kept.push(webpBytes.slice(offset, Math.min(chunkEnd, webpBytes.length)));
    } else if (tag === 'VP8L') {
      // VP8L bit 4 of byte 4 inside bitstream header indicates alpha presence
      const dataStart = offset + 8;
      if (dataStart + 4 < webpBytes.length && webpBytes[dataStart] === 0x2f) {
        const b4 = webpBytes[dataStart + 4];
        if ((b4 & 0x10) !== 0) {
          hasAlpha = true;
        }
      }
      kept.push(webpBytes.slice(offset, Math.min(chunkEnd, webpBytes.length)));
    } else if (tag === 'VP8X' && size >= 1) {
      if ((webpBytes[offset + 8] & 0x10) !== 0) {
        hasAlpha = true;
      }
    }

    offset = chunkEnd;
  }

  if (kept.length === 0) {
    throw new Error('Encoded WebP frame contained no VP8 or VP8L bitstream.');
  }

  // Ensure every inner chunk is padded to an even byte length
  const normalized = kept.map((chunk) => {
    if ((chunk.length & 1) === 1) {
      const padded = new Uint8Array(chunk.length + 1);
      padded.set(chunk);
      return padded;
    }
    return chunk;
  });

  const totalLen = normalized.reduce((acc, c) => acc + c.length, 0);
  const payload = new Uint8Array(totalLen);
  let pos = 0;
  for (const c of normalized) {
    payload.set(c, pos);
    pos += c.length;
  }

  return { payload, hasAlpha };
}

function buildChunk(tag: string, body: Uint8Array): Uint8Array {
  const paddedBodyLen = body.length + (body.length & 1);
  const out = new Uint8Array(8 + paddedBodyLen);
  out.set(fourCC(tag), 0);
  writeUInt32LE(out, 4, body.length);
  out.set(body, 8);
  return out;
}

export function muxAnimatedWebP(
  frames: MuxFrame[],
  width: number,
  height: number,
  loopCount = 0
): Uint8Array {
  if (frames.length === 0) {
    throw new Error('Cannot build animated WebP with zero frames.');
  }

  const parsedFrames = frames.map((f) => ({
    ...extractFrameChunks(f.webpBytes),
    durationMs: Math.max(20, Math.round(f.durationMs)),
  }));

  const anyAlpha = parsedFrames.some((f) => f.hasAlpha);

  // VP8X chunk (10 bytes): bit 1 = Animation (0x02), bit 4 = Alpha (0x10)
  const vp8xBody = new Uint8Array(10);
  vp8xBody[0] = 0x02 | (anyAlpha ? 0x10 : 0x00);
  writeUInt24LE(vp8xBody, 4, width - 1);
  writeUInt24LE(vp8xBody, 7, height - 1);
  const vp8xChunk = buildChunk('VP8X', vp8xBody);

  // ANIM chunk (6 bytes): transparent BGRA background + loop count (0 = infinite)
  const animBody = new Uint8Array(6);
  // Bytes 0..3 = 0x00000000 transparent
  writeUInt16LE(animBody, 4, loopCount);
  const animChunk = buildChunk('ANIM', animBody);

  // ANMF chunks
  const anmfChunks = parsedFrames.map((f) => {
    const body = new Uint8Array(16 + f.payload.length);
    writeUInt24LE(body, 0, 0); // Frame X / 2
    writeUInt24LE(body, 3, 0); // Frame Y / 2
    writeUInt24LE(body, 6, width - 1);
    writeUInt24LE(body, 9, height - 1);
    writeUInt24LE(body, 12, f.durationMs);
    // Bit 0: disposal = 1 (clear to transparent background), Bit 1: blend = 1 (do not blend)
    body[15] = 0x03;
    body.set(f.payload, 16);
    return buildChunk('ANMF', body);
  });

  const payloadLen =
    4 + // "WEBP"
    vp8xChunk.length +
    animChunk.length +
    anmfChunks.reduce((acc, c) => acc + c.length, 0);

  const result = new Uint8Array(8 + payloadLen);
  result.set(fourCC('RIFF'), 0);
  writeUInt32LE(result, 4, payloadLen);
  result.set(fourCC('WEBP'), 8);

  let offset = 12;
  result.set(vp8xChunk, offset);
  offset += vp8xChunk.length;
  result.set(animChunk, offset);
  offset += animChunk.length;
  for (const anmf of anmfChunks) {
    result.set(anmf, offset);
    offset += anmf.length;
  }

  return result;
}

export function inspectAnimatedWebP(
  bytes: Uint8Array,
  maxBytes = 500_000
): StickerValidation {
  const isValidWebp =
    bytes.length >= 12 &&
    readFourCC(bytes, 0) === 'RIFF' &&
    readFourCC(bytes, 8) === 'WEBP';

  let hasAnimationFlag = false;
  let hasAlphaFlag = false;
  let width = 0;
  let height = 0;
  let loopCount = 0;
  let frameCount = 0;
  let durationMs = 0;

  if (isValidWebp) {
    let offset = 12;
    while (offset + 8 <= bytes.length) {
      const tag = readFourCC(bytes, offset);
      const size = readUInt32LE(bytes, offset + 4);
      const paddedSize = size + (size & 1);
      if (offset + 8 + size > bytes.length) break;

      if (tag === 'VP8X' && size >= 10) {
        const flags = bytes[offset + 8];
        hasAnimationFlag = (flags & 0x02) !== 0;
        hasAlphaFlag = (flags & 0x10) !== 0;
        width = readUInt24LE(bytes, offset + 12) + 1;
        height = readUInt24LE(bytes, offset + 15) + 1;
      } else if (tag === 'ANIM' && size >= 6) {
        loopCount = readUInt16LE(bytes, offset + 12);
      } else if (tag === 'ANMF' && size >= 16) {
        frameCount += 1;
        durationMs += readUInt24LE(bytes, offset + 20);
      }

      offset += 8 + paddedSize;
    }
  }

  return {
    isValidWebp,
    hasAnimationFlag,
    hasAlphaFlag,
    width,
    height,
    frameCount,
    loopCount,
    durationMs,
    byteLength: bytes.length,
    underSizeLimit: bytes.length > 0 && bytes.length <= maxBytes,
  };
}

export function formatBytesKB(bytes: number): string {
  return `${(bytes / 1000).toFixed(1)} KB`;
}

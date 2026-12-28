import React, { useState } from 'react';
import QRCode from 'qrcode';
import type {
  HoloCardConfig,
  RenderProgress,
  StickerOutlineId,
  StickerResult,
  StickerSettings,
} from '../types/holocard';
import { formatBytesKB } from '../lib/webpMuxer';
import { buildEmbedSnippet, buildWhatsAppShareUrl } from '../lib/shareUrl';

interface ExportPanelProps {
  config: HoloCardConfig;
  settings: StickerSettings;
  onSettingsChange: (next: StickerSettings) => void;
  sticker: StickerResult | null;
  progress: RenderProgress | null;
  renderError: string | null;
  isRendering: boolean;
  onGenerateAnimated: () => void;
  onGenerateStatic: (angle: 'front' | 'angled' | 'back') => void;
  onGenerateHeroPng: () => void;
  onGenerateWebm: () => void;
  onGenerateTrayPack: () => void;
  onDownloadFace: (side: 'front' | 'back') => void;
  shareUrl: string;
  logoEmbeddedInUrl: boolean;
  compressedUrl: boolean;
  onOpenViewer: () => void;
}

const BADGE_PRESETS = ['SCAN ME', 'TAP FOR 3D', 'CONTACT', 'OPEN CARD'];

export const ExportPanel: React.FC<ExportPanelProps> = ({
  config,
  settings,
  onSettingsChange,
  sticker,
  progress,
  renderError,
  isRendering,
  onGenerateAnimated,
  onGenerateStatic,
  onGenerateHeroPng,
  onGenerateWebm,
  onGenerateTrayPack,
  onDownloadFace,
  shareUrl,
  logoEmbeddedInUrl,
  compressedUrl,
  onOpenViewer,
}) => {
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);
  const [shareNote, setShareNote] = useState<string | null>(null);
  const [chatTheme, setChatTheme] = useState<'dark' | 'light'>('dark');

  const percent = progress
    ? Math.max(8, Math.round((progress.currentFrame / Math.max(progress.totalFrames, 1)) * 100))
    : 0;

  const businessLabel = config.profile.businessName.trim() || 'Business';
  const waMessage = `${businessLabel} interactive 3D card:\n${shareUrl}`;
  const waHref = buildWhatsAppShareUrl(waMessage, config.profile.whatsapp);

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopyFeedback(`${label} copied.`);
    } catch {
      setCopyFeedback('Clipboard unavailable. Select and copy manually.');
    }
    setTimeout(() => setCopyFeedback(null), 2600);
  };

  const downloadSticker = () => {
    if (!sticker) return;
    const a = document.createElement('a');
    a.href = sticker.url;
    a.download = sticker.fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const shareStickerFile = async () => {
    if (!sticker) return;
    setShareNote(null);
    const file = new File([sticker.blob], sticker.fileName, { type: sticker.mimeType });
    if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({
          files: [file],
          title: `${businessLabel} HoloCard`,
          text: waMessage,
        });
        return;
      } catch {
        return;
      }
    }
    setShareNote(
      'Direct file sharing is unavailable in this desktop browser. Download the sticker file and attach it in WhatsApp, or use Send on WhatsApp to share the interactive 3D link.'
    );
  };

  const downloadQrPng = async () => {
    const urlToEncode =
      shareUrl.length < 1800
        ? shareUrl
        : `https://card.sandboxstudio.co.in/${config.profile.slug || 'card'}`;
    try {
      const dataUrl = await QRCode.toDataURL(urlToEncode, {
        width: 720,
        margin: 2,
        color: { dark: '#14171C', light: '#FFFFFF' },
      });
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `${config.profile.slug || 'holocard'}-qr.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch {
      setShareNote('Could not generate QR PNG right now.');
    }
  };

  return (
    <>
      <div className="section-block">
        <h2 className="section-title">Layer A: Sticker creator (WhatsApp & social)</h2>
        <p className="helper-text">
          Customize die-cut borders and optional callout badges so your card sticker stays readable on both light and dark chat wallpapers.
        </p>

        <div className="field">
          <label>Sticker outline</label>
          <div className="fit-segment-4">
            {(
              [
                { id: 'none', label: 'None' },
                { id: 'white-diecut', label: 'Die-cut' },
                { id: 'accent-rim', label: 'Foil rim' },
                { id: 'soft-shadow', label: 'Shadow' },
              ] as { id: StickerOutlineId; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                className="btn btn-sm btn-toggle"
                aria-pressed={settings.outlineStyle === opt.id}
                onClick={() => onSettingsChange({ ...settings, outlineStyle: opt.id })}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={settings.showBadge}
            onChange={(e) =>
              onSettingsChange({ ...settings, showBadge: e.target.checked })
            }
          />
          <span>Add ribbon badge under card sticker</span>
        </label>

        {settings.showBadge && (
          <div className="section-block">
            <div className="field">
              <label htmlFor="badgeText">Ribbon text</label>
              <input
                id="badgeText"
                className="input"
                type="text"
                maxLength={18}
                value={settings.badgeText}
                onChange={(e) =>
                  onSettingsChange({ ...settings, badgeText: e.target.value })
                }
                placeholder="SCAN ME"
              />
              <div className="button-row">
                {BADGE_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    className="btn btn-sm"
                    onClick={() =>
                      onSettingsChange({ ...settings, badgeText: preset })
                    }
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>
            <div className="field-row">
              <div className="field">
                <label htmlFor="badgeBg">Ribbon color</label>
                <div className="color-input-wrap">
                  <input
                    id="badgeBg"
                    type="color"
                    className="color-swatch"
                    value={settings.badgeBgColor}
                    onChange={(e) =>
                      onSettingsChange({ ...settings, badgeBgColor: e.target.value })
                    }
                  />
                  <span className="mono color-hex">{settings.badgeBgColor.toUpperCase()}</span>
                </div>
              </div>
              <div className="field">
                <label htmlFor="badgeInk">Ribbon ink</label>
                <div className="color-input-wrap">
                  <input
                    id="badgeInk"
                    type="color"
                    className="color-swatch"
                    value={settings.badgeTextColor}
                    onChange={(e) =>
                      onSettingsChange({ ...settings, badgeTextColor: e.target.value })
                    }
                  />
                  <span className="mono color-hex">{settings.badgeTextColor.toUpperCase()}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="field-row">
          <div className="field">
            <label htmlFor="frameCount">
              Frames <span className="mono">{settings.frameCount}</span>
            </label>
            <input
              id="frameCount"
              type="range"
              min={10}
              max={28}
              step={2}
              className="range-input"
              value={settings.frameCount}
              onChange={(e) =>
                onSettingsChange({ ...settings, frameCount: Number(e.target.value) })
              }
            />
          </div>
          <div className="field">
            <label htmlFor="durationMs">
              Loop <span className="mono">{(settings.durationMs / 1000).toFixed(1)}s</span>
            </label>
            <input
              id="durationMs"
              type="range"
              min={1600}
              max={4200}
              step={200}
              className="range-input"
              value={settings.durationMs}
              onChange={(e) =>
                onSettingsChange({ ...settings, durationMs: Number(e.target.value) })
              }
            />
          </div>
        </div>

        <div className="field">
          <label htmlFor="qualitySlider">
            Starting WebP quality <span className="mono">{Math.round(settings.quality * 100)}%</span>
          </label>
          <input
            id="qualitySlider"
            type="range"
            min={0.35}
            max={0.9}
            step={0.05}
            className="range-input"
            value={settings.quality}
            onChange={(e) =>
              onSettingsChange({ ...settings, quality: Number(e.target.value) })
            }
          />
        </div>

        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={settings.autoOptimize}
            onChange={(e) =>
              onSettingsChange({ ...settings, autoOptimize: e.target.checked })
            }
          />
          <span>Auto-optimize quality and frames under 500 KB</span>
        </label>

        <button
          type="button"
          className="btn btn-primary btn-full"
          disabled={isRendering}
          onClick={onGenerateAnimated}
        >
          {isRendering
            ? 'Rendering media...'
            : sticker
            ? 'Regenerate animated WebP (under 500 KB)'
            : 'Generate animated WebP (under 500 KB)'}
        </button>

        <div className="field">
          <label>Static WhatsApp stickers (512 x 512, under 100 KB)</label>
          <div className="fit-segment">
            <button
              type="button"
              className="btn btn-sm"
              disabled={isRendering}
              onClick={() => onGenerateStatic('front')}
            >
              Front
            </button>
            <button
              type="button"
              className="btn btn-sm"
              disabled={isRendering}
              onClick={() => onGenerateStatic('angled')}
            >
              3D Angled
            </button>
            <button
              type="button"
              className="btn btn-sm"
              disabled={isRendering}
              onClick={() => onGenerateStatic('back')}
            >
              QR Back
            </button>
          </div>
        </div>

        <div className="field">
          <label>More export formats</label>
          <div className="button-grid-2">
            <button
              type="button"
              className="btn btn-sm"
              disabled={isRendering}
              onClick={onGenerateWebm}
            >
              Loop video (.webm)
            </button>
            <button
              type="button"
              className="btn btn-sm"
              disabled={isRendering}
              onClick={onGenerateHeroPng}
            >
              3D Hero PNG (1080)
            </button>
            <button
              type="button"
              className="btn btn-sm"
              disabled={isRendering}
              onClick={onGenerateTrayPack}
            >
              Pack tray + JSON
            </button>
            <button
              type="button"
              className="btn btn-sm"
              disabled={isRendering}
              onClick={() => onDownloadFace('front')}
            >
              Flat Front PNG
            </button>
            <button
              type="button"
              className="btn btn-sm"
              disabled={isRendering}
              onClick={() => onDownloadFace('back')}
            >
              Flat Back PNG
            </button>
          </div>
        </div>

        {isRendering && progress && (
          <div className="section-block" aria-live="polite">
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${percent}%` }} />
            </div>
            <p className="helper-text mono">{progress.message}</p>
          </div>
        )}

        {renderError && (
          <div className="notice-box error" role="alert">
            {renderError}
          </div>
        )}
      </div>

      {!sticker && !isRendering && (
        <div className="notice-box">
          No sticker rendered yet. Click <strong>Generate animated WebP</strong> or a static angle above to inspect its exact size, alpha transparency, and WhatsApp chat preview.
        </div>
      )}

      {sticker && (
        <div className="section-block">
          <div className={`whatsapp-sim ${chatTheme === 'light' ? 'sim-light' : 'sim-dark'}`}>
            <div className="whatsapp-sim-head">
              <span>{businessLabel} (illustrative preview)</span>
              <button
                type="button"
                className="sim-toggle-btn"
                onClick={() => setChatTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              >
                {chatTheme === 'dark' ? 'Light wallpaper' : 'Dark wallpaper'}
              </button>
            </div>
            <div className="whatsapp-sim-body">
              <img
                src={sticker.url}
                alt={`Generated sticker preview for ${businessLabel}`}
                className="sticker-bubble-img"
              />
              <div className="chat-link-bubble">
                <div>Open the interactive 3D business card:</div>
                <a
                  href={shareUrl}
                  onClick={(e) => {
                    e.preventDefault();
                    onOpenViewer();
                  }}
                >
                  card.sandboxstudio.co.in/{config.profile.slug || 'card'}
                </a>
                <div className="chat-bubble-meta">Sample preview</div>
              </div>
            </div>
          </div>

          <div className="spec-list" aria-label="Sticker specification check">
            <div className="spec-row">
              <span className="spec-label">Format</span>
              <span>{sticker.formatLabel}</span>
            </div>
            <div className="spec-row">
              <span className="spec-label">Dimensions</span>
              <span className={`mono ${sticker.validation.width === 512 && sticker.validation.height === 512 ? 'spec-pass' : 'spec-fail'}`}>
                {sticker.validation.width} x {sticker.validation.height}
              </span>
            </div>
            <div className="spec-row">
              <span className="spec-label">
                File size (limit {sticker.validation.hasAnimationFlag ? '500 KB' : '100 KB'})
              </span>
              <span className={`mono ${sticker.validation.underSizeLimit ? 'spec-pass' : 'spec-fail'}`}>
                {formatBytesKB(sticker.validation.byteLength)}
              </span>
            </div>
            <div className="spec-row">
              <span className="spec-label">WebP container</span>
              <span className={sticker.validation.isValidWebp ? 'spec-pass' : 'spec-fail'}>
                {sticker.validation.isValidWebp
                  ? sticker.validation.hasAnimationFlag
                    ? 'Animated valid'
                    : 'Static valid'
                  : 'Invalid'}
              </span>
            </div>
            <div className="spec-row">
              <span className="spec-label">Alpha transparency</span>
              <span className={sticker.validation.hasAlphaFlag ? 'spec-pass' : 'spec-fail'}>
                {sticker.validation.hasAlphaFlag ? 'RGBA' : 'Missing'}
              </span>
            </div>
            <div className="spec-row">
              <span className="spec-label">Frames / FPS / Quality</span>
              <span className="mono">
                {sticker.frameCountUsed} / {sticker.fps || 'static'} / {Math.round(sticker.qualityUsed * 100)}%
              </span>
            </div>
          </div>

          <div className="button-grid-2">
            <button type="button" className="btn btn-primary" onClick={downloadSticker}>
              Download .webp
            </button>
            <button type="button" className="btn" onClick={shareStickerFile}>
              Share sticker
            </button>
          </div>
        </div>
      )}

      <hr className="rule" />

      <div className="section-block">
        <h2 className="section-title">Layer B: Share interactive 3D card</h2>
        <div className="notice-box mono" style={{ wordBreak: 'break-all', fontSize: '0.78rem' }}>
          card.sandboxstudio.co.in/{config.profile.slug || 'your-business'}
          <div style={{ marginTop: 4, color: 'var(--ink-muted)', fontSize: '0.72rem' }}>
            {compressedUrl ? 'Deflate-compressed share URL ready' : 'Standard encoded share URL ready'}
          </div>
        </div>
        {!logoEmbeddedInUrl && (
          <p className="helper-text">
            Uploaded logo exceeds compact URL size, so it is cached locally on this browser. Use a smaller PNG/SVG or Export .json for full-resolution transfers.
          </p>
        )}

        <div className="button-grid-2">
          <button type="button" className="btn" onClick={onOpenViewer}>
            Open 3D card
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => copyText(shareUrl, 'Interactive card URL')}
          >
            Copy URL
          </button>
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-primary"
          >
            Send on WhatsApp
          </a>
          <button type="button" className="btn" onClick={downloadQrPng}>
            Download QR PNG
          </button>
        </div>

        <button
          type="button"
          className="btn btn-sm btn-full"
          onClick={() => copyText(buildEmbedSnippet(shareUrl, businessLabel), 'Embed iframe snippet')}
        >
          Copy website embed code (&lt;iframe&gt;)
        </button>

        {copyFeedback && (
          <div className="notice-box success" role="status">
            {copyFeedback}
          </div>
        )}
        {shareNote && (
          <div className="notice-box" role="status">
            {shareNote}
          </div>
        )}
      </div>

      <hr className="rule" />

      <details className="api-details">
        <summary>Next step: WhatsApp Cloud API delivery</summary>
        <p className="helper-text" style={{ marginTop: 6 }}>
          Manual sharing is live above. Automated delivery through Meta WhatsApp Cloud API is ready to connect when you add a server & business number:
        </p>
        <ol className="api-steps">
          <li>Upload the generated animated .webp file to the Meta media endpoint.</li>
          <li>Receive the WhatsApp media ID.</li>
          <li>Send the native sticker message referencing that media ID.</li>
          <li>Send a companion message containing the unique card URL.</li>
          <li>Track delivery and read status through webhook events (with recipient opt-in).</li>
        </ol>
      </details>
    </>
  );
};

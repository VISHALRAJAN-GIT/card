import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import type { HoloCardConfig } from '../types/holocard';
import { HoloCardViewport } from './HoloCardViewport';
import { downloadVCard } from '../lib/vcard';
import { buildWhatsAppShareUrl } from '../lib/shareUrl';
import { downloadCardFacePng } from '../lib/stickerPipeline';

interface CardViewerProps {
  config: HoloCardConfig;
  cardUrl: string;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onBackToStudio: () => void;
}

export const CardViewer: React.FC<CardViewerProps> = ({
  config,
  cardUrl,
  theme,
  onToggleTheme,
  onBackToStudio,
}) => {
  const { profile } = config;
  const [playing, setPlaying] = useState(true);
  const [flipSignal, setFlipSignal] = useState(0);
  const [resetSignal, setResetSignal] = useState(0);
  const [qrOpen, setQrOpen] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [upiCopied, setUpiCopied] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setQrOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const target =
      cardUrl.length < 1800
        ? cardUrl
        : `https://card.sandboxstudio.co.in/${profile.slug || 'card'}`;
    QRCode.toDataURL(target, {
      width: 480,
      margin: 2,
      color: { dark: '#14171C', light: '#FFFFFF' },
    })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(null));
  }, [cardUrl, profile.slug]);

  const socialItems = [
    { label: 'Instagram', url: profile.socials.instagram },
    { label: 'LinkedIn', url: profile.socials.linkedin },
    { label: 'X', url: profile.socials.x },
    { label: 'YouTube', url: profile.socials.youtube },
    { label: 'Facebook', url: profile.socials.facebook || '' },
    { label: 'GitHub', url: profile.socials.github || '' },
  ].filter((item) => item.url.trim().length > 0);

  const shareText = `${profile.businessName || 'Business'} 3D identity card:\n${cardUrl}`;
  const waDirect = profile.whatsapp.trim()
    ? buildWhatsAppShareUrl(`Hello ${profile.businessName}`, profile.whatsapp)
    : null;

  const hasContactInfo = Boolean(
    profile.phone.trim() ||
      waDirect ||
      profile.email.trim() ||
      profile.website.trim() ||
      profile.address.trim() ||
      profile.hours?.trim() ||
      profile.upiId?.trim()
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(cardUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(false);
    }
  };

  const handleCopyUpi = async () => {
    if (!profile.upiId?.trim()) return;
    try {
      await navigator.clipboard.writeText(profile.upiId.trim());
      setUpiCopied(true);
      setTimeout(() => setUpiCopied(false), 2400);
    } catch {
      setUpiCopied(false);
    }
  };

  const downloadQr = () => {
    if (!qrDataUrl) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = `${profile.slug || 'holocard'}-qr.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const safeExternalUrl = (url: string) =>
    url.startsWith('http://') || url.startsWith('https://') ? url : `https://${url}`;

  return (
    <div className="viewer-shell">
      <header className="viewer-topbar">
        <button type="button" className="btn btn-sm" onClick={onBackToStudio}>
          Back to studio
        </button>
        <div className="button-row">
          <button type="button" className="btn btn-sm" onClick={() => setQrOpen(true)}>
            QR code
          </button>
          <button type="button" className="btn btn-sm" onClick={onToggleTheme}>
            {theme === 'dark' ? 'Light' : 'Dark'}
          </button>
        </div>
      </header>

      <main className="viewer-layout">
        <div className="section-block">
          <div className="viewer-stage">
            <HoloCardViewport
              config={config}
              qrTargetUrl={cardUrl}
              playing={playing}
              flipSignal={flipSignal}
              resetSignal={resetSignal}
              durationMs={2600}
              ariaLabel={`Interactive 3D business card for ${profile.businessName}. Drag or press arrow keys to rotate.`}
            />
          </div>
          <div className="viewport-toolbar">
            <div className="toolbar-group">
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setFlipSignal((s) => s + 1)}
              >
                Flip card
              </button>
              <button
                type="button"
                className="btn btn-sm btn-toggle"
                aria-pressed={playing}
                onClick={() => setPlaying((p) => !p)}
              >
                {playing ? 'Pause motion' : 'Play motion'}
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setResetSignal((s) => s + 1)}
              >
                Reset view
              </button>
            </div>
            <span className="helper-text">Drag to spin in 3D</span>
          </div>
          <div className="button-grid-2">
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => downloadCardFacePng(config, 'front', cardUrl)}
            >
              Save front PNG
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => downloadCardFacePng(config, 'back', cardUrl)}
            >
              Save back PNG
            </button>
          </div>
        </div>

        <section className="viewer-card-panel" aria-label="Business contact actions">
          <div>
            <h1 className="viewer-business-name">
              {profile.businessName || 'Your Business'}
            </h1>
            {profile.tagline && <p className="viewer-tagline">{profile.tagline}</p>}
            {(profile.contactName || profile.roleTitle) && (
              <p className="helper-text" style={{ marginTop: 8 }}>
                {[profile.contactName, profile.roleTitle].filter(Boolean).join(', ')}
              </p>
            )}
          </div>

          <button
            type="button"
            className="btn btn-primary btn-full"
            onClick={() => downloadVCard(profile, cardUrl)}
          >
            Save contact (.vcf)
          </button>

          {profile.ctaLabel?.trim() && profile.ctaUrl?.trim() && (
            <a
              href={safeExternalUrl(profile.ctaUrl.trim())}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-full"
            >
              {profile.ctaLabel.trim()}
            </a>
          )}

          {hasContactInfo ? (
            <div className="viewer-contact-list">
              {profile.phone.trim() && (
                <a className="viewer-link-row" href={`tel:${profile.phone.replace(/[^\d+]/g, '')}`}>
                  <span className="viewer-link-label">Call</span>
                  <span className="mono">{profile.phone}</span>
                </a>
              )}
              {waDirect && (
                <a
                  className="viewer-link-row"
                  href={waDirect}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span className="viewer-link-label">WhatsApp</span>
                  <span>Start chat</span>
                </a>
              )}
              {profile.email.trim() && (
                <a className="viewer-link-row" href={`mailto:${profile.email}`}>
                  <span className="viewer-link-label">Email</span>
                  <span style={{ wordBreak: 'break-all' }}>{profile.email}</span>
                </a>
              )}
              {profile.website.trim() && (
                <a
                  className="viewer-link-row"
                  href={safeExternalUrl(profile.website.trim())}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span className="viewer-link-label">Website</span>
                  <span style={{ wordBreak: 'break-all' }}>
                    {profile.website.replace(/^https?:\/\//, '')}
                  </span>
                </a>
              )}
              {profile.address.trim() && (
                <a
                  className="viewer-link-row"
                  href={`https://maps.google.com/?q=${encodeURIComponent(profile.address)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span className="viewer-link-label">Location</span>
                  <span>{profile.address}</span>
                </a>
              )}
              {profile.hours?.trim() && (
                <div className="viewer-link-row">
                  <span className="viewer-link-label">Hours</span>
                  <span>{profile.hours}</span>
                </div>
              )}
              {profile.upiId?.trim() && (
                <button
                  type="button"
                  className="viewer-link-row"
                  style={{ width: '100%', cursor: 'pointer', textAlign: 'left' }}
                  onClick={handleCopyUpi}
                >
                  <span className="viewer-link-label">UPI Pay</span>
                  <span className="mono">
                    {upiCopied ? 'Copied!' : profile.upiId.trim()}
                  </span>
                </button>
              )}
            </div>
          ) : (
            <div className="notice-box">
              No direct contact actions added yet. Open the studio editor and enter a phone, email, website, or address.
            </div>
          )}

          {socialItems.length > 0 && (
            <div className="section-block">
              <h2 className="section-title">Social profiles</h2>
              <div className="viewer-social-row">
                {socialItems.map((s) => (
                  <a
                    key={s.label}
                    href={safeExternalUrl(s.url.trim())}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-sm"
                  >
                    {s.label}
                  </a>
                ))}
              </div>
            </div>
          )}

          <hr className="rule" />

          <div className="button-grid-2">
            <a
              href={buildWhatsAppShareUrl(shareText)}
              target="_blank"
              rel="noopener noreferrer"
              className="btn"
            >
              Share via WhatsApp
            </a>
            <button type="button" className="btn" onClick={handleCopy}>
              {copied ? 'Link copied' : 'Copy card link'}
            </button>
          </div>
        </section>
      </main>

      {qrOpen && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Card QR code"
          onClick={() => setQrOpen(false)}
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="section-header">
              <h2 className="section-title">Scan to open 3D card</h2>
              <button type="button" className="btn btn-sm" onClick={() => setQrOpen(false)}>
                Close
              </button>
            </div>
            <div className="qr-frame">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt={`QR code for ${profile.businessName}`}
                  style={{ width: 220, height: 220, display: 'block' }}
                />
              ) : (
                <span className="helper-text">Preparing QR code...</span>
              )}
            </div>
            <button
              type="button"
              className="btn btn-primary btn-full"
              disabled={!qrDataUrl}
              onClick={downloadQr}
            >
              Download QR PNG
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

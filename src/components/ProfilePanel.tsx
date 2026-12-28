import React, { useRef, useState } from 'react';
import type { BusinessProfile, LogoFitMode, SavedCardEntry } from '../types/holocard';
import { slugifyBusinessName } from '../lib/shareUrl';

interface ProfilePanelProps {
  profile: BusinessProfile;
  onChange: (next: BusinessProfile) => void;
  onLoadSample: () => void;
  onResetDraft: () => void;
  savedCards: SavedCardEntry[];
  onSaveCard: () => void;
  onLoadSavedCard: (entry: SavedCardEntry) => void;
  onDeleteSavedCard: (id: string) => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
}

const ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'];
const MAX_LOGO_BYTES = 5 * 1024 * 1024;

export const ProfilePanel: React.FC<ProfilePanelProps> = ({
  profile,
  onChange,
  onLoadSample,
  onResetDraft,
  savedCards,
  onSaveCard,
  onLoadSavedCard,
  onDeleteSavedCard,
  onExportJson,
  onImportJson,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const update = <K extends keyof BusinessProfile>(key: K, value: BusinessProfile[K]) => {
    const next: BusinessProfile = {
      ...profile,
      [key]: value,
      isDraftPlaceholder: key === 'isDraftPlaceholder' ? (value as boolean) : false,
    };
    if (key === 'businessName') {
      next.slug = slugifyBusinessName(String(value));
    }
    onChange(next);
  };

  const updateSocial = (key: keyof BusinessProfile['socials'], value: string) => {
    onChange({
      ...profile,
      isDraftPlaceholder: false,
      socials: {
        ...profile.socials,
        [key]: value,
      },
    });
  };

  const handleFile = (file: File | undefined) => {
    setUploadError(null);
    if (!file) return;
    if (!ACCEPTED_TYPES.includes(file.type)) {
      setUploadError('Please upload a PNG, JPG, WebP, or SVG logo file.');
      return;
    }
    if (file.size > MAX_LOGO_BYTES) {
      setUploadError('Logo file exceeds 5 MB. Please choose a smaller image.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChange({
          ...profile,
          logoDataUrl: reader.result,
          logoFileName: file.name,
          isDraftPlaceholder: false,
        });
      }
    };
    reader.onerror = () => {
      setUploadError('Could not read the selected image file.');
    };
    reader.readAsDataURL(file);
  };

  return (
    <>
      <div className="section-block">
        <div className="section-header">
          <h2 className="section-title">Business logo</h2>
          {profile.logoDataUrl && (
            <button
              type="button"
              className="btn btn-sm btn-danger"
              onClick={() =>
                onChange({ ...profile, logoDataUrl: null, logoFileName: null })
              }
            >
              Remove
            </button>
          )}
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".png,.jpg,.jpeg,.webp,.svg,image/png,image/jpeg,image/webp,image/svg+xml"
          style={{ display: 'none' }}
          onChange={(e) => {
            handleFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />

        <div
          role="button"
          tabIndex={0}
          className={`logo-dropzone ${dragging ? 'dragging' : ''}`}
          aria-label="Upload business logo (PNG, JPG, WebP, or SVG, up to 5 MB)"
          onClick={() => fileInputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            handleFile(e.dataTransfer.files?.[0]);
          }}
        >
          <div className="logo-preview-box">
            {profile.logoDataUrl ? (
              <img src={profile.logoDataUrl} alt="Uploaded business logo" />
            ) : (
              <span className="mono">LOGO</span>
            )}
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>
              {profile.logoFileName || 'Drop a logo or click to browse'}
            </div>
            <p className="helper-text">PNG, JPG, WebP, or SVG. Transparent background works best.</p>
          </div>
        </div>

        {uploadError && (
          <div className="notice-box error" role="alert">
            {uploadError}
          </div>
        )}

        <div className="field-row">
          <div className="field">
            <label>Logo framing</label>
            <div className="fit-segment">
              {(['contain', 'badge', 'cover'] as LogoFitMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  className="btn btn-sm btn-toggle"
                  aria-pressed={profile.logoFit === mode}
                  onClick={() => update('logoFit', mode)}
                >
                  {mode === 'contain' ? 'Clean' : mode === 'badge' ? 'Plate' : 'Fill'}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <label htmlFor="logoScale">
              Logo size <span className="mono">{Math.round((profile.logoScale ?? 1) * 100)}%</span>
            </label>
            <input
              id="logoScale"
              type="range"
              min={0.6}
              max={1.4}
              step={0.05}
              className="range-input"
              value={profile.logoScale ?? 1}
              onChange={(e) => update('logoScale', Number(e.target.value))}
            />
          </div>
        </div>
      </div>

      <hr className="rule" />

      <div className="section-block">
        <div className="section-header">
          <h2 className="section-title">Business identity</h2>
          <div className="button-row">
            <button type="button" className="btn btn-sm" onClick={onLoadSample}>
              Load sample
            </button>
            <button type="button" className="btn btn-sm" onClick={onResetDraft}>
              Clear
            </button>
          </div>
        </div>

        {profile.isDraftPlaceholder && (
          <p className="helper-text">
            Showing an empty draft placeholder. Fill in your own details or click Load sample to test quickly.
          </p>
        )}

        <div className="field">
          <label htmlFor="businessName">Business name</label>
          <input
            id="businessName"
            className="input"
            type="text"
            maxLength={42}
            value={profile.businessName}
            onChange={(e) => update('businessName', e.target.value)}
            placeholder="Your Business Name"
          />
        </div>

        <div className="field">
          <label htmlFor="tagline">Tagline</label>
          <input
            id="tagline"
            className="input"
            type="text"
            maxLength={64}
            value={profile.tagline}
            onChange={(e) => update('tagline', e.target.value)}
            placeholder="What your business builds or offers"
          />
        </div>

        <div className="field-row">
          <div className="field">
            <label htmlFor="contactName">Contact person</label>
            <input
              id="contactName"
              className="input"
              type="text"
              value={profile.contactName}
              onChange={(e) => update('contactName', e.target.value)}
              placeholder="Your Name"
            />
          </div>
          <div className="field">
            <label htmlFor="roleTitle">Role</label>
            <input
              id="roleTitle"
              className="input"
              type="text"
              value={profile.roleTitle}
              onChange={(e) => update('roleTitle', e.target.value)}
              placeholder="Founder, Sales, etc."
            />
          </div>
        </div>

        <div className="field">
          <label htmlFor="cardSlug">Card URL slug</label>
          <input
            id="cardSlug"
            className="input mono"
            type="text"
            value={profile.slug}
            onChange={(e) =>
              onChange({
                ...profile,
                slug: e.target.value
                  .toLowerCase()
                  .replace(/[^a-z0-9-]+/g, '-')
                  .slice(0, 48),
              })
            }
            placeholder="your-business"
          />
          <span className="helper-text mono">
            card.sandboxstudio.co.in/{profile.slug || 'your-business'}
          </span>
        </div>
      </div>

      <hr className="rule" />

      <div className="section-block">
        <h2 className="section-title">Contact & payment actions</h2>

        <div className="field-row">
          <div className="field">
            <label htmlFor="phone">Phone</label>
            <input
              id="phone"
              className="input"
              type="tel"
              value={profile.phone}
              onChange={(e) => update('phone', e.target.value)}
              placeholder="+91 00000 00000"
            />
          </div>
          <div className="field">
            <label htmlFor="whatsapp">WhatsApp number</label>
            <input
              id="whatsapp"
              className="input"
              type="tel"
              value={profile.whatsapp}
              onChange={(e) => update('whatsapp', e.target.value)}
              placeholder="910000000000"
            />
          </div>
        </div>

        <div className="field">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            className="input"
            type="email"
            value={profile.email}
            onChange={(e) => update('email', e.target.value)}
            placeholder="email@example.com"
          />
        </div>

        <div className="field">
          <label htmlFor="website">Website</label>
          <input
            id="website"
            className="input"
            type="url"
            value={profile.website}
            onChange={(e) => update('website', e.target.value)}
            placeholder="https://example.com"
          />
        </div>

        <div className="field">
          <label htmlFor="address">Address or city</label>
          <input
            id="address"
            className="input"
            type="text"
            value={profile.address}
            onChange={(e) => update('address', e.target.value)}
            placeholder="Street, City, Country"
          />
        </div>

        <div className="field-row">
          <div className="field">
            <label htmlFor="hours">Business hours</label>
            <input
              id="hours"
              className="input"
              type="text"
              value={profile.hours || ''}
              onChange={(e) => update('hours', e.target.value)}
              placeholder="Mon-Sat, 10 AM - 7 PM"
            />
          </div>
          <div className="field">
            <label htmlFor="upiId">UPI ID (optional)</label>
            <input
              id="upiId"
              className="input mono"
              type="text"
              value={profile.upiId || ''}
              onChange={(e) => update('upiId', e.target.value)}
              placeholder="name@upi"
            />
          </div>
        </div>

        <div className="field-row">
          <div className="field">
            <label htmlFor="ctaLabel">Custom button label</label>
            <input
              id="ctaLabel"
              className="input"
              type="text"
              value={profile.ctaLabel || ''}
              onChange={(e) => update('ctaLabel', e.target.value)}
              placeholder="Book a call"
            />
          </div>
          <div className="field">
            <label htmlFor="ctaUrl">Custom button URL</label>
            <input
              id="ctaUrl"
              className="input"
              type="url"
              value={profile.ctaUrl || ''}
              onChange={(e) => update('ctaUrl', e.target.value)}
              placeholder="https://cal.com/you"
            />
          </div>
        </div>
      </div>

      <hr className="rule" />

      <div className="section-block">
        <h2 className="section-title">Social profiles</h2>
        <div className="field-row">
          <div className="field">
            <label htmlFor="socialIg">Instagram URL</label>
            <input
              id="socialIg"
              className="input"
              type="url"
              value={profile.socials.instagram}
              onChange={(e) => updateSocial('instagram', e.target.value)}
              placeholder="https://instagram.com/handle"
            />
          </div>
          <div className="field">
            <label htmlFor="socialLi">LinkedIn URL</label>
            <input
              id="socialLi"
              className="input"
              type="url"
              value={profile.socials.linkedin}
              onChange={(e) => updateSocial('linkedin', e.target.value)}
              placeholder="https://linkedin.com/in/name"
            />
          </div>
        </div>
        <div className="field-row">
          <div className="field">
            <label htmlFor="socialX">X URL</label>
            <input
              id="socialX"
              className="input"
              type="url"
              value={profile.socials.x}
              onChange={(e) => updateSocial('x', e.target.value)}
              placeholder="https://x.com/handle"
            />
          </div>
          <div className="field">
            <label htmlFor="socialYt">YouTube URL</label>
            <input
              id="socialYt"
              className="input"
              type="url"
              value={profile.socials.youtube}
              onChange={(e) => updateSocial('youtube', e.target.value)}
              placeholder="https://youtube.com/@channel"
            />
          </div>
        </div>
        <div className="field-row">
          <div className="field">
            <label htmlFor="socialFb">Facebook URL</label>
            <input
              id="socialFb"
              className="input"
              type="url"
              value={profile.socials.facebook || ''}
              onChange={(e) => updateSocial('facebook', e.target.value)}
              placeholder="https://facebook.com/page"
            />
          </div>
          <div className="field">
            <label htmlFor="socialGh">GitHub / Portfolio</label>
            <input
              id="socialGh"
              className="input"
              type="url"
              value={profile.socials.github || ''}
              onChange={(e) => updateSocial('github', e.target.value)}
              placeholder="https://github.com/user"
            />
          </div>
        </div>
      </div>

      <hr className="rule" />

      <div className="section-block">
        <div className="section-header">
          <h2 className="section-title">Saved cards library</h2>
          <button type="button" className="btn btn-sm btn-primary" onClick={onSaveCard}>
            Save card
          </button>
        </div>
        <p className="helper-text">
          Save multiple client or employee cards in this browser, or back them up as .holocard.json files.
        </p>

        {savedCards.length === 0 ? (
          <div className="notice-box">No saved cards yet. Click Save card to store this profile locally.</div>
        ) : (
          <div className="library-list">
            {savedCards.map((entry) => (
              <div key={entry.id} className="library-row">
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: '0.86rem' }}>{entry.name}</div>
                  <div className="helper-text mono" style={{ fontSize: '0.74rem' }}>
                    /{entry.id}
                  </div>
                </div>
                <div className="button-row">
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => onLoadSavedCard(entry)}
                  >
                    Load
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-danger"
                    onClick={() => onDeleteSavedCard(entry.id)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <input
          ref={importInputRef}
          type="file"
          accept=".json,application/json"
          style={{ display: 'none' }}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onImportJson(f);
            e.target.value = '';
          }}
        />
        <div className="button-grid-2">
          <button type="button" className="btn btn-sm" onClick={onExportJson}>
            Export .json
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => importInputRef.current?.click()}
          >
            Import .json
          </button>
        </div>
      </div>
    </>
  );
};

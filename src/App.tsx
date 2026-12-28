import { useEffect, useRef, useState } from 'react';
import type {
  HoloCardConfig,
  RenderProgress,
  SavedCardEntry,
  StickerResult,
  StickerSettings,
} from './types/holocard';
import {
  ANIMATION_STYLES,
  CARD_TEMPLATES,
  DEFAULT_CARD_CONFIG,
  SAMPLE_SANDBOX_CONFIG,
} from './lib/cardTemplates';
import { buildShareableCardUrl, parseCardFromHashAsync } from './lib/shareUrl';
import {
  downloadCardFacePng,
  downloadWhatsAppPackManifest,
  generateAnimatedSticker,
  generateHeroPng,
  generateLoopWebm,
  generateStaticSticker,
  generateTrayIconPng,
} from './lib/stickerPipeline';
import {
  deleteSavedCard,
  exportCardJson,
  importCardJson,
  listSavedCards,
  saveCardToLibrary,
} from './lib/cardLibrary';
import { formatBytesKB } from './lib/webpMuxer';
import { HoloCardViewport } from './components/HoloCardViewport';
import { ProfilePanel } from './components/ProfilePanel';
import { DesignPanel } from './components/DesignPanel';
import { ExportPanel } from './components/ExportPanel';
import { CardViewer } from './components/CardViewer';

type StudioTab = 'profile' | 'design' | 'export';

const DEFAULT_SETTINGS: StickerSettings = {
  frameCount: 20,
  durationMs: 2400,
  quality: 0.78,
  maxBytes: 500_000,
  autoOptimize: true,
  outlineStyle: 'white-diecut',
  showBadge: false,
  badgeText: 'SCAN ME',
  badgeBgColor: '#25A55F',
  badgeTextColor: '#07190F',
};

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = localStorage.getItem('holocard_theme');
    return saved === 'light' ? 'light' : 'dark';
  });

  const [viewerConfig, setViewerConfig] = useState<HoloCardConfig | null>(null);
  const [config, setConfig] = useState<HoloCardConfig>(DEFAULT_CARD_CONFIG);
  const [savedCards, setSavedCards] = useState<SavedCardEntry[]>(() => listSavedCards());
  const [activeTab, setActiveTab] = useState<StudioTab>('profile');
  const [settings, setSettings] = useState<StickerSettings>(DEFAULT_SETTINGS);

  const [playing, setPlaying] = useState(true);
  const [showSafeZone, setShowSafeZone] = useState(true);
  const [checkerBackdrop, setCheckerBackdrop] = useState(true);
  const [flipSignal, setFlipSignal] = useState(0);
  const [resetSignal, setResetSignal] = useState(0);

  const [shareUrl, setShareUrl] = useState('');
  const [logoEmbeddedInUrl, setLogoEmbeddedInUrl] = useState(true);
  const [compressedUrl, setCompressedUrl] = useState(false);

  const [sticker, setSticker] = useState<StickerResult | null>(null);
  const [isRendering, setIsRendering] = useState(false);
  const [progress, setProgress] = useState<RenderProgress | null>(null);
  const [renderError, setRenderError] = useState<string | null>(null);
  const [statusToast, setStatusToast] = useState<string | null>(null);

  const prevStickerUrl = useRef<string | null>(null);

  const showToast = (msg: string) => {
    setStatusToast(msg);
    window.setTimeout(() => {
      setStatusToast((curr) => (curr === msg ? null : curr));
    }, 2600);
  };

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('holocard_theme', theme);
  }, [theme]);

  useEffect(() => {
    let active = true;
    const syncFromHash = () => {
      parseCardFromHashAsync().then((decoded) => {
        if (active) setViewerConfig(decoded);
      });
    };
    syncFromHash();
    window.addEventListener('hashchange', syncFromHash);
    return () => {
      active = false;
      window.removeEventListener('hashchange', syncFromHash);
    };
  }, []);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      buildShareableCardUrl(config).then((res) => {
        if (active) {
          setShareUrl(res.url);
          setLogoEmbeddedInUrl(res.logoEmbeddedInUrl);
          setCompressedUrl(res.compressed);
        }
      });
    }, 180);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [config]);

  useEffect(() => {
    return () => {
      if (prevStickerUrl.current) {
        URL.revokeObjectURL(prevStickerUrl.current);
      }
    };
  }, []);

  const replaceSticker = (result: StickerResult) => {
    if (prevStickerUrl.current) URL.revokeObjectURL(prevStickerUrl.current);
    prevStickerUrl.current = result.url;
    setSticker(result);
  };

  const runTask = async (fn: (targetUrl: string) => Promise<void>) => {
    setRenderError(null);
    setIsRendering(true);
    setActiveTab('export');
    try {
      const targetUrl = shareUrl || (await buildShareableCardUrl(config)).url;
      await fn(targetUrl);
    } catch (err) {
      setRenderError(
        err instanceof Error
          ? err.message
          : 'Export failed. Confirm WebGL is enabled and try again.'
      );
    } finally {
      setIsRendering(false);
    }
  };

  const handleGenerateAnimated = () =>
    runTask(async (targetUrl) => {
      const result = await generateAnimatedSticker(config, targetUrl, settings, setProgress);
      replaceSticker(result);
    });

  const handleGenerateStatic = (angle: 'front' | 'angled' | 'back') =>
    runTask(async (targetUrl) => {
      const result = await generateStaticSticker(config, targetUrl, settings, angle, setProgress);
      replaceSticker(result);
    });

  const handleGenerateHeroPng = () =>
    runTask(async (targetUrl) => {
      setProgress({
        phase: 'rendering',
        currentFrame: 1,
        totalFrames: 1,
        message: 'Rendering 1080x1080 transparent hero PNG...',
      });
      const blob = await generateHeroPng(config, targetUrl, settings);
      triggerBlobDownload(blob, `${config.profile.slug || 'holocard'}-hero-1080.png`);
      showToast('Downloaded 1080x1080 3D Hero PNG.');
    });

  const handleGenerateWebm = () =>
    runTask(async (targetUrl) => {
      const bg = theme === 'dark' ? '#0E0F11' : '#F2F0EC';
      const blob = await generateLoopWebm(config, targetUrl, settings.durationMs, bg, setProgress);
      triggerBlobDownload(blob, `${config.profile.slug || 'holocard'}-loop.webm`);
      showToast('Downloaded looping WebM video.');
    });

  const handleGenerateTrayPack = () =>
    runTask(async (targetUrl) => {
      const iconBlob = await generateTrayIconPng(config, targetUrl);
      triggerBlobDownload(iconBlob, `${config.profile.slug || 'holocard'}-tray-96.png`);
      downloadWhatsAppPackManifest(config, targetUrl);
      showToast('Downloaded 96x96 tray icon and WhatsApp pack JSON.');
    });

  const handleDownloadFace = (side: 'front' | 'back') =>
    runTask(async (targetUrl) => {
      await downloadCardFacePng(config, side, targetUrl);
      showToast(`Downloaded flat ${side} card PNG.`);
    });

  const handleSaveCard = () => {
    const next = saveCardToLibrary(config);
    setSavedCards(next);
    showToast(`Saved "${config.profile.businessName || 'Untitled'}" locally.`);
  };

  const handleImportJson = async (file: File) => {
    try {
      const imported = await importCardJson(file);
      setConfig(imported);
      setSavedCards(saveCardToLibrary(imported));
      showToast(`Imported "${imported.profile.businessName}".`);
    } catch (err) {
      setRenderError(err instanceof Error ? err.message : 'Invalid backup file.');
      setActiveTab('export');
    }
  };

  const openViewerMode = () => {
    if (shareUrl) {
      const hashIdx = shareUrl.indexOf('#');
      if (hashIdx !== -1) {
        window.location.hash = shareUrl.slice(hashIdx);
      }
    }
    setViewerConfig(config);
  };

  const backToStudio = () => {
    window.location.hash = '';
    setViewerConfig(null);
  };

  const activeTemplateName = CARD_TEMPLATES[config.design.templateId].name;
  const activeAnimName =
    ANIMATION_STYLES.find((a) => a.id === config.design.animationStyle)?.name || 'Loop';

  if (viewerConfig) {
    return (
      <CardViewer
        config={viewerConfig}
        cardUrl={window.location.href}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        onBackToStudio={backToStudio}
      />
    );
  }

  return (
    <div className="studio-shell">
      <header className="studio-header">
        <div className="brand-mark">
          <div className="brand-emblem" aria-hidden="true" />
          <div className="brand-text">
            <span className="brand-title">Sandbox Studio: HoloCard</span>
            <span className="brand-sub">3D card creator, multi-color studio and WhatsApp stickers</span>
          </div>
        </div>
        <div className="header-actions">
          <button
            type="button"
            className="btn btn-sm"
            onClick={handleSaveCard}
          >
            Save card
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          >
            {theme === 'dark' ? 'Light mode' : 'Dark mode'}
          </button>
          <button
            type="button"
            className="btn btn-sm btn-primary"
            disabled={isRendering}
            onClick={handleGenerateAnimated}
          >
            {isRendering ? 'Rendering...' : 'Export sticker'}
          </button>
        </div>
      </header>

      {statusToast && (
        <div className="toast-banner" role="status">
          {statusToast}
        </div>
      )}

      <main className="workbench-main">
        <aside className="control-rail" aria-label="HoloCard controls">
          <div className="rail-tabs" role="tablist" aria-label="Editor sections">
            {(
              [
                { id: 'profile', label: 'Profile' },
                { id: 'design', label: 'Design' },
                { id: 'export', label: 'Export & Share' },
              ] as { id: StudioTab; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                className="rail-tab"
                aria-selected={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="rail-content" role="tabpanel">
            {activeTab === 'profile' && (
              <ProfilePanel
                profile={config.profile}
                onChange={(profile) => setConfig({ ...config, profile })}
                onLoadSample={() => setConfig(SAMPLE_SANDBOX_CONFIG)}
                onResetDraft={() => setConfig(DEFAULT_CARD_CONFIG)}
                savedCards={savedCards}
                onSaveCard={handleSaveCard}
                onLoadSavedCard={(entry) => {
                  setConfig(entry.config);
                  showToast(`Loaded "${entry.name}".`);
                }}
                onDeleteSavedCard={(id) => {
                  setSavedCards(deleteSavedCard(id));
                  showToast('Removed card from local library.');
                }}
                onExportJson={() => exportCardJson(config)}
                onImportJson={handleImportJson}
              />
            )}

            {activeTab === 'design' && (
              <DesignPanel
                design={config.design}
                onChange={(design) => setConfig({ ...config, design })}
                onDurationSuggest={(durationMs) =>
                  setSettings((prev) => ({ ...prev, durationMs }))
                }
              />
            )}

            {activeTab === 'export' && (
              <ExportPanel
                config={config}
                settings={settings}
                onSettingsChange={setSettings}
                sticker={sticker}
                progress={progress}
                renderError={renderError}
                isRendering={isRendering}
                onGenerateAnimated={handleGenerateAnimated}
                onGenerateStatic={handleGenerateStatic}
                onGenerateHeroPng={handleGenerateHeroPng}
                onGenerateWebm={handleGenerateWebm}
                onGenerateTrayPack={handleGenerateTrayPack}
                onDownloadFace={handleDownloadFace}
                shareUrl={shareUrl}
                logoEmbeddedInUrl={logoEmbeddedInUrl}
                compressedUrl={compressedUrl}
                onOpenViewer={openViewerMode}
              />
            )}
          </div>
        </aside>

        <section className="stage-column" aria-label="3D card stage">
          <div className="stage-heading-row">
            <div>
              <h1 className="stage-title">{config.profile.businessName || 'Your Business'}</h1>
              <p className="stage-caption">
                Drag or press arrow keys to inspect both sides inside the 512 x 512 sticker safe zone.
              </p>
            </div>
            <button type="button" className="btn btn-sm" onClick={openViewerMode}>
              Preview public 3D card
            </button>
          </div>

          <HoloCardViewport
            config={config}
            qrTargetUrl={shareUrl}
            playing={playing}
            showSafeZone={showSafeZone}
            checkerBackdrop={checkerBackdrop}
            flipSignal={flipSignal}
            resetSignal={resetSignal}
            durationMs={settings.durationMs}
          />

          <div className="viewport-toolbar">
            <div className="toolbar-group">
              <button
                type="button"
                className="btn btn-sm btn-toggle"
                aria-pressed={playing}
                onClick={() => setPlaying((p) => !p)}
              >
                {playing ? 'Pause loop' : 'Play loop'}
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setFlipSignal((s) => s + 1)}
              >
                Flip card
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setResetSignal((s) => s + 1)}
              >
                Reset view
              </button>
            </div>
            <div className="toolbar-group">
              <button
                type="button"
                className="btn btn-sm btn-toggle"
                aria-pressed={showSafeZone}
                onClick={() => setShowSafeZone((v) => !v)}
              >
                Sticker frame
              </button>
              <button
                type="button"
                className="btn btn-sm btn-toggle"
                aria-pressed={checkerBackdrop}
                onClick={() => setCheckerBackdrop((v) => !v)}
              >
                Alpha grid
              </button>
            </div>
          </div>

          <div className="stage-status-strip">
            <div className="status-cell">
              <div className="status-cell-label">Template & finish</div>
              <div className="status-cell-value">
                {activeTemplateName} ({config.design.gradientMode})
              </div>
            </div>
            <div className="status-cell">
              <div className="status-cell-label">Loop animation</div>
              <div className="status-cell-value">
                {activeAnimName}, <span className="mono">{(settings.durationMs / 1000).toFixed(1)}s</span>
              </div>
            </div>
            <div className="status-cell">
              <div className="status-cell-label">Latest sticker export</div>
              <div className="status-cell-value mono">
                {sticker
                  ? `${formatBytesKB(sticker.validation.byteLength)} (${sticker.validation.underSizeLimit ? 'PASS' : 'OVER'})`
                  : 'Not exported yet'}
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

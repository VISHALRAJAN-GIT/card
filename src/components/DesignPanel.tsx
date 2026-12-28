import React from 'react';
import type {
  CardDesign,
  CardTemplateId,
  CardThicknessId,
  FontStyleId,
  GradientMode,
  MaterialFinishId,
} from '../types/holocard';
import {
  ANIMATION_STYLES,
  CARD_TEMPLATES,
  COLOR_PALETTE_PRESETS,
  getBestContrastText,
  getContrastRatio,
  LAYOUT_OPTIONS,
  MATERIAL_FINISHES,
  PATTERN_OPTIONS,
  TEMPLATE_LIST,
} from '../lib/cardTemplates';

interface DesignPanelProps {
  design: CardDesign;
  onChange: (next: CardDesign) => void;
  onDurationSuggest: (durationMs: number) => void;
}

export const DesignPanel: React.FC<DesignPanelProps> = ({
  design,
  onChange,
  onDurationSuggest,
}) => {
  const activeTemplate = CARD_TEMPLATES[design.templateId];

  const selectTemplate = (templateId: CardTemplateId) => {
    const spec = CARD_TEMPLATES[templateId];
    onChange({
      ...design,
      templateId,
      layoutId: spec.defaultLayout,
      gradientMode: spec.defaultGradientMode,
      gradientAngle: spec.defaultGradientAngle,
      primaryColor: spec.defaultPrimary,
      secondaryColor: spec.defaultSecondary,
      tertiaryColor: spec.defaultTertiary,
      accentColor: spec.defaultAccent,
      textColor: spec.defaultText,
      backPrimaryColor: spec.defaultPrimary,
      backSecondaryColor: spec.defaultSecondary,
      patternStyle: spec.pattern,
      materialFinish: spec.materialFinish,
      metalness: spec.faceMetalness,
      roughness: spec.faceRoughness,
      clearcoat: spec.clearcoat,
      iridescence: spec.iridescence,
    });
  };

  const applyFinish = (finishId: MaterialFinishId) => {
    const f = MATERIAL_FINISHES.find((item) => item.id === finishId);
    if (!f) return;
    onChange({
      ...design,
      materialFinish: finishId,
      metalness: f.metalness,
      roughness: f.roughness,
      clearcoat: f.clearcoat,
      iridescence: f.iridescence,
    });
  };

  const effectiveText = design.autoTextColor
    ? getBestContrastText(design.primaryColor)
    : design.textColor;
  const textContrast = getContrastRatio(effectiveText, design.primaryColor);

  return (
    <>
      <div className="section-block">
        <div className="section-header">
          <h2 className="section-title">3D template</h2>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => selectTemplate(design.templateId)}
          >
            Reset style
          </button>
        </div>

        <div className="template-grid">
          {TEMPLATE_LIST.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              className="template-card"
              aria-pressed={design.templateId === tpl.id}
              onClick={() => selectTemplate(tpl.id)}
            >
              <div
                className="template-swatch"
                style={{
                  background: `linear-gradient(135deg, ${tpl.defaultPrimary}, ${tpl.defaultTertiary}, ${tpl.defaultSecondary})`,
                }}
              >
                <span
                  className="template-swatch-dot"
                  style={{ background: tpl.defaultAccent }}
                />
              </div>
              <span className="template-name">{tpl.name}</span>
            </button>
          ))}
        </div>
        <p className="helper-text">{activeTemplate.summary}</p>
      </div>

      <hr className="rule" />

      <div className="section-block">
        <h2 className="section-title">Multi-color customization</h2>

        <div className="palette-grid" role="group" aria-label="Color palette presets">
          {COLOR_PALETTE_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className="palette-chip"
              title={preset.name}
              aria-label={`Apply ${preset.name} palette`}
              onClick={() =>
                onChange({
                  ...design,
                  gradientMode: preset.gradientMode,
                  gradientAngle: preset.gradientAngle,
                  primaryColor: preset.primaryColor,
                  secondaryColor: preset.secondaryColor,
                  tertiaryColor: preset.tertiaryColor,
                  accentColor: preset.accentColor,
                  textColor: getBestContrastText(preset.primaryColor),
                  backPrimaryColor: preset.primaryColor,
                  backSecondaryColor: preset.secondaryColor,
                })
              }
            >
              <span
                className="palette-chip-bar"
                style={{
                  background: `linear-gradient(135deg, ${preset.primaryColor} 0%, ${preset.tertiaryColor} 55%, ${preset.secondaryColor} 100%)`,
                }}
              >
                <span
                  className="palette-chip-accent"
                  style={{ background: preset.accentColor }}
                />
              </span>
              <span className="palette-chip-name">{preset.name}</span>
            </button>
          ))}
        </div>

        <div className="field">
          <label>Gradient mode</label>
          <div className="fit-segment-4">
            {(
              [
                { id: 'solid', label: 'Solid' },
                { id: 'linear', label: 'Linear' },
                { id: 'radial', label: 'Radial' },
                { id: 'tri-tone', label: 'Tri-tone' },
              ] as { id: GradientMode; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                className="btn btn-sm btn-toggle"
                aria-pressed={design.gradientMode === opt.id}
                onClick={() => onChange({ ...design, gradientMode: opt.id })}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {design.gradientMode !== 'solid' && design.gradientMode !== 'radial' && (
          <div className="field">
            <label htmlFor="gradAngle">
              Gradient angle <span className="mono">{design.gradientAngle} deg</span>
            </label>
            <input
              id="gradAngle"
              type="range"
              min={0}
              max={360}
              step={5}
              className="range-input"
              value={design.gradientAngle}
              onChange={(e) =>
                onChange({ ...design, gradientAngle: Number(e.target.value) })
              }
            />
          </div>
        )}

        <div className="field-row">
          <div className="field">
            <label htmlFor="primaryColor">Color 1 (base)</label>
            <div className="color-input-wrap">
              <input
                id="primaryColor"
                type="color"
                className="color-swatch"
                value={design.primaryColor}
                onChange={(e) => onChange({ ...design, primaryColor: e.target.value })}
              />
              <span className="mono color-hex">{design.primaryColor.toUpperCase()}</span>
            </div>
          </div>

          <div className="field">
            <label htmlFor="accentColor">Foil and edge</label>
            <div className="color-input-wrap">
              <input
                id="accentColor"
                type="color"
                className="color-swatch"
                value={design.accentColor}
                onChange={(e) => onChange({ ...design, accentColor: e.target.value })}
              />
              <span className="mono color-hex">{design.accentColor.toUpperCase()}</span>
            </div>
          </div>
        </div>

        {design.gradientMode !== 'solid' && (
          <div className="field-row">
            <div className="field">
              <label htmlFor="secondaryColor">Color 2 (end)</label>
              <div className="color-input-wrap">
                <input
                  id="secondaryColor"
                  type="color"
                  className="color-swatch"
                  value={design.secondaryColor}
                  onChange={(e) =>
                    onChange({ ...design, secondaryColor: e.target.value })
                  }
                />
                <span className="mono color-hex">{design.secondaryColor.toUpperCase()}</span>
              </div>
            </div>

            {(design.gradientMode === 'tri-tone' || design.gradientMode === 'radial') && (
              <div className="field">
                <label htmlFor="tertiaryColor">Color 3 (blend)</label>
                <div className="color-input-wrap">
                  <input
                    id="tertiaryColor"
                    type="color"
                    className="color-swatch"
                    value={design.tertiaryColor}
                    onChange={(e) =>
                      onChange({ ...design, tertiaryColor: e.target.value })
                    }
                  />
                  <span className="mono color-hex">{design.tertiaryColor.toUpperCase()}</span>
                </div>
              </div>
            )}
          </div>
        )}

        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={design.autoTextColor}
            onChange={(e) =>
              onChange({
                ...design,
                autoTextColor: e.target.checked,
                textColor: e.target.checked
                  ? getBestContrastText(design.primaryColor)
                  : design.textColor,
              })
            }
          />
          <span>
            Auto-adjust ink contrast (<span className="mono">{textContrast}:1</span>)
          </span>
        </label>

        {!design.autoTextColor && (
          <div className="field">
            <label htmlFor="textColor">Custom ink color</label>
            <div className="color-input-wrap">
              <input
                id="textColor"
                type="color"
                className="color-swatch"
                value={design.textColor}
                onChange={(e) => onChange({ ...design, textColor: e.target.value })}
              />
              <span className="mono color-hex">
                {design.textColor.toUpperCase()} ({textContrast}:1)
              </span>
            </div>
            {textContrast < 4.5 && (
              <p className="helper-text" style={{ color: 'var(--warning)' }}>
                Contrast is below 4.5:1. Consider enabling auto-adjust for legible lettering.
              </p>
            )}
          </div>
        )}

        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={!design.backMatchesFront}
            onChange={(e) =>
              onChange({
                ...design,
                backMatchesFront: !e.target.checked,
                backPrimaryColor: design.backPrimaryColor || design.primaryColor,
                backSecondaryColor: design.backSecondaryColor || design.secondaryColor,
              })
            }
          />
          <span>Use different colors on the back side</span>
        </label>

        {!design.backMatchesFront && (
          <div className="field-row">
            <div className="field">
              <label htmlFor="backPrimary">Back color 1</label>
              <div className="color-input-wrap">
                <input
                  id="backPrimary"
                  type="color"
                  className="color-swatch"
                  value={design.backPrimaryColor}
                  onChange={(e) =>
                    onChange({ ...design, backPrimaryColor: e.target.value })
                  }
                />
                <span className="mono color-hex">
                  {design.backPrimaryColor.toUpperCase()}
                </span>
              </div>
            </div>
            <div className="field">
              <label htmlFor="backSecondary">Back color 2</label>
              <div className="color-input-wrap">
                <input
                  id="backSecondary"
                  type="color"
                  className="color-swatch"
                  value={design.backSecondaryColor}
                  onChange={(e) =>
                    onChange({ ...design, backSecondaryColor: e.target.value })
                  }
                />
                <span className="mono color-hex">
                  {design.backSecondaryColor.toUpperCase()}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      <hr className="rule" />

      <div className="section-block">
        <h2 className="section-title">Layout & pattern</h2>
        <div className="template-grid">
          {LAYOUT_OPTIONS.map((lay) => (
            <button
              key={lay.id}
              type="button"
              className="animation-option"
              aria-pressed={design.layoutId === lay.id}
              onClick={() => onChange({ ...design, layoutId: lay.id })}
            >
              <div className="animation-option-title">{lay.name}</div>
              <div className="animation-option-desc">{lay.desc}</div>
            </button>
          ))}
        </div>

        <div className="field">
          <label htmlFor="patternStyle">Surface pattern</label>
          <select
            id="patternStyle"
            className="select"
            value={design.patternStyle}
            onChange={(e) =>
              onChange({ ...design, patternStyle: e.target.value as CardDesign['patternStyle'] })
            }
          >
            {PATTERN_OPTIONS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        {design.patternStyle !== 'none' && (
          <div className="field">
            <label htmlFor="patternOpacity">
              Pattern intensity <span className="mono">{Math.round(design.patternOpacity * 100)}%</span>
            </label>
            <input
              id="patternOpacity"
              type="range"
              min={0.15}
              max={1}
              step={0.05}
              className="range-input"
              value={design.patternOpacity}
              onChange={(e) =>
                onChange({ ...design, patternOpacity: Number(e.target.value) })
              }
            />
          </div>
        )}

        <div className="field">
          <label>Card lettering style</label>
          <div className="fit-segment">
            {(
              [
                { id: 'editorial', label: 'Editorial' },
                { id: 'geometric', label: 'Modern' },
                { id: 'classic', label: 'Serif' },
              ] as { id: FontStyleId; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                className="btn btn-sm btn-toggle"
                aria-pressed={design.fontStyle === opt.id}
                onClick={() => onChange({ ...design, fontStyle: opt.id })}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <hr className="rule" />

      <div className="section-block">
        <h2 className="section-title">3D material finish</h2>
        <div className="fit-segment">
          {MATERIAL_FINISHES.map((fin) => (
            <button
              key={fin.id}
              type="button"
              className="btn btn-sm btn-toggle"
              aria-pressed={design.materialFinish === fin.id}
              onClick={() => applyFinish(fin.id)}
            >
              {fin.name}
            </button>
          ))}
        </div>

        <div className="field-row">
          <div className="field">
            <label htmlFor="metalnessSlider">
              Metal <span className="mono">{Math.round(design.metalness * 100)}%</span>
            </label>
            <input
              id="metalnessSlider"
              type="range"
              min={0}
              max={1}
              step={0.05}
              className="range-input"
              value={design.metalness}
              onChange={(e) =>
                onChange({ ...design, metalness: Number(e.target.value) })
              }
            />
          </div>
          <div className="field">
            <label htmlFor="roughnessSlider">
              Roughness <span className="mono">{Math.round(design.roughness * 100)}%</span>
            </label>
            <input
              id="roughnessSlider"
              type="range"
              min={0.08}
              max={0.95}
              step={0.05}
              className="range-input"
              value={design.roughness}
              onChange={(e) =>
                onChange({ ...design, roughness: Number(e.target.value) })
              }
            />
          </div>
        </div>

        <div className="field-row">
          <div className="field">
            <label htmlFor="clearcoatSlider">
              Clearcoat <span className="mono">{Math.round(design.clearcoat * 100)}%</span>
            </label>
            <input
              id="clearcoatSlider"
              type="range"
              min={0}
              max={1}
              step={0.05}
              className="range-input"
              value={design.clearcoat}
              onChange={(e) =>
                onChange({ ...design, clearcoat: Number(e.target.value) })
              }
            />
          </div>
          <div className="field">
            <label htmlFor="iridescenceSlider">
              Holo shift <span className="mono">{Math.round(design.iridescence * 100)}%</span>
            </label>
            <input
              id="iridescenceSlider"
              type="range"
              min={0}
              max={1}
              step={0.05}
              className="range-input"
              value={design.iridescence}
              onChange={(e) =>
                onChange({ ...design, iridescence: Number(e.target.value) })
              }
            />
          </div>
        </div>

        <div className="field">
          <label>Card thickness</label>
          <div className="fit-segment">
            {(['slim', 'standard', 'heavy'] as CardThicknessId[]).map((th) => (
              <button
                key={th}
                type="button"
                className="btn btn-sm btn-toggle"
                aria-pressed={design.cardThickness === th}
                onClick={() => onChange({ ...design, cardThickness: th })}
              >
                {th === 'slim' ? 'Slim' : th === 'standard' ? 'Standard' : 'Heavy'}
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <label htmlFor="cornerRadius">
            Corner roundness <span className="mono">{Math.round(design.cornerRadius * 100)}%</span>
          </label>
          <input
            id="cornerRadius"
            type="range"
            min={0.04}
            max={0.28}
            step={0.02}
            className="range-input"
            value={design.cornerRadius}
            onChange={(e) =>
              onChange({ ...design, cornerRadius: Number(e.target.value) })
            }
          />
        </div>

        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={design.showQrOnBack}
            onChange={(e) => onChange({ ...design, showQrOnBack: e.target.checked })}
          />
          <span>Show scannable QR code on card back</span>
        </label>
      </div>

      <hr className="rule" />

      <div className="section-block">
        <h2 className="section-title">Sticker loop motion</h2>
        <div className="animation-list">
          {ANIMATION_STYLES.map((anim) => (
            <button
              key={anim.id}
              type="button"
              className="animation-option"
              aria-pressed={design.animationStyle === anim.id}
              onClick={() => {
                onChange({ ...design, animationStyle: anim.id });
                onDurationSuggest(anim.recommendedDurationMs);
              }}
            >
              <div className="animation-option-title">{anim.name}</div>
              <div className="animation-option-desc">{anim.description}</div>
            </button>
          ))}
        </div>
      </div>
    </>
  );
};

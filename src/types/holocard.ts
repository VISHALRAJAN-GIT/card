export type CardTemplateId =
  | 'luxury-black-gold'
  | 'glassmorphism'
  | 'futuristic-holo'
  | 'minimal-professional'
  | 'metallic-silver'
  | 'corporate-blue';

export type AnimationStyleId =
  | 'turntable'
  | 'pendulum'
  | 'flip-reveal'
  | 'levitate';

export type LogoFitMode = 'contain' | 'badge' | 'cover';

export type FontStyleId = 'editorial' | 'geometric' | 'classic';

export type GradientMode = 'solid' | 'linear' | 'radial' | 'tri-tone';

export type PatternStyleId =
  | 'none'
  | 'diagonal-foil'
  | 'prism'
  | 'brushed'
  | 'pinstripe'
  | 'grain'
  | 'geometric-grid';

export type MaterialFinishId =
  | 'matte'
  | 'satin'
  | 'metallic'
  | 'mirror-foil'
  | 'frosted-glass'
  | 'holographic';

export type CardLayoutId =
  | 'classic-left'
  | 'centered'
  | 'minimal-corner'
  | 'split-band';

export type CardThicknessId = 'slim' | 'standard' | 'heavy';

export type StickerFormatId =
  | 'wa-animated-webp'
  | 'wa-static-webp'
  | 'hero-png-1080'
  | 'loop-webm'
  | 'tray-icon-96';

export type StickerOutlineId = 'none' | 'white-diecut' | 'accent-rim' | 'soft-shadow';

export interface SocialLinks {
  instagram: string;
  linkedin: string;
  x: string;
  youtube: string;
  facebook?: string;
  github?: string;
}

export interface BusinessProfile {
  businessName: string;
  tagline: string;
  contactName: string;
  roleTitle: string;
  phone: string;
  whatsapp: string;
  email: string;
  website: string;
  address: string;
  hours?: string;
  upiId?: string;
  ctaLabel?: string;
  ctaUrl?: string;
  slug: string;
  socials: SocialLinks;
  logoDataUrl: string | null;
  logoFileName: string | null;
  logoFit: LogoFitMode;
  logoScale?: number;
  isDraftPlaceholder: boolean;
}

export interface CardDesign {
  templateId: CardTemplateId;
  layoutId: CardLayoutId;
  gradientMode: GradientMode;
  gradientAngle: number;
  primaryColor: string;
  secondaryColor: string;
  tertiaryColor: string;
  accentColor: string;
  textColor: string;
  autoTextColor: boolean;
  backMatchesFront: boolean;
  backPrimaryColor: string;
  backSecondaryColor: string;
  patternStyle: PatternStyleId;
  patternOpacity: number;
  materialFinish: MaterialFinishId;
  cardThickness: CardThicknessId;
  metalness: number;
  roughness: number;
  clearcoat: number;
  iridescence: number;
  animationStyle: AnimationStyleId;
  fontStyle: FontStyleId;
  showQrOnBack: boolean;
  cornerRadius: number;
}

export interface HoloCardConfig {
  profile: BusinessProfile;
  design: CardDesign;
}

export interface SavedCardEntry {
  id: string;
  name: string;
  updatedAt: number;
  config: HoloCardConfig;
}

export interface StickerSettings {
  frameCount: number;
  durationMs: number;
  quality: number;
  maxBytes: number;
  autoOptimize: boolean;
  outlineStyle: StickerOutlineId;
  showBadge: boolean;
  badgeText: string;
  badgeBgColor: string;
  badgeTextColor: string;
}

export interface StickerValidation {
  isValidWebp: boolean;
  hasAnimationFlag: boolean;
  hasAlphaFlag: boolean;
  width: number;
  height: number;
  frameCount: number;
  loopCount: number;
  durationMs: number;
  byteLength: number;
  underSizeLimit: boolean;
}

export interface StickerResult {
  blob: Blob;
  url: string;
  bytes: Uint8Array;
  fileName: string;
  formatLabel: string;
  mimeType: string;
  qualityUsed: number;
  frameCountUsed: number;
  fps: number;
  validation: StickerValidation;
  passesRun: number;
  createdAt: number;
}

export interface RenderProgress {
  phase: 'preparing' | 'rendering' | 'encoding' | 'optimizing' | 'validating';
  currentFrame: number;
  totalFrames: number;
  message: string;
  currentBytes?: number;
}

import type {
  AnimationStyleId,
  CardDesign,
  CardLayoutId,
  CardTemplateId,
  CardThicknessId,
  HoloCardConfig,
  MaterialFinishId,
  PatternStyleId,
} from '../types/holocard';

export interface CardTemplateSpec {
  id: CardTemplateId;
  name: string;
  summary: string;
  defaultLayout: CardLayoutId;
  defaultGradientMode: CardDesign['gradientMode'];
  defaultGradientAngle: number;
  defaultPrimary: string;
  defaultSecondary: string;
  defaultTertiary: string;
  defaultAccent: string;
  defaultText: string;
  bgTop: string;
  bgBottom: string;
  edgeColor: string;
  edgeMetalness: number;
  edgeRoughness: number;
  faceMetalness: number;
  faceRoughness: number;
  clearcoat: number;
  clearcoatRoughness: number;
  iridescence: number;
  iridescenceIOR: number;
  transmission: number;
  opacity: number;
  isLight: boolean;
  pattern: PatternStyleId;
  materialFinish: MaterialFinishId;
}

export const CARD_TEMPLATES: Record<CardTemplateId, CardTemplateSpec> = {
  'luxury-black-gold': {
    id: 'luxury-black-gold',
    name: 'Luxury Black & Gold',
    summary: 'Matte obsidian stock with brushed gold foil trim',
    defaultLayout: 'classic-left',
    defaultGradientMode: 'linear',
    defaultGradientAngle: 135,
    defaultPrimary: '#1A1A1F',
    defaultSecondary: '#0A0A0D',
    defaultTertiary: '#2F2612',
    defaultAccent: '#D4AF37',
    defaultText: '#F7F2E4',
    bgTop: '#1A1A1E',
    bgBottom: '#0D0D0F',
    edgeColor: '#D4AF37',
    edgeMetalness: 0.96,
    edgeRoughness: 0.2,
    faceMetalness: 0.24,
    faceRoughness: 0.4,
    clearcoat: 0.38,
    clearcoatRoughness: 0.26,
    iridescence: 0.0,
    iridescenceIOR: 1.3,
    transmission: 0,
    opacity: 1,
    isLight: false,
    pattern: 'diagonal-foil',
    materialFinish: 'satin',
  },
  glassmorphism: {
    id: 'glassmorphism',
    name: 'Glassmorphism',
    summary: 'Frosted acrylic plate with crisp specular edge',
    defaultLayout: 'minimal-corner',
    defaultGradientMode: 'tri-tone',
    defaultGradientAngle: 130,
    defaultPrimary: '#243C50',
    defaultSecondary: '#11202D',
    defaultTertiary: '#1B4B59',
    defaultAccent: '#7BD3EA',
    defaultText: '#F2F9FC',
    bgTop: '#24384A',
    bgBottom: '#13202B',
    edgeColor: '#A9DCEB',
    edgeMetalness: 0.34,
    edgeRoughness: 0.12,
    faceMetalness: 0.1,
    faceRoughness: 0.16,
    clearcoat: 0.95,
    clearcoatRoughness: 0.08,
    iridescence: 0.25,
    iridescenceIOR: 1.45,
    transmission: 0.32,
    opacity: 0.9,
    isLight: false,
    pattern: 'none',
    materialFinish: 'frosted-glass',
  },
  'futuristic-holo': {
    id: 'futuristic-holo',
    name: 'Futuristic Holographic',
    summary: 'Iridescent foil coat that shifts color as it turns',
    defaultLayout: 'centered',
    defaultGradientMode: 'tri-tone',
    defaultGradientAngle: 120,
    defaultPrimary: '#1A2138',
    defaultSecondary: '#0E1220',
    defaultTertiary: '#2F1F4A',
    defaultAccent: '#5CE1E6',
    defaultText: '#F5F7FF',
    bgTop: '#1F2433',
    bgBottom: '#10131C',
    edgeColor: '#88E6EE',
    edgeMetalness: 0.9,
    edgeRoughness: 0.15,
    faceMetalness: 0.65,
    faceRoughness: 0.22,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    iridescence: 1.0,
    iridescenceIOR: 1.85,
    transmission: 0,
    opacity: 1,
    isLight: false,
    pattern: 'prism',
    materialFinish: 'holographic',
  },
  'minimal-professional': {
    id: 'minimal-professional',
    name: 'Minimal Professional',
    summary: 'Warm architectural cotton stock with crisp ink',
    defaultLayout: 'classic-left',
    defaultGradientMode: 'linear',
    defaultGradientAngle: 160,
    defaultPrimary: '#FAF8F4',
    defaultSecondary: '#E9E4DB',
    defaultTertiary: '#DFD8CC',
    defaultAccent: '#1F242D',
    defaultText: '#16181D',
    bgTop: '#FAF8F4',
    bgBottom: '#ECE8E0',
    edgeColor: '#C4BCB0',
    edgeMetalness: 0.18,
    edgeRoughness: 0.58,
    faceMetalness: 0.04,
    faceRoughness: 0.72,
    clearcoat: 0.08,
    clearcoatRoughness: 0.55,
    iridescence: 0,
    iridescenceIOR: 1.3,
    transmission: 0,
    opacity: 1,
    isLight: true,
    pattern: 'grain',
    materialFinish: 'matte',
  },
  'metallic-silver': {
    id: 'metallic-silver',
    name: 'Metallic Silver',
    summary: 'Brushed anodized aluminum with engraved edge',
    defaultLayout: 'split-band',
    defaultGradientMode: 'linear',
    defaultGradientAngle: 140,
    defaultPrimary: '#E3E7EC',
    defaultSecondary: '#AEB6C2',
    defaultTertiary: '#D5DAE1',
    defaultAccent: '#232830',
    defaultText: '#14171C',
    bgTop: '#E1E5EA',
    bgBottom: '#B8BFC9',
    edgeColor: '#F1F3F6',
    edgeMetalness: 0.94,
    edgeRoughness: 0.18,
    faceMetalness: 0.76,
    faceRoughness: 0.28,
    clearcoat: 0.52,
    clearcoatRoughness: 0.2,
    iridescence: 0.08,
    iridescenceIOR: 1.3,
    transmission: 0,
    opacity: 1,
    isLight: true,
    pattern: 'brushed',
    materialFinish: 'metallic',
  },
  'corporate-blue': {
    id: 'corporate-blue',
    name: 'Corporate Blue',
    summary: 'Deep satin navy stock with steel rim trim',
    defaultLayout: 'classic-left',
    defaultGradientMode: 'linear',
    defaultGradientAngle: 135,
    defaultPrimary: '#16325C',
    defaultSecondary: '#0A182E',
    defaultTertiary: '#214E8A',
    defaultAccent: '#78A9E6',
    defaultText: '#F3F6FB',
    bgTop: '#163059',
    bgBottom: '#0C1B33',
    edgeColor: '#6EA1E0',
    edgeMetalness: 0.78,
    edgeRoughness: 0.26,
    faceMetalness: 0.2,
    faceRoughness: 0.4,
    clearcoat: 0.45,
    clearcoatRoughness: 0.25,
    iridescence: 0,
    iridescenceIOR: 1.3,
    transmission: 0,
    opacity: 1,
    isLight: false,
    pattern: 'pinstripe',
    materialFinish: 'satin',
  },
};

export const TEMPLATE_LIST: CardTemplateSpec[] = Object.values(CARD_TEMPLATES);

export interface ColorPalettePreset {
  id: string;
  name: string;
  gradientMode: CardDesign['gradientMode'];
  gradientAngle: number;
  primaryColor: string;
  secondaryColor: string;
  tertiaryColor: string;
  accentColor: string;
}

export const COLOR_PALETTE_PRESETS: ColorPalettePreset[] = [
  {
    id: 'obsidian-gold',
    name: 'Obsidian & Gold',
    gradientMode: 'linear',
    gradientAngle: 135,
    primaryColor: '#1B1B20',
    secondaryColor: '#0A0A0C',
    tertiaryColor: '#3A2E14',
    accentColor: '#D4AF37',
  },
  {
    id: 'emerald-brass',
    name: 'Emerald & Brass',
    gradientMode: 'tri-tone',
    gradientAngle: 125,
    primaryColor: '#0D3B2E',
    secondaryColor: '#081C17',
    tertiaryColor: '#1E5B45',
    accentColor: '#E0C07A',
  },
  {
    id: 'royal-ice',
    name: 'Royal Navy & Ice',
    gradientMode: 'tri-tone',
    gradientAngle: 140,
    primaryColor: '#142B55',
    secondaryColor: '#0A1429',
    tertiaryColor: '#234C87',
    accentColor: '#8FD3FE',
  },
  {
    id: 'copper-plum',
    name: 'Rose Copper & Plum',
    gradientMode: 'tri-tone',
    gradientAngle: 130,
    primaryColor: '#3B1D36',
    secondaryColor: '#170B18',
    tertiaryColor: '#692C44',
    accentColor: '#E7A98B',
  },
  {
    id: 'cyber-prism',
    name: 'Prism Teal & Indigo',
    gradientMode: 'tri-tone',
    gradientAngle: 120,
    primaryColor: '#11253B',
    secondaryColor: '#1D1438',
    tertiaryColor: '#174D5C',
    accentColor: '#5EEAD4',
  },
  {
    id: 'ivory-slate',
    name: 'Ivory & Slate',
    gradientMode: 'linear',
    gradientAngle: 155,
    primaryColor: '#FAF7F1',
    secondaryColor: '#E5DFD3',
    tertiaryColor: '#D6CFC2',
    accentColor: '#24303D',
  },
  {
    id: 'crimson-graphite',
    name: 'Crimson & Graphite',
    gradientMode: 'tri-tone',
    gradientAngle: 135,
    primaryColor: '#4A121C',
    secondaryColor: '#141519',
    tertiaryColor: '#7A1C2A',
    accentColor: '#F3C77A',
  },
  {
    id: 'sunset-amber',
    name: 'Bronze & Amber',
    gradientMode: 'radial',
    gradientAngle: 135,
    primaryColor: '#5A301A',
    secondaryColor: '#18100C',
    tertiaryColor: '#8F4D20',
    accentColor: '#F4C56A',
  },
];

export const MATERIAL_FINISHES: {
  id: MaterialFinishId;
  name: string;
  metalness: number;
  roughness: number;
  clearcoat: number;
  iridescence: number;
}[] = [
  { id: 'matte', name: 'Matte', metalness: 0.05, roughness: 0.78, clearcoat: 0.06, iridescence: 0 },
  { id: 'satin', name: 'Satin', metalness: 0.24, roughness: 0.4, clearcoat: 0.38, iridescence: 0 },
  { id: 'metallic', name: 'Metallic', metalness: 0.82, roughness: 0.26, clearcoat: 0.45, iridescence: 0.05 },
  { id: 'mirror-foil', name: 'Mirror Foil', metalness: 0.94, roughness: 0.12, clearcoat: 0.92, iridescence: 0.12 },
  { id: 'frosted-glass', name: 'Frosted', metalness: 0.1, roughness: 0.16, clearcoat: 0.95, iridescence: 0.24 },
  { id: 'holographic', name: 'Holo Foil', metalness: 0.65, roughness: 0.22, clearcoat: 1.0, iridescence: 1.0 },
];

export const PATTERN_OPTIONS: { id: PatternStyleId; name: string }[] = [
  { id: 'none', name: 'Clean' },
  { id: 'diagonal-foil', name: 'Foil Lines' },
  { id: 'brushed', name: 'Brushed' },
  { id: 'prism', name: 'Prism Rings' },
  { id: 'pinstripe', name: 'Pinstripe' },
  { id: 'grain', name: 'Paper Grain' },
  { id: 'geometric-grid', name: 'Geo Grid' },
];

export const LAYOUT_OPTIONS: { id: CardLayoutId; name: string; desc: string }[] = [
  { id: 'classic-left', name: 'Classic', desc: 'Title left, logo top right' },
  { id: 'centered', name: 'Centered', desc: 'Emblem and title centered' },
  { id: 'minimal-corner', name: 'Minimal', desc: 'Airy stock, sharp lower anchor' },
  { id: 'split-band', name: 'Split Band', desc: 'Side accent band with crisp grid' },
];

export const THICKNESS_MAP: Record<CardThicknessId, number> = {
  slim: 0.052,
  standard: 0.088,
  heavy: 0.135,
};

export interface AnimationStyleSpec {
  id: AnimationStyleId;
  name: string;
  description: string;
  recommendedDurationMs: number;
}

export const ANIMATION_STYLES: AnimationStyleSpec[] = [
  {
    id: 'turntable',
    name: '360 Turntable',
    description: 'Smooth full rotation showing front logo and back QR code',
    recommendedDurationMs: 2800,
  },
  {
    id: 'pendulum',
    name: 'Pendulum Sheen',
    description: 'Gentle side-to-side tilt that catches light across the foil',
    recommendedDurationMs: 2200,
  },
  {
    id: 'flip-reveal',
    name: 'Flip Reveal',
    description: 'Holds front face briefly, flips to back details, then loops',
    recommendedDurationMs: 3000,
  },
  {
    id: 'levitate',
    name: 'Subtle Float',
    description: 'Calm vertical lift paired with slight perspective yaw',
    recommendedDurationMs: 2400,
  },
];

export const DEFAULT_CARD_CONFIG: HoloCardConfig = {
  profile: {
    businessName: 'Your Business',
    tagline: 'Short tagline goes here',
    contactName: '',
    roleTitle: '',
    phone: '',
    whatsapp: '',
    email: '',
    website: '',
    address: '',
    hours: '',
    upiId: '',
    ctaLabel: '',
    ctaUrl: '',
    slug: 'your-business',
    socials: {
      instagram: '',
      linkedin: '',
      x: '',
      youtube: '',
      facebook: '',
      github: '',
    },
    logoDataUrl: null,
    logoFileName: null,
    logoFit: 'contain',
    logoScale: 1,
    isDraftPlaceholder: true,
  },
  design: {
    templateId: 'luxury-black-gold',
    layoutId: 'classic-left',
    gradientMode: 'linear',
    gradientAngle: 135,
    primaryColor: CARD_TEMPLATES['luxury-black-gold'].defaultPrimary,
    secondaryColor: CARD_TEMPLATES['luxury-black-gold'].defaultSecondary,
    tertiaryColor: CARD_TEMPLATES['luxury-black-gold'].defaultTertiary,
    accentColor: CARD_TEMPLATES['luxury-black-gold'].defaultAccent,
    textColor: CARD_TEMPLATES['luxury-black-gold'].defaultText,
    autoTextColor: true,
    backMatchesFront: true,
    backPrimaryColor: CARD_TEMPLATES['luxury-black-gold'].defaultPrimary,
    backSecondaryColor: CARD_TEMPLATES['luxury-black-gold'].defaultSecondary,
    patternStyle: 'diagonal-foil',
    patternOpacity: 0.75,
    materialFinish: 'satin',
    cardThickness: 'standard',
    metalness: 0.24,
    roughness: 0.4,
    clearcoat: 0.38,
    iridescence: 0.0,
    animationStyle: 'pendulum',
    fontStyle: 'editorial',
    showQrOnBack: true,
    cornerRadius: 0.14,
  },
};

export const SAMPLE_SANDBOX_CONFIG: HoloCardConfig = {
  profile: {
    businessName: 'Sandbox Studio',
    tagline: '3D identity cards built for WhatsApp',
    contactName: 'Rajan Verma',
    roleTitle: 'Founder & Creative Director',
    phone: '+91 98000 00000',
    whatsapp: '919800000000',
    email: 'hello@sandboxstudio.co.in',
    website: 'https://sandboxstudio.co.in',
    address: 'Mumbai, India (sample entry)',
    hours: 'Mon-Sat, 10:00 AM - 7:00 PM IST',
    upiId: 'sandboxstudio@upi',
    ctaLabel: 'Book a quick intro',
    ctaUrl: 'https://sandboxstudio.co.in',
    slug: 'sandbox-studio',
    socials: {
      instagram: 'https://instagram.com/sandboxstudio',
      linkedin: 'https://linkedin.com/company/sandboxstudio',
      x: '',
      youtube: '',
      facebook: '',
      github: 'https://github.com/VISHALRAJAN-GIT/card',
    },
    logoDataUrl: null,
    logoFileName: null,
    logoFit: 'contain',
    logoScale: 1,
    isDraftPlaceholder: false,
  },
  design: {
    ...DEFAULT_CARD_CONFIG.design,
    animationStyle: 'turntable',
  },
};

/**
 * Ensures older v1 configs or partial URL payloads safely populate all multi-color fields.
 */
export function normalizeHoloCardConfig(raw: Partial<HoloCardConfig> | null): HoloCardConfig {
  if (!raw || !raw.profile || !raw.design) return DEFAULT_CARD_CONFIG;
  const tplId: CardTemplateId =
    raw.design.templateId && CARD_TEMPLATES[raw.design.templateId]
      ? raw.design.templateId
      : 'luxury-black-gold';
  const spec = CARD_TEMPLATES[tplId];

  return {
    profile: {
      ...DEFAULT_CARD_CONFIG.profile,
      ...raw.profile,
      socials: {
        ...DEFAULT_CARD_CONFIG.profile.socials,
        ...(raw.profile.socials || {}),
      },
      logoScale: raw.profile.logoScale ?? 1,
    },
    design: {
      ...DEFAULT_CARD_CONFIG.design,
      ...raw.design,
      templateId: tplId,
      layoutId: raw.design.layoutId ?? spec.defaultLayout,
      gradientMode: raw.design.gradientMode ?? spec.defaultGradientMode,
      gradientAngle: raw.design.gradientAngle ?? spec.defaultGradientAngle,
      primaryColor: raw.design.primaryColor ?? spec.defaultPrimary,
      secondaryColor: raw.design.secondaryColor ?? spec.defaultSecondary,
      tertiaryColor: raw.design.tertiaryColor ?? spec.defaultTertiary,
      accentColor: raw.design.accentColor ?? spec.defaultAccent,
      textColor: raw.design.textColor ?? spec.defaultText,
      autoTextColor: raw.design.autoTextColor ?? true,
      backMatchesFront: raw.design.backMatchesFront ?? true,
      backPrimaryColor: raw.design.backPrimaryColor ?? raw.design.primaryColor ?? spec.defaultPrimary,
      backSecondaryColor: raw.design.backSecondaryColor ?? raw.design.secondaryColor ?? spec.defaultSecondary,
      patternStyle: raw.design.patternStyle ?? spec.pattern,
      patternOpacity: raw.design.patternOpacity ?? 0.75,
      materialFinish: raw.design.materialFinish ?? spec.materialFinish,
      cardThickness: raw.design.cardThickness ?? 'standard',
      metalness: raw.design.metalness ?? spec.faceMetalness,
      roughness: raw.design.roughness ?? spec.faceRoughness,
      clearcoat: raw.design.clearcoat ?? spec.clearcoat,
      iridescence: raw.design.iridescence ?? spec.iridescence,
    },
  };
}

export function hexLuminance(hex: string): number {
  const clean = (hex || '#000000').replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  const rgb = [(num >> 16) & 255, (num >> 8) & 255, num & 255].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}

export function getContrastRatio(hexA: string, hexB: string): number {
  const l1 = hexLuminance(hexA);
  const l2 = hexLuminance(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}

export function getBestContrastText(bgHex: string): string {
  const darkLum = hexLuminance(bgHex);
  return darkLum < 0.36 ? '#F7F5F0' : '#14171C';
}

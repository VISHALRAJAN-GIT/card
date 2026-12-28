# Sandbox Studio: HoloCard

Interactive 3D business card creator, multi-color material studio, and WhatsApp sticker exporter built with React, TypeScript, Vite, and Three.js.

## Features

- **3D Card Creator**
  - Upload PNG, JPG, WebP, or SVG logos with Clean, Plate, or Fill framing and size slider.
  - 6 physical card templates: Luxury Black & Gold, Glassmorphism, Futuristic Holographic, Minimal Professional, Metallic Silver, and Corporate Blue.
  - 4 front layout presets: Classic, Centered, Minimal, and Split Band.
  - Full business profile fields including contact person, phone, WhatsApp, email, website, address, hours, UPI ID, custom CTA button, and social links (Instagram, LinkedIn, X, YouTube, Facebook, GitHub).
  - Local saved cards library with `.holocard.json` export and import.
- **Multi-Color & Material Customization**
  - 8 curated multi-color palette presets.
  - Gradient modes: Solid, Linear (with angle slider), Radial, and Tri-tone 3-stop blend.
  - Separate Color 1, Color 2, Color 3, Foil/Bevel Edge, and Face Text colors with live WCAG contrast ratio check and auto-contrast toggle.
  - Independent back-face color overrides.
  - 7 surface patterns with intensity slider, 6 material finishes (Matte, Satin, Metallic, Mirror Foil, Frosted, Holo Foil), plus Metalness, Roughness, Clearcoat, Iridescence, Thickness, and Corner Roundness sliders.
- **WhatsApp & Multi-Platform Sticker Exporter**
  - Pure TypeScript RIFF/WebP animated container muxer emitting looping `512 x 512` RGBA animated WebP stickers auto-optimized under 500 KB.
  - Static WhatsApp WebP stickers (`512 x 512`, under 100 KB) for Front, 3D Angled, and QR Back angles.
  - Die-cut white border, accent foil rim, soft shadow, and optional customizable ribbon callout badge (`SCAN ME`, `TAP FOR 3D`, `CONTACT`, `OPEN CARD`).
  - Simulated WhatsApp chat preview with Dark/Light wallpaper switcher.
  - Looping `.webm` video export (`720 x 720`), `1080 x 1080` transparent 3D Hero PNG, flat Front/Back card PNGs, and `96 x 96` WhatsApp sticker pack tray icon + JSON manifest.
- **Shareable Interactive 3D Card Viewer**
  - Deflate-compressed `#/card/<slug>?z=...` URLs (with backward-compatible `?d=...` support) requiring no backend server.
  - Full interactive 3D rotation, flip to QR back, `.vcf` vCard download, Call/WhatsApp/Email/Website/Maps links, 1-tap copy UPI ID, custom CTA button, QR code modal/PNG download, and `<iframe>` embed snippet.

## Run Locally

```bash
npm install
npm run dev
```

## Build & Deploy

```bash
npm run build
```

### Deploy on Vercel (recommended)

1. Import `https://github.com/VISHALRAJAN-GIT/card` in Vercel.
2. Vercel detects Vite automatically via `vercel.json` (`npm run build`, output directory `dist`, SPA rewrites, immutable asset caching).
3. Click **Deploy**. No environment variables are required.

### Deploy on GitHub Pages

Push to `main` to publish automatically via `.github/workflows/deploy.yml` (enable **Pages -> Source: GitHub Actions** in repository settings).

## WhatsApp Cloud API Note

Automated WhatsApp Business API delivery requires recipient opt-in and a Meta Business backend server. This repository implements Layer A (native WhatsApp-compatible animated/static WebP stickers) and Layer B (shareable interactive 3D card viewer) directly in the browser.

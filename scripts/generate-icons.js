import fs from 'fs';
import path from 'path';
import sharp from 'sharp';

const publicDir = path.resolve('public');
if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir, { recursive: true });
}

// 1. Master Vector SVG for the App Emblem (دائرة عبدالقاهر - AQ ENGINEERING)
const masterSvg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <!-- Rich Brushed Gold Gradient -->
    <linearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#fef08a" />
      <stop offset="30%" stop-color="#facc15" />
      <stop offset="70%" stop-color="#eab308" />
      <stop offset="100%" stop-color="#a16207" />
    </linearGradient>

    <!-- Dark Titanium / Gunmetal 3D Bevel Gradient -->
    <linearGradient id="darkMetal" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#475569" />
      <stop offset="50%" stop-color="#1e293b" />
      <stop offset="100%" stop-color="#0f172a" />
    </linearGradient>

    <!-- High-Voltage Energy Lightning Gradient -->
    <linearGradient id="boltGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#fef08a" />
      <stop offset="50%" stop-color="#f59e0b" />
      <stop offset="100%" stop-color="#d97706" />
    </linearGradient>

    <!-- Deep Obsidian Radial Background with Electric Amber Ambient Glow -->
    <radialGradient id="bgGlow" cx="50%" cy="45%" r="68%">
      <stop offset="0%" stop-color="#1e293b" />
      <stop offset="55%" stop-color="#0b0f19" />
      <stop offset="100%" stop-color="#05070e" />
    </radialGradient>
  </defs>

  <!-- Deep Obsidian Rounded Squircle Base (App Icon) -->
  <rect width="512" height="512" rx="112" fill="url(#bgGlow)" />

  <!-- Dual Outer Gold Engineering Borders -->
  <rect x="14" y="14" width="484" height="484" rx="102" fill="none" stroke="url(#goldGrad)" stroke-width="5" opacity="0.9" />
  <rect x="24" y="24" width="464" height="464" rx="92" fill="none" stroke="url(#goldGrad)" stroke-width="1.5" stroke-dasharray="16 8" opacity="0.45" />

  <!-- Circuit Trace Corner Accents with Gold Solder Nodes -->
  <g stroke="url(#goldGrad)" stroke-width="2" opacity="0.4" fill="none">
    <path d="M 50 140 L 90 140 L 110 160" />
    <circle cx="50" cy="140" r="4" fill="#eab308" />
    <path d="M 462 140 L 422 140 L 402 160" />
    <circle cx="462" cy="140" r="4" fill="#eab308" />
    <path d="M 50 360 L 100 360 L 120 340" />
    <circle cx="50" cy="360" r="4" fill="#eab308" />
    <path d="M 462 360 L 412 360 L 392 340" />
    <circle cx="462" cy="360" r="4" fill="#eab308" />
  </g>

  <!-- Electrical Lightning Bolt Accent (Right Shoulder of Monogram) -->
  <polygon points="385,45 335,165 380,165 315,285 365,285 285,415 305,275 260,275 320,155 275,155" fill="url(#boltGrad)" opacity="0.95" />

  <!-- Industrial Mechanical Gear Teeth at Bottom-Right of Q -->
  <g transform="translate(330, 275)">
    <path d="M -30 -10 L -45 -18 L -35 -35 L -18 -30 L -10 -45 L 10 -45 L 18 -30 L 35 -35 L 45 -18 L 30 -10 L 45 -2 L 35 15 L 18 10 L 10 25 L -10 25 L -18 10 L -35 15 L -45 -2 Z" fill="url(#goldGrad)" />
    <circle cx="0" cy="0" r="22" fill="#0b0f19" stroke="url(#goldGrad)" stroke-width="2" />
  </g>

  <!-- Main 3D Metallic AQ Monogram -->
  <g transform="translate(256, 205) scale(1.22)">
    <!-- Letter A (Dark Metal Body) -->
    <path
      d="M -90 100 L -30 -90 L 30 -90 L 90 100 M -60 30 L 60 30"
      fill="none"
      stroke="url(#darkMetal)"
      stroke-width="32"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
    <!-- Letter A (Gold Core) -->
    <path
      d="M -90 100 L -30 -90 L 30 -90 L 90 100 M -60 30 L 60 30"
      fill="none"
      stroke="url(#goldGrad)"
      stroke-width="10"
      stroke-linecap="round"
      stroke-linejoin="round"
    />

    <!-- Letter Q Outer Loop (Dark Metal) -->
    <circle cx="20" cy="10" r="68" fill="none" stroke="url(#darkMetal)" stroke-width="30" />
    <!-- Letter Q Outer Loop (Gold Core) -->
    <circle cx="20" cy="10" r="68" fill="none" stroke="url(#goldGrad)" stroke-width="10" />

    <!-- Letter Q Tail (Dark Metal) -->
    <path d="M 55 50 L 105 105" fill="none" stroke="url(#darkMetal)" stroke-width="30" stroke-linecap="round" />
    <!-- Letter Q Tail (Gold Core) -->
    <path d="M 55 50 L 105 105" fill="none" stroke="url(#goldGrad)" stroke-width="10" stroke-linecap="round" />
  </g>

  <!-- Arabic Branding: دائرة عبدالقاهر -->
  <text
    x="256"
    y="405"
    text-anchor="middle"
    fill="url(#goldGrad)"
    font-family="'Noto Kufi Arabic', 'Noto Sans Arabic', 'IBM Plex Sans Arabic', system-ui, sans-serif"
    font-size="34"
    font-weight="800"
    letter-spacing="0.5"
  >
    دائرة عبدالقاهر
  </text>

  <!-- English Sub-Brand: AQ ENGINEERING -->
  <text
    x="256"
    y="442"
    text-anchor="middle"
    fill="#fde047"
    opacity="0.85"
    font-family="'Liberation Sans', 'DejaVu Sans', system-ui, sans-serif"
    font-size="20"
    font-weight="700"
    letter-spacing="4"
  >
    AQ ENGINEERING
  </text>
</svg>
`;

// 2. Android Maskable Icon (Full Bleed Background + 15% Safe-Zone Scaling)
const maskableSvg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <linearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#fef08a" />
      <stop offset="30%" stop-color="#facc15" />
      <stop offset="70%" stop-color="#eab308" />
      <stop offset="100%" stop-color="#a16207" />
    </linearGradient>
    <linearGradient id="darkMetal" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#475569" />
      <stop offset="50%" stop-color="#1e293b" />
      <stop offset="100%" stop-color="#0f172a" />
    </linearGradient>
    <linearGradient id="boltGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#fef08a" />
      <stop offset="50%" stop-color="#f59e0b" />
      <stop offset="100%" stop-color="#d97706" />
    </linearGradient>
    <radialGradient id="bgGlow" cx="50%" cy="45%" r="70%">
      <stop offset="0%" stop-color="#1e293b" />
      <stop offset="50%" stop-color="#0b0f19" />
      <stop offset="100%" stop-color="#05070e" />
    </radialGradient>
  </defs>

  <!-- Full-bleed background for Android maskable (no rounded corners) -->
  <rect width="512" height="512" fill="url(#bgGlow)" />

  <!-- Inner content scaled into Android Safe Zone (80% safe circle) -->
  <g transform="translate(256, 256) scale(0.78) translate(-256, -256)">
    <rect x="14" y="14" width="484" height="484" rx="102" fill="none" stroke="url(#goldGrad)" stroke-width="6" opacity="0.9" />
    <rect x="24" y="24" width="464" height="464" rx="92" fill="none" stroke="url(#goldGrad)" stroke-width="2" stroke-dasharray="16 8" opacity="0.45" />

    <g stroke="url(#goldGrad)" stroke-width="2.5" opacity="0.45" fill="none">
      <path d="M 50 140 L 90 140 L 110 160" />
      <circle cx="50" cy="140" r="4.5" fill="#eab308" />
      <path d="M 462 140 L 422 140 L 402 160" />
      <circle cx="462" cy="140" r="4.5" fill="#eab308" />
      <path d="M 50 360 L 100 360 L 120 340" />
      <circle cx="50" cy="360" r="4.5" fill="#eab308" />
      <path d="M 462 360 L 412 360 L 392 340" />
      <circle cx="462" cy="360" r="4.5" fill="#eab308" />
    </g>

    <polygon points="385,45 335,165 380,165 315,285 365,285 285,415 305,275 260,275 320,155 275,155" fill="url(#boltGrad)" opacity="0.95" />

    <g transform="translate(330, 275)">
      <path d="M -30 -10 L -45 -18 L -35 -35 L -18 -30 L -10 -45 L 10 -45 L 18 -30 L 35 -35 L 45 -18 L 30 -10 L 45 -2 L 35 15 L 18 10 L 10 25 L -10 25 L -18 10 L -35 15 L -45 -2 Z" fill="url(#goldGrad)" />
      <circle cx="0" cy="0" r="22" fill="#0b0f19" stroke="url(#goldGrad)" stroke-width="2" />
    </g>

    <g transform="translate(256, 205) scale(1.22)">
      <path d="M -90 100 L -30 -90 L 30 -90 L 90 100 M -60 30 L 60 30" fill="none" stroke="url(#darkMetal)" stroke-width="32" stroke-linecap="round" stroke-linejoin="round" />
      <path d="M -90 100 L -30 -90 L 30 -90 L 90 100 M -60 30 L 60 30" fill="none" stroke="url(#goldGrad)" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" />
      <circle cx="20" cy="10" r="68" fill="none" stroke="url(#darkMetal)" stroke-width="30" />
      <circle cx="20" cy="10" r="68" fill="none" stroke="url(#goldGrad)" stroke-width="10" />
      <path d="M 55 50 L 105 105" fill="none" stroke="url(#darkMetal)" stroke-width="30" stroke-linecap="round" />
      <path d="M 55 50 L 105 105" fill="none" stroke="url(#goldGrad)" stroke-width="10" stroke-linecap="round" />
    </g>

    <text x="256" y="405" text-anchor="middle" fill="url(#goldGrad)" font-family="'Noto Kufi Arabic', 'Noto Sans Arabic', 'IBM Plex Sans Arabic', system-ui, sans-serif" font-size="34" font-weight="800">دائرة عبدالقاهر</text>
    <text x="256" y="442" text-anchor="middle" fill="#fde047" opacity="0.85" font-family="'Liberation Sans', 'DejaVu Sans', system-ui, sans-serif" font-size="20" font-weight="700" letter-spacing="4">AQ ENGINEERING</text>
  </g>
</svg>
`;

async function generateAll() {
  console.log('Writing public/icon.svg...');
  fs.writeFileSync(path.join(publicDir, 'icon.svg'), masterSvg.trim(), 'utf-8');

  const masterBuf = Buffer.from(masterSvg);
  const maskableBuf = Buffer.from(maskableSvg);

  console.log('Generating pwa-192x192.png...');
  await sharp(masterBuf).resize(192, 192).png().toFile(path.join(publicDir, 'pwa-192x192.png'));

  console.log('Generating pwa-512x512.png...');
  await sharp(masterBuf).resize(512, 512).png().toFile(path.join(publicDir, 'pwa-512x512.png'));

  console.log('Generating pwa-maskable-512x512.png...');
  await sharp(maskableBuf).resize(512, 512).png().toFile(path.join(publicDir, 'pwa-maskable-512x512.png'));

  console.log('Generating apple-touch-icon.png (180x180)...');
  await sharp(masterBuf).resize(180, 180).png().toFile(path.join(publicDir, 'apple-touch-icon.png'));

  console.log('Generating favicon PNG...');
  await sharp(masterBuf).resize(48, 48).png().toFile(path.join(publicDir, 'favicon-48x48.png'));
  await sharp(masterBuf).resize(32, 32).png().toFile(path.join(publicDir, 'favicon.png'));

  console.log('All icons generated successfully!');
}

generateAll().catch(err => {
  console.error('Icon generation failed:', err);
  process.exit(1);
});

const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" width="100%" height="100%">
  <defs>
    <!-- Gold gradients -->
    <linearGradient id="goldLinear" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#E5C158" />
      <stop offset="35%" stop-color="#C59938" />
      <stop offset="70%" stop-color="#DFBA50" />
      <stop offset="100%" stop-color="#9E7624" />
    </linearGradient>

    <!-- Navy blue gradients -->
    <linearGradient id="navyLinear" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#14365D" />
      <stop offset="50%" stop-color="#0C2340" />
      <stop offset="100%" stop-color="#07172B" />
    </linearGradient>

    <!-- Accent Light Navy -->
    <linearGradient id="lightNavy" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#2563EB" />
      <stop offset="100%" stop-color="#0C2340" />
    </linearGradient>

    <!-- Drop shadow filter -->
    <filter id="subtleShadow" x="-10%" y="-10%" width="120%" height="120%">
      <feDropShadow dx="0" dy="4" stdDeviation="6" flood-color="#000000" flood-opacity="0.12" />
    </filter>
  </defs>

  <!-- Clean Background -->
  <rect width="800" height="800" fill="#FFFFFF" rx="40" />

  <!-- EMBLEM CONTAINER (Centered around X=400, Y=280) -->
  <g id="emblem-group" transform="translate(0, -20)" filter="url(#subtleShadow)">
    
    <!-- Outer Hexagonal Arrow Shield Frame -->
    <!-- Left upward arrow -->
    <path d="M 270 410 L 250 410 L 285 365 L 285 490 L 310 490 L 310 395 Z" fill="url(#navyLinear)" />
    
    <!-- Right upward arrow -->
    <path d="M 530 410 L 550 410 L 515 365 L 515 490 L 490 490 L 490 395 Z" fill="url(#navyLinear)" />

    <!-- Top Spire Left (Navy) -->
    <path d="M 400 90 L 345 155 L 345 320 L 370 320 L 370 170 L 400 135 Z" fill="url(#navyLinear)" />

    <!-- Top Spire Right (Gold) -->
    <path d="M 400 90 L 455 155 L 455 320 L 430 320 L 430 170 L 400 135 Z" fill="url(#goldLinear)" />

    <!-- Outer Gold Left Geometric Tower Frame -->
    <path d="M 330 180 L 295 230 L 295 440 L 320 440 L 320 245 L 345 210 Z" fill="url(#goldLinear)" />

    <!-- Outer Gold Right Geometric Spire Frame -->
    <path d="M 470 180 L 505 230 L 505 440 L 480 440 L 480 245 L 455 210 Z" fill="url(#goldLinear)" />

    <!-- Left Architectural Church Silhouette (Arches, roofs, church doors) -->
    <g id="church-facade">
      <!-- Church gabled roof -->
      <path d="M 300 480 L 350 420 L 390 460 L 375 480 L 350 450 L 325 480 Z" fill="url(#navyLinear)" />
      <!-- Church door arch -->
      <path d="M 335 480 L 335 450 C 335 440 365 440 365 450 L 365 480 Z" fill="none" stroke="url(#goldLinear)" stroke-width="7" stroke-linecap="round" />
      <path d="M 342 480 L 342 458 C 342 452 358 452 358 458 L 358 480 Z" fill="url(#navyLinear)" />
    </g>

    <!-- Right Side: Professional Management Gear & Technology Circuit -->
    <g id="gear-and-circuits">
      <!-- Stylized Cog / Gear segment behind cross -->
      <path d="M 420 330 C 455 330 485 355 490 390 L 468 396 C 465 375 445 355 420 355 Z" fill="url(#goldLinear)" opacity="0.95" />
      <rect x="475" y="340" width="16" height="12" rx="2" transform="rotate(25 475 340)" fill="url(#goldLinear)" />
      <rect x="490" y="375" width="16" height="12" rx="2" transform="rotate(5 490 375)" fill="url(#goldLinear)" />
      <rect x="480" y="415" width="16" height="12" rx="2" transform="rotate(-20 480 415)" fill="url(#goldLinear)" />

      <!-- Circuit Interconnect Lines & Nodes -->
      <path d="M 435 475 L 475 475 L 495 445 L 530 445" fill="none" stroke="url(#navyLinear)" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" />
      <circle cx="475" cy="475" r="7" fill="#FFFFFF" stroke="url(#navyLinear)" stroke-width="5" />
      <circle cx="495" cy="445" r="7" fill="#FFFFFF" stroke="url(#navyLinear)" stroke-width="5" />
      <circle cx="530" cy="445" r="8" fill="url(#goldLinear)" stroke="url(#navyLinear)" stroke-width="4" />
    </g>

    <!-- Bottom Shield Point -->
    <path d="M 285 490 L 400 590 L 515 490 L 485 490 L 400 560 L 315 490 Z" fill="url(#navyLinear)" />
    <path d="M 330 490 L 400 550 L 470 490 L 450 490 L 400 530 L 350 490 Z" fill="url(#goldLinear)" />

    <!-- CENTRAL PROMINENT CHRISTIAN CROSS (Main Symbol) -->
    <g id="main-christian-cross">
      <!-- Golden Outer Cross Outline -->
      <path d="M 370 205 L 430 205 L 430 250 L 485 250 L 485 315 L 430 315 L 430 525 L 370 525 L 370 315 L 315 315 L 315 250 L 370 250 Z" 
            fill="none" stroke="url(#goldLinear)" stroke-width="14" stroke-linejoin="miter" />
      
      <!-- Navy Blue Inner Cross Core -->
      <path d="M 377 212 L 423 212 L 423 257 L 478 257 L 478 308 L 423 308 L 423 518 L 377 518 L 377 308 L 322 308 L 322 257 L 377 257 Z" 
            fill="url(#navyLinear)" stroke="#FFFFFF" stroke-width="3" />

      <!-- Center Inner Gold Inset Line -->
      <line x1="400" y1="225" x2="400" y2="505" stroke="url(#goldLinear)" stroke-width="3" stroke-linecap="round" />
      <line x1="335" y1="282" x2="465" y2="282" stroke="url(#goldLinear)" stroke-width="3" stroke-linecap="round" />
    </g>

  </g>

  <!-- TYPOGRAPHY / LOGO TEXT -->
  <g id="logo-text" transform="translate(0, 580)">
    <!-- GES-E-PRO -->
    <g text-anchor="middle">
      <text x="400" y="65" font-family="'Montserrat', 'Arial Black', 'Trebuchet MS', sans-serif" font-size="82" font-weight="900" letter-spacing="2">
        <tspan fill="#0C2340">GES</tspan>
        <tspan fill="#C59938">-</tspan>
        <tspan fill="#C59938">E</tspan>
        <tspan fill="#C59938">-</tspan>
        <tspan fill="#0C2340">PRO</tspan>
      </text>
    </g>

    <!-- GESTION ÉGLISE PROFESSIONNELLE -->
    <text x="400" y="115" text-anchor="middle" font-family="'Montserrat', 'Segoe UI', system-ui, sans-serif" font-size="24" font-weight="700" fill="#5C6675" letter-spacing="7">
      GESTION ÉGLISE PROFESSIONNELLE
    </text>
  </g>
</svg>`;

// Write SVG files
fs.writeFileSync(path.join(__dirname, 'public/church-logo.svg'), svgContent);
fs.writeFileSync(path.join(__dirname, 'public/icon.svg'), svgContent);

async function generatePngs() {
  const svgBuffer = Buffer.from(svgContent);

  // Generate church-logo.png (800x800)
  await sharp(svgBuffer)
    .resize(800, 800)
    .png()
    .toFile(path.join(__dirname, 'public/church-logo.png'));

  // Generate logo.png (800x800)
  await sharp(svgBuffer)
    .resize(800, 800)
    .png()
    .toFile(path.join(__dirname, 'public/logo.png'));

  // Generate icon.png (512x512)
  await sharp(svgBuffer)
    .resize(512, 512)
    .png()
    .toFile(path.join(__dirname, 'public/icon.png'));

  // Generate pwa-512x512.png
  await sharp(svgBuffer)
    .resize(512, 512)
    .png()
    .toFile(path.join(__dirname, 'public/pwa-512x512.png'));

  // Generate pwa-192x192.png
  await sharp(svgBuffer)
    .resize(192, 192)
    .png()
    .toFile(path.join(__dirname, 'public/pwa-192x192.png'));

  // Generate favicon.png (64x64)
  await sharp(svgBuffer)
    .resize(64, 64)
    .png()
    .toFile(path.join(__dirname, 'public/favicon.png'));

  // Generate apple-touch-icon.png (180x180)
  await sharp(svgBuffer)
    .resize(180, 180)
    .png()
    .toFile(path.join(__dirname, 'public/apple-touch-icon.png'));

  console.log('All logo and icon assets successfully generated!');
}

generatePngs().catch(console.error);

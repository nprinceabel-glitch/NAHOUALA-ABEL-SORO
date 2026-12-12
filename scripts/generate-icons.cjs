const sharp = require('sharp');
const path = require('path');
const fs = require('fs');

const inputPath = path.join(__dirname, '../src/assets/images/church_logo_1789518494568.jpg');
const publicDir = path.join(__dirname, '../public');

async function processIcons() {
  if (!fs.existsSync(inputPath)) {
    console.error('Input image not found at', inputPath);
    process.exit(1);
  }

  console.log('Processing input image:', inputPath);

  // 1. High-res church-logo.png (800x800)
  await sharp(inputPath)
    .resize(800, 800, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 1 } })
    .png({ quality: 100 })
    .toFile(path.join(publicDir, 'church-logo.png'));
  console.log('Created church-logo.png');

  // 2. Favicon (64x64)
  await sharp(inputPath)
    .resize(64, 64, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 1 } })
    .png()
    .toFile(path.join(publicDir, 'favicon.png'));
  console.log('Created favicon.png');

  // 3. Apple Touch Icon (180x180)
  await sharp(inputPath)
    .resize(180, 180, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 1 } })
    .png()
    .toFile(path.join(publicDir, 'apple-touch-icon.png'));
  console.log('Created apple-touch-icon.png');

  // 4. PWA 192x192
  await sharp(inputPath)
    .resize(192, 192, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 1 } })
    .png()
    .toFile(path.join(publicDir, 'pwa-192x192.png'));
  console.log('Created pwa-192x192.png');

  // 5. PWA 512x512
  await sharp(inputPath)
    .resize(512, 512, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 1 } })
    .png()
    .toFile(path.join(publicDir, 'pwa-512x512.png'));
  console.log('Created pwa-512x512.png');

  // 6. Maskable 512x512 (Android safe-zone 80% with white background)
  const innerSize = Math.round(512 * 0.8); // 410px
  const innerBuffer = await sharp(inputPath)
    .resize(innerSize, innerSize, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 1 } })
    .toBuffer();

  await sharp({
    create: {
      width: 512,
      height: 512,
      channels: 4,
      background: { r: 255, g: 255, b: 255, alpha: 1 },
    },
  })
    .composite([
      {
        input: innerBuffer,
        top: Math.round((512 - innerSize) / 2),
        left: Math.round((512 - innerSize) / 2),
      },
    ])
    .png()
    .toFile(path.join(publicDir, 'pwa-maskable-512x512.png'));
  console.log('Created pwa-maskable-512x512.png');

  // 7. Update icon.svg to embed the high-res PNG as data URI
  const logoBuffer = fs.readFileSync(path.join(publicDir, 'church-logo.png'));
  const base64Logo = logoBuffer.toString('base64');
  const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <rect width="512" height="512" fill="#ffffff" rx="80" />
  <image href="data:image/png;base64,${base64Logo}" width="480" height="480" x="16" y="16" />
</svg>`;
  fs.writeFileSync(path.join(publicDir, 'icon.svg'), svgContent, 'utf-8');
  console.log('Updated icon.svg');

  console.log('All icons generated successfully!');
}

processIcons().catch((err) => {
  console.error(err);
  process.exit(1);
});

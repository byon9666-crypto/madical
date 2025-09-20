// Generate app icons from the SVG using sharp and png-to-ico
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const toIco = require('png-to-ico');

async function ensureDir(dir) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

async function generate() {
  const srcSvg = path.join(__dirname, 'src', 'assets', 'icons', 'icon.svg');
  const outRendererIcons = path.join(__dirname, 'src', 'assets', 'icons');
  const outRootIcons = path.join(__dirname, 'assets', 'icons');

  await ensureDir(outRendererIcons);
  await ensureDir(outRootIcons);

  if (!fs.existsSync(srcSvg)) {
    console.error('Icon source SVG not found at', srcSvg);
    process.exit(1);
  }

  // Sizes commonly used
  const sizes = [16, 24, 32, 48, 64, 128, 256, 512];

  // Generate PNGs for renderer (we'll use 256 as main app icon)
  const pngPaths = [];
  for (const size of sizes) {
    const outPng = path.join(outRendererIcons, `icon-${size}.png`);
    await sharp(srcSvg).resize(size, size).png().toFile(outPng);
    pngPaths.push(outPng);
  }

  // Copy a default icon.png (256x256) for Electron BrowserWindow
  const icon256 = path.join(outRendererIcons, 'icon-256.png');
  const iconPng = path.join(outRendererIcons, 'icon.png');
  fs.copyFileSync(icon256, iconPng);

  // Create ICO in root assets for Windows installer
  const icoBuffer = await toIco([
    path.join(outRendererIcons, 'icon-16.png'),
    path.join(outRendererIcons, 'icon-24.png'),
    path.join(outRendererIcons, 'icon-32.png'),
    path.join(outRendererIcons, 'icon-48.png'),
    path.join(outRendererIcons, 'icon-64.png'),
    path.join(outRendererIcons, 'icon-128.png'),
    path.join(outRendererIcons, 'icon-256.png'),
  ]);
  const outIco = path.join(outRootIcons, 'icon.ico');
  fs.writeFileSync(outIco, icoBuffer);

  // Also drop a PNG at root assets for reference
  await ensureDir(path.join(__dirname, 'assets'));
  fs.copyFileSync(icon256, path.join(outRootIcons, 'icon.png'));

  console.log('Icons generated successfully:');
  console.log(' - Renderer PNGs at src/assets/icons');
  console.log(' - Windows ICO at assets/icons/icon.ico');
}

generate().catch(err => {
  console.error('Failed to generate icons:', err);
  process.exit(1);
});

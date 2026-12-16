import fs from 'fs';
import path from 'path';
import sharp from 'sharp';

const publicDir = path.resolve('public');
if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir, { recursive: true });
}

const sourceImagePath = path.resolve('public/assets/aistudio/IMG_________________c71c9306.jpg');

function buildMultiSizeIco(pngBuffersWithSizes) {
  const count = pngBuffersWithSizes.length;
  const headerSize = 6;
  const dirEntrySize = 16;
  const dataOffsetStart = headerSize + count * dirEntrySize;

  let currentOffset = dataOffsetStart;
  const entries = [];
  for (const { size, buffer } of pngBuffersWithSizes) {
    const dim = size >= 256 ? 0 : size;
    const entry = Buffer.alloc(dirEntrySize);
    entry.writeUInt8(dim, 0); // width (0 = 256)
    entry.writeUInt8(dim, 1); // height (0 = 256)
    entry.writeUInt8(0, 2); // colorCount
    entry.writeUInt8(0, 3); // reserved
    entry.writeUInt16LE(1, 4); // planes
    entry.writeUInt16LE(32, 6); // bitCount
    entry.writeUInt32LE(buffer.length, 8); // bytesInRes
    entry.writeUInt32LE(currentOffset, 12); // imageOffset
    entries.push(entry);
    currentOffset += buffer.length;
  }

  const header = Buffer.alloc(headerSize);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type 1 = ICO
  header.writeUInt16LE(count, 4);

  return Buffer.concat([header, ...entries, ...pngBuffersWithSizes.map((item) => item.buffer)]);
}

async function createCleanMasterPng() {
  if (!fs.existsSync(sourceImagePath)) {
    throw new Error(`Source icon not found at ${sourceImagePath}`);
  }

  // Extract the exact 1024x1024 squircle emblem from the uploaded asset
  const cropped = await sharp(sourceImagePath)
    .extract({ left: 17, top: 83, width: 1024, height: 1024 })
    .ensureAlpha()
    .toBuffer();

  // Apply crisp transparent rounded-squircle mask so outer corners are transparent (not white)
  const squircleMask = Buffer.from(
    `<svg width="1024" height="1024" xmlns="http://www.w3.org/2000/svg">
      <rect x="6" y="6" width="1012" height="1012" rx="244" ry="244" fill="#ffffff"/>
    </svg>`
  );

  return sharp(cropped)
    .composite([{ input: squircleMask, blend: 'dest-in' }])
    .png()
    .toBuffer();
}

async function createMaskablePng(cleanMasterBuffer) {
  // Resize emblem to 78% (400x400) inside 512x512 solid dark background (#141a21)
  // so Android adaptive/maskable circular/squircle cropping never clips the gold rim or text.
  const scaledEmblem = await sharp(cleanMasterBuffer)
    .resize(400, 400)
    .png()
    .toBuffer();

  return sharp({
    create: {
      width: 512,
      height: 512,
      channels: 4,
      background: { r: 20, g: 26, b: 33, alpha: 1 },
    },
  })
    .composite([{ input: scaledEmblem, gravity: 'center' }])
    .png()
    .toBuffer();
}

async function generateAll() {
  console.log('Preparing clean 1024x1024 master PNG from uploaded AQ Engineering emblem...');
  const cleanMaster = await createCleanMasterPng();

  console.log('Generating pwa-192x192.png...');
  await sharp(cleanMaster).resize(192, 192).png().toFile(path.join(publicDir, 'pwa-192x192.png'));

  console.log('Generating pwa-512x512.png...');
  await sharp(cleanMaster).resize(512, 512).png().toFile(path.join(publicDir, 'pwa-512x512.png'));

  console.log('Generating pwa-maskable-512x512.png (with safe-zone padding)...');
  const maskable512 = await createMaskablePng(cleanMaster);
  fs.writeFileSync(path.join(publicDir, 'pwa-maskable-512x512.png'), maskable512);

  console.log('Generating apple-touch-icon.png (180x180 opaque)...');
  const scaledApple = await sharp(cleanMaster).resize(164, 164).png().toBuffer();
  await sharp({
    create: {
      width: 180,
      height: 180,
      channels: 4,
      background: { r: 20, g: 26, b: 33, alpha: 1 },
    },
  })
    .composite([{ input: scaledApple, gravity: 'center' }])
    .png()
    .toFile(path.join(publicDir, 'apple-touch-icon.png'));

  console.log('Generating favicon PNGs...');
  await sharp(cleanMaster).resize(48, 48).png().toFile(path.join(publicDir, 'favicon-48x48.png'));
  await sharp(cleanMaster).resize(32, 32).png().toFile(path.join(publicDir, 'favicon.png'));

  console.log('Writing public/icon.svg...');
  const svgIconPng = await sharp(cleanMaster).resize(256, 256).png().toBuffer();
  const svgContent = `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256">\n  <image width="256" height="256" href="data:image/png;base64,${svgIconPng.toString('base64')}" />\n</svg>\n`;
  fs.writeFileSync(path.join(publicDir, 'icon.svg'), svgContent, 'utf-8');

  console.log('Generating multi-resolution Windows icon.ico & favicon.ico (16..256px)...');
  const icoSizes = [16, 24, 32, 48, 64, 128, 256];
  const icoPngs = await Promise.all(
    icoSizes.map(async (size) => ({
      size,
      buffer: await sharp(cleanMaster).resize(size, size).png().toBuffer(),
    }))
  );
  const icoBuffer = buildMultiSizeIco(icoPngs);
  fs.writeFileSync(path.join(publicDir, 'icon.ico'), icoBuffer);
  fs.writeFileSync(path.join(publicDir, 'favicon.ico'), icoBuffer);

  console.log('All icons generated successfully from the uploaded AQ Engineering emblem!');
}

generateAll().catch((err) => {
  console.error('Icon generation failed:', err);
  process.exit(1);
});

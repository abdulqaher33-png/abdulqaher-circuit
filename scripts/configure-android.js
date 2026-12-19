import fs from 'fs';
import path from 'path';
import sharp from 'sharp';

const androidResDir = path.resolve('android/app/src/main/res');
const manifestPath = path.resolve('android/app/src/main/AndroidManifest.xml');
const stringsXmlPath = path.join(androidResDir, 'values/strings.xml');
const buildGradlePath = path.resolve('android/app/build.gradle');
const publicIconPath = path.resolve('public/pwa-512x512.png');
const publicMaskablePath = path.resolve('public/pwa-maskable-512x512.png');

const MIPMAP_SIZES = {
  'mipmap-mdpi': { launcher: 48, foreground: 108 },
  'mipmap-hdpi': { launcher: 72, foreground: 162 },
  'mipmap-xhdpi': { launcher: 96, foreground: 216 },
  'mipmap-xxhdpi': { launcher: 144, foreground: 324 },
  'mipmap-xxxhdpi': { launcher: 192, foreground: 432 },
};

async function updateAndroidIcons() {
  if (!fs.existsSync(androidResDir)) {
    console.log('Skipping Android icon setup: android/app/src/main/res not found.');
    return;
  }

  const baseIcon = fs.existsSync(publicIconPath) ? fs.readFileSync(publicIconPath) : null;
  const maskableIcon = fs.existsSync(publicMaskablePath) ? fs.readFileSync(publicMaskablePath) : baseIcon;

  if (!baseIcon) {
    console.warn('Warning: public/pwa-512x512.png not found. Skipping mipmap generation.');
    return;
  }

  for (const [folder, sizes] of Object.entries(MIPMAP_SIZES)) {
    const dirPath = path.join(androidResDir, folder);
    fs.mkdirSync(dirPath, { recursive: true });

    // Standard square/rounded launcher icon
    await sharp(baseIcon)
      .resize(sizes.launcher, sizes.launcher)
      .png()
      .toFile(path.join(dirPath, 'ic_launcher.png'));

    // Circular masked launcher icon
    const circleMask = Buffer.from(
      `<svg width="${sizes.launcher}" height="${sizes.launcher}" xmlns="http://www.w3.org/2000/svg"><circle cx="${sizes.launcher / 2}" cy="${sizes.launcher / 2}" r="${sizes.launcher / 2}" fill="#fff"/></svg>`
    );
    await sharp(baseIcon)
      .resize(sizes.launcher, sizes.launcher)
      .composite([{ input: circleMask, blend: 'dest-in' }])
      .png()
      .toFile(path.join(dirPath, 'ic_launcher_round.png'));

    // Adaptive icon foreground (safe-zone padded)
    if (maskableIcon) {
      await sharp(maskableIcon)
        .resize(sizes.foreground, sizes.foreground)
        .png()
        .toFile(path.join(dirPath, 'ic_launcher_foreground.png'));
    }
  }

  // Ensure adaptive icon background color matches app emblem (#141a21)
  const bgValuesPath = path.join(androidResDir, 'values/ic_launcher_background.xml');
  fs.mkdirSync(path.dirname(bgValuesPath), { recursive: true });
  fs.writeFileSync(
    bgValuesPath,
    `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#141a21</color>\n</resources>\n`,
    'utf-8'
  );

  // Ensure Adaptive Icon XMLs for Android 8.0+ (API 26+)
  const anydpiDir = path.join(androidResDir, 'mipmap-anydpi-v26');
  fs.mkdirSync(anydpiDir, { recursive: true });
  const adaptiveXml = `<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n    <background android:drawable="@color/ic_launcher_background"/>\n    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>\n</adaptive-icon>\n`;
  fs.writeFileSync(path.join(anydpiDir, 'ic_launcher.xml'), adaptiveXml, 'utf-8');
  fs.writeFileSync(path.join(anydpiDir, 'ic_launcher_round.xml'), adaptiveXml, 'utf-8');

  console.log('Updated Android mipmap and adaptive launcher icons successfully.');
}

function updateStringsXml() {
  if (!fs.existsSync(stringsXmlPath)) {
    console.log('Skipping strings.xml update: file not found.');
    return;
  }

  let xml = fs.readFileSync(stringsXmlPath, 'utf-8');
  if (/<string name="app_name">.*?<\/string>/.test(xml)) {
    xml = xml.replace(
      /<string name="app_name">.*?<\/string>/,
      '<string name="app_name">دائرة عبدالقاهر</string>'
    );
  }
  if (/<string name="title_activity_main">.*?<\/string>/.test(xml)) {
    xml = xml.replace(
      /<string name="title_activity_main">.*?<\/string>/,
      '<string name="title_activity_main">دائرة عبدالقاهر</string>'
    );
  }
  fs.writeFileSync(stringsXmlPath, xml, 'utf-8');
  console.log('Updated android/app/src/main/res/values/strings.xml with app_name="دائرة عبدالقاهر".');
}

function updateBuildGradle() {
  if (!fs.existsSync(buildGradlePath)) {
    console.log('Skipping build.gradle update: file not found.');
    return;
  }

  let gradle = fs.readFileSync(buildGradlePath, 'utf-8');
  if (!gradle.includes('daera-abdulqaher')) {
    const outputConfig = `
    applicationVariants.all { variant ->
        variant.outputs.all { output ->
            def appTitle = "daera-abdulqaher"
            def ver = variant.versionName ?: "1.0"
            outputFileName = "\${appTitle}-\${variant.name}-\${ver}.apk"
        }
    }
`;
    gradle = gradle.replace(/android\s*\{/, `android {\n${outputConfig}`);
    fs.writeFileSync(buildGradlePath, gradle, 'utf-8');
    console.log('Configured custom APK output filename in android/app/build.gradle.');
  }
}

function updateAndroidManifest() {
  if (!fs.existsSync(manifestPath)) {
    console.log('Skipping AndroidManifest.xml update: file not found.');
    return;
  }

  let manifest = fs.readFileSync(manifestPath, 'utf-8');
  const permissionsToAdd = [];

  if (!manifest.includes('android.permission.READ_EXTERNAL_STORAGE')) {
    permissionsToAdd.push(
      '    <uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" android:maxSdkVersion="32" />'
    );
  }
  if (!manifest.includes('android.permission.WRITE_EXTERNAL_STORAGE')) {
    permissionsToAdd.push(
      '    <uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" android:maxSdkVersion="29" />'
    );
  }

  if (permissionsToAdd.length > 0 && manifest.includes('</manifest>')) {
    manifest = manifest.replace(
      '</manifest>',
      `${permissionsToAdd.join('\n')}\n</manifest>`
    );
  }

  if (!manifest.includes('android:requestLegacyExternalStorage')) {
    manifest = manifest.replace(
      '<application',
      '<application android:requestLegacyExternalStorage="true"'
    );
  }

  // Ensure Android 13-16 predictive back gesture routes to Capacitor @capacitor/app backButton listener
  if (!manifest.includes('android:enableOnBackInvokedCallback')) {
    manifest = manifest.replace(
      '<application',
      '<application android:enableOnBackInvokedCallback="false"'
    );
  }

  fs.writeFileSync(manifestPath, manifest, 'utf-8');
  console.log('Updated AndroidManifest.xml with external storage export permissions and back button compatibility.');
}

async function run() {
  await updateAndroidIcons();
  updateStringsXml();
  updateBuildGradle();
  updateAndroidManifest();
}

run().catch((err) => {
  console.error('Failed to configure Android project:', err);
  process.exit(1);
});

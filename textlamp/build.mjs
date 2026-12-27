// Makes Text Lamp.app, the helper for the lantern in the den, on a Mac with Apple's command line tools: node textlamp/build.mjs [folder to put it in]
// With --try it makes Text Lamp Try.app instead, which reads the database in TEXTLAMP_DB and not your messages. Set VITE_LINK as well, to a go-between of your own.
import { build } from 'vite'; import { execFileSync as go } from 'node:child_process'; import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { fileURLToPath } from 'node:url'; import { resolve } from 'node:path';
const here = fileURLToPath(new URL('.', import.meta.url)), args = process.argv.slice(2), test = args.includes('--try'), name = test ? 'Text Lamp Try' : 'Text Lamp', folder = resolve(args.find((a) => !a.startsWith('--')) || 'dist-mac'), temp = mkdtempSync(`${tmpdir()}/textlamp-`), app = `${temp}/${name}.app`, version = JSON.parse(readFileSync(`${here}../package.json`)).version;
for (const d of ['MacOS', 'Resources']) mkdirSync(`${app}/Contents/${d}`, { recursive: true });
const { output: [{ code }] } = [await build({ configFile: false, root: here, logLevel: 'error', build: { write: false, target: 'safari17', lib: { entry: `${here}page.js`, formats: ['iife'], name: 'page' } } })].flat()[0];
writeFileSync(`${app}/Contents/Resources/page.html`, readFileSync(`${here}page.html`, 'utf8').replace(/<script type="module".*<\/script>/, () => `<script>${code.replaceAll('</script', '<\\/script')}</script>`));
writeFileSync(`${app}/Contents/Info.plist`, `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>CFBundleIdentifier</key><string>com.runawayanchor.textlamp${test ? '.try' : ''}</string>
<key>CFBundleName</key><string>${name}</string>
<key>CFBundleExecutable</key><string>TextLamp</string>
<key>CFBundleIconFile</key><string>icon</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleShortVersionString</key><string>${version}</string>
<key>LSMinimumSystemVersion</key><string>14.0</string>
<key>NSHighResolutionCapable</key><true/>
<key>NSLocalNetworkUsageDescription</key><string>Text Lamp talks straight to your headset over your own Wi-Fi.</string>${test ? '\n<key>NSAppTransportSecurity</key><dict><key>NSAllowsLocalNetworking</key><true/></dict>' : ''}
</dict></plist>
`);
go('swiftc', ['-O', ...(test ? ['-D', 'TRY'] : []), `${here}main.swift`, '-o', `${app}/Contents/MacOS/TextLamp`], { stdio: 'inherit' });
go('sips', ['-s', 'format', 'icns', '-z', '512', '512', `${here}../public/ra-seal.png`, '--out', `${app}/Contents/Resources/icon.icns`], { stdio: 'ignore' });
go('xattr', ['-cr', app]); go('codesign', ['--force', '--sign', '-', app], { stdio: 'inherit' }); // put together out of the way: on a desktop that iCloud looks after, files get marks that signing won't have
mkdirSync(folder, { recursive: true }); rmSync(`${folder}/${name}.app`, { recursive: true, force: true }); go('ditto', [app, `${folder}/${name}.app`]); rmSync(temp, { recursive: true, force: true }); console.log(`${folder}/${name}.app`);

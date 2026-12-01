/**
 * postinstall.js
 * Runs automatically after `npm install`.
 *
 * On macOS, the Electron binary downloaded via npm sometimes gets a
 * quarantine/provenance extended attribute (com.apple.provenance) that
 * causes it to run as plain Node.js instead of Electron, breaking the app.
 *
 * This script strips those attributes automatically so the app always works
 * right after install — no manual fix needed.
 */

const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

if (process.platform !== 'darwin') {
  console.log('[postinstall] Skipping macOS fix (not on macOS).');
  process.exit(0);
}

const electronApp = path.join(
  __dirname,
  '..',
  'node_modules',
  'electron',
  'dist',
  'Electron.app'
);

if (!fs.existsSync(electronApp)) {
  console.warn('[postinstall] Electron.app not found — skipping fix.');
  process.exit(0);
}

try {
  execSync(`xattr -cr "${electronApp}"`, { stdio: 'pipe' });
  console.log('[postinstall] ✅ Electron.app quarantine attributes cleared (macOS fix applied).');
} catch (err) {
  console.warn('[postinstall] ⚠️  Could not clear Electron.app attributes:', err.message);
  console.warn('  If the app fails to launch, run manually: xattr -cr node_modules/electron/dist/Electron.app');
}

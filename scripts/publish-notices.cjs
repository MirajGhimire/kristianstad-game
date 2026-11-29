// Copy the actual installed runtime dependency license, not a reconstructed notice.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const out = path.join(root, 'dist', 'licenses');
const source = path.join(root, 'node_modules', 'three', 'LICENSE');
if (!fs.existsSync(source)) throw new Error('Missing installed Three.js license. Run npm ci before publishing.');
fs.mkdirSync(out, { recursive: true });
fs.copyFileSync(source, path.join(out, 'three-LICENSE.txt'));
for (const name of ['PRIVACY.md','THIRD_PARTY_NOTICES.md','COPYRIGHT.md','DISCLAIMER.md']) {
  fs.copyFileSync(path.join(root, name), path.join(root, 'dist', name));
}
console.log('Publication notices copied.');

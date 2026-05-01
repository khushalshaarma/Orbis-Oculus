const fs = require('fs');
const path = require('path');

function copyRecursive(src, dest) {
  if (!fs.existsSync(src)) return false;
  if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true });
  const items = fs.readdirSync(src);
  for (const it of items) {
    const s = path.join(src, it);
    const d = path.join(dest, it);
    const stat = fs.statSync(s);
    if (stat.isDirectory()) copyRecursive(s, d);
    else fs.copyFileSync(s, d);
  }
  return true;
}

const root = path.resolve(__dirname, '..');
const cesiumSource = path.join(root, 'node_modules', 'cesium', 'Build', 'Cesium');
const cesiumDest = path.join(root, 'public', 'cesium');

if (!fs.existsSync(cesiumSource)) {
  console.error('Cesium source not found at', cesiumSource);
  process.exit(1);
}

console.log('Copying Cesium assets from', cesiumSource, 'to', cesiumDest);
copyRecursive(cesiumSource, cesiumDest);
console.log('Done.');

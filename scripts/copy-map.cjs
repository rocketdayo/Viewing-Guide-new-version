const fs = require('fs');
const path = require('path');

const SOURCE = '校内マップ';
const TARGET = path.join('dist', 'map');

function copyDirectory(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const sourcePath = path.join(from, entry.name);
    const targetPath = path.join(to, entry.name);
    if (entry.isDirectory()) {
      copyDirectory(sourcePath, targetPath);
      continue;
    }
    if (entry.isFile()) {
      if (entry.name.toLowerCase().endsWith('.md')) continue;
      fs.copyFileSync(sourcePath, targetPath);
    }
  }
}

if (!fs.existsSync(SOURCE)) {
  console.log('校内マップ が見つからないためコピーをスキップしました');
  process.exit(0);
}

fs.rmSync(TARGET, { recursive: true, force: true });
copyDirectory(SOURCE, TARGET);
console.log('校内マップ を dist/map にコピーしました');

const fs = require('fs');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const deployDir = path.join(rootDir, 'deploy');

const requiredItems = [
  ['dist', 'dist'],
  ['package.json', 'package.json'],
  ['package-lock.json', 'package-lock.json'],
  ['.env', '.env'],
];

fs.rmSync(deployDir, { recursive: true, force: true });
fs.mkdirSync(deployDir, { recursive: true });

for (const [sourceName, targetName] of requiredItems) {
  const source = path.join(rootDir, sourceName);
  const target = path.join(deployDir, targetName);

  if (!fs.existsSync(source)) {
    throw new Error(`Missing deploy file: ${sourceName}`);
  }

  fs.cpSync(source, target, { recursive: true });
}

console.log(`Deploy artifact generated: ${deployDir}`);

import { copyFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const packageRoot = path.dirname(require.resolve('stockfish'));
const engineDirectory = path.join(packageRoot, 'bin');
const outputDirectory = path.join(root, 'public', 'engine');
const engineName = 'stockfish-19-lite-single';

mkdirSync(outputDirectory, { recursive: true });

for (const extension of ['js', 'wasm']) {
  const filename = `${engineName}.${extension}`;
  copyFileSync(path.join(engineDirectory, filename), path.join(outputDirectory, filename));
}

console.log(`Stockfish web engine ready in ${path.relative(root, outputDirectory)}`);

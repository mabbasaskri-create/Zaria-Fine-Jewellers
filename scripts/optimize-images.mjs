import { readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import sharp from 'sharp';

const root = resolve('public/images');
const TARGET = 10 * 1024;

function filesIn(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    return entry.isDirectory() ? filesIn(full) : /\.(jpe?g|png|webp)$/i.test(entry.name) ? [full] : [];
  });
}

const all = filesIn(root);
let totalBefore = 0;
let totalAfter = 0;

for (const file of all) {
  const before = statSync(file).size;
  totalBefore += before;
  const isProduct = file.includes(`${'\\'}products${'\\'}`) || file.includes('/products/');
  const maxDim = isProduct ? 620 : 900;
  const source = readFileSync(file);

  let chosen = null;
  for (const dim of [maxDim, Math.round(maxDim * 0.85), Math.round(maxDim * 0.7)]) {
    const resized = await sharp(source)
      .rotate()
      .resize({ width: dim, height: dim, fit: 'inside', withoutEnlargement: true })
      .toBuffer();

    let low = 30;
    let high = 84;
    let best = null;
    while (low <= high) {
      const q = Math.floor((low + high) / 2);
      const out = await sharp(resized)
        .jpeg({ quality: q, mozjpeg: true, progressive: true, chromaSubsampling: '4:2:0' })
        .toBuffer();
      if (out.length <= TARGET) {
        best = { out, q, dim };
        low = q + 1;
      } else {
        high = q - 1;
      }
    }
    if (best) {
      chosen = best;
      break;
    }
  }

  if (!chosen) {
    chosen = {
      out: await sharp(source)
        .rotate()
        .resize({ width: 480, height: 480, fit: 'inside', withoutEnlargement: true })
        .jpeg({ quality: 32, mozjpeg: true, progressive: true })
        .toBuffer(),
      q: 32,
      dim: 480,
    };
  }

  writeFileSync(file, chosen.out);
  totalAfter += chosen.out.length;
  console.log(
    `${file.replace(root + '\\', '')}: ${Math.round(before / 1024)} KB -> ${Math.round(chosen.out.length / 1024)} KB (q${chosen.q}, ${chosen.dim}px)`,
  );
}

console.log(`Total: ${Math.round(totalBefore / 1024)} KB -> ${Math.round(totalAfter / 1024)} KB`);

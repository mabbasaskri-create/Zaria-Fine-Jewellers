import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const fontsDir = path.resolve('public/fonts');
const css = await readFile(path.join(fontsDir, 'google-fonts.css'), 'utf8');
const blocks = css.split('/*').slice(1).map((part) => '/*' + part);
const keep = [];

for (const raw of blocks) {
  if (!/\/\*\s*latin\s*\*\//.test(raw)) continue;
  const family = raw.match(/font-family:\s*'([^']+)'/)?.[1];
  const style = raw.match(/font-style:\s*(\w+)/)?.[1];
  const weight = raw.match(/font-weight:\s*(\d+)/)?.[1];
  const url = raw.match(/url\((https:[^)]+\.woff2)\)/)?.[1];
  if (!family || !style || !weight || !url) continue;
  const slug = `${family.toLowerCase().replace(/\s+/g, '-')}-${weight}-${style}.woff2`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed ${url}: ${res.status}`);
  await writeFile(path.join(fontsDir, slug), Buffer.from(await res.arrayBuffer()));
  keep.push(`@font-face {
  font-family: '${family}';
  font-style: ${style};
  font-weight: ${weight};
  font-display: swap;
  src: url('/fonts/${slug}') format('woff2');
  unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD;
}`);
  console.log('saved', slug);
}

await writeFile(path.join(fontsDir, 'fonts.css'), keep.join('\n\n') + '\n');
console.log(`Wrote ${keep.length} font faces`);

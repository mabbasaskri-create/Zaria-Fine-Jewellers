import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';

const root = process.cwd();
const dist = resolve(root, 'dist');
const assets = resolve(dist, 'assets');

const files = readdirSync(assets);
const jsFile = files.find((name) => name.endsWith('.js'));
const cssFile = files.find((name) => name.endsWith('.css'));
if (!jsFile || !cssFile) {
  throw new Error('Build output is missing JS or CSS assets.');
}

let js = readFileSync(resolve(assets, jsFile), 'utf8');
let css = readFileSync(resolve(assets, cssFile), 'utf8');
const fontsCss = readFileSync(resolve(root, 'public/fonts/fonts.css'), 'utf8');
let html = readFileSync(resolve(dist, 'app.html'), 'utf8');

html = html
  .replace(/<link rel="stylesheet" href="\/fonts\/fonts\.css" \/>/, '')
  .replace(/<link\s+rel="preload"[\s\S]*?crossorigin\s*\/>/g, '')
  .replace(/<link rel="stylesheet" crossorigin href="\/assets\/[^"]+">/, () => `<style>\n${fontsCss}\n${css}\n</style>`)
  .replace(/<script type="module" crossorigin src="\/assets\/[^"]+"><\/script>/, () => `<script type="module">\n${js}\n</script>`);

const deployedHtml = html;

const localHtml = deployedHtml
  .replaceAll('"/images/', '"public/images/')
  .replaceAll("'/images/", "'public/images/")
  .replaceAll('`/images/', '`public/images/')
  .replaceAll('content="/images/', 'content="public/images/')
  .replaceAll('url(\'/fonts/', 'url(\'public/fonts/')
  .replaceAll('href="/favicon.svg"', 'href="public/favicon.svg"');

for (const [label, content] of [
  ['Standalone index.html', deployedHtml],
  ['Local preview index.html', localHtml],
]) {
  const residual = content.match(/.{0,50}(\/assets\/|src="\/src\/).{0,50}/g);
  if (residual) {
    console.error(label, 'residual references:', residual);
    throw new Error(`${label} still references external build assets.`);
  }
}

writeFileSync(resolve(root, 'index.html'), localHtml);
writeFileSync(resolve(dist, 'index.html'), deployedHtml);
console.log(`Local preview (${Math.round(localHtml.length / 1024)} KB) and deploy build (${Math.round(deployedHtml.length / 1024)} KB) written`);

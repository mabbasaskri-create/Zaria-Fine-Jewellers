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
let fontsCss = readFileSync(resolve(root, 'public/fonts/fonts.css'), 'utf8');
let html = readFileSync(resolve(dist, 'app.html'), 'utf8');

fontsCss = fontsCss.replace(/url\('\/fonts\//g, "url('public/fonts/");
css = css.replace(/url\('\/fonts\//g, "url('public/fonts/");
js = js
  .replaceAll('"/images/', '"public/images/')
  .replaceAll("'/images/", "'public/images/")
  .replaceAll('`/images/', '`public/images/');

html = html
  .replace(/<link rel="icon" type="image\/svg\+xml" href="\/favicon\.svg" \/>/, '<link rel="icon" type="image/svg+xml" href="public/favicon.svg" />')
  .replace(/<meta property="og:image" content="\/images\//, '<meta property="og:image" content="public/images/')
  .replace(/<link rel="stylesheet" href="\/fonts\/fonts\.css" \/>/, '')
  .replace(/<link\s+rel="preload"[\s\S]*?crossorigin\s*\/>/g, '')
  .replace(/<link rel="stylesheet" crossorigin href="\/assets\/[^"]+">/, () => `<style>\n${fontsCss}\n${css}\n</style>`)
  .replace(/<script type="module" crossorigin src="\/assets\/[^"]+"><\/script>/, () => `<script type="module">\n${js}\n</script>`);

const residual = html.match(/.{0,60}(\/assets\/|src="\/src\/).{0,60}/g);
if (residual) {
  console.error('Residual references:', residual);
  throw new Error('Standalone HTML still references external assets.');
}

writeFileSync(resolve(root, 'index.html'), html);
writeFileSync(resolve(dist, 'index.html'), html);
console.log('Standalone index.html written (' + Math.round(html.length / 1024) + ' KB)');

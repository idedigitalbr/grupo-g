import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const require = createRequire(import.meta.url);

/* Abre o Chromium (Playwright) com as fontes locais e devolve render(svg, largura, altura, qualidade) -> Buffer WebP. */
export async function openRenderer(fontsDir = process.env.FONTS_DIR ?? '/tmp/fonts/node_modules/@fontsource') {
  const { chromium } = require('playwright');
  const dir = join(tmpdir(), 'lojas-render');
  mkdirSync(dir, { recursive: true });
  const face = (family, pkg, weight) => `@font-face{font-family:'${family}';font-weight:${weight};src:url('file://${fontsDir}/${pkg}/files/${pkg}-latin-${weight}-normal.woff2') format('woff2')}`;
  const css = [
    ...[600, 700].map((w) => face('Playfair Display', 'playfair-display', w)),
    ...[600, 700].map((w) => face('Cormorant Garamond', 'cormorant-garamond', w)),
    ...[400, 700, 800].map((w) => face('Montserrat', 'montserrat', w)),
  ].join('\n');
  writeFileSync(join(dir, 'base.html'), `<!doctype html><meta charset="utf-8"><style>${css}html,body{margin:0;background:#fff}</style><body><div id="root"></div></body>`);
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--no-sandbox'] });
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  await page.goto(`file://${dir}/base.html`);
  await page.evaluate(() => Promise.all(['700 20px "Playfair Display"', '700 20px "Cormorant Garamond"', '700 20px Montserrat', '600 20px Montserrat', '800 20px Montserrat'].map((f) => document.fonts.load(f))));
  return {
    async render(svg, width, height, quality = 0.78, outWidth = width) {
      await page.setViewportSize({ width, height });
      await page.evaluate((markup) => { document.getElementById('root').innerHTML = markup; }, svg);
      const png = await page.screenshot({ clip: { x: 0, y: 0, width, height }, type: 'png' });
      const b64 = await page.evaluate(async ({ data, q, ow }) => {
        const bin = Uint8Array.from(atob(data), (ch) => ch.charCodeAt(0));
        const bmp = await createImageBitmap(new Blob([bin], { type: 'image/png' }));
        const canvas = document.createElement('canvas');
        canvas.width = ow; canvas.height = Math.round(bmp.height * ow / bmp.width);
        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
        return canvas.toDataURL('image/webp', q).split(',')[1];
      }, { data: png.toString('base64'), q: quality, ow: outWidth });
      return Buffer.from(b64, 'base64');
    },
    async png(svg, width, height) {
      await page.setViewportSize({ width, height });
      await page.evaluate((markup) => { document.getElementById('root').innerHTML = markup; }, svg);
      return page.screenshot({ clip: { x: 0, y: 0, width, height }, type: 'png' });
    },
    close: () => browser.close(),
  };
}

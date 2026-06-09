// One-shot: rasterize assets/brand/mnm-icon.svg into the app PNG assets.
// Requires @resvg/resvg-js available at RESVG_MODULE (set by the caller).
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const resvgUrl = pathToFileURL(process.env.RESVG_MODULE).href;
const { Resvg } = await import(resvgUrl);

const base = new URL('../', import.meta.url);
const svg = readFileSync(new URL('assets/brand/mnm-icon.svg', base), 'utf8');

// Load Georgia bold-italic explicitly so the icon matches the preview bar's
// font face exactly, instead of relying on resvg's system-font matching.
const GEORGIA_BOLD_ITALIC = 'C:/Windows/Fonts/georgiaz.ttf';

function render(outPath, size) {
  const r = new Resvg(svg, {
    fitTo: { mode: 'width', value: size },
    font: { fontFiles: [GEORGIA_BOLD_ITALIC], loadSystemFonts: false, defaultFontFamily: 'Georgia' },
  });
  writeFileSync(new URL(`assets/${outPath}`, base), r.render().asPng());
  console.log(`OK ${outPath} ${size}`);
}

render('icon.png', 1024);
render('adaptive-icon.png', 1024);
render('splash-icon.png', 1024);
render('splash.png', 1024);
render('favicon.png', 48);

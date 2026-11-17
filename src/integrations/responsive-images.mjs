// Nakon izgradnje: za svaku fotografiju iz /img i /radovi napravi manje inačice
// (480 i 800 px širine) i dopiše srcset i sizes u HTML, da mobitel ne skida
// fotografije namijenjene velikom ekranu. Izvorne datoteke ostaju kakve jesu.
import { readdir, readFile, writeFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const WIDTHS = [480, 800];
const DIRS = ['img', 'radovi'];
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);

// Koliko je fotografija široka na ekranu, prema klasi slike ili najbližeg spremnika.
const SIZES = [
  ['tall', '(max-width: 760px) calc(100vw - 40px), 560px'],
  ['shot', '(max-width: 760px) calc(100vw - 40px), 560px'],
  ['small', '(max-width: 760px) 50vw, 300px'],
  ['wide', '(max-width: 980px) 50vw, 280px'],
  ['gallery', '(max-width: 980px) 50vw, 370px'],
  ['svc', '(max-width: 760px) 104px, 560px'],
  ['build', '(max-width: 760px) 50vw, 280px'],
  ['swatches', '(max-width: 760px) 33vw, 180px'],
  ['duo', '(max-width: 900px) 50vw, 340px'],
  ['about', '(max-width: 760px) 100vw, 480px'],
  ['equip', '(max-width: 760px) 100vw, 560px'],
  ['prose', '(max-width: 900px) 100vw, 700px'],
];
const DEFAULT_SIZES = '(max-width: 760px) 100vw, 50vw';

async function walk(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walk(p)));
    else out.push(p);
  }
  return out;
}

function sizesFor(stack, imgClasses) {
  const chain = [imgClasses, ...[...stack].reverse()];
  for (const classes of chain) {
    for (const [cls, sizes] of SIZES) if (classes.includes(cls)) return sizes;
  }
  return DEFAULT_SIZES;
}

const classesOf = (attrs) => (attrs.match(/class="([^"]*)"/)?.[1] ?? '').split(/\s+/);

function rewrite(html, variants) {
  const stack = [];
  return html.replace(/<(\/?)([a-zA-Z][\w-]*)([^>]*)>/g, (tag, close, name, attrs) => {
    name = name.toLowerCase();
    if (close) {
      const i = stack.map((s) => s.name).lastIndexOf(name);
      if (i >= 0) stack.length = i;
      return tag;
    }
    if (name !== 'img') {
      if (!VOID.has(name) && !attrs.trim().endsWith('/')) stack.push({ name, classes: classesOf(attrs) });
      return tag;
    }
    const src = attrs.match(/src="([^"]+)"/)?.[1];
    const v = src && variants.get(src);
    if (!v || /srcset=/.test(attrs)) return tag;
    const srcset = [...v.map((w) => `${src.replace(/\.webp$/, `-${w}.webp`)} ${w}w`), `${src} ${v.full}w`].join(', ');
    const sizes = sizesFor(stack.map((s) => s.classes), classesOf(attrs));
    const extra = ` srcset="${srcset}" sizes="${sizes}"${/decoding=|fetchpriority=/.test(attrs) ? '' : ' decoding="async"'}`;
    return tag.replace(/\s*\/?>$/, `${extra}>`);
  });
}

export default function responsiveImages() {
  return {
    name: 'responsive-images',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        const variants = new Map();
        let made = 0;
        for (const d of DIRS) {
          let files;
          try { files = await readdir(join(root, d)); } catch { continue; }
          for (const f of files) {
            if (!f.endsWith('.webp') || /-\d+\.webp$/.test(f)) continue;
            const path = join(root, d, f);
            const { width } = await sharp(path).metadata();
            const ws = WIDTHS.filter((w) => w < width * 0.9);
            if (!ws.length) continue;
            for (const w of ws) {
              await sharp(path).resize({ width: w }).webp({ quality: 74 }).toFile(path.replace(/\.webp$/, `-${w}.webp`));
              made++;
            }
            variants.set(`/${d}/${f}`, Object.assign(ws, { full: width }));
          }
        }
        const pages = (await walk(root)).filter((p) => p.endsWith('.html'));
        for (const p of pages) {
          const html = await readFile(p, 'utf8');
          const out = rewrite(html, variants);
          if (out !== html) await writeFile(p, out);
        }
        logger.info(`${made} manjih inačica fotografija, srcset u ${pages.length} stranica`);
      },
    },
  };
}

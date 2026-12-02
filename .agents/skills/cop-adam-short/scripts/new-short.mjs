#!/usr/bin/env node
// scripts/new-short.mjs — Yeni, tam bagimsiz bir Short projesi iskeleti olusturur (veya mevcut projenin motorunu gunceller).
// Secilebilir tarz destegi: --style cop-adam (varsayilan, Rick's Clips) | --style roblox
// Three.js + 3B Motor dosyalari + gomulu NotoSans-Black 900 fontunu projects/<slug>/ altina kopyalar.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../../../..');

const rawArgs = process.argv.slice(2);
const positional = [];
let style = 'cop-adam';

for (let i = 0; i < rawArgs.length; i++) {
  const a = rawArgs[i];
  if (a === '--style' && rawArgs[i + 1]) {
    style = rawArgs[i + 1].toLowerCase().trim();
    i++;
  } else if (a.startsWith('--style=')) {
    style = a.slice('--style='.length).toLowerCase().trim();
  } else if (!a.startsWith('--')) {
    positional.push(a);
  }
}

const VALID_STYLES = new Set(['cop-adam', 'roblox', 'minecraft', 'tarih']);
if (!VALID_STYLES.has(style)) {
  console.error(`Gecersiz tarz: "${style}". Desteklenen tarzlar: cop-adam, roblox, minecraft, tarih`);
  process.exit(1);
}

const slug = positional[0];
const duration = Number(positional[1]) || 60;

if (!slug) {
  console.error('Kullanim: node new-short.mjs <proje-adi> [sure-saniye] [--style cop-adam|roblox|minecraft|tarih]');
  process.exit(1);
}

const projectDir = path.join(repoRoot, 'projects', slug);
const libDir = path.join(projectDir, 'lib');
const engineTarget = path.join(libDir, 'engine');
const assetsDir = path.join(projectDir, 'assets');
const fontsTarget = path.join(assetsDir, 'fonts');

fs.mkdirSync(engineTarget, { recursive: true });
fs.mkdirSync(fontsTarget, { recursive: true });

// 1. Three.js ESM paketini kopyala (hyperframes static server sandbox uyumu)
const threeBuild = path.join(repoRoot, 'node_modules', 'three', 'build');
for (const file of ['three.module.js', 'three.core.js']) {
  const src = path.join(threeBuild, file);
  if (!fs.existsSync(src)) {
    throw new Error(`Three.js bulunamadi (${src}). Once proje kokunde 'npm install' calistirin.`);
  }
  fs.copyFileSync(src, path.join(libDir, file));
}

// 2. Tum 3B motor dosyalarini kopyala (cop-adam + roblox + styles)
const engineSrc = path.join(repoRoot, 'engine');
for (const entry of fs.readdirSync(engineSrc, { withFileTypes: true })) {
  if (entry.isFile() && entry.name.endsWith('.js')) {
    fs.copyFileSync(path.join(engineSrc, entry.name), path.join(engineTarget, entry.name));
  }
}

// 3. Gomulu 900-Black altyazi fontunu assets/fonts/ altina kopyala (@font-face kontrati!)
const fontSrc = path.join(engineSrc, 'fonts', 'NotoSans-Black.ttf');
if (fs.existsSync(fontSrc)) {
  fs.copyFileSync(fontSrc, path.join(fontsTarget, 'NotoSans-Black.ttf'));
}

// 4. Proje tarz bilgisini kaydet (yoksa veya --style acikca verildiyse)
const styleMetaPath = path.join(projectDir, 'style.json');
const styleExplicit = rawArgs.some((a) => a === '--style' || a.startsWith('--style='));
if (!fs.existsSync(styleMetaPath) || styleExplicit) {
  fs.writeFileSync(styleMetaPath, JSON.stringify({ style }, null, 2) + '\n', 'utf8');
} else {
  try {
    const saved = JSON.parse(fs.readFileSync(styleMetaPath, 'utf8'));
    if (saved?.style && VALID_STYLES.has(saved.style)) style = saved.style;
  } catch {}
}

// 5. Baslangic dosyalari (yoksa olustur — mevcut proje guncelleniyorsa uzerine yazmaz!)
const bgHex = style === 'roblox' ? '#2a8fff' : style === 'minecraft' ? '#76b5ff' : style === 'tarih' ? '#1b1411' : '#11131a';
const label = style === 'roblox' ? 'Roblox Short' : style === 'minecraft' ? 'Minecraft Short' : style === 'tarih' ? 'Tarihi Hikâye Short' : 'Cop Adam Short';

const indexPath = path.join(projectDir, 'index.html');
if (!fs.existsSync(indexPath)) {
  fs.writeFileSync(indexPath, `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <title>${slug} — ${label}</title>
  <style>
    @font-face {
      font-family: 'RCBlack';
      src: url('./assets/fonts/NotoSans-Black.ttf') format('truetype');
      font-weight: 900;
      font-style: normal;
      font-display: block;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { width: 100%; height: 100%; overflow: hidden; background: ${bgHex}; }
    #root { position: relative; width: 100%; height: 100%; overflow: hidden; }
  </style>
</head>
<body>
  <div id="root" data-composition-id="main" data-start="0" data-duration="${duration}" data-width="1080" data-height="1920">
    <!-- Seslendirme, BGM ve SFX <audio> etiketleri buraya eklenir -->
  </div>
  <script>
    window.__timelines = window.__timelines || {};
    window.__timelines["main"] = {
      _t: 0,
      _d: ${duration},
      duration() { return this._d; },
      time(t) { if (t === undefined) return this._t; this._t = t; if (window.__rcDirector) window.__rcDirector.renderAt(t); return this; },
      seek(t) { return this.time(t); },
      pause() { return this; },
      progress(p) { return p === undefined ? this._t / this._d : this.time(p * this._d); }
    };
  </script>
  <script type="module" src="./scene.js"></script>
</body>
</html>
`, 'utf8');
}

const captionsJs = path.join(projectDir, 'captions.js');
if (!fs.existsSync(captionsJs)) {
  fs.writeFileSync(captionsJs, `export const VOICE_DURATION = ${duration};\nexport const CAPTIONS = [];\n`, 'utf8');
}

console.log(`Proje hazir / motor guncellendi (${style}): ${path.relative(repoRoot, projectDir)}`);
console.log(`Motor + Three.js -> ${path.relative(repoRoot, libDir)}, Font -> ${path.relative(repoRoot, fontsTarget)}`);

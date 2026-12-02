// engine/minecraft-textures.js — Prosedurel 16x16 Keskin Piksel Blok Dokulari (NearestFilter) & 3B Voksel Sprite Ureticisi
// Referans Minecraft animasyonlarindaki gibi sifir bulaniklikli (crisp pixel-art) blok yuzeyleri ve 3B kabartmali voksel esyalar uretir.
import * as THREE from '../three.module.js';
import { createRng } from './toon.js';

const _texCache = new Map();
const _blockMatCache = new Map();

/**
 * 16x16 (veya ozel boyutlu) keskin piksel CanvasTexture uretir.
 * NearestFilter + generateMipmaps=false ile pikseller her mesafede jilet gibi keskin kalir!
 */
export function createPixelTexture(key, size, drawFn, opts = {}) {
  const {
    repeatX = 1,
    repeatY = 1,
    wrap = false,
  } = opts;
  const cacheKey = `${key}_${size}_${repeatX}_${repeatY}_${wrap ? 1 : 0}`;
  if (_texCache.has(cacheKey)) return _texCache.get(cacheKey);

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  drawFn(ctx, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  if (wrap || repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  _texCache.set(cacheKey, tex);
  return tex;
}

function px(ctx, x, y, color, w = 1, h = 1) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function pick(rng, palette) {
  return palette[Math.floor(rng() * palette.length)];
}

function fillNoise(ctx, size, palette, seed) {
  const rng = createRng(seed);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      px(ctx, x, y, pick(rng, palette));
    }
  }
}

// ============================================================================
// 16x16 OTANTIK MINECRAFT BLOK DOKU CIZICILERI
// ============================================================================
const FACE_DRAWERS = {
  grass_top(ctx, s) {
    // Referans ref_02.png'deki canli, gunesli yesil cimen tonlari!
    const pal = ['#5ca627', '#67b62e', '#72c235', '#7ecc3d', '#549a22', '#6bb831', '#85d144'];
    fillNoise(ctx, s, pal, 101);
    const rng = createRng(102);
    // Yatay ufak cim kumeleri
    for (let i = 0; i < 18; i++) {
      const x = Math.floor(rng() * (s - 1));
      const y = Math.floor(rng() * s);
      px(ctx, x, y, rng() > 0.5 ? '#88d648' : '#4a8b1d', 2, 1);
    }
  },

  dirt(ctx, s) {
    const pal = ['#7a5233', '#865b3a', '#6d472b', '#926542', '#734d30', '#5e3c23'];
    fillNoise(ctx, s, pal, 201);
    const rng = createRng(202);
    for (let i = 0; i < 10; i++) {
      px(ctx, Math.floor(rng() * s), Math.floor(rng() * s), '#9b7b62'); // ufak tas tanecikleri
    }
  },

  grass_side(ctx, s) {
    FACE_DRAWERS.dirt(ctx, s);
    const rng = createRng(205);
    const greens = ['#5ca627', '#6ec033', '#7ecf3f', '#4e9120'];
    for (let x = 0; x < s; x++) {
      const depth = 2 + Math.floor(rng() * 3);
      for (let y = 0; y < depth; y++) {
        px(ctx, x, y, pick(rng, greens));
      }
      // Cim sacagi altinda hafif golge pikseli
      px(ctx, x, depth, '#54351e');
    }
  },

  grass_path_top(ctx, s) {
    // Referans ref_06.png'deki sicak altin-okre koy yolu!
    const pal = ['#c89b44', '#d4a84f', '#ba8d3a', '#deb55c', '#ae8131', '#c1943f'];
    fillNoise(ctx, s, pal, 251);
    const rng = createRng(252);
    for (let i = 0; i < 14; i++) {
      px(ctx, Math.floor(rng() * (s - 1)), Math.floor(rng() * s), '#a1752a', 2, 1);
    }
  },

  cobblestone(ctx, s) {
    // Referans ref_05.png, ref_09.png, ref_13.png'deki yuksek kontrastli tas blok!
    px(ctx, 0, 0, '#50565c', s, s);
    const stones = [
      [1, 1, 5, 3, '#8c949c'], [7, 1, 4, 4, '#767f87'], [12, 1, 3, 3, '#9da5ad'],
      [1, 5, 4, 4, '#6e767e'], [6, 6, 5, 3, '#9aa2aa'], [12, 5, 3, 4, '#7d858d'],
      [1, 10, 6, 4, '#889098'], [8, 10, 4, 5, '#6a727a'], [13, 10, 2, 4, '#929aa2'],
      [0, 14, 5, 2, '#737b83'], [6, 14, 5, 2, '#8b939b'], [12, 14, 4, 2, '#626a72'],
    ];
    const rng = createRng(301);
    for (const [x, y, w, h, base] of stones) {
      px(ctx, x, y, base, w, h);
      // Ust-sol aydinlik kenar, alt-sag koyu golge
      px(ctx, x, y, '#b2bac2', w, 1);
      px(ctx, x, y + h - 1, '#5d656d', w, 1);
      if (rng() > 0.35) px(ctx, x + 1, y + 1, '#a5adb5', Math.max(1, w - 2), 1);
    }
    for (let i = 0; i < 20; i++) {
      const gx = Math.floor(rng() * s);
      const gy = Math.floor(rng() * s);
      px(ctx, gx, gy, rng() > 0.5 ? '#a9b1b9' : '#4a5056');
    }
  },

  mossy_cobblestone(ctx, s) {
    FACE_DRAWERS.cobblestone(ctx, s);
    const rng = createRng(312);
    const moss = ['#4c8a28', '#5fa232', '#3d721f', '#72b63f'];
    for (let i = 0; i < 36; i++) {
      const x = Math.floor(rng() * s);
      const y = Math.floor(rng() * s);
      px(ctx, x, y, pick(rng, moss));
    }
  },

  stone(ctx, s) {
    const pal = ['#7a7f85', '#858b91', '#6e7379', '#8f959b', '#757a80'];
    fillNoise(ctx, s, pal, 330);
    const rng = createRng(331);
    for (let i = 0; i < 12; i++) {
      px(ctx, Math.floor(rng() * (s - 2)), Math.floor(rng() * s), rng() > 0.5 ? '#969ca2' : '#63686e', 3, 1);
    }
  },

  stone_bricks(ctx, s) {
    const pal = ['#82888e', '#8b9197', '#777d83', '#949aa0'];
    fillNoise(ctx, s, pal, 340);
    // Yatay harc cizgileri
    px(ctx, 0, 7, '#585e64', s, 1);
    px(ctx, 0, 15, '#585e64', s, 1);
    px(ctx, 0, 0, '#9fa5ab', s, 1);
    px(ctx, 0, 8, '#9fa5ab', s, 1);
    // Dikey harc derzleri (sasirtmali tugla)
    px(ctx, 7, 0, '#585e64', 1, 7);
    px(ctx, 15, 8, '#585e64', 1, 7);
    px(ctx, 3, 8, '#585e64', 1, 7);
  },

  oak_planks(ctx, s) {
    // Referans ref_05.png, ref_09.png, ref_13.png'deki sicak bal-mese tahtasi!
    const rows = [
      ['#ba8a4c', '#c69554', '#ad7d40', '#cf9e5d'],
      ['#b08043', '#be8e4f', '#a37338', '#c89858'],
      ['#c29252', '#ce9d5c', '#b48446', '#d6a665'],
      ['#b68648', '#c39353', '#a8783c', '#cb9b5a'],
    ];
    const rng = createRng(401);
    for (let b = 0; b < 4; b++) {
      const y0 = b * 4;
      const pal = rows[b];
      for (let dy = 0; dy < 4; dy++) {
        for (let x = 0; x < s; x++) {
          px(ctx, x, y0 + dy, pick(rng, pal));
        }
      }
      // Tahta arasi koyu oluk + ust parlak kenar
      px(ctx, 0, y0 + 3, '#7b5326', s, 1);
      px(ctx, 0, y0, '#d8aa6a', s, 1);
      // Dikey tahta ek yeri
      const seamX = (b * 5 + 3) % s;
      px(ctx, seamX, y0, '#7b5326', 1, 4);
      // Kucuk koyu civi pikseli
      px(ctx, (seamX + 1) % s, y0 + 1, '#68441e', 1, 1);
    }
  },

  spruce_planks(ctx, s) {
    const rng = createRng(411);
    const pal = ['#74512e', '#7f5a35', '#684726', '#89633c'];
    for (let b = 0; b < 4; b++) {
      const y0 = b * 4;
      for (let dy = 0; dy < 4; dy++) {
        for (let x = 0; x < s; x++) px(ctx, x, y0 + dy, pick(rng, pal));
      }
      px(ctx, 0, y0 + 3, '#4a3119', s, 1);
      px(ctx, 0, y0, '#916a42', s, 1);
      px(ctx, (b * 6 + 2) % s, y0, '#4a3119', 1, 4);
    }
  },

  oak_log_side(ctx, s) {
    // Referans ref_03.png & ref_05.png'deki dikey cizgili koyu mese kabugu!
    const rng = createRng(420);
    const cols = ['#5d4324', '#6b4d2a', '#4f381d', '#785732', '#443018', '#634727'];
    for (let x = 0; x < s; x++) {
      const colBase = cols[x % cols.length];
      for (let y = 0; y < s; y++) {
        const r = rng();
        if (r < 0.28) px(ctx, x, y, '#3f2b14');
        else if (r < 0.55) px(ctx, x, y, colBase);
        else px(ctx, x, y, pick(rng, cols));
      }
    }
  },

  oak_log_top(ctx, s) {
    // Referans ref_03.png sol ustteki ikonik ic ice kare agac halkalari!
    px(ctx, 0, 0, '#5a3f21', s, s);
    px(ctx, 1, 1, '#c49b62', 14, 14);
    px(ctx, 2, 2, '#b38950', 12, 12);
    px(ctx, 3, 3, '#976f3d', 10, 10);
    px(ctx, 4, 4, '#c2985e', 8, 8);
    px(ctx, 5, 5, '#ab8149', 6, 6);
    px(ctx, 6, 6, '#896233', 4, 4);
    px(ctx, 7, 7, '#b98f56', 2, 2);
  },

  oak_leaves(ctx, s) {
    // Zengin cok tonlu yaprak kumeleri (ref_03.png arka plan!)
    const rng = createRng(450);
    const pal = ['#2d6b1c', '#3b8324', '#499c2d', '#245815', '#58b038', '#1d4910'];
    fillNoise(ctx, s, pal, 451);
    for (let i = 0; i < 28; i++) {
      const x = Math.floor(rng() * (s - 1));
      const y = Math.floor(rng() * (s - 1));
      px(ctx, x, y, rng() > 0.45 ? '#1b410f' : '#63be40', 2, 1);
    }
  },

  spruce_leaves(ctx, s) {
    const pal = ['#204f2c', '#296137', '#1a4224', '#337342', '#16381e'];
    fillNoise(ctx, s, pal, 460);
  },

  terracotta_peach(ctx, s) {
    // Referans ref_09.png & ref_19.png'deki pembe-krem sicak siva duvar!
    const pal = ['#e3beb3', '#e8c5ba', '#dcb6aa', '#edd0c6'];
    fillNoise(ctx, s, pal, 501);
  },

  terracotta_cream(ctx, s) {
    const pal = ['#e6d5bc', '#ecddc6', '#decba8', '#f2e5cf'];
    fillNoise(ctx, s, pal, 505);
  },

  white_wool(ctx, s) {
    const pal = ['#eef0f2', '#e4e7ea', '#f6f7f9', '#dadfe3'];
    fillNoise(ctx, s, pal, 510);
  },

  red_wool(ctx, s) {
    const pal = ['#b82924', '#c9332d', '#a5221d', '#d63f38'];
    fillNoise(ctx, s, pal, 512);
  },

  blue_wool(ctx, s) {
    const pal = ['#2e52a8', '#385fc0', '#264691', '#426bd0'];
    fillNoise(ctx, s, pal, 514);
  },

  yellow_wool(ctx, s) {
    const pal = ['#e8ba26', '#f4c935', '#d6a81c', '#fbd648'];
    fillNoise(ctx, s, pal, 516);
  },

  gold_ore(ctx, s) {
    FACE_DRAWERS.stone(ctx, s);
    // Parlak altin damarlari!
    const spots = [
      [3, 3, 2, 2], [4, 4, 2, 1], [10, 2, 3, 2], [11, 4, 2, 1],
      [2, 10, 3, 2], [4, 11, 2, 2], [9, 9, 3, 3], [11, 11, 2, 2],
    ];
    for (const [x, y, w, h] of spots) {
      px(ctx, x, y, '#c78c16', w, h);
      px(ctx, x, y, '#ffe548', Math.max(1, w - 1), 1);
      px(ctx, x + 1, y + 1, '#f5ba22', 1, 1);
    }
  },

  gold_block(ctx, s) {
    // Ikonik cerceveli parlak altin blok!
    px(ctx, 0, 0, '#d69718', s, s);
    px(ctx, 1, 1, '#f8cc2c', 14, 14);
    px(ctx, 2, 2, '#ffdf4d', 12, 12);
    px(ctx, 3, 3, '#f6c322', 10, 10);
    // Sol-ust parlama cizgisi
    px(ctx, 1, 1, '#fff394', 13, 1);
    px(ctx, 1, 1, '#fff394', 1, 13);
    px(ctx, 3, 3, '#ffe96e', 6, 2);
    // Sag-alt golge cerceve
    px(ctx, 1, 14, '#b87a10', 14, 1);
    px(ctx, 14, 1, '#b87a10', 1, 14);
    const rng = createRng(601);
    for (let i = 0; i < 16; i++) {
      px(ctx, 3 + Math.floor(rng() * 10), 3 + Math.floor(rng() * 10), rng() > 0.5 ? '#ffea75' : '#e0a519');
    }
  },

  emerald_block(ctx, s) {
    // Parlak zumrut blok (ref_06.png zumrut tonu!)
    px(ctx, 0, 0, '#137a3b', s, s);
    px(ctx, 1, 1, '#1cb857', 14, 14);
    px(ctx, 2, 2, '#2be06f', 12, 12);
    px(ctx, 4, 4, '#59f58f', 8, 8);
    px(ctx, 5, 5, '#9affba', 4, 4);
    px(ctx, 1, 14, '#0c5c2b', 14, 1);
    px(ctx, 14, 1, '#0c5c2b', 1, 14);
  },

  iron_block(ctx, s) {
    px(ctx, 0, 0, '#9fa5ab', s, s);
    px(ctx, 1, 1, '#d9dee3', 14, 14);
    px(ctx, 2, 2, '#e6ebef', 12, 12);
    px(ctx, 1, 1, '#ffffff', 13, 1);
    px(ctx, 1, 1, '#ffffff', 1, 13);
    px(ctx, 1, 14, '#8a9198', 14, 1);
    px(ctx, 14, 1, '#8a9198', 1, 14);
    // Kose percinleri
    px(ctx, 2, 2, '#9fa5ab'); px(ctx, 13, 2, '#9fa5ab');
    px(ctx, 2, 13, '#9fa5ab'); px(ctx, 13, 13, '#9fa5ab');
  },

  bedrock(ctx, s) {
    const pal = ['#2a2c30', '#484c52', '#1c1e22', '#646a72', '#383c42', '#141619'];
    fillNoise(ctx, s, pal, 640);
  },

  sand(ctx, s) {
    const pal = ['#dfd29b', '#e7dcab', '#d5c68b', '#ede4b8', '#cbb97b'];
    fillNoise(ctx, s, pal, 650);
  },

  gravel(ctx, s) {
    const pal = ['#7e7a78', '#8e8a87', '#6c6866', '#9b9692', '#625e5c'];
    fillNoise(ctx, s, pal, 660);
  },

  water(ctx, s) {
    const pal = ['#2678d9', '#3188eb', '#1e69c4', '#4097f5', '#2a7fe0'];
    fillNoise(ctx, s, pal, 670);
    const rng = createRng(671);
    for (let i = 0; i < 12; i++) {
      px(ctx, Math.floor(rng() * (s - 2)), Math.floor(rng() * s), '#7cc4ff', 3, 1);
    }
  },

  bookshelf_side(ctx, s) {
    // Ust & alt mese tahta raf + renkli piksel kitap sirtlari!
    FACE_DRAWERS.oak_planks(ctx, s);
    px(ctx, 0, 2, '#3a2414', s, 5);
    px(ctx, 0, 9, '#3a2414', s, 5);
    const colors = ['#c9372c', '#2d68c4', '#389941', '#d9a426', '#8d43b5', '#d96b27', '#d8d2c5'];
    const rng = createRng(701);
    for (const rowY of [2, 9]) {
      let x = 0;
      while (x < s) {
        const w = rng() > 0.6 ? 2 : 1;
        const h = rng() > 0.3 ? 5 : 4;
        const col = pick(rng, colors);
        px(ctx, x, rowY + (5 - h), col, w, h);
        px(ctx, x, rowY + (5 - h) + 1, '#f4ebd0', w, 1); // altin kitap etiketi
        x += w + (rng() > 0.72 ? 1 : 0);
      }
    }
  },

  crafting_top(ctx, s) {
    px(ctx, 0, 0, '#85582a', s, s);
    px(ctx, 1, 1, '#c99450', 14, 14);
    // 3x3 uretim izgarasi
    for (const g of [5, 10]) {
      px(ctx, g, 1, '#68411b', 1, 14);
      px(ctx, 1, g, '#68411b', 14, 1);
    }
  },

  crafting_side(ctx, s) {
    FACE_DRAWERS.oak_planks(ctx, s);
    px(ctx, 0, 0, '#784e24', s, 2);
    // Testere ve cekic silueti
    px(ctx, 3, 5, '#596068', 3, 5);
    px(ctx, 4, 4, '#a8b0b8', 2, 2);
    px(ctx, 10, 4, '#596068', 3, 2);
    px(ctx, 11, 6, '#5c3c1c', 1, 6);
  },

  furnace_front(ctx, s) {
    FACE_DRAWERS.cobblestone(ctx, s);
    px(ctx, 2, 2, '#2d3136', 12, 4);
    px(ctx, 3, 3, '#1a1c20', 10, 2);
    px(ctx, 3, 9, '#2a221c', 10, 6);
    px(ctx, 4, 10, '#181412', 8, 4);
    px(ctx, 5, 12, '#ff7b1a', 6, 2);
    px(ctx, 6, 11, '#ffd23f', 4, 2);
  },

  chest_side(ctx, s) {
    px(ctx, 0, 0, '#5c3918', s, s);
    px(ctx, 1, 1, '#b87c32', 14, 14);
    px(ctx, 1, 5, '#472a10', 14, 1);
    for (let y = 2; y < 14; y += 3) {
      if (y !== 5) px(ctx, 1, y, '#9c6524', 14, 1);
    }
    // Kose koyu demir bantlar
    px(ctx, 0, 0, '#3e2712', 2, 2); px(ctx, 14, 0, '#3e2712', 2, 2);
    px(ctx, 0, 14, '#3e2712', 2, 2); px(ctx, 14, 14, '#3e2712', 2, 2);
  },

  chest_front(ctx, s) {
    FACE_DRAWERS.chest_side(ctx, s);
    // Demir kilit tokasi
    px(ctx, 6, 4, '#464b52', 4, 5);
    px(ctx, 7, 5, '#d5dce3', 2, 3);
    px(ctx, 7, 6, '#7a828c', 2, 1);
  },

  window_frame(ctx, s) {
    // Referans ref_19.png sol ustteki mavi-yesil cerceveli pencere!
    px(ctx, 0, 0, '#2a6c7a', s, s);
    px(ctx, 2, 2, '#629cc2', 12, 12);
    px(ctx, 3, 3, '#a4dcf5', 10, 10);
    // Cam capraz parlama pikselleri
    px(ctx, 4, 4, '#ffffff', 2, 1);
    px(ctx, 5, 5, '#ffffff', 2, 1);
    px(ctx, 10, 9, '#ffffff', 2, 1);
    px(ctx, 11, 10, '#ffffff', 1, 1);
    // Orta pencere citasi
    px(ctx, 7, 1, '#2a6c7a', 2, 14);
    px(ctx, 1, 7, '#2a6c7a', 14, 2);
  },

  tnt_side(ctx, s) {
    px(ctx, 0, 0, '#c72c22', s, s);
    px(ctx, 0, 5, '#f2eee4', s, 6);
    // T N T harfleri
    px(ctx, 2, 6, '#1c1c1e', 3, 1); px(ctx, 3, 7, '#1c1c1e', 1, 3);
    px(ctx, 6, 6, '#1c1c1e', 1, 4); px(ctx, 7, 7, '#1c1c1e', 1, 1); px(ctx, 8, 8, '#1c1c1e', 1, 1); px(ctx, 9, 6, '#1c1c1e', 1, 4);
    px(ctx, 11, 6, '#1c1c1e', 3, 1); px(ctx, 12, 7, '#1c1c1e', 1, 3);
    // Ust/alt dikey dinamit cizgileri
    for (let x = 0; x < s; x += 2) {
      px(ctx, x, 0, '#9e1e16', 1, 5);
      px(ctx, x, 11, '#9e1e16', 1, 5);
    }
  },

  barrel_side(ctx, s) {
    FACE_DRAWERS.spruce_planks(ctx, s);
    px(ctx, 0, 3, '#3c4046', s, 2);
    px(ctx, 0, 11, '#3c4046', s, 2);
  },

  redstone_lamp_on(ctx, s) {
    px(ctx, 0, 0, '#6e451e', s, s);
    px(ctx, 1, 1, '#f4b844', 14, 14);
    px(ctx, 3, 3, '#ffe37a', 10, 10);
    px(ctx, 5, 5, '#fff7c2', 6, 6);
    px(ctx, 7, 1, '#8c5a28', 2, 14);
    px(ctx, 1, 7, '#8c5a28', 14, 2);
  },
};

export function getFaceTexture(faceName, opts = {}) {
  const drawer = FACE_DRAWERS[faceName] || FACE_DRAWERS.stone;
  return createPixelTexture(`mc_face_${faceName}`, 16, drawer, opts);
}

// ============================================================================
// BLOK MATERYAL FABRIKASI (Tek yuzlu veya 6 yuzlu Minecraft blok materyalleri)
// ============================================================================
const BLOCK_DEFS = {
  grass_block: { faces: ['grass_side', 'grass_side', 'grass_top', 'dirt', 'grass_side', 'grass_side'], roughness: 0.88 },
  dirt: { face: 'dirt', roughness: 0.92 },
  grass_path: { faces: ['grass_side', 'grass_side', 'grass_path_top', 'dirt', 'grass_side', 'grass_side'], roughness: 0.88 },
  cobblestone: { face: 'cobblestone', roughness: 0.88 },
  mossy_cobblestone: { face: 'mossy_cobblestone', roughness: 0.88 },
  stone: { face: 'stone', roughness: 0.88 },
  stone_bricks: { face: 'stone_bricks', roughness: 0.86 },
  oak_planks: { face: 'oak_planks', roughness: 0.82 },
  spruce_planks: { face: 'spruce_planks', roughness: 0.84 },
  oak_log: { faces: ['oak_log_side', 'oak_log_side', 'oak_log_top', 'oak_log_top', 'oak_log_side', 'oak_log_side'], roughness: 0.86 },
  oak_leaves: { face: 'oak_leaves', roughness: 0.90 },
  spruce_leaves: { face: 'spruce_leaves', roughness: 0.90 },
  terracotta_peach: { face: 'terracotta_peach', roughness: 0.86 },
  terracotta_cream: { face: 'terracotta_cream', roughness: 0.86 },
  white_wool: { face: 'white_wool', roughness: 0.92 },
  red_wool: { face: 'red_wool', roughness: 0.90 },
  blue_wool: { face: 'blue_wool', roughness: 0.90 },
  yellow_wool: { face: 'yellow_wool', roughness: 0.90 },
  gold_ore: { face: 'gold_ore', roughness: 0.65, metalness: 0.25 },
  gold_block: { face: 'gold_block', roughness: 0.36, metalness: 0.55, emissive: '#6e4d00', emissiveIntensity: 0.16 },
  emerald_block: { face: 'emerald_block', roughness: 0.34, metalness: 0.25, emissive: '#0c6b32', emissiveIntensity: 0.18 },
  iron_block: { face: 'iron_block', roughness: 0.42, metalness: 0.45 },
  bedrock: { face: 'bedrock', roughness: 0.94 },
  sand: { face: 'sand', roughness: 0.92 },
  gravel: { face: 'gravel', roughness: 0.92 },
  water: { face: 'water', roughness: 0.25, metalness: 0.1, transparent: true, opacity: 0.86 },
  bookshelf: { faces: ['bookshelf_side', 'bookshelf_side', 'oak_planks', 'oak_planks', 'bookshelf_side', 'bookshelf_side'], roughness: 0.84 },
  crafting_table: { faces: ['crafting_side', 'crafting_side', 'crafting_top', 'oak_planks', 'crafting_side', 'crafting_side'], roughness: 0.82 },
  furnace: { faces: ['cobblestone', 'cobblestone', 'stone', 'stone', 'furnace_front', 'cobblestone'], roughness: 0.86 },
  chest: { faces: ['chest_side', 'chest_side', 'chest_side', 'chest_side', 'chest_front', 'chest_side'], roughness: 0.80 },
  window_frame: { face: 'window_frame', roughness: 0.35, metalness: 0.1 },
  tnt: { faces: ['tnt_side', 'tnt_side', 'spruce_planks', 'spruce_planks', 'tnt_side', 'tnt_side'], roughness: 0.84 },
  barrel: { faces: ['barrel_side', 'barrel_side', 'spruce_planks', 'spruce_planks', 'barrel_side', 'barrel_side'], roughness: 0.84 },
  redstone_lamp: { face: 'redstone_lamp_on', roughness: 0.45, emissive: '#ffbe42', emissiveIntensity: 0.72 },
};

export function getBlockMaterial(blockType = 'stone', opts = {}) {
  const { repeatX = 1, repeatY = 1, wrap = false, tint = null } = opts;
  const key = `${blockType}_${repeatX}_${repeatY}_${wrap ? 1 : 0}_${tint || ''}`;
  if (_blockMatCache.has(key)) return _blockMatCache.get(key);

  const def = BLOCK_DEFS[blockType] || BLOCK_DEFS.stone;
  const makeMat = (faceName) => {
    const tex = getFaceTexture(faceName, { repeatX, repeatY, wrap });
    return new THREE.MeshStandardMaterial({
      color: tint ? new THREE.Color(tint) : new THREE.Color('#ffffff'),
      map: tex,
      roughness: def.roughness ?? 0.86,
      metalness: def.metalness ?? 0.04,
      emissive: def.emissive ? new THREE.Color(def.emissive) : new THREE.Color(0x000000),
      emissiveIntensity: def.emissiveIntensity ?? 0,
      transparent: Boolean(def.transparent),
      opacity: def.opacity ?? 1,
    });
  };

  const mat = def.faces ? def.faces.map((f) => makeMat(f)) : makeMat(def.face);
  _blockMatCache.set(key, mat);
  return mat;
}

// ============================================================================
// 3B KABARTMALI VOKSEL SPRITE URETICISI (Tek Draw-Call Merged BufferGeometry!)
// Referans ref_06.png (zumrut), ref_11.png (gelincik cicegi), ref_03.png (kalp goz) gibi
// pikselleri duz kagit yerine gercek 3B kalin voksel kutular olarak insa eder!
// ============================================================================
const _spriteGeoCache = new Map();

export function createVoxelSprite(rows, palette, opts = {}) {
  const {
    voxelSize = 0.055,
    depth = 1.0,
    roughness = 0.62,
    metalness = 0.12,
    emissive = '#000000',
    emissiveIntensity = 0,
    centerY = true,
    cacheKey = null,
  } = opts;

  let geo = cacheKey && _spriteGeoCache.has(cacheKey) ? _spriteGeoCache.get(cacheKey) : null;

  if (!geo) {
    const h = rows.length;
    const w = rows[0]?.length || 0;
    const positions = [];
    const normals = [];
    const colors = [];
    const indices = [];

    const unitBox = new THREE.BoxGeometry(voxelSize, voxelSize, voxelSize * depth);
    const uPos = unitBox.attributes.position;
    const uNorm = unitBox.attributes.normal;
    const uIdx = unitBox.index;
    const tmpCol = new THREE.Color();

    let vertOffset = 0;
    for (let r = 0; r < h; r++) {
      const line = rows[r];
      for (let c = 0; c < line.length; c++) {
        const ch = line[c];
        if (ch === '.' || ch === ' ' || !palette[ch]) continue;
        tmpCol.set(palette[ch]);
        const cx = (c - (w - 1) * 0.5) * voxelSize;
        const cy = centerY ? ((h - 1) * 0.5 - r) * voxelSize : (h - 1 - r) * voxelSize + voxelSize * 0.5;

        for (let i = 0; i < uPos.count; i++) {
          positions.push(uPos.getX(i) + cx, uPos.getY(i) + cy, uPos.getZ(i));
          normals.push(uNorm.getX(i), uNorm.getY(i), uNorm.getZ(i));
          colors.push(tmpCol.r, tmpCol.g, tmpCol.b);
        }
        for (let i = 0; i < uIdx.count; i++) {
          indices.push(uIdx.getX(i) + vertOffset);
        }
        vertOffset += uPos.count;
      }
    }
    unitBox.dispose();

    geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    if (cacheKey) _spriteGeoCache.set(cacheKey, geo);
  }

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness,
    metalness,
    emissive: new THREE.Color(emissive),
    emissiveIntensity,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

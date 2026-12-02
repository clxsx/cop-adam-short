// engine/minecraft-props.js — Minecraft Voxel Dunya, VoxelWorld InstancedMesh, Koy Evleri, Citler, Agaclar & 3B Piksel Esyalar
import * as THREE from '../three.module.js';
import { createRng } from './toon.js';
import { getBlockMaterial, createVoxelSprite } from './minecraft-textures.js';
import { mcBox, mcMat, MinecraftRig, VillagerRig } from './minecraft.js';

const _unitBoxGeo = new THREE.BoxGeometry(1, 1, 1);

/**
 * Tek bir 1x1x1 (veya ozel boyutlu) keskin 16x16 dokulu Minecraft blogu.
 */
export function createVoxelBlock(blockType = 'cobblestone', size = 1) {
  const geo = size === 1 ? _unitBoxGeo : new THREE.BoxGeometry(size, size, size);
  const mesh = new THREE.Mesh(geo, getBlockMaterial(blockType));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Yuksek performansli voksel dunya insaacisi: ayni turdeki bloklari InstancedMesh ile birlestirir!
 * Her (x, y, z) tam koordinatta y=0.5 zemine oturan 1x1x1 blok yerlestirir (y=0 -> merkez y=0.5).
 */
export class VoxelWorld {
  constructor() {
    this.map = new Map();
  }

  set(x, y, z, blockType) {
    const key = `${Math.round(x)},${Math.round(y)},${Math.round(z)}`;
    if (!blockType) {
      this.map.delete(key);
    } else {
      this.map.set(key, { x: Math.round(x), y: Math.round(y), z: Math.round(z), blockType });
    }
    return this;
  }

  fill(x1, y1, z1, x2, y2, z2, blockType) {
    const lx = Math.min(x1, x2), hx = Math.max(x1, x2);
    const ly = Math.min(y1, y2), hy = Math.max(y1, y2);
    const lz = Math.min(z1, z2), hz = Math.max(z1, z2);
    for (let x = lx; x <= hx; x++) {
      for (let y = ly; y <= hy; y++) {
        for (let z = lz; z <= hz; z++) {
          this.set(x, y, z, blockType);
        }
      }
    }
    return this;
  }

  build() {
    const group = new THREE.Group();
    const byType = new Map();
    for (const cell of this.map.values()) {
      if (!byType.has(cell.blockType)) byType.set(cell.blockType, []);
      byType.get(cell.blockType).push(cell);
    }

    const dummy = new THREE.Object3D();
    for (const [blockType, cells] of byType.entries()) {
      const mat = getBlockMaterial(blockType);
      const inst = new THREE.InstancedMesh(_unitBoxGeo, mat, cells.length);
      inst.castShadow = blockType !== 'water';
      inst.receiveShadow = true;
      for (let i = 0; i < cells.length; i++) {
        const c = cells[i];
        dummy.position.set(c.x, c.y + 0.5, c.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      }
      inst.instanceMatrix.needsUpdate = true;
      group.add(inst);
    }
    return group;
  }
}

/**
 * 1x1 blok olceginde keskin tekrarlanan Minecraft zemini (y=0 ust yuzey).
 */
export function createMinecraftGround(w = 40, d = 40, blockType = 'grass_block') {
  const faceMap = {
    grass_block: 'grass_top',
    grass_path: 'grass_path_top',
    cobblestone: 'cobblestone',
    oak_planks: 'oak_planks',
    stone: 'stone',
    stone_bricks: 'stone_bricks',
    dirt: 'dirt',
    sand: 'sand',
    water: 'water',
    bedrock: 'bedrock',
  };
  const faceType = faceMap[blockType] || blockType;
  const mat = getBlockMaterial(
    blockType === 'grass_block' ? 'grass_block' : blockType === 'grass_path' ? 'grass_path' : faceType,
    { repeatX: w, repeatY: d, wrap: true }
  );
  // Eger cok yuzlu bloksa sadece ust yuz materyalini al
  const topMat = Array.isArray(mat) ? mat[2] : mat;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), topMat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Klasik bloklu Minecraft mese / ladin agaci (ref_03.png'deki gibi halka kesitli kutuk + katmanli blok yapraklar!).
 */
export function createOakTree({ trunkH = 4, leafType = 'oak_leaves', showSideBranch = false, seed = 1 } = {}) {
  const g = new THREE.Group();
  const rng = createRng(seed * 73 + 11);
  const w = new VoxelWorld();

  for (let y = 0; y < trunkH; y++) {
    w.set(0, y, 0, 'oak_log');
  }
  if (showSideBranch) {
    // Referans ref_03.png'deki yatay kutuk kesiti (ic ice agac halkalari gorunur!)
    const branch = createVoxelBlock('oak_log', 1);
    branch.rotation.x = Math.PI / 2;
    branch.position.set(-1, trunkH - 1 + 0.5, 0.35);
    g.add(branch);
  }

  // Alt genis yaprak katmani (5x5 kose kesik)
  for (let dy = 0; dy < 2; dy++) {
    const y = trunkH - 1 + dy;
    for (let x = -2; x <= 2; x++) {
      for (let z = -2; z <= 2; z++) {
        if (Math.abs(x) === 2 && Math.abs(z) === 2 && (dy === 1 || rng() > 0.45)) continue;
        if (x === 0 && z === 0 && dy === 0) continue;
        w.set(x, y, z, leafType);
      }
    }
  }
  // Ust yaprak tepesi (3x3 + arti tepe)
  for (let x = -1; x <= 1; x++) {
    for (let z = -1; z <= 1; z++) {
      if (Math.abs(x) === 1 && Math.abs(z) === 1 && rng() > 0.55) continue;
      w.set(x, trunkH + 1, z, leafType);
    }
  }
  w.set(0, trunkH + 2, 0, leafType);
  w.set(1, trunkH + 2, 0, leafType);
  w.set(-1, trunkH + 2, 0, leafType);
  w.set(0, trunkH + 2, 1, leafType);
  w.set(0, trunkH + 2, -1, leafType);

  g.add(w.build());
  return g;
}

/**
 * Referans ref_09.png & ref_13.png'deki birebir 3B Minecraft mese citi (direkler + cift yatay korkuluk!).
 */
export function createOakFence(lengthBlocks = 5, { axis = 'x' } = {}) {
  const g = new THREE.Group();
  const oakMat = getBlockMaterial('oak_planks');

  for (let i = 0; i <= lengthBlocks; i++) {
    const post = mcBox(0.25, 1.0, 0.25, oakMat);
    if (axis === 'x') post.position.set(i, 0.5, 0);
    else post.position.set(0, 0.5, i);
    g.add(post);
  }

  for (const ry of [0.36, 0.78]) {
    const rail =
      axis === 'x'
        ? mcBox(lengthBlocks, 0.17, 0.12, oakMat)
        : mcBox(0.12, 0.17, lengthBlocks, oakMat);
    if (axis === 'x') rail.position.set(lengthBlocks * 0.5, ry, 0);
    else rail.position.set(0, ry, lengthBlocks * 0.5);
    g.add(rail);
  }
  return g;
}

/**
 * Otantik Minecraft Koy Evi (tas temel, mese kutuk koseler, siva/tahta duvar, basamakli cati, cerceveli pencere!).
 */
export function createVillageHouse({
  width = 5,
  depth = 5,
  wallHeight = 4,
  wallBlock = 'terracotta_peach',
  roofBlock = 'spruce_planks',
  hasDoor = true,
  hasTorch = true,
  signLines = null,
} = {}) {
  const g = new THREE.Group();
  const w = new VoxelWorld();
  const hx = Math.floor(width / 2);
  const hz = Math.floor(depth / 2);

  // Tas temel + kose mese direkleri + duvarlar
  for (let x = -hx; x <= hx; x++) {
    for (let z = -hz; z <= hz; z++) {
      const isEdge = x === -hx || x === hx || z === -hz || z === hz;
      if (!isEdge) continue;
      const isCorner = (x === -hx || x === hx) && (z === -hz || z === hz);
      for (let y = 0; y < wallHeight; y++) {
        // On kapi boslugu
        if (hasDoor && z === hz && x === 0 && (y === 0 || y === 1)) continue;
        // Pencere konumları
        if (z === hz && Math.abs(x) === Math.max(1, hx - 1) && y === 1) {
          w.set(x, y, z, 'window_frame');
          continue;
        }
        if ((x === -hx || x === hx) && z === 0 && y === 1) {
          w.set(x, y, z, 'window_frame');
          continue;
        }
        if (isCorner) w.set(x, y, z, 'oak_log');
        else if (y === 0) w.set(x, y, z, 'cobblestone');
        else w.set(x, y, z, wallBlock);
      }
    }
  }

  // Basamakli ucgen cati (1 blok sacak tasirmali!)
  const layers = Math.ceil(width / 2) + 1;
  for (let l = 0; l < layers; l++) {
    const span = hx + 1 - l;
    if (span < 0) break;
    const ry = wallHeight + l;
    for (let z = -hz - 1; z <= hz + 1; z++) {
      w.set(-span, ry, z, roofBlock);
      w.set(span, ry, z, roofBlock);
      if (span === 0) w.set(0, ry, z, roofBlock);
    }
    // Alinlik dolgusu (on ve arka ucgen)
    for (let x = -span + 1; x <= span - 1; x++) {
      w.set(x, ry, -hz, 'oak_planks');
      w.set(x, ry, hz, 'oak_planks');
    }
  }

  g.add(w.build());

  // On kapi (koyu mese + demir kulp)
  if (hasDoor) {
    const door = mcBox(0.92, 1.96, 0.16, getBlockMaterial('spruce_planks'));
    door.position.set(0, 0.98, hz + 0.06);
    const knob = mcBox(0.12, 0.12, 0.24, '#d9a426', { metalness: 0.4, roughness: 0.4 });
    knob.position.set(0.28, 0.95, hz + 0.12);
    g.add(door, knob);
  }

  if (hasTorch) {
    const tL = createTorch({ withLight: false });
    tL.position.set(-1.05, 1.75, hz + 0.56);
    tL.rotation.x = 0.32;
    const tR = createTorch({ withLight: false });
    tR.position.set(1.05, 1.75, hz + 0.56);
    tR.rotation.x = 0.32;
    g.add(tL, tR);
  }

  if (signLines) {
    const sign = createWallSign(signLines, { width: 2.35, height: 0.85 });
    sign.position.set(0, 2.75, hz + 0.58);
    g.add(sign);
  }

  return g;
}

/**
 * Minecraft Pazar / Nalbur Dukkani (renkli yun tente, mese tezgah, tabela ve sergilenen aletler!).
 */
export function createShopStall({
  title = 'NALBUR',
  subtitle = '20 CENT',
  awningA = 'red_wool',
  awningB = 'white_wool',
  wallBlock = 'oak_planks',
} = {}) {
  const g = new THREE.Group();
  const w = new VoxelWorld();

  // Arka duvar & tezgah
  w.fill(-2, 0, -2, 2, 3, -2, wallBlock);
  w.fill(-2, 0, -1, -2, 2, 0, 'oak_log');
  w.fill(2, 0, -1, 2, 2, 0, 'oak_log');
  // On tezgah
  w.fill(-2, 0, 1, 2, 0, 1, 'oak_planks');
  // Kose direkler
  for (let y = 1; y <= 2; y++) {
    w.set(-2, y, 1, 'oak_log');
    w.set(2, y, 1, 'oak_log');
  }
  // Cizgili blok yun tente!
  for (let x = -2; x <= 2; x++) {
    const blk = Math.abs(x) % 2 === 0 ? awningA : awningB;
    w.set(x, 3, -1, blk);
    w.set(x, 3, 0, blk);
    w.set(x, 3, 1, blk);
    w.set(x, 2, 2, blk);
  }
  // Arka raflar & sandik
  w.set(-1, 0, -1, 'chest');
  w.set(1, 0, -1, 'barrel');
  w.set(0, 0, -1, 'crafting_table');

  g.add(w.build());

  // Buyuk okunakli Minecraft mese tabela!
  const sign = createWallSign([title, subtitle], { width: 3.1, height: 1.05, accent: '#ffe14d' });
  sign.position.set(0, 3.65, 1.58);
  g.add(sign);

  return g;
}

/**
 * 3B Blok Mesale (sicak alev vokselleri + opsiyonel PointLight!).
 */
export function createTorch({ withLight = true, lightIntensity = 2.6, lightDistance = 8.5 } = {}) {
  const g = new THREE.Group();
  const stick = mcBox(0.14, 0.62, 0.14, '#7d562d');
  stick.position.y = 0.31;
  const coal = mcBox(0.15, 0.12, 0.15, '#2b2624');
  coal.position.y = 0.60;
  const flameOuter = mcBox(0.18, 0.18, 0.18, '#ff8c1a', {
    emissive: '#ff7300',
    emissiveIntensity: 1.5,
    castShadow: false,
  });
  flameOuter.position.y = 0.72;
  const flameCore = mcBox(0.11, 0.11, 0.11, '#fff59e', {
    emissive: '#ffe04d',
    emissiveIntensity: 2.0,
    castShadow: false,
  });
  flameCore.position.y = 0.73;
  g.add(stick, coal, flameOuter, flameCore);

  if (withLight) {
    const pl = new THREE.PointLight('#ffaa44', lightIntensity, lightDistance, 1.5);
    pl.position.set(0, 0.9, 0);
    g.add(pl);
    g.userData.light = pl;
  }
  g.userData.flame = flameOuter;
  return g;
}

/**
 * Acilabilen 3B Minecraft Sandigi (icinde opsiyonel altin / zumrut yigini!).
 */
export function createChest({ openAngle = 0, goldFill = true } = {}) {
  const g = new THREE.Group();
  const sideMat = getBlockMaterial('chest');

  const base = mcBox(0.88, 0.56, 0.88, sideMat);
  base.position.y = 0.28;
  g.add(base);

  if (goldFill) {
    const goldMat = getBlockMaterial('gold_block');
    const emMat = getBlockMaterial('emerald_block');
    for (let i = 0; i < 6; i++) {
      const b = mcBox(0.24, 0.14, 0.16, i % 3 === 0 ? emMat : goldMat);
      b.position.set(-0.2 + (i % 3) * 0.2, 0.52 + Math.floor(i / 3) * 0.1, -0.15 + Math.floor(i / 3) * 0.25);
      b.rotation.y = (i * 0.55) % 1.2;
      g.add(b);
    }
  }

  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.56, -0.44);
  lidPivot.rotation.x = -openAngle;
  const lid = mcBox(0.88, 0.30, 0.88, sideMat);
  lid.position.set(0, 0.15, 0.44);
  const latch = mcBox(0.14, 0.22, 0.08, '#cfd6de', { metalness: 0.5, roughness: 0.35 });
  latch.position.set(0, 0.02, 0.90);
  lidPivot.add(lid, latch);
  g.add(lidPivot);

  g.userData.lidPivot = lidPivot;
  return g;
}

/**
 * 3B Maden Arabasi (Minecart) — icinde altin/tas dolu olabilir!
 */
export function createMineCart({ fill = 'gold' } = {}) {
  const g = new THREE.Group();
  const ironMat = mcMat('#5d656e', { roughness: 0.48, metalness: 0.45 });
  const darkIron = mcMat('#393f46', { roughness: 0.55, metalness: 0.4 });

  const floor = mcBox(1.15, 0.14, 0.92, darkIron);
  floor.position.y = 0.22;
  const wallF = mcBox(1.18, 0.58, 0.12, ironMat);
  wallF.position.set(0, 0.52, 0.42);
  const wallB = wallF.clone();
  wallB.position.z = -0.42;
  const wallL = mcBox(0.12, 0.58, 0.92, ironMat);
  wallL.position.set(-0.54, 0.52, 0);
  const wallR = wallL.clone();
  wallR.position.x = 0.54;
  g.add(floor, wallF, wallB, wallL, wallR);

  // 4 kare blok tekerlek
  for (const wx of [-0.36, 0.36]) {
    for (const wz of [-0.46, 0.46]) {
      const wh = mcBox(0.24, 0.24, 0.08, '#23272c');
      wh.position.set(wx, 0.12, wz);
      g.add(wh);
    }
  }

  if (fill === 'gold') {
    const b1 = createVoxelBlock('gold_block', 0.45);
    b1.position.set(-0.18, 0.65, 0.05);
    b1.rotation.y = 0.25;
    const b2 = createVoxelBlock('gold_ore', 0.42);
    b2.position.set(0.22, 0.62, -0.08);
    b2.rotation.y = -0.35;
    g.add(b1, b2);
  } else if (fill === 'dirt') {
    const d1 = createVoxelBlock('cobblestone', 0.46);
    d1.position.set(-0.14, 0.62, 0.05);
    const d2 = createVoxelBlock('dirt', 0.42);
    d2.position.set(0.2, 0.58, -0.05);
    g.add(d1, d2);
  }
  return g;
}

/**
 * Okunakli Minecraft Mese Duvar Tabelasi & Dikili Tabela (RCBlack fontlu, keskin ahşap dokulu!).
 */
export function createWallSign(lines = ['MINECRAFT'], opts = {}) {
  const {
    width = 2.1,
    height = 0.85,
    bg = '#b8884a',
    border = '#68441e',
    textColor = '#1c1208',
    accent = null,
  } = opts;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = Math.round(512 * (height / width));
  const ctx = canvas.getContext('2d');

  // Piksel tahta cizgileri
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  for (let y = 0; y < canvas.height; y += Math.round(canvas.height / 4)) {
    ctx.fillStyle = 'rgba(92, 56, 22, 0.22)';
    ctx.fillRect(0, y, canvas.width, 4);
  }
  ctx.strokeStyle = border;
  ctx.lineWidth = 18;
  ctx.strokeRect(9, 9, canvas.width - 18, canvas.height - 18);

  const arr = Array.isArray(lines) ? lines : [String(lines)];
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const rowH = (canvas.height - 36) / arr.length;

  arr.forEach((line, idx) => {
    const isHighlight = accent && idx === arr.length - 1 && arr.length > 1;
    const fontSize = Math.round(Math.min(rowH * 0.72, (canvas.width - 64) / Math.max(4, line.length * 0.62)));
    ctx.font = `900 ${fontSize}px RCBlack, "Noto Sans Black", sans-serif`;
    const cy = 18 + rowH * (idx + 0.5);
    if (isHighlight) {
      ctx.fillStyle = '#241509';
      ctx.fillRect(34, cy - rowH * 0.42, canvas.width - 68, rowH * 0.84);
      ctx.fillStyle = accent;
    } else {
      ctx.fillStyle = textColor;
    }
    ctx.fillText(line, canvas.width / 2, cy);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;

  const woodSide = getBlockMaterial('oak_planks');
  const frontMat = mcMat('#ffffff', { map: tex, roughness: 0.78 });
  const mats = [woodSide, woodSide, woodSide, woodSide, frontMat, woodSide];
  return mcBox(width, height, 0.14, mats);
}

export function createSignPost(lines = ['ALTIN!'], opts = {}) {
  const g = new THREE.Group();
  const post = mcBox(0.18, 1.35, 0.18, getBlockMaterial('oak_planks'));
  post.position.y = 0.675;
  const board = createWallSign(lines, opts);
  board.position.set(0, 1.48, 0.08);
  g.add(post, board);
  return g;
}

// ============================================================================
// 3B KABARTMALI VOKSEL CICEKLER & ESYALAR (Referans ref_06.png & ref_11.png!)
// ============================================================================
const PIXEL_ITEMS = {
  poppy: {
    rows: [
      '....RRR....',
      '...RRRRR...',
      '..RRDRRRR..',
      '..RRRRRRR..',
      '...RRGRR...',
      '.....G.....',
      '.GG..G..GG.',
      '..GG.G.GG..',
      '.....G.....',
      '.....G.....',
      '.....G.....',
    ],
    pal: { R: '#e32420', D: '#5a0e0c', G: '#1b6e16' },
    voxelSize: 0.052,
    depth: 1.2,
    centerY: false,
  },
  dandelion: {
    rows: [
      '...YYY...',
      '..YYYYY..',
      '..YYOYY..',
      '...YYY...',
      '....G....',
      '..G.G.G..',
      '....G....',
      '....G....',
    ],
    pal: { Y: '#ffe135', O: '#d49a12', G: '#247a1c' },
    voxelSize: 0.048,
    depth: 1.2,
    centerY: false,
  },
  emerald: {
    rows: [
      '...KKK...',
      '..KGGGK..',
      '.KGLLGGK.',
      '.KGLWGGK.',
      '.KGLGGDK.',
      '.KGGGDGK.',
      '..KGGDK..',
      '...KKK...',
    ],
    pal: { K: '#0a1c12', G: '#17c95b', L: '#59ff91', W: '#d9ffe6', D: '#0e853c' },
    voxelSize: 0.045,
    depth: 1.5,
    emissive: '#0e6630',
    emissiveIntensity: 0.35,
  },
  pickaxe_iron: {
    rows: [
      '....MMMMM..',
      '...MMLLMMM.',
      '..MM...MMMK',
      '..M....SMM.',
      '......S.MM.',
      '.....S..M..',
      '....S......',
      '...S.......',
      '..S........',
      '.S.........',
      'B..........',
    ],
    pal: { M: '#b4bcc4', L: '#eef3f8', K: '#6d757e', S: '#8c5e2c', B: '#5c3c1a' },
    voxelSize: 0.068,
    depth: 1.3,
    roughness: 0.42,
    metalness: 0.45,
  },
  pickaxe_gold: {
    rows: [
      '....GGGGG..',
      '...GGLLGGG.',
      '..GG...GGGD',
      '..G....SGG.',
      '......S.GG.',
      '.....S..G..',
      '....S......',
      '...S.......',
      '..S........',
      '.S.........',
      'B..........',
    ],
    pal: { G: '#f2be22', L: '#fff18c', D: '#b57b10', S: '#8c5e2c', B: '#5c3c1a' },
    voxelSize: 0.068,
    depth: 1.35,
    roughness: 0.34,
    metalness: 0.55,
    emissive: '#6e4b00',
    emissiveIntensity: 0.2,
  },
  shovel_iron: {
    rows: [
      '.......MMM.',
      '......MLLM.',
      '......MMMM.',
      '.....S.MM..',
      '....S......',
      '...S.......',
      '..S........',
      '.S.........',
      'B..........',
    ],
    pal: { M: '#aeb6be', L: '#eef3f8', S: '#8c5e2c', B: '#5c3c1a' },
    voxelSize: 0.072,
    depth: 1.25,
    roughness: 0.45,
    metalness: 0.4,
  },
  gold_bottle: {
    rows: [
      '...CCC...',
      '...BBB...',
      '..BGGGB..',
      '.BGWWGGB.',
      '.BGWGGGB.',
      '.BGGGGGB.',
      '.BGGDDGB.',
      '..BBBBB..',
    ],
    pal: { C: '#8c5e2c', B: '#8cc9e8', G: '#f2be1a', W: '#fff4a8', D: '#b57b10' },
    voxelSize: 0.052,
    depth: 1.9,
    roughness: 0.35,
    metalness: 0.25,
    emissive: '#7a5200',
    emissiveIntensity: 0.22,
  },
  gold_ingot: {
    rows: [
      '..DDDDDD..',
      '.DLLLLGGD.',
      'DLWWGGGGGD',
      'DGGGGGGDDD',
      '.DDDDDDDD.',
    ],
    pal: { G: '#f6c322', L: '#ffec7d', W: '#fffbd1', D: '#a8700e' },
    voxelSize: 0.058,
    depth: 2.2,
    roughness: 0.32,
    metalness: 0.6,
    emissive: '#664400',
    emissiveIntensity: 0.22,
  },
  gold_pan: {
    rows: [
      'SSSSSSSSSS',
      '.SGGGGGGS.',
      '..SYYYYSS.',
      '...SSSS..',
    ],
    pal: { S: '#6d757e', G: '#f5be1e', Y: '#fff080' },
    voxelSize: 0.068,
    depth: 3.5,
    roughness: 0.42,
    metalness: 0.5,
  },
  coin: {
    rows: [
      '..YYYY..',
      '.YLWWLY.',
      'YLWYYWLY',
      'YLYDDYLY',
      '.YYYYYY.',
      '..DDDD..',
    ],
    pal: { Y: '#f6c524', L: '#ffeb70', W: '#fffad1', D: '#b57b10' },
    voxelSize: 0.055,
    depth: 1.5,
    roughness: 0.32,
    metalness: 0.58,
    emissive: '#755000',
    emissiveIntensity: 0.28,
  },
  exclamation: {
    rows: [
      '.YY.',
      'YWWY',
      'YYYY',
      'YYYY',
      '.YY.',
      '....',
      '.YY.',
      '.YY.',
    ],
    pal: { Y: '#ffe01a', W: '#fff9b8' },
    voxelSize: 0.065,
    depth: 1.4,
    emissive: '#b88a00',
    emissiveIntensity: 0.55,
  },
  crown: {
    rows: [
      'Y..Y..Y',
      'Y.YYY.Y',
      'YRYYGRY',
      'YYYYYYY',
    ],
    pal: { Y: '#ffd01a', R: '#e62e2e', G: '#22c55e' },
    voxelSize: 0.055,
    depth: 1.8,
    roughness: 0.3,
    metalness: 0.6,
    emissive: '#6e4c00',
    emissiveIntensity: 0.25,
  },
};

export function createPixelItem(type = 'emerald', scale = 1.0) {
  const def = PIXEL_ITEMS[type] || PIXEL_ITEMS.emerald;
  const mesh = createVoxelSprite(def.rows, def.pal, {
    voxelSize: def.voxelSize * scale,
    depth: def.depth,
    roughness: def.roughness ?? 0.62,
    metalness: def.metalness ?? 0.14,
    emissive: def.emissive ?? '#000000',
    emissiveIntensity: def.emissiveIntensity ?? 0,
    centerY: def.centerY ?? true,
    cacheKey: `mc_item_${type}_${scale.toFixed(2)}`,
  });
  return mesh;
}

export function createPoppyFlower(scale = 1.0) {
  const g = new THREE.Group();
  const p1 = createPixelItem('poppy', scale);
  const p2 = createPixelItem('poppy', scale);
  p2.rotation.y = Math.PI / 2;
  g.add(p1, p2);
  return g;
}

export function createDandelionFlower(scale = 1.0) {
  const g = new THREE.Group();
  const p1 = createPixelItem('dandelion', scale);
  const p2 = createPixelItem('dandelion', scale);
  p2.rotation.y = Math.PI / 2;
  g.add(p1, p2);
  return g;
}

/**
 * 1848 San Francisco limani icin bloklu Minecraft yelkenli gemi!
 */
export function createMinecraftShip() {
  const g = new THREE.Group();
  const w = new VoxelWorld();

  // Govde (koyu ladin ve mese tahta)
  w.fill(-2, 0, -4, 2, 0, 4, 'spruce_planks');
  w.fill(-3, 1, -3, 3, 1, 3, 'spruce_planks');
  w.fill(-2, 1, -4, 2, 1, -4, 'spruce_planks');
  w.fill(-2, 1, 4, 2, 1, 4, 'spruce_planks');
  w.set(0, 1, 5, 'oak_log');
  w.set(0, 2, 5, 'oak_log');
  // Kic kamarasi
  w.fill(-2, 2, -4, 2, 2, -2, 'oak_planks');
  // Direk
  for (let y = 1; y <= 7; y++) w.set(0, y, 0, 'oak_log');
  // Yelken (beyaz yun bloklar!)
  for (let x = -2; x <= 2; x++) {
    for (let y = 4; y <= 6; y++) {
      w.set(x, y, 1, 'white_wool');
    }
  }
  w.set(0, 7, 1, 'red_wool');
  w.set(1, 7, 1, 'red_wool');

  g.add(w.build());
  return g;
}

/**
 * Cesitli koylu ve madencilerden olusan Minecraft kalabaligi.
 */
export function createMinecraftCrowd(count = 8, opts = {}) {
  const { seed = 42, miners = false } = opts;
  const rng = createRng(seed);
  const shirts = ['#b83b2e', '#386fa4', '#4d8b31', '#c78a26', '#7b4b94', '#3b8278'];
  const robes = ['#6e4829', '#4a6b35', '#7a312c', '#3d587a', '#8c6b3b'];
  const skins = ['#d9a47c', '#e5b895', '#c48d66', '#b07852'];

  const list = [];
  for (let i = 0; i < count; i++) {
    const useVillager = !miners && i % 2 === 1;
    let char;
    if (useVillager) {
      char = new VillagerRig({
        skinColor: skins[Math.floor(rng() * skins.length)],
        robeColor: robes[Math.floor(rng() * robes.length)],
        hat: i % 3 === 0 ? 'farmer_straw' : 'none',
        foldedArms: false,
        seed: seed + i * 19,
      });
    } else {
      char = new MinecraftRig({
        skinColor: skins[Math.floor(rng() * skins.length)],
        shirtColor: shirts[Math.floor(rng() * shirts.length)],
        outfit: miners ? 'miner' : i % 3 === 0 ? 'merchant' : 'miner',
        hairStyle: miners ? (i % 2 === 0 ? 'miner_hat' : 'bandana') : 'classic',
        beard: i % 3 === 1,
        seed: seed + i * 29,
      });
    }
    char.isCrowdExtra = true;
    list.push(char);
  }
  return list;
}

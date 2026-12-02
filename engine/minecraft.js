// engine/minecraft.js — Minecraft Voxel Short 3B Motoru
// Keskin 90 derece blok geometrisi, NearestFilter piksel karakter dokulari, 3B kabartmali kas/sarmasik/burun,
// MinecraftRig (Insan), VillagerRig (Koylu), IronGolemRig (Demir Golem) ve sicak gunesli shader-mod isigi.
import * as THREE from '../three.module.js';
import { createRng } from './toon.js';
import { createPixelTexture, createVoxelSprite } from './minecraft-textures.js';

// 1 Minecraft pikseli = 1/16 blok = 0.0625 dunya birimi (Tam insan boyu = 32 px = 2.0 birim)
export const PX = 0.0625;

/**
 * Keskin 90 derece Minecraft kutu mesh'i (siyah kontur YOK, yumusatma YOK, keskin golge VAR).
 */
export function mcMat(color, opts = {}) {
  const {
    map = null,
    roughness = 0.84,
    metalness = 0.04,
    emissive = 0x000000,
    emissiveIntensity = 0,
    transparent = false,
    opacity = 1,
    side = THREE.FrontSide,
  } = opts;

  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    map,
    roughness,
    metalness,
    emissive: new THREE.Color(emissive),
    emissiveIntensity,
    transparent,
    opacity,
    side,
  });
}

export function mcBox(w, h, d, matOrColor, opts = {}) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const mat =
    Array.isArray(matOrColor) || (matOrColor && matOrColor.isMaterial)
      ? matOrColor
      : mcMat(matOrColor, opts);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = opts.castShadow ?? true;
  mesh.receiveShadow = opts.receiveShadow ?? true;
  return mesh;
}

// ============================================================================
// MINECRAFT GOK KUBBE + KARE GUNES / AY + 3B BLOK BULUTLAR
// ============================================================================
export function createMinecraftSkyDome(opts = {}) {
  const {
    topColor = '#4c94f5',
    midColor = '#7cbaff',
    bottomColor = '#bce2ff',
    sunColor = '#fff7c2',
    sunPos = [22, 34, -38],
    showClouds = true,
    cloudColor = '#ffffff',
    cloudOpacity = 0.92,
    isNight = false,
  } = opts;

  const group = new THREE.Group();

  // Gokyuzu kubbesi (temiz dikey gradyan)
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0.0, topColor);
  grad.addColorStop(0.36, midColor);
  grad.addColorStop(0.55, bottomColor);
  grad.addColorStop(1.0, bottomColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 128);

  const skyTex = new THREE.CanvasTexture(canvas);
  skyTex.colorSpace = THREE.SRGBColorSpace;
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(92, 24, 16),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false })
  );
  group.add(dome);

  // Ikonik KARE Minecraft Gunesi / Ayi
  const sunGroup = new THREE.Group();
  sunGroup.position.set(...sunPos);
  sunGroup.lookAt(0, 4, 0);
  const halo = new THREE.Mesh(
    new THREE.PlaneGeometry(11.5, 11.5),
    new THREE.MeshBasicMaterial({
      color: sunColor,
      transparent: true,
      opacity: isNight ? 0.16 : 0.28,
      fog: false,
      depthWrite: false,
    })
  );
  const core = new THREE.Mesh(
    new THREE.PlaneGeometry(6.8, 6.8),
    new THREE.MeshBasicMaterial({ color: sunColor, fog: false })
  );
  core.position.z = 0.05;
  sunGroup.add(halo, core);
  group.add(sunGroup);

  // Gece yildizlari (kare pikseller!)
  if (isNight) {
    const rng = createRng(991);
    const starMat = new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false });
    const starGeo = new THREE.BoxGeometry(0.45, 0.45, 0.45);
    for (let i = 0; i < 45; i++) {
      const a = rng() * Math.PI * 2;
      const elev = 0.25 + rng() * 0.95;
      const r = 68;
      const s = new THREE.Mesh(starGeo, starMat);
      s.position.set(Math.cos(a) * Math.cos(elev) * r, Math.sin(elev) * r, Math.sin(a) * Math.cos(elev) * r);
      group.add(s);
    }
  }

  // Klasik Duz 3B Blok Minecraft Bulutlari
  if (showClouds) {
    const cloudMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(cloudColor),
      roughness: 0.95,
      metalness: 0.0,
      emissive: new THREE.Color(cloudColor),
      emissiveIntensity: isNight ? 0.08 : 0.42,
      transparent: cloudOpacity < 1,
      opacity: cloudOpacity,
      fog: true,
    });
    const clouds = [
      [-18, 22, -26, 12, 1.4, 5],
      [8, 24, -30, 15, 1.4, 6],
      [-4, 21, -18, 9, 1.3, 4],
      [22, 23, -18, 11, 1.4, 5],
      [-26, 23, -10, 10, 1.3, 4],
      [14, 22, -44, 16, 1.5, 6],
      [-16, 25, -42, 14, 1.4, 5],
    ];
    for (const [cx, cy, cz, cw, ch, cd] of clouds) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(cw, ch, cd), cloudMat);
      m.position.set(cx, cy, cz);
      m.castShadow = false;
      m.receiveShadow = false;
      group.add(m);
    }
  }

  return group;
}

// ============================================================================
// MINECRAFT SHADER-MOD / BLENDER CYCLES ISIK PRESETLERI
// ============================================================================
export function applyMinecraftLighting(scene, preset = 'sunny_village') {
  const configs = {
    sunny_village: {
      bg: '#76b8ff',
      fogColor: '#98d0ff',
      fogDensity: 0.0068,
      sky: { topColor: '#3f8bf2', midColor: '#76baff', bottomColor: '#c8e8ff', sunPos: [20, 34, -36] },
      sunColor: '#fff6de',
      sunInt: 2.85,
      sunDir: [9, 17, 13],
      hemiSky: '#d4ecff',
      hemiGround: '#a89678',
      hemiInt: 1.38,
      rimColor: '#fff5e0',
      rimInt: 0.52,
      rimDir: [-6, 6, 10],
    },
    golden_hour: {
      bg: '#f2b174',
      fogColor: '#f6c58e',
      fogDensity: 0.0082,
      sky: {
        topColor: '#4879c9',
        midColor: '#ebaa70',
        bottomColor: '#ffe0a8',
        sunColor: '#ffea94',
        sunPos: [14, 18, -40],
        cloudColor: '#fff0d9',
      },
      sunColor: '#ffe2a6',
      sunInt: 2.85,
      sunDir: [11, 14, 12],
      hemiSky: '#ffe8c4',
      hemiGround: '#9c7c5c',
      hemiInt: 1.28,
      rimColor: '#dcecff',
      rimInt: 0.52,
      rimDir: [-7, 7, 10],
    },
    cave_torch: {
      bg: '#1c2130',
      fogColor: '#202636',
      fogDensity: 0.022,
      sky: null,
      sunColor: '#ffc882',
      sunInt: 1.55,
      sunDir: [5, 11, 9],
      hemiSky: '#7890bd',
      hemiGround: '#614933',
      hemiInt: 0.95,
      rimColor: '#ffaa52',
      rimInt: 0.65,
      rimDir: [-6, 5, 8],
    },
    interior_warm: {
      bg: '#382a1e',
      fogColor: '#3c2e22',
      fogDensity: 0.012,
      sky: null,
      sunColor: '#fff0cc',
      sunInt: 2.45,
      sunDir: [7, 13, 11],
      hemiSky: '#fff0d6',
      hemiGround: '#967658',
      hemiInt: 1.32,
      rimColor: '#d4e8ff',
      rimInt: 0.52,
      rimDir: [-7, 6, 9],
    },
    night_moon: {
      bg: '#0c1428',
      fogColor: '#121d38',
      fogDensity: 0.015,
      sky: {
        topColor: '#070d1c',
        midColor: '#122142',
        bottomColor: '#1e355e',
        sunColor: '#dcecff',
        sunPos: [-18, 28, -38],
        cloudColor: '#3a4e73',
        cloudOpacity: 0.55,
        isNight: true,
      },
      sunColor: '#9ac2ff',
      sunInt: 1.35,
      sunDir: [-10, 15, 9],
      hemiSky: '#4668a6',
      hemiGround: '#242228',
      hemiInt: 0.72,
      rimColor: '#ffd28a',
      rimInt: 0.45,
      rimDir: [8, 5, 7],
    },
  };

  const c = configs[preset] || configs.sunny_village;
  scene.background = new THREE.Color(c.bg);
  scene.fog = new THREE.FogExp2(c.fogColor, c.fogDensity);

  if (c.sky) {
    scene.add(createMinecraftSkyDome(c.sky));
  }

  const hemi = new THREE.HemisphereLight(c.hemiSky, c.hemiGround, c.hemiInt);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(c.sunColor, c.sunInt);
  sun.position.set(...c.sunDir);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 52;
  const bound = 14;
  sun.shadow.camera.left = -bound;
  sun.shadow.camera.right = bound;
  sun.shadow.camera.top = bound;
  sun.shadow.camera.bottom = -bound;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.025;
  scene.add(sun);

  const rim = new THREE.DirectionalLight(c.rimColor, c.rimInt);
  rim.position.set(...c.rimDir);
  scene.add(rim);

  return { sun, hemi, rim };
}

// ============================================================================
// KARAKTER PIKSEL DOKU YARDIMCILARI (8x8 Yuz, 8x12 Govde, 4x12 Kol/Bacak)
// ============================================================================
function shadeHex(hex, factor) {
  const c = new THREE.Color(hex);
  c.multiplyScalar(factor);
  return `#${c.getHexString()}`;
}

function createSkinNoiseTex(key, w, h, baseHex, seed, extraFn = null) {
  return createPixelTexture(key, Math.max(w, h), (ctx, size) => {
    const rng = createRng(seed);
    const sx = size / w;
    const sy = size / h;
    const tones = [
      shadeHex(baseHex, 0.93),
      baseHex,
      shadeHex(baseHex, 1.04),
      shadeHex(baseHex, 0.97),
    ];
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        ctx.fillStyle = tones[Math.floor(rng() * tones.length)];
        ctx.fillRect(x * sx, y * sy, Math.ceil(sx), Math.ceil(sy));
      }
    }
    if (extraFn) extraFn(ctx, w, h, sx, sy);
  });
}

function makeSolidFaceCanvas(w, h, drawFn) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// 3B Kabartmali Kalp & Altin Yildiz Goz Spritelari (ref_03.png'deki gibi!)
const HEART_EYE_GRID = [
  '.RR.RR.',
  'RPRRRPR',
  'RRRRRRR',
  '.RRRRR.',
  '..RRR..',
  '...R...',
];
const HEART_EYE_PAL = { R: '#e62222', P: '#ff8a8a' };

const GOLD_EYE_GRID = [
  '..YY..',
  '.YWWY.',
  'YYWWYY',
  'YYYYYY',
  '.YYYY.',
  '..YY..',
];
const GOLD_EYE_PAL = { Y: '#ffd01a', W: '#fff8b0' };

// ============================================================================
// 1. MINECRAFT INSAN KARAKTERI (MinecraftRig — 8x8x8 Kafa, 8x12x4 Govde, 4x12x4 Uzuvlar)
// ============================================================================
export class MinecraftRig {
  constructor(opts = {}) {
    const {
      skinColor = '#d9a47c',
      hairColor = '#3c2618',
      hairStyle = 'classic', // 'classic' | 'swept' | 'top_hat' | 'miner_hat' | 'bandana' | 'bald'
      eyeColor = '#2b5ea8',
      outfit = 'miner', // 'entrepreneur' | 'miner' | 'merchant' | 'sailor' | 'steve' | 'mayor'
      shirtColor = '#3b82c4',
      pantsColor = '#2c426e',
      accentColor = '#d6a42b',
      beard = false,
      mustache = false,
      expression = 'neutral',
      scale = 1.0,
      seed = 17,
    } = opts;

    this.opts = {
      skinColor,
      hairColor,
      hairStyle,
      eyeColor,
      outfit,
      shirtColor,
      pantsColor,
      accentColor,
      beard,
      mustache,
      seed,
    };
    this.expression = expression;
    this.mouthOpen = 0;

    this.root = new THREE.Group();
    this.root.scale.setScalar(scale);
    this.root.userData.rcRig = this;

    // Pelvis (yerden y = 12*PX = 0.75 yukarida, bacak boyu tam 0.75)
    this.pelvis = new THREE.Group();
    this.pelvis.position.y = 12 * PX;
    this.root.add(this.pelvis);

    // --- GOVDE (8x12x4 px = 0.50 x 0.75 x 0.25) ---
    this.torsoPivot = new THREE.Group();
    this.pelvis.add(this.torsoPivot);

    const torsoTex = this._buildTorsoTextures();
    const torsoMats = [
      mcMat('#ffffff', { map: torsoTex.side }),
      mcMat('#ffffff', { map: torsoTex.side }),
      mcMat('#ffffff', { map: torsoTex.top }),
      mcMat('#ffffff', { map: torsoTex.top }),
      mcMat('#ffffff', { map: torsoTex.front }),
      mcMat('#ffffff', { map: torsoTex.back }),
    ];
    this.torsoMesh = mcBox(8 * PX, 12 * PX, 4 * PX, torsoMats);
    this.torsoMesh.position.y = 6 * PX;
    this.torsoPivot.add(this.torsoMesh);

    // 3B Kabartmali kiyafet detaylari (kravat / kemer tokasi / yaka / aski — ref'teki 3B relief hissi!)
    this._buildTorso3DDetails();

    // --- KAFA (8x8x8 px = 0.50 x 0.50 x 0.50) ---
    this.headPivot = new THREE.Group();
    this.headPivot.position.y = 12 * PX;
    this.torsoPivot.add(this.headPivot);

    const headSideTex = makeSolidFaceCanvas(8, 8, (ctx) => this._drawHeadSide(ctx));
    const headTopTex = makeSolidFaceCanvas(8, 8, (ctx) => this._drawHeadTop(ctx));
    const headBackTex = makeSolidFaceCanvas(8, 8, (ctx) => this._drawHeadBack(ctx));
    const headBottomTex = makeSolidFaceCanvas(8, 8, (ctx) => {
      ctx.fillStyle = shadeHex(skinColor, 0.88);
      ctx.fillRect(0, 0, 8, 8);
    });

    this._faceCanvas = document.createElement('canvas');
    this._faceCanvas.width = 16;
    this._faceCanvas.height = 16;
    this._faceCtx = this._faceCanvas.getContext('2d');
    this._faceCtx.imageSmoothingEnabled = false;
    this._faceTex = new THREE.CanvasTexture(this._faceCanvas);
    this._faceTex.magFilter = THREE.NearestFilter;
    this._faceTex.minFilter = THREE.NearestFilter;
    this._faceTex.generateMipmaps = false;
    this._faceTex.colorSpace = THREE.SRGBColorSpace;

    const headMats = [
      mcMat('#ffffff', { map: headSideTex }),
      mcMat('#ffffff', { map: headSideTex }),
      mcMat('#ffffff', { map: headTopTex }),
      mcMat('#ffffff', { map: headBottomTex }),
      mcMat('#ffffff', { map: this._faceTex }),
      mcMat('#ffffff', { map: headBackTex }),
    ];
    this.headMesh = mcBox(8 * PX, 8 * PX, 8 * PX, headMats);
    this.headMesh.position.y = 4 * PX;
    this.headPivot.add(this.headMesh);

    // 3B Kabartmali Kaslar (animasyonlu — kizgin/saskin/mutlu!)
    this.leftBrow = mcBox(2.4 * PX, 0.75 * PX, 0.5 * PX, shadeHex(hairColor, 0.85));
    this.leftBrow.position.set(-1.9 * PX, 5.25 * PX, 4.25 * PX);
    this.rightBrow = mcBox(2.4 * PX, 0.75 * PX, 0.5 * PX, shadeHex(hairColor, 0.85));
    this.rightBrow.position.set(1.9 * PX, 5.25 * PX, 4.25 * PX);
    this.headPivot.add(this.leftBrow, this.rightBrow);

    // 3B Kabartmali Ozel Gozler (Kalp Goz & Altin Yildiz Goz — ref_03.png gibi!)
    this.heartEyesGroup = new THREE.Group();
    const hL = createVoxelSprite(HEART_EYE_GRID, HEART_EYE_PAL, {
      voxelSize: 0.017,
      depth: 1.5,
      emissive: '#660808',
      emissiveIntensity: 0.3,
      cacheKey: 'mc_heart_eye',
    });
    hL.position.set(-1.8 * PX, 4.0 * PX, 4.22 * PX);
    const hR = hL.clone();
    hR.position.x = 1.8 * PX;
    this.heartEyesGroup.add(hL, hR);
    this.heartEyesGroup.visible = false;
    this.headPivot.add(this.heartEyesGroup);

    this.goldEyesGroup = new THREE.Group();
    const gL = createVoxelSprite(GOLD_EYE_GRID, GOLD_EYE_PAL, {
      voxelSize: 0.019,
      depth: 1.5,
      emissive: '#996600',
      emissiveIntensity: 0.55,
      cacheKey: 'mc_gold_eye',
    });
    gL.position.set(-1.8 * PX, 4.0 * PX, 4.22 * PX);
    const gR = gL.clone();
    gR.position.x = 1.8 * PX;
    this.goldEyesGroup.add(gL, gR);
    this.goldEyesGroup.visible = false;
    this.headPivot.add(this.goldEyesGroup);

    // 3B Sac / Sapka / Biyik Katmani (Minecraft 2. katman kabartmasi!)
    this._buildHead3DLayer();

    // 3B Piksel Ter Damlasi (panik/yorgunluk icin!)
    this.sweatDrop = createVoxelSprite(
      ['.C.', 'CBC', 'BBB', '.B.'],
      { C: '#c4f1ff', B: '#38bdf8' },
      { voxelSize: 0.024, depth: 1.2, emissive: '#1e6b99', emissiveIntensity: 0.25, cacheKey: 'mc_sweat' }
    );
    this.sweatDrop.position.set(4.5 * PX, 5.8 * PX, 2.2 * PX);
    this.sweatDrop.visible = false;
    this.headPivot.add(this.sweatDrop);

    // --- KOLLAR (4x12x4 px, omuzdan pivotlu!) ---
    const armTex = this._buildArmTexture();
    const armMat = mcMat('#ffffff', { map: armTex });
    this.leftArmPivot = new THREE.Group();
    this.leftArmPivot.position.set(-6 * PX, 11 * PX, 0);
    this.torsoPivot.add(this.leftArmPivot);
    const leftArmMesh = mcBox(4 * PX, 12 * PX, 4 * PX, armMat);
    leftArmMesh.position.y = -5 * PX;
    this.leftArmPivot.add(leftArmMesh);
    this.leftHand = new THREE.Group();
    this.leftHand.position.set(0, -10.2 * PX, 1.8 * PX);
    this.leftArmPivot.add(this.leftHand);

    this.rightArmPivot = new THREE.Group();
    this.rightArmPivot.position.set(6 * PX, 11 * PX, 0);
    this.torsoPivot.add(this.rightArmPivot);
    const rightArmMesh = mcBox(4 * PX, 12 * PX, 4 * PX, armMat);
    rightArmMesh.position.y = -5 * PX;
    this.rightArmPivot.add(rightArmMesh);
    this.rightHand = new THREE.Group();
    this.rightHand.position.set(0, -10.2 * PX, 1.8 * PX);
    this.rightArmPivot.add(this.rightHand);

    // --- BACAKLAR (4x12x4 px, kalcadan pivotlu!) ---
    const legTex = this._buildLegTexture();
    const legMat = mcMat('#ffffff', { map: legTex });
    this.leftLegPivot = new THREE.Group();
    this.leftLegPivot.position.set(-2 * PX, 0, 0);
    this.pelvis.add(this.leftLegPivot);
    const leftLegMesh = mcBox(4 * PX, 12 * PX, 4 * PX, legMat);
    leftLegMesh.position.y = -6 * PX;
    this.leftLegPivot.add(leftLegMesh);

    this.rightLegPivot = new THREE.Group();
    this.rightLegPivot.position.set(2 * PX, 0, 0);
    this.pelvis.add(this.rightLegPivot);
    const rightLegMesh = mcBox(4 * PX, 12 * PX, 4 * PX, legMat);
    rightLegMesh.position.y = -6 * PX;
    this.rightLegPivot.add(rightLegMesh);

    this.setFace({ expression });
  }

  _drawHeadSide(ctx) {
    const { skinColor, hairColor, hairStyle, seed } = this.opts;
    const rng = createRng(seed + 11);
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        ctx.fillStyle = rng() > 0.5 ? skinColor : shadeHex(skinColor, 0.94);
        ctx.fillRect(x, y, 1, 1);
      }
    }
    if (hairStyle !== 'bald') {
      ctx.fillStyle = hairColor;
      ctx.fillRect(0, 0, 8, 2);
      ctx.fillRect(0, 2, 3, 4);
      ctx.fillStyle = shadeHex(hairColor, 1.15);
      ctx.fillRect(1, 1, 2, 2);
    }
  }

  _drawHeadTop(ctx) {
    const { skinColor, hairColor, hairStyle, seed } = this.opts;
    const base = hairStyle === 'bald' ? skinColor : hairColor;
    const rng = createRng(seed + 19);
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        ctx.fillStyle = rng() > 0.45 ? base : shadeHex(base, 1.14);
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }

  _drawHeadBack(ctx) {
    const { skinColor, hairColor, hairStyle, seed } = this.opts;
    const rng = createRng(seed + 23);
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        const isHair = hairStyle !== 'bald' && y < 6;
        const base = isHair ? hairColor : skinColor;
        ctx.fillStyle = rng() > 0.5 ? base : shadeHex(base, 0.92);
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }

  _buildHead3DLayer() {
    const { hairColor, hairStyle, accentColor, beard, mustache } = this.opts;

    if (hairStyle === 'classic' || hairStyle === 'swept') {
      // 3B sac perceli (2. katman hafif kabarik!)
      const topHair = mcBox(8.4 * PX, 1.4 * PX, 8.4 * PX, hairColor);
      topHair.position.set(0, 7.6 * PX, 0);
      const bang1 = mcBox(5.2 * PX, 1.2 * PX, 0.6 * PX, shadeHex(hairColor, 1.08));
      bang1.position.set(hairStyle === 'swept' ? -1.4 * PX : 0, 6.7 * PX, 4.15 * PX);
      const bang2 = mcBox(2.2 * PX, 1.8 * PX, 0.6 * PX, hairColor);
      bang2.position.set(3.0 * PX, 6.4 * PX, 4.15 * PX);
      this.headPivot.add(topHair, bang1, bang2);
    } else if (hairStyle === 'top_hat') {
      // 1848 zengin girisimci silindir sapkasi (Sam Brannan imzasi!)
      const brim = mcBox(10.6 * PX, 0.9 * PX, 10.6 * PX, '#1c1e26');
      brim.position.set(0, 7.8 * PX, 0);
      const crown = mcBox(7.4 * PX, 4.4 * PX, 7.4 * PX, '#232630');
      crown.position.set(0, 10.4 * PX, 0);
      const band = mcBox(7.65 * PX, 1.0 * PX, 7.65 * PX, accentColor || '#e8b923', {
        roughness: 0.45,
        metalness: 0.35,
      });
      band.position.set(0, 8.8 * PX, 0);
      this.headPivot.add(brim, crown, band);
    } else if (hairStyle === 'miner_hat') {
      // Madenci bareti + onunde isildayan 3B fener!
      const shell = mcBox(8.8 * PX, 2.8 * PX, 8.8 * PX, '#d99a26');
      shell.position.set(0, 7.4 * PX, 0);
      const visor = mcBox(8.8 * PX, 0.7 * PX, 2.2 * PX, '#b87d18');
      visor.position.set(0, 6.4 * PX, 4.8 * PX);
      const lampHousing = mcBox(2.4 * PX, 2.0 * PX, 1.2 * PX, '#474d56');
      lampHousing.position.set(0, 7.7 * PX, 4.6 * PX);
      const lampBulb = mcBox(1.6 * PX, 1.2 * PX, 0.4 * PX, '#fff394', {
        emissive: '#ffdf4d',
        emissiveIntensity: 1.4,
      });
      lampBulb.position.set(0, 7.7 * PX, 5.25 * PX);
      this.headPivot.add(shell, visor, lampHousing, lampBulb);
    } else if (hairStyle === 'bandana') {
      const band = mcBox(8.5 * PX, 1.8 * PX, 8.5 * PX, accentColor || '#c9332d');
      band.position.set(0, 6.6 * PX, 0);
      this.headPivot.add(band);
    }

    if (mustache) {
      const stache = mcBox(4.4 * PX, 0.9 * PX, 0.65 * PX, hairColor);
      stache.position.set(0, 2.35 * PX, 4.25 * PX);
      this.headPivot.add(stache);
    }
    if (beard) {
      const chin = mcBox(6.4 * PX, 2.0 * PX, 0.7 * PX, hairColor);
      chin.position.set(0, 1.0 * PX, 4.22 * PX);
      this.headPivot.add(chin);
    }
  }

  _buildTorsoTextures() {
    const { outfit, shirtColor, accentColor, skinColor, seed } = this.opts;
    const makeFace = (role) =>
      makeSolidFaceCanvas(8, 12, (ctx) => {
        const rng = createRng(seed + (role === 'front' ? 41 : 47));
        for (let y = 0; y < 12; y++) {
          for (let x = 0; x < 8; x++) {
            ctx.fillStyle = rng() > 0.5 ? shirtColor : shadeHex(shirtColor, 0.93);
            ctx.fillRect(x, y, 1, 1);
          }
        }
        if (role === 'front') {
          if (outfit === 'entrepreneur' || outfit === 'mayor') {
            // Beyaz gomlek V yakasi + kirmizi/altin kravat + koyu yelek dugmeleri!
            ctx.fillStyle = '#f2f4f8';
            ctx.fillRect(2, 0, 4, 4);
            ctx.fillRect(3, 4, 2, 2);
            ctx.fillStyle = accentColor || '#d62828';
            ctx.fillRect(3, 1, 2, 6);
            // Altin yelek dugmeleri + saat zinciri
            ctx.fillStyle = '#f4c531';
            ctx.fillRect(2, 6, 1, 1);
            ctx.fillRect(5, 6, 1, 1);
            ctx.fillRect(2, 8, 1, 1);
            ctx.fillRect(5, 8, 1, 1);
            ctx.fillRect(4, 9, 3, 1);
            // Kemer
            ctx.fillStyle = '#2d1c10';
            ctx.fillRect(0, 10, 8, 2);
            ctx.fillStyle = '#f4c531';
            ctx.fillRect(3, 10, 2, 2);
          } else if (outfit === 'miner') {
            // Ekose gomlek + kot tulum askisi + deri kemer
            ctx.fillStyle = shadeHex(shirtColor, 0.72);
            for (let y = 0; y < 12; y += 2) ctx.fillRect(0, y, 8, 1);
            for (let x = 0; x < 8; x += 3) ctx.fillRect(x, 0, 1, 12);
            ctx.fillStyle = '#2a4575';
            ctx.fillRect(1, 0, 1, 12);
            ctx.fillRect(6, 0, 1, 12);
            ctx.fillRect(0, 6, 8, 6);
            ctx.fillStyle = '#d9a426';
            ctx.fillRect(1, 6, 1, 1);
            ctx.fillRect(6, 6, 1, 1);
            ctx.fillStyle = '#472c18';
            ctx.fillRect(0, 10, 8, 2);
          } else if (outfit === 'merchant') {
            ctx.fillStyle = '#e5dcc8';
            ctx.fillRect(1, 3, 6, 9);
            ctx.fillStyle = '#5c3c1e';
            ctx.fillRect(0, 4, 8, 1);
            ctx.fillStyle = accentColor || '#c9332d';
            ctx.fillRect(2, 0, 4, 2);
          } else if (outfit === 'sailor') {
            for (let y = 0; y < 12; y += 2) {
              ctx.fillStyle = y % 4 === 0 ? '#f0f4f8' : '#254a8c';
              ctx.fillRect(0, y, 8, 2);
            }
          } else {
            // Classic Steve yaka
            ctx.fillStyle = skinColor;
            ctx.fillRect(2, 0, 4, 1);
            ctx.fillRect(3, 1, 2, 1);
          }
        }
      });

    return {
      front: makeFace('front'),
      back: makeFace('back'),
      side: makeFace('side'),
      top: makeSolidFaceCanvas(8, 4, (ctx) => {
        ctx.fillStyle = shirtColor;
        ctx.fillRect(0, 0, 8, 4);
      }),
    };
  }

  _buildTorso3DDetails() {
    const { outfit, accentColor } = this.opts;
    if (outfit === 'entrepreneur' || outfit === 'mayor') {
      // 3B kabarik kravat + altin kemer tokasi
      const tie = mcBox(1.4 * PX, 5.2 * PX, 0.45 * PX, accentColor || '#d62828');
      tie.position.set(0, 8.2 * PX, 2.2 * PX);
      const buckle = mcBox(2.0 * PX, 1.4 * PX, 0.45 * PX, '#f4c531', { roughness: 0.35, metalness: 0.5 });
      buckle.position.set(0, 1.2 * PX, 2.2 * PX);
      this.torsoPivot.add(tie, buckle);
    } else if (outfit === 'miner') {
      const buckle = mcBox(1.8 * PX, 1.3 * PX, 0.45 * PX, '#c99724', { roughness: 0.4, metalness: 0.4 });
      buckle.position.set(0, 1.3 * PX, 2.2 * PX);
      this.torsoPivot.add(buckle);
    }
  }

  _buildArmTexture() {
    const { shirtColor, skinColor, outfit, seed } = this.opts;
    return makeSolidFaceCanvas(4, 12, (ctx) => {
      const rng = createRng(seed + 61);
      const sleeveLen = outfit === 'entrepreneur' || outfit === 'mayor' ? 10 : 5;
      for (let y = 0; y < 12; y++) {
        const base = y < sleeveLen ? shirtColor : skinColor;
        for (let x = 0; x < 4; x++) {
          ctx.fillStyle = rng() > 0.5 ? base : shadeHex(base, 0.93);
          ctx.fillRect(x, y, 1, 1);
        }
      }
      if (outfit === 'entrepreneur' || outfit === 'mayor') {
        ctx.fillStyle = '#f2f4f8';
        ctx.fillRect(0, 9, 4, 1); // beyaz gomlek manseti
      }
    });
  }

  _buildLegTexture() {
    const { pantsColor, seed } = this.opts;
    return makeSolidFaceCanvas(4, 12, (ctx) => {
      const rng = createRng(seed + 71);
      for (let y = 0; y < 12; y++) {
        const base = y >= 9 ? '#332720' : pantsColor;
        for (let x = 0; x < 4; x++) {
          ctx.fillStyle = rng() > 0.5 ? base : shadeHex(base, 0.92);
          ctx.fillRect(x, y, 1, 1);
        }
      }
    });
  }

  setFace({ expression = this.expression, mouthOpen = this.mouthOpen, sweat = false } = {}) {
    this.expression = expression;
    this.mouthOpen = mouthOpen;
    this.sweatDrop.visible = Boolean(sweat);

    const ctx = this._faceCtx;
    const { skinColor, hairColor, hairStyle, eyeColor, seed } = this.opts;
    const rng = createRng(seed + 5);

    // 16x16 yuz dokusu (2x2 piksel = 1 klasik Minecraft pikseli, ince ifade kontrolu!)
    for (let y = 0; y < 16; y += 2) {
      for (let x = 0; x < 16; x += 2) {
        ctx.fillStyle = rng() > 0.5 ? skinColor : shadeHex(skinColor, 0.95);
        ctx.fillRect(x, y, 2, 2);
      }
    }

    // Alin saci
    if (hairStyle !== 'bald') {
      ctx.fillStyle = hairColor;
      ctx.fillRect(0, 0, 16, 4);
      ctx.fillRect(0, 4, 2, 2);
      ctx.fillRect(14, 4, 2, 2);
    }

    // Ozel 3B goz gorunurlugu
    this.heartEyesGroup.visible = expression === 'heart_eyes';
    this.goldEyesGroup.visible = expression === 'gold_eyes';

    // 3B kas pozu
    this.leftBrow.position.y = 5.25 * PX;
    this.rightBrow.position.y = 5.25 * PX;
    this.leftBrow.rotation.z = 0;
    this.rightBrow.rotation.z = 0;

    if (expression === 'angry' || expression === 'determined') {
      this.leftBrow.rotation.z = -0.26;
      this.rightBrow.rotation.z = 0.26;
      this.leftBrow.position.y = 5.0 * PX;
      this.rightBrow.position.y = 5.0 * PX;
    } else if (expression === 'shocked' || expression === 'excited') {
      this.leftBrow.position.y = 5.8 * PX;
      this.rightBrow.position.y = 5.8 * PX;
    } else if (expression === 'worried' || expression === 'tired') {
      this.leftBrow.rotation.z = 0.24;
      this.rightBrow.rotation.z = -0.24;
      this.leftBrow.position.y = 5.45 * PX;
      this.rightBrow.position.y = 5.45 * PX;
    } else if (expression === 'smug') {
      this.leftBrow.rotation.z = 0.14;
      this.rightBrow.rotation.z = -0.18;
      this.rightBrow.position.y = 5.65 * PX;
    }

    // Gozler (kalp/altin goz aktif degilse 16x16 yuze keskin pikselle ciz)
    if (expression !== 'heart_eyes' && expression !== 'gold_eyes') {
      if (expression === 'happy' && mouthOpen < 0.2) {
        // Neseli kapali goz pikselleri
        ctx.fillStyle = '#1b1d24';
        ctx.fillRect(2, 7, 4, 2);
        ctx.fillRect(10, 7, 4, 2);
      } else if (expression === 'tired') {
        // Yari kapali yorgun goz
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(2, 8, 4, 2);
        ctx.fillRect(10, 8, 4, 2);
        ctx.fillStyle = '#242933';
        ctx.fillRect(3, 8, 2, 2);
        ctx.fillRect(11, 8, 2, 2);
        ctx.fillStyle = shadeHex(skinColor, 0.78);
        ctx.fillRect(2, 7, 4, 1);
        ctx.fillRect(10, 7, 4, 1);
      } else {
        // Klasik Minecraft keskin beyaz + renkli goz bebegi!
        const eyeH = expression === 'shocked' ? 4 : 3;
        const eyeY = expression === 'shocked' ? 6 : 7;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(2, eyeY, 4, eyeH);
        ctx.fillRect(10, eyeY, 4, eyeH);
        ctx.fillStyle = eyeColor;
        if (expression === 'shocked') {
          ctx.fillRect(3, eyeY + 1, 2, 2);
          ctx.fillRect(11, eyeY + 1, 2, 2);
        } else {
          ctx.fillRect(4, eyeY, 2, eyeH);
          ctx.fillRect(10, eyeY, 2, eyeH);
        }
        // Kucuk beyaz parlama pikseli
        ctx.fillStyle = '#eaf6ff';
        ctx.fillRect(4, eyeY, 1, 1);
        ctx.fillRect(10, eyeY, 1, 1);
      }
    }

    // Burun golgesi
    ctx.fillStyle = shadeHex(skinColor, 0.84);
    ctx.fillRect(7, 10, 2, 1);

    // Agiz (konusma acikligi + duygu!)
    if (mouthOpen > 0.22 || expression === 'shocked') {
      const mh = expression === 'shocked' ? 3 : mouthOpen > 0.6 ? 3 : 2;
      ctx.fillStyle = '#3d1818';
      ctx.fillRect(6, 12, 4, mh);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(6, 12, 4, 1);
    } else if (expression === 'happy' || expression === 'smug' || expression === 'excited' || expression === 'heart_eyes' || expression === 'gold_eyes') {
      ctx.fillStyle = '#3b1c14';
      ctx.fillRect(5, 12, 6, 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(6, 12, 4, 1);
    } else if (expression === 'angry' || expression === 'worried' || expression === 'tired') {
      ctx.fillStyle = '#4a261a';
      ctx.fillRect(5, 13, 6, 1);
      ctx.fillRect(5, 14, 1, 1);
      ctx.fillRect(10, 14, 1, 1);
    } else {
      ctx.fillStyle = '#5c3322';
      ctx.fillRect(6, 12, 4, 1);
    }

    this._faceTex.needsUpdate = true;
  }

  poseArm(side, { sx = 0, sy = 0, sz = 0 } = {}) {
    const p = side === 'left' ? this.leftArmPivot : this.rightArmPivot;
    p.rotation.set(sx, sy, sz);
  }

  poseLeg(side, { hx = 0, hz = 0 } = {}) {
    const p = side === 'left' ? this.leftLegPivot : this.rightLegPivot;
    p.rotation.set(hx, 0, hz);
  }

  applyIdle(t, seed = 0) {
    const ph = t * 2.4 + seed;
    this.pelvis.position.y = 12 * PX + Math.sin(ph) * 0.015;
    this.torsoPivot.rotation.set(0, 0, Math.sin(ph * 0.6) * 0.02);
    this.headPivot.rotation.y = Math.sin(ph * 0.5) * 0.08;
    this.headPivot.rotation.x = Math.sin(ph * 0.7) * 0.03;
    this.leftArmPivot.rotation.set(Math.sin(ph) * 0.06, 0, -0.09);
    this.rightArmPivot.rotation.set(-Math.sin(ph) * 0.06, 0, 0.09);
    this.leftLegPivot.rotation.set(0, 0, 0);
    this.rightLegPivot.rotation.set(0, 0, 0);
  }

  applyWalk(t, speed = 7.5, amp = 0.65) {
    const w = t * speed;
    this.pelvis.position.y = 12 * PX + Math.abs(Math.sin(w)) * 0.06;
    this.torsoPivot.rotation.set(0.06, Math.sin(w) * 0.07, 0);
    this.leftLegPivot.rotation.set(Math.sin(w) * amp, 0, 0);
    this.rightLegPivot.rotation.set(-Math.sin(w) * amp, 0, 0);
    this.leftArmPivot.rotation.set(-Math.sin(w) * amp * 0.85, 0, -0.1);
    this.rightArmPivot.rotation.set(Math.sin(w) * amp * 0.85, 0, 0.1);
    this.headPivot.rotation.y = Math.sin(w * 0.5) * 0.06;
  }

  applyMineSwing(t, speed = 8.5, seed = 0) {
    const ph = t * speed + seed;
    const swing = Math.sin(ph);
    this.pelvis.position.y = 12 * PX - Math.max(0, swing) * 0.06;
    this.torsoPivot.rotation.set(0.18 + Math.max(0, swing) * 0.22, -0.15, 0);
    this.rightArmPivot.rotation.set(-1.35 + swing * 1.15, 0.12, 0.18);
    this.leftArmPivot.rotation.set(-0.55 + swing * 0.35, -0.15, -0.22);
    this.leftLegPivot.rotation.set(0.22, 0, -0.05);
    this.rightLegPivot.rotation.set(-0.22, 0, 0.05);
    this.headPivot.rotation.set(0.12 + swing * 0.08, 0, 0);
  }

  applyCelebrate(t, seed = 0) {
    const ph = t * 9.0 + seed;
    const jump = Math.abs(Math.sin(ph)) * 0.18;
    this.pelvis.position.y = 12 * PX + jump;
    // Kollar disariya V seklinde acilir (yuzu asla kapatmaz!)
    this.leftArmPivot.rotation.set(-2.45 + Math.sin(ph * 2) * 0.16, 0, -0.45);
    this.rightArmPivot.rotation.set(-2.45 - Math.sin(ph * 2) * 0.16, 0, 0.45);
    this.leftLegPivot.rotation.set(Math.sin(ph) * 0.22, 0, 0);
    this.rightLegPivot.rotation.set(-Math.sin(ph) * 0.22, 0, 0);
    this.headPivot.rotation.z = Math.sin(ph) * 0.08;
  }

  applyPanic(t, seed = 0) {
    const ph = t * 14.0 + seed;
    this.pelvis.position.y = 12 * PX + Math.abs(Math.sin(ph)) * 0.08;
    this.leftArmPivot.rotation.set(-2.1 + Math.sin(ph) * 0.4, 0, -0.45);
    this.rightArmPivot.rotation.set(-2.1 - Math.sin(ph) * 0.4, 0, 0.45);
    this.headPivot.rotation.y = Math.sin(ph * 0.6) * 0.28;
    this.torsoPivot.rotation.z = Math.sin(ph * 0.7) * 0.08;
  }

  applyTalking(t, isSpeaking = true, baseExpr = this.expression) {
    const open = isSpeaking ? Math.max(0, Math.sin(t * 17.5) * 0.55 + 0.35) : 0;
    this.setFace({ expression: baseExpr, mouthOpen: open, sweat: this.sweatDrop.visible });
    if (isSpeaking) {
      this.headPivot.rotation.x = Math.sin(t * 7.2) * 0.06;
    }
  }

  getFramingAnchorsWorld() {
    const scl = new THREE.Vector3();
    this.root.getWorldScale(scl);
    const s = Math.max(0.05, Math.abs(scl.y));
    const footPos = new THREE.Vector3();
    const pelvisPos = new THREE.Vector3();
    const torsoPos = new THREE.Vector3();
    const headBase = new THREE.Vector3();
    this.root.getWorldPosition(footPos);
    this.pelvis.getWorldPosition(pelvisPos);
    this.torsoPivot.getWorldPosition(torsoPos);
    this.headPivot.getWorldPosition(headBase);

    const chestPos = torsoPos.clone();
    chestPos.y += 0.38 * s;
    const headCenterPos = headBase.clone();
    headCenterPos.y += 0.26 * s;
    const topPos = headBase.clone();
    topPos.y += (this.opts?.hairStyle === 'top_hat' ? 0.82 : 0.58) * s;
    return { footPos, pelvisPos, chestPos, headCenterPos, topPos, sideRadius: 0.52 * s };
  }
}

// ============================================================================
// 2. MINECRAFT KOYLU KARAKTERI (VillagerRig — 3B Burun, 3B Tek Kas, Cubbe!)
// ============================================================================
export class VillagerRig {
  constructor(opts = {}) {
    const {
      skinColor = '#c99372',
      robeColor = '#6b4728',
      apronColor = null,
      hat = 'none', // 'none' | 'farmer_straw' | 'librarian' | 'merchant_cap'
      expression = 'neutral', // 'neutral' | 'happy' | 'shocked' | 'angry' | 'heart_eyes' | 'gold_eyes'
      foldedArms = true,
      scale = 1.0,
      seed = 33,
    } = opts;

    this.opts = { skinColor, robeColor, apronColor, hat, seed };
    this.root = new THREE.Group();
    this.root.scale.setScalar(scale);
    this.root.userData.rcRig = this;

    this.pelvis = new THREE.Group();
    this.pelvis.position.y = 12 * PX;
    this.root.add(this.pelvis);

    // Govde cubbesi (8x12x6 px)
    this.torsoPivot = new THREE.Group();
    this.pelvis.add(this.torsoPivot);
    const robeTex = createSkinNoiseTex(`vil_robe_${robeColor}_${seed}`, 8, 12, robeColor, seed + 5, (ctx) => {
      if (apronColor) {
        ctx.fillStyle = apronColor;
        ctx.fillRect(1, 3, 6, 9);
      }
      ctx.fillStyle = '#3b2412';
      ctx.fillRect(0, 7, 8, 1);
      ctx.fillStyle = '#e5b82e';
      ctx.fillRect(3, 7, 2, 1);
    });
    const torso = mcBox(8 * PX, 12 * PX, 6 * PX, mcMat('#ffffff', { map: robeTex }));
    torso.position.y = 6 * PX;
    this.torsoPivot.add(torso);

    // Uzun Koylu Kafasi (8x10x8 px!)
    this.headPivot = new THREE.Group();
    this.headPivot.position.y = 12 * PX;
    this.torsoPivot.add(this.headPivot);

    const skinTex = createSkinNoiseTex(`vil_skin_${skinColor}_${seed}`, 8, 10, skinColor, seed);
    const head = mcBox(8 * PX, 10 * PX, 8 * PX, mcMat('#ffffff', { map: skinTex }));
    head.position.y = 5 * PX;
    this.headPivot.add(head);

    // Ikonik 3B Cikintili Koylu Burnu (2x4x2 px!)
    const nose = mcBox(2 * PX, 4 * PX, 2.2 * PX, shadeHex(skinColor, 0.92));
    nose.position.set(0, 2.3 * PX, 5.0 * PX);
    this.headPivot.add(nose);

    // 3B Kabartmali Tek Kas (Unibrow!)
    this.brow = mcBox(6.8 * PX, 1.0 * PX, 0.6 * PX, '#472c1a');
    this.brow.position.set(0, 5.6 * PX, 4.25 * PX);
    this.headPivot.add(this.brow);

    // Yesil Koylu Gozleri (3B piksel paneller!)
    const eyeWhiteL = mcBox(1.8 * PX, 1.4 * PX, 0.25 * PX, '#f4f7fa');
    eyeWhiteL.position.set(-2.0 * PX, 4.4 * PX, 4.12 * PX);
    const eyeWhiteR = eyeWhiteL.clone();
    eyeWhiteR.position.x = 2.0 * PX;
    const pupilL = mcBox(0.95 * PX, 1.2 * PX, 0.3 * PX, '#238c42');
    pupilL.position.set(-1.6 * PX, 4.4 * PX, 4.18 * PX);
    const pupilR = pupilL.clone();
    pupilR.position.x = 1.6 * PX;
    this.normalEyes = new THREE.Group();
    this.normalEyes.add(eyeWhiteL, eyeWhiteR, pupilL, pupilR);
    this.headPivot.add(this.normalEyes);

    // Altin Yildiz / Kalp Goz
    this.goldEyes = new THREE.Group();
    const gl = createVoxelSprite(GOLD_EYE_GRID, GOLD_EYE_PAL, {
      voxelSize: 0.019,
      depth: 1.4,
      emissive: '#996600',
      emissiveIntensity: 0.55,
      cacheKey: 'mc_gold_eye',
    });
    gl.position.set(-2.0 * PX, 4.4 * PX, 4.25 * PX);
    const gr = gl.clone();
    gr.position.x = 2.0 * PX;
    this.goldEyes.add(gl, gr);
    this.goldEyes.visible = false;
    this.headPivot.add(this.goldEyes);

    // Sapka secenegi
    if (hat === 'farmer_straw') {
      const brim = mcBox(13 * PX, 0.7 * PX, 13 * PX, '#d9b54a');
      brim.position.set(0, 8.6 * PX, 0);
      const top = mcBox(8.6 * PX, 2.2 * PX, 8.6 * PX, '#e4c35a');
      top.position.set(0, 9.8 * PX, 0);
      const ribbon = mcBox(8.8 * PX, 0.8 * PX, 8.8 * PX, '#a83226');
      ribbon.position.set(0, 9.1 * PX, 0);
      this.headPivot.add(brim, top, ribbon);
    } else if (hat === 'librarian') {
      const book = mcBox(8.8 * PX, 1.8 * PX, 8.8 * PX, '#9e2a24');
      book.position.set(0, 10.6 * PX, 0);
      const pages = mcBox(8.2 * PX, 1.2 * PX, 9.1 * PX, '#f2e8cf');
      pages.position.set(0, 10.6 * PX, 0);
      this.headPivot.add(book, pages);
    }

    // Kollar (katli klasik koylu kollari veya serbest hareketli)
    this.armsGroup = new THREE.Group();
    this.armsGroup.position.set(0, 10.5 * PX, 0);
    this.torsoPivot.add(this.armsGroup);

    this.leftArmPivot = new THREE.Group();
    this.leftArmPivot.position.set(-6 * PX, 10.5 * PX, 0);
    this.rightArmPivot = new THREE.Group();
    this.rightArmPivot.position.set(6 * PX, 10.5 * PX, 0);
    this.leftHand = new THREE.Group();
    this.rightHand = new THREE.Group();

    const armMat = mcMat(shadeHex(robeColor, 0.94));
    if (foldedArms) {
      const lSleeve = mcBox(4 * PX, 8 * PX, 4 * PX, armMat);
      lSleeve.position.set(-5.6 * PX, -3.2 * PX, 1.8 * PX);
      lSleeve.rotation.x = -0.75;
      const rSleeve = mcBox(4 * PX, 8 * PX, 4 * PX, armMat);
      rSleeve.position.set(5.6 * PX, -3.2 * PX, 1.8 * PX);
      rSleeve.rotation.x = -0.75;
      const mid = mcBox(8 * PX, 4 * PX, 4 * PX, armMat);
      mid.position.set(0, -5.2 * PX, 4.4 * PX);
      this.armsGroup.add(lSleeve, rSleeve, mid);
      this.rightHand.position.set(0, -5.2 * PX, 6.4 * PX);
      this.armsGroup.add(this.rightHand);
    } else {
      this.torsoPivot.add(this.leftArmPivot, this.rightArmPivot);
      const la = mcBox(4 * PX, 11 * PX, 4 * PX, armMat);
      la.position.y = -4.5 * PX;
      this.leftArmPivot.add(la);
      this.leftHand.position.set(0, -9.5 * PX, 1.8 * PX);
      this.leftArmPivot.add(this.leftHand);

      const ra = mcBox(4 * PX, 11 * PX, 4 * PX, armMat);
      ra.position.y = -4.5 * PX;
      this.rightArmPivot.add(ra);
      this.rightHand.position.set(0, -9.5 * PX, 1.8 * PX);
      this.rightArmPivot.add(this.rightHand);
    }

    // Bacaklar
    const legMat = mcMat(shadeHex(robeColor, 0.76));
    this.leftLegPivot = new THREE.Group();
    this.leftLegPivot.position.set(-2 * PX, 0, 0);
    this.pelvis.add(this.leftLegPivot);
    const ll = mcBox(4 * PX, 12 * PX, 4 * PX, legMat);
    ll.position.y = -6 * PX;
    this.leftLegPivot.add(ll);

    this.rightLegPivot = new THREE.Group();
    this.rightLegPivot.position.set(2 * PX, 0, 0);
    this.pelvis.add(this.rightLegPivot);
    const rl = mcBox(4 * PX, 12 * PX, 4 * PX, legMat);
    rl.position.y = -6 * PX;
    this.rightLegPivot.add(rl);

    this.setExpression(expression);
  }

  setExpression(expr = 'neutral') {
    this.normalEyes.visible = expr !== 'gold_eyes';
    this.goldEyes.visible = expr === 'gold_eyes';
    if (expr === 'shocked') {
      this.brow.position.y = 6.35 * PX;
      this.brow.rotation.z = 0;
    } else if (expr === 'angry') {
      this.brow.position.y = 5.2 * PX;
      this.brow.rotation.z = 0;
    } else {
      this.brow.position.y = 5.6 * PX;
      this.brow.rotation.z = 0;
    }
  }

  applyIdle(t, seed = 0) {
    const ph = t * 2.2 + seed;
    this.pelvis.position.y = 12 * PX + Math.sin(ph) * 0.015;
    this.headPivot.rotation.y = Math.sin(ph * 0.55) * 0.1;
    this.headPivot.rotation.x = Math.sin(ph * 0.7) * 0.03;
  }

  applyWalk(t, speed = 7.2, amp = 0.55) {
    const w = t * speed;
    this.pelvis.position.y = 12 * PX + Math.abs(Math.sin(w)) * 0.05;
    this.leftLegPivot.rotation.x = Math.sin(w) * amp;
    this.rightLegPivot.rotation.x = -Math.sin(w) * amp;
    this.leftArmPivot.rotation.x = -Math.sin(w) * amp * 0.75;
    this.rightArmPivot.rotation.x = Math.sin(w) * amp * 0.75;
    this.headPivot.rotation.y = Math.sin(w * 0.5) * 0.07;
  }

  applyExcitedHop(t, seed = 0) {
    const ph = t * 9.5 + seed;
    this.pelvis.position.y = 12 * PX + Math.abs(Math.sin(ph)) * 0.2;
    this.headPivot.rotation.z = Math.sin(ph) * 0.08;
    this.leftArmPivot.rotation.set(-2.35, 0, -0.42);
    this.rightArmPivot.rotation.set(-2.35, 0, 0.42);
  }

  getFramingAnchorsWorld() {
    const scl = new THREE.Vector3();
    this.root.getWorldScale(scl);
    const s = Math.max(0.05, Math.abs(scl.y));
    const footPos = new THREE.Vector3();
    const pelvisPos = new THREE.Vector3();
    const torsoPos = new THREE.Vector3();
    const headBase = new THREE.Vector3();
    this.root.getWorldPosition(footPos);
    this.pelvis.getWorldPosition(pelvisPos);
    this.torsoPivot.getWorldPosition(torsoPos);
    this.headPivot.getWorldPosition(headBase);

    const chestPos = torsoPos.clone();
    chestPos.y += 0.38 * s;
    const headCenterPos = headBase.clone();
    headCenterPos.y += 0.32 * s;
    const topPos = headBase.clone();
    topPos.y += 0.68 * s;
    return { footPos, pelvisPos, chestPos, headCenterPos, topPos, sideRadius: 0.52 * s };
  }
}

// ============================================================================
// 3. DEMIR GOLEM (IronGolemRig — referans-minecraft ile birebir 3B kabartmali sarmasik & kas!)
// ============================================================================
export class IronGolemRig {
  constructor(opts = {}) {
    const {
      expression = 'neutral', // 'neutral' | 'heart_eyes' | 'angry'
      scale = 1.0,
      seed = 88,
    } = opts;

    this.root = new THREE.Group();
    this.root.scale.setScalar(scale);
    this.root.userData.rcRig = this;

    // Referans ref_06.png & ref_19.png'deki yatay acik krem + buz mavisi + bej demir bant dokusu!
    const ironBandTex = makeSolidFaceCanvas(16, 16, (ctx) => {
      const rng = createRng(seed);
      const rowColors = ['#f2e8df', '#e5d8cb', '#d8e6f0', '#efe5dc', '#dfd0c2', '#e8eef3', '#e2d4c6', '#d2e0ea'];
      for (let y = 0; y < 16; y++) {
        const base = rowColors[y % rowColors.length];
        for (let x = 0; x < 16; x++) {
          ctx.fillStyle = rng() > 0.3 ? base : shadeHex(base, rng() > 0.5 ? 1.05 : 0.93);
          ctx.fillRect(x, y, 1, 1);
        }
      }
    });
    const ironMat = mcMat('#ffffff', { map: ironBandTex, roughness: 0.76, metalness: 0.08 });

    this.pelvis = new THREE.Group();
    this.pelvis.position.y = 1.05;
    this.root.add(this.pelvis);

    this.torsoPivot = new THREE.Group();
    this.pelvis.add(this.torsoPivot);

    // Genis demir golem govdesi + ince bel
    const waist = mcBox(0.58, 0.34, 0.42, ironMat);
    waist.position.y = 0.17;
    const chest = mcBox(1.16, 0.78, 0.68, ironMat);
    chest.position.y = 0.72;
    this.torsoPivot.add(waist, chest);

    // 3B KABARTMALI YESIL SARMASIKLAR & SARI TOMURCUKLAR (ref_06.png & ref_19.png birebir!)
    const vineGreen1 = mcMat('#6ca12e', { roughness: 0.86 });
    const vineGreen2 = mcMat('#548222', { roughness: 0.86 });
    const vineYellow = mcMat('#ffd020', { roughness: 0.65 });
    const vp = 0.078;
    const frontVines = [
      [-5, 5, 1], [-4, 5, 1], [-4, 4, 2], [-3, 4, 1], [-3, 3, 1], [-3, 2, 2], [-3, 1, 1],
      [-2, 3, 1], [-2, 2, 3], [-1, 2, 1], [-1, 1, 2], [-1, 0, 1], [-1, -1, 1],
      [-4, 1, 1], [-4, 0, 2], [-4, -1, 1], [-5, 2, 2], [-5, 1, 1], [-2, -2, 1],
      [-5, 4, 1], [-5, 3, 2], [-2, 4, 1], [-1, -2, 2], [0, -1, 1],
    ];
    for (const [gx, gy, t] of frontVines) {
      const m = t === 3 ? vineYellow : t === 2 ? vineGreen2 : vineGreen1;
      const v = mcBox(vp, vp, 0.055, m);
      v.position.set(gx * vp, 0.72 + gy * vp, 0.365);
      this.torsoPivot.add(v);
    }

    // Kafa (0.54 x 0.64 x 0.54)
    this.headPivot = new THREE.Group();
    this.headPivot.position.set(0, 1.12, 0.12);
    this.torsoPivot.add(this.headPivot);

    const head = mcBox(0.54, 0.64, 0.54, ironMat);
    head.position.y = 0.32;
    this.headPivot.add(head);

    // Kafa ustu 2 demir cizgi (ref_19.png!)
    const boltL = mcBox(0.06, 0.03, 0.36, '#adb6bf', { metalness: 0.4, roughness: 0.45 });
    boltL.position.set(-0.12, 0.65, 0);
    const boltR = boltL.clone();
    boltR.position.x = 0.12;
    this.headPivot.add(boltL, boltR);

    // 3B Koyu Kahve Tek Kas (ref_03.png & ref_11.png!)
    this.brow = mcBox(0.58, 0.08, 0.08, '#4a3322');
    this.brow.position.set(0, 0.39, 0.28);
    this.headPivot.add(this.brow);

    // 3B Cikintili Demir Burun!
    const nose = mcBox(0.14, 0.28, 0.16, '#928a82');
    nose.position.set(0, 0.12, 0.32);
    this.headPivot.add(nose);

    // Ince Agiz Cizgisi (ref_06.png)
    const mouth = mcBox(0.28, 0.03, 0.03, '#8896a4');
    mouth.position.set(0, 0.12, 0.275);
    this.headPivot.add(mouth);

    // Normal Koyu Soketli Kirmizi Gozler (ref_06.png & ref_11.png)
    this.normalEyes = new THREE.Group();
    for (const sx of [-1, 1]) {
      const sock = mcBox(0.13, 0.12, 0.03, '#101216');
      sock.position.set(sx * 0.14, 0.29, 0.275);
      const red = mcBox(0.07, 0.07, 0.035, '#e62e36', { emissive: '#b81820', emissiveIntensity: 0.55 });
      red.position.set(sx * 0.14, 0.275, 0.282);
      this.normalEyes.add(sock, red);
    }
    this.headPivot.add(this.normalEyes);

    // 3B Kalp Gozler (ref_03.png!)
    this.heartEyes = new THREE.Group();
    const hl = createVoxelSprite(HEART_EYE_GRID, HEART_EYE_PAL, {
      voxelSize: 0.022,
      depth: 1.5,
      emissive: '#881010',
      emissiveIntensity: 0.35,
      cacheKey: 'mc_golem_heart',
    });
    hl.position.set(-0.14, 0.29, 0.295);
    const hr = hl.clone();
    hr.position.x = 0.14;
    this.heartEyes.add(hl, hr);
    this.heartEyes.visible = false;
    this.headPivot.add(this.heartEyes);

    // Agir Genis Kollar
    this.leftArmPivot = new THREE.Group();
    this.leftArmPivot.position.set(-0.74, 1.02, 0);
    this.torsoPivot.add(this.leftArmPivot);
    const la = mcBox(0.28, 1.48, 0.34, ironMat);
    la.position.y = -0.62;
    this.leftArmPivot.add(la);
    this.leftHand = new THREE.Group();
    this.leftHand.position.set(0, -1.28, 0.2);
    this.leftArmPivot.add(this.leftHand);

    this.rightArmPivot = new THREE.Group();
    this.rightArmPivot.position.set(0.74, 1.02, 0);
    this.torsoPivot.add(this.rightArmPivot);
    const ra = mcBox(0.28, 1.48, 0.34, ironMat);
    ra.position.y = -0.62;
    this.rightArmPivot.add(ra);
    this.rightHand = new THREE.Group();
    this.rightHand.position.set(0, -1.28, 0.2);
    this.rightArmPivot.add(this.rightHand);

    // Bacaklar
    this.leftLegPivot = new THREE.Group();
    this.leftLegPivot.position.set(-0.24, 0, 0);
    this.pelvis.add(this.leftLegPivot);
    const ll = mcBox(0.34, 1.05, 0.36, ironMat);
    ll.position.y = -0.525;
    this.leftLegPivot.add(ll);

    this.rightLegPivot = new THREE.Group();
    this.rightLegPivot.position.set(0.24, 0, 0);
    this.pelvis.add(this.rightLegPivot);
    const rl = mcBox(0.34, 1.05, 0.36, ironMat);
    rl.position.y = -0.525;
    this.rightLegPivot.add(rl);

    this.setExpression(expression);
  }

  setExpression(expr = 'neutral') {
    this.normalEyes.visible = expr !== 'heart_eyes';
    this.heartEyes.visible = expr === 'heart_eyes';
    this.brow.position.y = expr === 'angry' ? 0.36 : 0.39;
  }

  applyIdle(t, seed = 0) {
    const ph = t * 1.8 + seed;
    this.pelvis.position.y = 1.05 + Math.sin(ph) * 0.015;
    this.headPivot.rotation.y = Math.sin(ph * 0.5) * 0.08;
    this.leftArmPivot.rotation.set(Math.sin(ph) * 0.05, 0, -0.07);
    this.rightArmPivot.rotation.set(-Math.sin(ph) * 0.05, 0, 0.07);
  }

  applyWalk(t, speed = 4.6, amp = 0.42) {
    const w = t * speed;
    this.pelvis.position.y = 1.05 + Math.abs(Math.sin(w)) * 0.05;
    this.leftLegPivot.rotation.x = Math.sin(w) * amp;
    this.rightLegPivot.rotation.x = -Math.sin(w) * amp;
    this.leftArmPivot.rotation.x = -Math.sin(w) * amp * 0.9;
    this.rightArmPivot.rotation.x = Math.sin(w) * amp * 0.9;
  }

  getFramingAnchorsWorld() {
    const scl = new THREE.Vector3();
    this.root.getWorldScale(scl);
    const s = Math.max(0.05, Math.abs(scl.y));
    const footPos = new THREE.Vector3();
    const pelvisPos = new THREE.Vector3();
    const torsoPos = new THREE.Vector3();
    const headBase = new THREE.Vector3();
    this.root.getWorldPosition(footPos);
    this.pelvis.getWorldPosition(pelvisPos);
    this.torsoPivot.getWorldPosition(torsoPos);
    this.headPivot.getWorldPosition(headBase);

    const chestPos = torsoPos.clone();
    chestPos.y += 0.65 * s;
    const headCenterPos = headBase.clone();
    headCenterPos.y += 0.32 * s;
    const topPos = headBase.clone();
    topPos.y += 0.70 * s;
    return { footPos, pelvisPos, chestPos, headCenterPos, topPos, sideRadius: 0.85 * s };
  }
}

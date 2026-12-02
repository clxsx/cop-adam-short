// engine/roblox.js — Roblox Hikaye Short 3B Motoru (Blok/Yuvarlatilmis R6-R15 Avatar, Plastik PBR, 3B Kafa Ustu Rozet/Sayac, Canli Isik)
import * as THREE from '../three.module.js';
import { createCanvasTexture, createRng } from './toon.js';

const _geoCache = new Map();
const _hairTexCache = new Map();

/**
 * Roblox bloklarinin imzasi olan yumusak yuvarlatilmis (beveled) kutu geometrisi.
 * 6 yuzlu BoxGeometry UV haritasini birebir korudugu icin yuz ve kiyafet dokulari sifir bozulmayla oturur!
 */
export function createRoundedBoxGeometry(w, h, d, radius = 0.06, segments = 5) {
  const r = Math.min(radius, w * 0.45, h * 0.45, d * 0.45);
  const key = `${w.toFixed(3)}_${h.toFixed(3)}_${d.toFixed(3)}_${r.toFixed(3)}_${segments}`;
  if (_geoCache.has(key)) return _geoCache.get(key);

  const geo = new THREE.BoxGeometry(w, h, d, segments, segments, segments);
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;

  const hx = w * 0.5 - r;
  const hy = h * 0.5 - r;
  const hz = d * 0.5 - r;

  const v = new THREE.Vector3();
  const c = new THREE.Vector3();
  const delta = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    c.set(
      Math.max(-hx, Math.min(hx, v.x)),
      Math.max(-hy, Math.min(hy, v.y)),
      Math.max(-hz, Math.min(hz, v.z))
    );
    delta.subVectors(v, c);
    const len = delta.length();
    if (len > 1e-6) {
      delta.divideScalar(len);
      pos.setXYZ(i, c.x + delta.x * r, c.y + delta.y * r, c.z + delta.z * r);
      norm.setXYZ(i, delta.x, delta.y, delta.z);
    }
  }

  pos.needsUpdate = true;
  norm.needsUpdate = true;
  _geoCache.set(key, geo);
  return geo;
}

/**
 * Kontursuz, parlak/yari-mat Roblox plastik PBR materyali.
 */
export function robloxMat(color, opts = {}) {
  const {
    roughness = 0.42,
    metalness = 0.04,
    map = null,
    emissive = 0x000000,
    emissiveIntensity = 0,
    transparent = false,
    opacity = 1,
    side = THREE.FrontSide,
    depthWrite = true,
    fog = true,
  } = opts;

  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    roughness,
    metalness,
    map,
    emissive: new THREE.Color(emissive),
    emissiveIntensity,
    transparent,
    opacity,
    side,
    depthWrite,
    fog,
  });
}

/**
 * Tek satirda golge atan/alan Roblox 3B mesh'i (siyah kontur YOK!).
 */
export function robloxMesh(geometry, color, opts = {}) {
  const {
    castShadow = true,
    receiveShadow = true,
    ...matOpts
  } = opts;
  const mesh = new THREE.Mesh(geometry, robloxMat(color, matOpts));
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  return mesh;
}

/**
 * Referans Roblox videolarindaki canli kraliyet mavisi gokyuzu + ayrik kabarık beyaz bulut kubbesi!
 * Not: SphereGeometry equirectangular UV'de y=0.5 ufuk cizgisidir; gorunur gokyuzu y=0.15..0.50 bandindadir.
 */
export function createRobloxSkyDome(opts = {}) {
  const {
    topColor = '#0047c7',
    midColor = '#0d78ff',
    bottomColor = '#4ab8ff',
    cloudColor = '#ffffff',
    cloudAlpha = 0.86,
    stormy = false,
    radius = 95,
  } = opts;

  const tex = createCanvasTexture(1024, 512, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0.0, topColor);
    grad.addColorStop(0.26, midColor);
    grad.addColorStop(0.47, bottomColor);
    grad.addColorStop(0.54, stormy ? bottomColor : '#8ad8ff');
    grad.addColorStop(1.0, stormy ? bottomColor : '#8ad8ff');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Ayrik, hacimli Roblox cumulus bulutlari (gorunur ufuk ustu y=0.22..0.44 bandinda!)
    const rng = createRng(stormy ? 808 : 2026);
    const count = stormy ? 14 : 20;
    for (let i = 0; i < count; i++) {
      const cx = ((i + 0.5) / count) * w + (rng() - 0.5) * 28;
      const cy = h * (0.24 + rng() * 0.20);
      const scale = 0.62 + rng() * 0.65;
      const puffs = 4 + Math.floor(rng() * 3);
      for (let p = 0; p < puffs; p++) {
        const px = cx + (p - (puffs - 1) * 0.5) * 22 * scale + (rng() - 0.5) * 10;
        const py = cy + (rng() - 0.5) * 10 * scale;
        const rx = (22 + rng() * 18) * scale;
        const ry = (12 + rng() * 10) * scale;
        const radGrad = ctx.createRadialGradient(px, py - ry * 0.15, rx * 0.15, px, py, rx);
        radGrad.addColorStop(0, cloudColor);
        radGrad.addColorStop(0.58, stormy ? 'rgba(130, 150, 185, 0.45)' : `rgba(255, 255, 255, ${cloudAlpha})`);
        radGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = radGrad;
        ctx.beginPath();
        ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });

  // Bloom'un gokyuzunu beyaza patlatmamasi icin temiz sRGB bazli renk dengesi
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 32, 20),
    new THREE.MeshBasicMaterial({
      color: stormy ? 0xd0d8e8 : 0xe8f0ff,
      map: tex,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    })
  );
  dome.name = 'rb_skydome';
  dome.renderOrder = -10;
  return dome;
}

/**
 * Roblox sahne isiklandirma ve atmosfer presetleri.
 * Temiz, parlak, gunesli ve camurlasmayan Roblox Studio gorunumu verir.
 */
export function applyRobloxLighting(scene, preset = 'sunny_town', opts = {}) {
  const old = scene.children.filter((c) => c.isLight || c.name === 'rb_skydome');
  old.forEach((l) => scene.remove(l));

  const presets = {
    sunny_town: {
      bg: 0x1a8cff,
      sky: { topColor: '#0042bf', midColor: '#0b74ff', bottomColor: '#48b8ff', cloudAlpha: 0.84 },
      fog: [0x6cc6ff, 0.0022],
      ambient: [0xffffff, 0.72],
      hemi: [0xfffef4, 0xc2d9a8, 1.02],
      key: [0xfffaf0, 2.15, [10.0, 16.5, 11.5]],
      fill: [0x99d6ff, 0.58, [-9.0, 7.5, -7.0]],
    },
    golden_plaza: {
      bg: 0x1e90ff,
      sky: { topColor: '#0047cc', midColor: '#1682ff', bottomColor: '#66c8ff', cloudAlpha: 0.82 },
      fog: [0x78cbff, 0.0022],
      ambient: [0xfffaf2, 0.72],
      hemi: [0xfff7e2, 0xbcd49c, 0.98],
      key: [0xfff2d6, 2.2, [11.0, 14.5, 9.5]],
      fill: [0x99d2ff, 0.58, [-8.5, 6.5, -6.5]],
    },
    bright_interior: {
      bg: 0xfff8e8,
      sky: null,
      fog: [0xfff6e5, 0.008],
      ambient: [0xffffff, 0.72],
      hemi: [0xfffcf2, 0xd4b68c, 0.76],
      key: [0xfff8ea, 1.48, [4.5, 9.5, 6.8]],
      fill: [0xbcdfff, 0.45, [-6.0, 5.0, -4.0]],
    },
    dramatic_interior: {
      bg: 0x1e2b42,
      sky: null,
      fog: [0x1c283d, 0.016],
      ambient: [0xdde8ff, 0.52],
      hemi: [0xf4f0ff, 0x2b364d, 0.58],
      key: [0xfff0d1, 1.75, [4.0, 8.8, 5.5]],
      fill: [0x5ea6ff, 0.62, [-6.5, 4.5, -5.0]],
    },
    storm_night: {
      bg: 0x1e304a,
      sky: { topColor: '#0e192b', midColor: '#1f3452', bottomColor: '#3a5473', cloudColor: '#7a94b8', cloudAlpha: 0.45, stormy: true },
      fog: [0x223652, 0.018],
      ambient: [0x9ab8e0, 0.58],
      hemi: [0x7aa4d6, 0x1e2c40, 0.55],
      key: [0xd8e8ff, 1.25, [-5.0, 11.0, 7.0]],
      fill: [0xffbe6b, 0.58, [6.0, 4.5, 5.0]],
    },
  };

  const cfg = presets[preset] || presets.sunny_town;
  scene.background = new THREE.Color(cfg.bg);

  if (cfg.fog && opts.fog !== false) {
    scene.fog = new THREE.FogExp2(cfg.fog[0], cfg.fog[1]);
  } else {
    scene.fog = null;
  }

  if (cfg.sky && opts.skyDome !== false) {
    scene.add(createRobloxSkyDome(cfg.sky));
  }

  const amb = new THREE.AmbientLight(cfg.ambient[0], cfg.ambient[1]);
  const hemi = new THREE.HemisphereLight(cfg.hemi[0], cfg.hemi[1], cfg.hemi[2]);

  const key = new THREE.DirectionalLight(cfg.key[0], cfg.key[1]);
  key.position.set(...cfg.key[2]);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 55;
  const span = opts.shadowSpan || 14;
  key.shadow.camera.left = -span;
  key.shadow.camera.right = span;
  key.shadow.camera.top = span;
  key.shadow.camera.bottom = -span;
  key.shadow.bias = -0.0005;
  key.shadow.normalBias = 0.02;

  const fill = new THREE.DirectionalLight(cfg.fill[0], cfg.fill[1]);
  fill.position.set(...cfg.fill[2]);

  scene.add(amb, hemi, key, fill);
  return { amb, hemi, key, fill };
}

// ============================================================================
// PROCEDURAL HAIR STRAND TEXTURE (Referanslardaki parlak cizgili sac dokusu!)
// ============================================================================
function getHairTexture(hexColor) {
  const key = String(hexColor);
  if (_hairTexCache.has(key)) return _hairTexCache.get(key);

  const base = new THREE.Color(hexColor);
  const dark = base.clone().multiplyScalar(0.62);
  const light = base.clone().lerp(new THREE.Color('#ffffff'), 0.28);

  const tex = createCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = `#${base.getHexString()}`;
    ctx.fillRect(0, 0, w, h);
    const rng = createRng(key.split('').reduce((a, c) => a + c.charCodeAt(0) * 17, 13));
    for (let i = 0; i < 95; i++) {
      const x = rng() * w;
      const lw = 1.5 + rng() * 3.5;
      ctx.strokeStyle = rng() > 0.45 ? `#${dark.getHexString()}` : `#${light.getHexString()}`;
      ctx.globalAlpha = 0.32 + rng() * 0.25;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(x + (rng() - 0.5) * 14, h * 0.33, x + (rng() - 0.5) * 14, h * 0.66, x, h);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  });

  _hairTexCache.set(key, tex);
  return tex;
}

// ============================================================================
// ROBLOX YUZ CIZICI (768x768 Keskin Vektorel Cizgi Film Goz & Mimikler)
// ============================================================================
function drawRobloxFace(ctx, w, h, state) {
  const {
    skinColor = '#f4c595',
    expression = 'happy',
    mouthOpen = 0,
    glasses = false,
    sunglasses = false,
    mustache = false,
    blush = false,
    sweat = false,
  } = state;

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = skinColor;
  ctx.fillRect(0, 0, w, h);

  // Alin ustunde sacin attigi cok hafif yumusak golge (referanslardaki dogal derinlik)
  const browShade = ctx.createLinearGradient(0, 0, 0, h * 0.26);
  browShade.addColorStop(0, 'rgba(65, 32, 12, 0.14)');
  browShade.addColorStop(1, 'rgba(65, 32, 12, 0)');
  ctx.fillStyle = browShade;
  ctx.fillRect(0, 0, w, h * 0.26);

  const lx = w * 0.36;
  const rx = w * 0.64;
  const ey = h * 0.48;
  const eyeR = w * 0.072;

  // Allik (blush)
  if (blush || expression === 'crying' || expression === 'wince' || expression === 'happy') {
    ctx.fillStyle = 'rgba(244, 102, 118, 0.26)';
    ctx.beginPath();
    ctx.ellipse(lx - w * 0.08, ey + h * 0.11, w * 0.06, h * 0.032, 0, 0, Math.PI * 2);
    ctx.ellipse(rx + w * 0.08, ey + h * 0.11, w * 0.06, h * 0.032, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Gozler
  const drawRoundEye = (cx, cy, pupilScale = 0.56, lookX = 0, lookY = 0, lidTop = 0) => {
    ctx.save();
    // Beyaz sklera + kalin siyah dis hatti
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#14151c';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, cy, eyeR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Koyu iris + siyah goz bebegi + parlak beyaz isik noktasi
    const px = cx + lookX * eyeR * 0.28;
    const py = cy + lookY * eyeR * 0.28;
    ctx.fillStyle = '#181a24';
    ctx.beginPath();
    ctx.arc(px, py, eyeR * pupilScale, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(px - eyeR * 0.16, py - eyeR * 0.18, eyeR * 0.19, 0, Math.PI * 2);
    ctx.fill();

    // Ust goz kapagi (smug / cool / worried ifadeleri icin)
    if (lidTop > 0) {
      ctx.beginPath();
      ctx.arc(cx, cy, eyeR + 6, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = skinColor;
      ctx.fillRect(cx - eyeR - 10, cy - eyeR - 10, eyeR * 2 + 20, eyeR * 2 * lidTop);
      ctx.strokeStyle = '#14151c';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(cx - eyeR - 6, cy - eyeR + eyeR * 2 * lidTop);
      ctx.lineTo(cx + eyeR + 6, cy - eyeR + eyeR * 2 * lidTop);
      ctx.stroke();
    }
    ctx.restore();
  };

  if (expression === 'wince') {
    ctx.strokeStyle = '#14151c';
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // >  < gozleri (ref1_03 arka karakter gibi!)
    ctx.beginPath();
    ctx.moveTo(lx - 38, ey - 32);
    ctx.lineTo(lx + 24, ey);
    ctx.lineTo(lx - 38, ey + 32);
    ctx.moveTo(rx + 38, ey - 32);
    ctx.lineTo(rx - 24, ey);
    ctx.lineTo(rx + 38, ey + 32);
    ctx.stroke();
  } else if (expression === 'shocked') {
    drawRoundEye(lx, ey, 0.36, 0, 0);
    drawRoundEye(rx, ey, 0.36, 0, 0);
  } else if (expression === 'smug' || expression === 'cool') {
    drawRoundEye(lx, ey, 0.52, 0.1, 0.1, 0.38);
    drawRoundEye(rx, ey, 0.52, 0.1, 0.1, 0.38);
  } else if (expression === 'crying') {
    // Mavi selale gozyaslari (ref1_03 gibi!)
    ctx.fillStyle = 'rgba(54, 168, 255, 0.85)';
    ctx.fillRect(lx - 18, ey + 18, 34, h * 0.34);
    ctx.fillRect(rx - 16, ey + 18, 34, h * 0.34);
    drawRoundEye(lx, ey, 0.62, 0, 0.12);
    drawRoundEye(rx, ey, 0.62, 0, 0.12);
  } else if (expression === 'angry' || expression === 'determined') {
    drawRoundEye(lx, ey, 0.5, 0, 0);
    drawRoundEye(rx, ey, 0.5, 0, 0);
  } else {
    drawRoundEye(lx, ey, 0.54, 0, 0);
    drawRoundEye(rx, ey, 0.54, 0, 0);
  }

  // Kaslar
  ctx.strokeStyle = '#241a14';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  const by = ey - eyeR - 24;

  if (expression === 'angry' || expression === 'determined') {
    ctx.beginPath();
    ctx.moveTo(lx - 48, by - 12);
    ctx.lineTo(lx + 42, by + 22);
    ctx.moveTo(rx + 48, by - 12);
    ctx.lineTo(rx - 42, by + 22);
    ctx.stroke();
  } else if (expression === 'worried' || expression === 'crying' || expression === 'nervous') {
    ctx.beginPath();
    ctx.moveTo(lx - 46, by + 18);
    ctx.lineTo(lx + 40, by - 12);
    ctx.moveTo(rx + 46, by + 18);
    ctx.lineTo(rx - 40, by - 12);
    ctx.stroke();
  } else if (expression === 'shocked') {
    ctx.beginPath();
    ctx.arc(lx, by + 14, 46, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(rx, by + 14, 46, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  } else if (expression === 'smug') {
    ctx.beginPath();
    ctx.moveTo(lx - 44, by + 4);
    ctx.lineTo(lx + 42, by + 10);
    ctx.moveTo(rx - 40, by - 6);
    ctx.lineTo(rx + 46, by - 14);
    ctx.stroke();
  } else if (expression !== 'wince') {
    ctx.beginPath();
    ctx.moveTo(lx - 42, by + 4);
    ctx.quadraticCurveTo(lx, by - 14, lx + 42, by + 4);
    ctx.moveTo(rx - 42, by + 4);
    ctx.quadraticCurveTo(rx, by - 14, rx + 42, by + 4);
    ctx.stroke();
  }

  // Biyik (baskan/hakim/CEO icin)
  const my = h * 0.72;
  if (mustache) {
    ctx.fillStyle = '#d4d8e0';
    ctx.strokeStyle = '#6c7482';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(w * 0.5, my - 38);
    ctx.quadraticCurveTo(w * 0.37, my - 46, w * 0.32, my - 18);
    ctx.quadraticCurveTo(w * 0.42, my - 10, w * 0.5, my - 22);
    ctx.quadraticCurveTo(w * 0.58, my - 10, w * 0.68, my - 18);
    ctx.quadraticCurveTo(w * 0.63, my - 46, w * 0.5, my - 38);
    ctx.fill();
    ctx.stroke();
  }

  // Agiz
  ctx.strokeStyle = '#14151c';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (mouthOpen > 0.15) {
    // Konusma veya sasirma acik agzi
    const mh = 22 + mouthOpen * 34;
    const mw = 36 + mouthOpen * 26;
    ctx.fillStyle = '#5e1422';
    ctx.beginPath();
    ctx.ellipse(w * 0.5, my, mw, mh, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Dil
    ctx.fillStyle = '#e85a6f';
    ctx.beginPath();
    ctx.ellipse(w * 0.5, my + mh * 0.45, mw * 0.58, mh * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (expression === 'big_smile') {
    // Disli kocaman Roblox gulusu (ref1_02 gibi!)
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(w * 0.36, my - 14);
    ctx.quadraticCurveTo(w * 0.5, my - 8, w * 0.64, my - 14);
    ctx.quadraticCurveTo(w * 0.61, my + 38, w * 0.5, my + 38);
    ctx.quadraticCurveTo(w * 0.39, my + 38, w * 0.36, my - 14);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(w * 0.39, my + 8);
    ctx.lineTo(w * 0.61, my + 8);
    ctx.stroke();
  } else if (expression === 'happy') {
    ctx.fillStyle = '#681928';
    ctx.beginPath();
    ctx.arc(w * 0.5, my - 10, 44, 0.12 * Math.PI, 0.88 * Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ef6276';
    ctx.beginPath();
    ctx.ellipse(w * 0.5, my + 16, 22, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (expression === 'shocked') {
    ctx.fillStyle = '#5e1422';
    ctx.beginPath();
    ctx.ellipse(w * 0.5, my + 4, 30, 38, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (expression === 'angry') {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(w * 0.38, my - 12, w * 0.24, 32, 12);
    ctx.fill();
    ctx.stroke();
  } else if (expression === 'determined') {
    // Ref1_04 kesin cizgi agiz
    ctx.beginPath();
    ctx.moveTo(w * 0.44, my);
    ctx.lineTo(w * 0.56, my);
    ctx.stroke();
  } else if (expression === 'worried' || expression === 'nervous' || expression === 'crying') {
    // Dalga seklinde gergin/uzgun agiz (ref2_grid2 son kare gibi!)
    ctx.beginPath();
    ctx.moveTo(w * 0.39, my + 12);
    ctx.quadraticCurveTo(w * 0.44, my - 10, w * 0.5, my + 4);
    ctx.quadraticCurveTo(w * 0.56, my + 18, w * 0.61, my - 2);
    ctx.stroke();
  } else if (expression === 'wince') {
    ctx.fillStyle = '#681928';
    ctx.beginPath();
    ctx.arc(w * 0.5, my + 24, 38, Math.PI * 1.12, Math.PI * 1.88);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (expression === 'smug') {
    ctx.beginPath();
    ctx.moveTo(w * 0.41, my + 6);
    ctx.quadraticCurveTo(w * 0.54, my + 14, w * 0.62, my - 10);
    ctx.stroke();
  } else {
    // neutral
    ctx.beginPath();
    ctx.moveTo(w * 0.43, my + 2);
    ctx.quadraticCurveTo(w * 0.5, my + 12, w * 0.57, my + 2);
    ctx.stroke();
  }

  // Gozluk veya Gunes Gozlugu (ref2_grid1 buyukanne gibi!)
  if (sunglasses) {
    ctx.fillStyle = '#181c24';
    ctx.strokeStyle = '#3b4252';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.roundRect(lx - 72, ey - 54, 134, 102, 16);
    ctx.roundRect(rx - 62, ey - 54, 134, 102, 16);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(lx + 62, ey - 10);
    ctx.lineTo(rx - 62, ey - 10);
    ctx.stroke();
    // Parlama cizgisi
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(lx - 44, ey - 32);
    ctx.lineTo(lx - 14, ey + 20);
    ctx.moveTo(rx - 34, ey - 32);
    ctx.lineTo(rx - 4, ey + 20);
    ctx.stroke();
  } else if (glasses) {
    ctx.strokeStyle = '#1a1d26';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(lx, ey, eyeR + 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(rx, ey, eyeR + 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(lx + eyeR + 22, ey);
    ctx.lineTo(rx - eyeR - 22, ey);
    ctx.stroke();
  }

  // Anime ter damlasi (panik / sok)
  if (sweat) {
    const sx = w * 0.80;
    const sy = h * 0.28;
    ctx.fillStyle = '#4cc9ff';
    ctx.strokeStyle = '#0d4e78';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 34);
    ctx.quadraticCurveTo(sx + 28, sy + 10, sx, sy + 32);
    ctx.quadraticCurveTo(sx - 28, sy + 10, sx, sy - 34);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(sx - 6, sy + 4, 6, 12, -0.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ============================================================================
// ROBLOX KIYAFET & PANTOLON DOKU URETICISI
// ============================================================================
function createTorsoTexture({ shirtColor, shirtEmblem, accentColor, tieColor }) {
  return createCanvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = shirtColor;
    ctx.fillRect(0, 0, w, h);

    // Hafif plastik/kumas kivrım golgesi (ref1_04 gibi)
    ctx.strokeStyle = 'rgba(0,0,0,0.09)';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(w * 0.32, h * 0.56);
    ctx.quadraticCurveTo(w * 0.28, h * 0.68, w * 0.36, h * 0.74);
    ctx.moveTo(w * 0.68, h * 0.52);
    ctx.quadraticCurveTo(w * 0.72, h * 0.64, w * 0.62, h * 0.72);
    ctx.stroke();

    if (shirtEmblem === 'star') {
      // Ref-2 ikonik mavi tisort + koyu daire + parlak sari yildiz!
      ctx.fillStyle = 'rgba(10, 62, 168, 0.38)';
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.46, w * 0.24, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = accentColor || '#ffea17';
      ctx.strokeStyle = 'rgba(0,0,0,0.22)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      const cx = w * 0.5;
      const cy = h * 0.46;
      for (let i = 0; i < 10; i++) {
        const ang = (i * Math.PI) / 5 - Math.PI / 2;
        const rad = i % 2 === 0 ? w * 0.175 : w * 0.075;
        const px = cx + Math.cos(ang) * rad;
        const py = cy + Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (shirtEmblem === 'lightning') {
      ctx.fillStyle = accentColor || '#ffe81a';
      ctx.beginPath();
      ctx.moveTo(w * 0.54, h * 0.2);
      ctx.lineTo(w * 0.36, h * 0.52);
      ctx.lineTo(w * 0.50, h * 0.52);
      ctx.lineTo(w * 0.43, h * 0.8);
      ctx.lineTo(w * 0.65, h * 0.45);
      ctx.lineTo(w * 0.51, h * 0.45);
      ctx.closePath();
      ctx.fill();
    } else if (shirtEmblem === 'hoodie') {
      // Ref-2 siyah hoodie + beyaz ipler + cep!
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(w * 0.42, h * 0.06);
      ctx.lineTo(w * 0.42, h * 0.34);
      ctx.moveTo(w * 0.58, h * 0.06);
      ctx.lineTo(w * 0.58, h * 0.34);
      ctx.stroke();
      // Cep
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      ctx.beginPath();
      ctx.roundRect(w * 0.22, h * 0.62, w * 0.56, h * 0.26, 22);
      ctx.fill();
    } else if (shirtEmblem === 'suit' || shirtEmblem === 'mayor') {
      // Beyaz gomlek V-yakasi + kravat + ceket dugmeleri
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(w * 0.33, 0);
      ctx.lineTo(w * 0.67, 0);
      ctx.lineTo(w * 0.5, h * 0.46);
      ctx.closePath();
      ctx.fill();

      // Kravat
      ctx.fillStyle = tieColor || '#e52535';
      ctx.beginPath();
      ctx.moveTo(w * 0.46, h * 0.04);
      ctx.lineTo(w * 0.54, h * 0.04);
      ctx.lineTo(w * 0.56, h * 0.42);
      ctx.lineTo(w * 0.5, h * 0.54);
      ctx.lineTo(w * 0.44, h * 0.42);
      ctx.closePath();
      ctx.fill();

      // Ceket yakasi
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(w * 0.28, 0);
      ctx.lineTo(w * 0.48, h * 0.48);
      ctx.moveTo(w * 0.72, 0);
      ctx.lineTo(w * 0.52, h * 0.48);
      ctx.stroke();

      if (shirtEmblem === 'mayor') {
        // Kirmizi baskanlik kusagi + altin madalya (ref2_04!)
        ctx.strokeStyle = '#d62828';
        ctx.lineWidth = 48;
        ctx.beginPath();
        ctx.moveTo(w * 0.16, 0);
        ctx.lineTo(w * 0.84, h);
        ctx.stroke();
        ctx.fillStyle = '#ffd60a';
        ctx.beginPath();
        ctx.arc(w * 0.64, h * 0.68, 28, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Altin ceket dugmeleri
        ctx.fillStyle = '#e2c15a';
        ctx.beginPath();
        ctx.arc(w * 0.5, h * 0.64, 11, 0, Math.PI * 2);
        ctx.arc(w * 0.5, h * 0.80, 11, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (shirtEmblem === 'judge') {
      // Siyah hakim cubbesi + beyaz yaka seridi
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(w * 0.36, 0, w * 0.12, h * 0.24);
      ctx.fillRect(w * 0.52, 0, w * 0.12, h * 0.24);
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(w * 0.5, h * 0.26);
      ctx.lineTo(w * 0.5, h);
      ctx.stroke();
    } else if (shirtEmblem === 'pepsi_exec') {
      // Koyu lacivert takim + kirmizi/mavi kurumsal rozet
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(w * 0.34, 0);
      ctx.lineTo(w * 0.66, 0);
      ctx.lineTo(w * 0.5, h * 0.44);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#1d6bff';
      ctx.beginPath();
      ctx.moveTo(w * 0.46, 0);
      ctx.lineTo(w * 0.54, 0);
      ctx.lineTo(w * 0.55, h * 0.45);
      ctx.lineTo(w * 0.5, h * 0.54);
      ctx.lineTo(w * 0.45, h * 0.45);
      ctx.closePath();
      ctx.fill();
      // Yaka rozeti (kirmizi-beyaz-mavi daire)
      ctx.fillStyle = '#e62238';
      ctx.beginPath();
      ctx.arc(w * 0.72, h * 0.3, 28, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1b6ef3';
      ctx.beginPath();
      ctx.arc(w * 0.72, h * 0.3, 28, 0, Math.PI);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(w * 0.72 - 28, h * 0.3 - 5, 56, 10);
    } else if (shirtEmblem === 'stripe') {
      ctx.fillStyle = accentColor || '#ffffff';
      ctx.fillRect(0, h * 0.38, w, h * 0.16);
    } else if (shirtEmblem === 'heart') {
      ctx.fillStyle = accentColor || '#ffffff';
      const cx = w * 0.5;
      const cy = h * 0.54;
      ctx.beginPath();
      ctx.moveTo(cx, cy + 48);
      ctx.bezierCurveTo(cx - 72, cy - 10, cx - 54, cy - 72, cx, cy - 28);
      ctx.bezierCurveTo(cx + 54, cy - 72, cx + 72, cy - 10, cx, cy + 48);
      ctx.fill();
    }

    // Alt kemer seridi
    if (shirtEmblem !== 'dress' && shirtEmblem !== 'judge') {
      ctx.fillStyle = '#20242e';
      ctx.fillRect(0, h * 0.90, w, h * 0.10);
      ctx.fillStyle = '#f5c238';
      ctx.fillRect(w * 0.43, h * 0.90, w * 0.14, h * 0.10);
    }
  });
}

function createLegTexture(pantsColor, shorts = false, skinColor = '#f4c595') {
  return createCanvasTexture(256, 512, (ctx, w, h) => {
    if (shorts) {
      ctx.fillStyle = pantsColor;
      ctx.fillRect(0, 0, w, h * 0.48);
      ctx.fillStyle = skinColor;
      ctx.fillRect(0, h * 0.48, w, h * 0.52);
    } else {
      ctx.fillStyle = pantsColor;
      ctx.fillRect(0, 0, w, h);
      // Ref-1 kot pantolon ince beyaz dikis cizgileri!
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 4;
      ctx.setLineDash([14, 12]);
      ctx.beginPath();
      ctx.moveTo(w * 0.14, 16);
      ctx.lineTo(w * 0.14, h - 16);
      ctx.moveTo(w * 0.86, 16);
      ctx.lineTo(w * 0.86, h - 16);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  });
}

// ============================================================================
// 3B ROBLOX SAC & SAPKA FABRIKASI
// ============================================================================
function buildRobloxHair(style, hairColor, hatColor = '#e63946') {
  const group = new THREE.Group();
  const hairTex = getHairTexture(hairColor);
  const hMat = robloxMat('#ffffff', { map: hairTex, roughness: 0.46, metalness: 0.05 });

  if (style === 'none' || style === 'bald') return group;

  if (style === 'spiky_brown' || style === 'hero_spiky') {
    // Ref-2 ana karakter yumusak kivrimli kahkullu Roblox saci!
    const cap = new THREE.Mesh(createRoundedBoxGeometry(0.70, 0.24, 0.66, 0.11, 5), hMat);
    cap.position.set(0, 0.28, -0.02);
    cap.castShadow = true;
    group.add(cap);

    // Yan favoriler + arka sac
    const back = new THREE.Mesh(createRoundedBoxGeometry(0.70, 0.44, 0.20, 0.08, 4), hMat);
    back.position.set(0, 0.08, -0.26);
    back.castShadow = true;
    group.add(back);

    for (const sx of [-0.33, 0.33]) {
      const side = new THREE.Mesh(createRoundedBoxGeometry(0.11, 0.36, 0.44, 0.05, 3), hMat);
      side.position.set(sx, 0.10, -0.05);
      group.add(side);
    }

    // Yumusak konik/damla seklinde one dusen kahkul tutamlari (ref2_02 birebir!)
    for (let i = -2; i <= 2; i++) {
      const bang = new THREE.Mesh(new THREE.ConeGeometry(0.105, 0.24, 10), hMat);
      bang.rotation.x = Math.PI - 0.38;
      bang.rotation.z = i * 0.22;
      bang.position.set(i * 0.125, 0.19 + (2 - Math.abs(i)) * 0.015, 0.29);
      bang.castShadow = true;
      group.add(bang);
    }
    // Ustte iki yana acilan dinamik tutamlar (ref2_02 silueti!)
    for (const [tx, tz, rz] of [
      [-0.22, -0.02, 0.48],
      [0.0, 0.02, -0.1],
      [0.22, -0.02, -0.48],
    ]) {
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.30, 10), hMat);
      tuft.position.set(tx, 0.44, tz);
      tuft.rotation.z = rz;
      tuft.rotation.x = -0.18;
      tuft.castShadow = true;
      group.add(tuft);
    }
  } else if (style === 'dreads_dark') {
    // Ref-1 ana karakter bloklu bukle/dread saci!
    const base = new THREE.Mesh(createRoundedBoxGeometry(0.68, 0.24, 0.62, 0.06, 4), hMat);
    base.position.set(0, 0.26, -0.02);
    group.add(base);
    for (let i = -2; i <= 2; i++) {
      const frontLock = new THREE.Mesh(createRoundedBoxGeometry(0.135, 0.20, 0.14, 0.04, 3), hMat);
      frontLock.position.set(i * 0.13, 0.19, 0.26);
      frontLock.castShadow = true;
      group.add(frontLock);
    }
    for (let i = -2; i <= 2; i++) {
      const topBlock = new THREE.Mesh(createRoundedBoxGeometry(0.16, 0.24, 0.18, 0.04, 3), hMat);
      topBlock.position.set(i * 0.145, 0.42, (i % 2) * 0.06);
      topBlock.rotation.z = -i * 0.18;
      topBlock.castShadow = true;
      group.add(topBlock);
    }
    const back = new THREE.Mesh(createRoundedBoxGeometry(0.68, 0.36, 0.16, 0.05, 3), hMat);
    back.position.set(0, 0.10, -0.26);
    group.add(back);
  } else if (style === 'curly_blonde') {
    // Ref-1 sari kivircik loblar!
    const cap = new THREE.Mesh(createRoundedBoxGeometry(0.66, 0.20, 0.62, 0.08, 4), hMat);
    cap.position.set(0, 0.27, -0.02);
    group.add(cap);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), hMat);
      puff.scale.set(1.0, 1.15, 0.92);
      puff.position.set(Math.sin(a) * 0.28, 0.31 + (i % 2) * 0.04, Math.cos(a) * 0.25);
      puff.castShadow = true;
      group.add(puff);
    }
  } else if (style === 'pompadour_black') {
    // Ref-2 siyah havalı pompadour sac!
    const sideBack = new THREE.Mesh(createRoundedBoxGeometry(0.67, 0.38, 0.56, 0.06, 4), hMat);
    sideBack.position.set(0, 0.14, -0.06);
    group.add(sideBack);
    for (let i = -2; i <= 2; i++) {
      const wave = new THREE.Mesh(createRoundedBoxGeometry(0.15, 0.22, 0.36, 0.07, 4), hMat);
      wave.position.set(i * 0.11, 0.36 + (2 - Math.abs(i)) * 0.025, 0.04);
      wave.rotation.x = -0.15;
      wave.castShadow = true;
      group.add(wave);
    }
  } else if (style === 'mayor_gray' || style === 'side_part') {
    // Klasik yandan ayrilmis yonetici/baskan saci (ref2_04!)
    const top = new THREE.Mesh(createRoundedBoxGeometry(0.68, 0.20, 0.64, 0.08, 4), hMat);
    top.position.set(0, 0.29, -0.01);
    top.castShadow = true;
    group.add(top);
    const wave = new THREE.Mesh(createRoundedBoxGeometry(0.46, 0.14, 0.22, 0.06, 4), hMat);
    wave.position.set(-0.08, 0.30, 0.24);
    wave.rotation.z = 0.12;
    group.add(wave);
    const back = new THREE.Mesh(createRoundedBoxGeometry(0.68, 0.36, 0.18, 0.06, 3), hMat);
    back.position.set(0, 0.10, -0.25);
    group.add(back);
    for (const sx of [-0.32, 0.32]) {
      const temple = new THREE.Mesh(createRoundedBoxGeometry(0.10, 0.26, 0.36, 0.04, 3), hMat);
      temple.position.set(sx, 0.14, -0.08);
      group.add(temple);
    }
  } else if (style === 'pigtails') {
    // Ref-2 kizil/turuncu at kuyruklari
    const cap = new THREE.Mesh(createRoundedBoxGeometry(0.68, 0.22, 0.64, 0.08, 4), hMat);
    cap.position.set(0, 0.27, -0.02);
    group.add(cap);
    const back = new THREE.Mesh(createRoundedBoxGeometry(0.68, 0.42, 0.18, 0.06, 3), hMat);
    back.position.set(0, 0.08, -0.25);
    group.add(back);
    for (const sx of [-1, 1]) {
      const tail = new THREE.Mesh(createRoundedBoxGeometry(0.18, 0.38, 0.18, 0.07, 4), hMat);
      tail.position.set(sx * 0.40, 0.12, -0.08);
      tail.rotation.z = sx * 0.38;
      group.add(tail);
    }
  } else if (style === 'bob') {
    const cap = new THREE.Mesh(createRoundedBoxGeometry(0.70, 0.22, 0.66, 0.08, 4), hMat);
    cap.position.set(0, 0.27, -0.01);
    group.add(cap);
    const back = new THREE.Mesh(createRoundedBoxGeometry(0.70, 0.50, 0.20, 0.07, 4), hMat);
    back.position.set(0, 0.04, -0.25);
    group.add(back);
    for (const sx of [-0.34, 0.34]) {
      const side = new THREE.Mesh(createRoundedBoxGeometry(0.12, 0.48, 0.42, 0.05, 3), hMat);
      side.position.set(sx, 0.05, -0.04);
      group.add(side);
    }
  } else if (style === 'judge_wig') {
    // Beyaz klasik hakim perugu
    const wMat = robloxMat('#f2f4f8', { roughness: 0.55 });
    const top = new THREE.Mesh(createRoundedBoxGeometry(0.70, 0.22, 0.66, 0.09, 4), wMat);
    top.position.set(0, 0.30, -0.02);
    group.add(top);
    for (const sx of [-0.36, 0.36]) {
      for (let r = 0; r < 3; r++) {
        const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.42, 12), wMat);
        roll.rotation.x = Math.PI / 2;
        roll.position.set(sx, 0.14 - r * 0.13, -0.04);
        group.add(roll);
      }
    }
    const back = new THREE.Mesh(createRoundedBoxGeometry(0.70, 0.48, 0.18, 0.07, 3), wMat);
    back.position.set(0, 0.05, -0.26);
    group.add(back);
  } else if (style === 'cap') {
    const cMat = robloxMat(hatColor, { roughness: 0.42 });
    const dome = new THREE.Mesh(createRoundedBoxGeometry(0.68, 0.24, 0.66, 0.10, 4), cMat);
    dome.position.set(0, 0.28, -0.02);
    dome.castShadow = true;
    group.add(dome);
    const brim = new THREE.Mesh(createRoundedBoxGeometry(0.64, 0.06, 0.34, 0.02, 3), cMat);
    brim.position.set(0, 0.19, 0.36);
    group.add(brim);
  } else if (style === 'straw_hat') {
    const sMat = robloxMat('#f4d58d', { roughness: 0.62 });
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.66, 0.05, 24), sMat);
    brim.position.set(0, 0.25, 0);
    brim.castShadow = true;
    group.add(brim);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.38, 0.22, 20), sMat);
    crown.position.set(0, 0.36, 0);
    group.add(crown);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.385, 0.06, 20), robloxMat('#d62828'));
    band.position.set(0, 0.29, 0);
    group.add(band);
  }

  return group;
}

// ============================================================================
// KAFA USTU 3B ROZET / SAYAC (Referans-1 Pill + Referans-2 Glowing Number!)
// ============================================================================
function createOverheadBadgeTexture({
  type = 'pill',
  text = '0',
  color = '#22f55e',
  borderColor = null,
}) {
  return createCanvasTexture(512, 160, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);

    if (type === 'number') {
      // Referans-2 ikonik kafa ustu parlak yesil/kirmizi/beyaz sayi (uzun sayilarda otomatik olceklenir!)
      let numFont = 92;
      ctx.font = `900 ${numFont}px 'RCBlack', 'Noto Sans Black', 'Arial Black', sans-serif`;
      while (numFont > 38 && ctx.measureText(text).width > w - 44) {
        numFont -= 4;
        ctx.font = `900 ${numFont}px 'RCBlack', 'Noto Sans Black', 'Arial Black', sans-serif`;
      }
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // Dis parlama
      ctx.shadowColor = color;
      ctx.shadowBlur = 18;
      ctx.lineJoin = 'round';
      ctx.lineWidth = Math.max(12, Math.round(numFont * 0.19));
      ctx.strokeStyle = '#0c1610';
      ctx.strokeText(text, w * 0.5, h * 0.52);

      ctx.shadowBlur = 0;
      ctx.fillStyle = color;
      ctx.fillText(text, w * 0.5, h * 0.52);

      // Ust parlaklik yansimasi
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillText(text, w * 0.5, h * 0.49);
    } else {
      // Referans-1 koyu yuvarlatilmis pill rozeti ("● POWER: NONE")
      const accent = borderColor || color;
      const padX = 20;
      const boxH = 92;
      const y = (h - boxH) * 0.5;

      ctx.fillStyle = 'rgba(14, 18, 28, 0.88)';
      ctx.strokeStyle = accent;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.roundRect(padX, y, w - padX * 2, boxH, boxH * 0.5);
      ctx.fill();
      ctx.stroke();

      // Durum noktasi
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(padX + 42, h * 0.5, 15, 0, Math.PI * 2);
      ctx.fill();

      // Metin (512px kapsul icine %100 sigacak sekilde dinamik olceklenir!)
      let fontSize = 48;
      const maxTextW = w - padX * 2 - 96;
      ctx.font = `900 ${fontSize}px 'RCBlack', 'Noto Sans Black', 'Arial Black', sans-serif`;
      while (fontSize > 24 && ctx.measureText(text).width > maxTextW) {
        fontSize -= 2;
        ctx.font = `900 ${fontSize}px 'RCBlack', 'Noto Sans Black', 'Arial Black', sans-serif`;
      }
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(text, w * 0.55, h * 0.52);
    }
  });
}

// ============================================================================
// ROBLOX KARAKTER KUKLASI (RobloxRig)
// ============================================================================
export class RobloxRig {
  constructor(opts = {}) {
    const {
      skinColor = '#f4c595',
      shirtColor = '#1782ff',
      shirtEmblem = 'star', // 'star' | 'lightning' | 'hoodie' | 'suit' | 'mayor' | 'judge' | 'pepsi_exec' | 'stripe' | 'heart' | 'plain'
      accentColor = '#ffea17',
      tieColor = '#e52535',
      sleeveStyle = 'short', // 'short' | 'long'
      pantsColor = '#28457a',
      shorts = false,
      shoeColor = '#e62e36',
      hair = 'spiky_brown',
      hairColor = '#5c3820',
      hatColor = '#e63946',
      expression = 'happy',
      glasses = false,
      sunglasses = false,
      mustache = false,
      blush = false,
      sweat = false,
      badge = null, // { type: 'number'|'pill', text: '0', color: '#22f55e' }
      scale = 1.0,
    } = opts;

    this.skinColor = skinColor;
    this.faceState = {
      skinColor,
      expression,
      mouthOpen: 0,
      glasses,
      sunglasses,
      mustache,
      blush,
      sweat,
    };

    this.root = new THREE.Group();
    this.root.scale.setScalar(scale);
    this.root.userData.rcRig = this;

    // Govde grubu (zıplama / nefes / egilme)
    this.body = new THREE.Group();
    this.root.add(this.body);

    // --- BACAKLAR & AYAKKABILAR ---
    const legTex = createLegTexture(pantsColor, shorts, skinColor);
    const legSideMat = robloxMat(shorts ? skinColor : pantsColor, { roughness: 0.45 });
    const legFrontMat = robloxMat('#ffffff', { map: legTex, roughness: 0.45 });
    const legMats = [legSideMat, legSideMat, legSideMat, legSideMat, legFrontMat, legFrontMat];
    const legGeo = createRoundedBoxGeometry(0.45, 0.78, 0.46, 0.055, 4);
    const soleGeo = createRoundedBoxGeometry(0.47, 0.08, 0.54, 0.025, 3);
    const upperShoeGeo = createRoundedBoxGeometry(0.46, 0.12, 0.49, 0.04, 3);

    const makeLeg = (x) => {
      const hip = new THREE.Group();
      hip.position.set(x, 0.90, 0);
      const limb = new THREE.Mesh(legGeo, legMats);
      limb.position.y = -0.39;
      limb.castShadow = true;
      limb.receiveShadow = true;
      hip.add(limb);

      // Chunky Roblox sneaker (ref2_01 & ref2_02!)
      const shoeTop = robloxMesh(upperShoeGeo, '#ffffff', { roughness: 0.38 });
      shoeTop.position.set(0, -0.78, 0.02);
      hip.add(shoeTop);

      const sole = robloxMesh(soleGeo, shoeColor, { roughness: 0.4 });
      sole.position.set(0, -0.86, 0.03);
      hip.add(sole);

      this.body.add(hip);
      return hip;
    };

    this.leftLeg = makeLeg(-0.24);
    this.rightLeg = makeLeg(0.24);

    // --- GOVDE (TORSO) ---
    const torsoTex = createTorsoTexture({ shirtColor, shirtEmblem, accentColor, tieColor });
    const torsoSideMat = robloxMat(shirtColor, { roughness: 0.42 });
    const torsoFaceMat = robloxMat('#ffffff', { map: torsoTex, roughness: 0.42 });
    const torsoMats = [torsoSideMat, torsoSideMat, torsoSideMat, torsoSideMat, torsoFaceMat, torsoSideMat];

    this.torsoGroup = new THREE.Group();
    this.torsoGroup.position.set(0, 0.90, 0);
    this.body.add(this.torsoGroup);

    const torsoMesh = new THREE.Mesh(createRoundedBoxGeometry(0.94, 0.96, 0.48, 0.065, 5), torsoMats);
    torsoMesh.position.y = 0.48;
    torsoMesh.castShadow = true;
    torsoMesh.receiveShadow = true;
    this.torsoGroup.add(torsoMesh);

    // --- KOLLAR (3B Yukseltilmis Tisort/Ceket Kollu R6/R15!) ---
    const makeArm = (side) => {
      const sx = side === 'left' ? -0.69 : 0.69;
      const shoulder = new THREE.Group();
      shoulder.position.set(sx, 0.90, 0);

      // Ust kol / kumas kol manseti (ref2_01 & ref2_02 imzasi!)
      if (sleeveStyle === 'long') {
        const sleeve = robloxMesh(createRoundedBoxGeometry(0.45, 0.68, 0.45, 0.055, 4), shirtColor, {
          roughness: 0.42,
        });
        sleeve.position.y = -0.30;
        shoulder.add(sleeve);

        const hand = robloxMesh(createRoundedBoxGeometry(0.40, 0.24, 0.40, 0.055, 4), skinColor, {
          roughness: 0.42,
        });
        hand.position.y = -0.74;
        shoulder.add(hand);
      } else {
        const cuff = robloxMesh(createRoundedBoxGeometry(0.47, 0.34, 0.47, 0.055, 4), shirtColor, {
          roughness: 0.40,
        });
        cuff.position.y = -0.14;
        shoulder.add(cuff);

        const forearm = robloxMesh(createRoundedBoxGeometry(0.41, 0.58, 0.41, 0.055, 4), skinColor, {
          roughness: 0.42,
        });
        forearm.position.y = -0.56;
        shoulder.add(forearm);
      }

      const handAnchor = new THREE.Group();
      handAnchor.position.set(0, -0.80, 0.14);
      shoulder.add(handAnchor);

      this.torsoGroup.add(shoulder);
      return { shoulder, handAnchor };
    };

    const lArm = makeArm('left');
    const rArm = makeArm('right');
    this.leftArm = lArm.shoulder;
    this.rightArm = rArm.shoulder;
    this.leftHand = lArm.handAnchor;
    this.rightHand = rArm.handAnchor;

    // --- KAFA & 768px VEKTOREL YUZ ---
    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0, 1.00, 0);
    this.torsoGroup.add(this.headGroup);

    this._faceCanvas = document.createElement('canvas');
    this._faceCanvas.width = 768;
    this._faceCanvas.height = 768;
    this._faceCtx = this._faceCanvas.getContext('2d');
    drawRobloxFace(this._faceCtx, 768, 768, this.faceState);

    this._faceTex = new THREE.CanvasTexture(this._faceCanvas);
    this._faceTex.colorSpace = THREE.SRGBColorSpace;
    this._faceTex.anisotropy = 8;

    const headSkinMat = robloxMat(skinColor, { roughness: 0.40 });
    const headFaceMat = robloxMat('#ffffff', { map: this._faceTex, roughness: 0.40 });
    const headMats = [headSkinMat, headSkinMat, headSkinMat, headSkinMat, headFaceMat, headSkinMat];

    const headMesh = new THREE.Mesh(createRoundedBoxGeometry(0.64, 0.58, 0.58, 0.095, 5), headMats);
    headMesh.position.y = 0.28;
    headMesh.castShadow = true;
    headMesh.receiveShadow = true;
    this.headGroup.add(headMesh);

    // 3B Sac / Sapka
    this.hairGroup = buildRobloxHair(hair, hairColor, hatColor);
    this.hairGroup.position.y = 0.28;
    this.headGroup.add(this.hairGroup);

    // Kafa ustu 3B rozet / sayac (opsiyonel)
    this._badgeKey = '';
    this.badgeSprite = null;
    if (badge) {
      this.setBadge(badge);
    }
  }

  /**
   * Kafa ustu 3B rozetini veya parlak sayacini kurar/gunceller.
   */
  setBadge(cfg) {
    if (!cfg) {
      if (this.badgeSprite) this.badgeSprite.visible = false;
      this._badgeKey = '';
      return;
    }
    const type = cfg.type || 'pill';
    const text = String(cfg.text ?? '');
    const color = cfg.color || (type === 'number' ? '#22f55e' : '#ffe81a');
    const borderColor = cfg.borderColor || color;
    const scale = cfg.scale || (type === 'number' ? 1.26 : 1.24);
    const yOffset = cfg.yOffset ?? 0.85;
    this._badgeBaseY = yOffset;

    const key = `${type}|${text}|${color}|${borderColor}`;
    if (!this.badgeSprite) {
      const tex = createOverheadBadgeTexture({ type, text, color, borderColor });
      const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false });
      this.badgeSprite = new THREE.Sprite(mat);
      this.badgeSprite.renderOrder = 12;
      this.headGroup.add(this.badgeSprite);
      this._badgeKey = key;
    } else if (this._badgeKey !== key) {
      if (this.badgeSprite.material.map) this.badgeSprite.material.map.dispose();
      this.badgeSprite.material.map = createOverheadBadgeTexture({ type, text, color, borderColor });
      this.badgeSprite.material.needsUpdate = true;
      this._badgeKey = key;
    }

    this.badgeSprite.visible = true;
    this.badgeSprite.scale.set(scale, scale * (160 / 512), 1);
    this.badgeSprite.position.set(0, yOffset, 0);
  }

  setFace(patch = {}) {
    let changed = false;
    for (const [k, v] of Object.entries(patch)) {
      if (this.faceState[k] !== v) {
        this.faceState[k] = v;
        changed = true;
      }
    }
    if (changed) {
      drawRobloxFace(this._faceCtx, 768, 768, this.faceState);
      this._faceTex.needsUpdate = true;
    }
  }

  poseArm(side, { sx = 0, sz = 0, sy = 0 } = {}) {
    const arm = side === 'left' ? this.leftArm : this.rightArm;
    arm.rotation.set(sx, sy, sz);
  }

  poseLeg(side, { hx = 0, hz = 0 } = {}) {
    const leg = side === 'left' ? this.leftLeg : this.rightLeg;
    leg.rotation.set(hx, 0, hz);
  }

  applyIdle(t, seed = 0) {
    const ph = t * 2.4 + seed * 1.7;
    this.body.position.y = Math.sin(ph) * 0.018;
    this.torsoGroup.rotation.z = Math.sin(ph * 0.7) * 0.02;
    this.headGroup.rotation.y = Math.sin(ph * 0.55) * 0.06;
    this.headGroup.rotation.x = Math.sin(ph * 0.8) * 0.025;
    this.leftArm.rotation.set(Math.sin(ph) * 0.06, 0, -0.06);
    this.rightArm.rotation.set(-Math.sin(ph) * 0.06, 0, 0.06);
    this.leftLeg.rotation.set(0, 0, 0);
    this.rightLeg.rotation.set(0, 0, 0);
    if (this.badgeSprite && this.badgeSprite.visible) {
      const baseY = this._badgeBaseY ?? 0.82;
      this.badgeSprite.position.y = baseY + Math.sin(t * 3.1 + seed) * 0.03;
    }
  }

  applyWalk(t, speed = 7.5, amp = 0.58) {
    const s = Math.sin(t * speed);
    this.body.position.y = Math.abs(Math.cos(t * speed)) * 0.07;
    this.torsoGroup.rotation.x = 0.06;
    this.torsoGroup.rotation.z = s * 0.04;
    this.headGroup.rotation.y = -s * 0.05;
    this.leftLeg.rotation.set(s * amp, 0, 0);
    this.rightLeg.rotation.set(-s * amp, 0, 0);
    this.leftArm.rotation.set(-s * amp * 0.85, 0, -0.08);
    this.rightArm.rotation.set(s * amp * 0.85, 0, 0.08);
  }

  applyCelebrate(t, seed = 0) {
    const ph = t * 7.5 + seed * 1.9;
    this.body.position.y = Math.abs(Math.sin(ph)) * 0.18;
    this.leftArm.rotation.set(-2.75 + Math.sin(ph * 1.5) * 0.25, 0, -0.35);
    this.rightArm.rotation.set(-2.75 - Math.sin(ph * 1.5) * 0.25, 0, 0.35);
    this.leftLeg.rotation.set(Math.sin(ph) * 0.16, 0, 0);
    this.rightLeg.rotation.set(-Math.sin(ph) * 0.16, 0, 0);
    this.headGroup.rotation.z = Math.sin(ph * 0.7) * 0.08;
  }

  applyPanic(t, seed = 0) {
    const ph = t * 14.0 + seed;
    this.body.position.y = Math.abs(Math.sin(ph * 0.6)) * 0.06;
    this.headGroup.rotation.z = Math.sin(ph) * 0.11;
    this.headGroup.rotation.y = Math.cos(ph * 0.7) * 0.14;
    this.leftArm.rotation.set(-2.45 + Math.sin(ph) * 0.18, 0, -0.45);
    this.rightArm.rotation.set(-2.45 - Math.sin(ph) * 0.18, 0, 0.45);
  }

  applySeated(t, seed = 0) {
    const ph = t * 2.1 + seed;
    this.body.position.y = -0.32;
    this.leftLeg.rotation.set(-1.45, 0, -0.06);
    this.rightLeg.rotation.set(-1.45, 0, 0.06);
    this.torsoGroup.rotation.x = 0.05 + Math.sin(ph) * 0.02;
    this.headGroup.rotation.y = Math.sin(ph * 0.6) * 0.05;
  }

  applyTalking(t, isSpeaking = true) {
    if (!isSpeaking) {
      this.setFace({ mouthOpen: 0 });
      return;
    }
    const step = Math.floor(t * 10) % 3;
    const open = step === 0 ? 0.85 : step === 1 ? 0.35 : 0.0;
    this.setFace({ mouthOpen: open });
    this.headGroup.rotation.x += Math.sin(t * 11) * 0.04;
  }

  /**
   * ShortDirector kadraj koruyucusu icin dunya uzayinda Roblox karakteri + 3B rozet sinirlarini doner.
   */
  getFramingAnchorsWorld() {
    const scl = new THREE.Vector3();
    this.root.getWorldScale(scl);
    const s = Math.max(0.05, Math.abs(scl.y));

    const footPos = new THREE.Vector3();
    const bodyBase = new THREE.Vector3();
    const torsoBase = new THREE.Vector3();
    const headBase = new THREE.Vector3();
    this.root.getWorldPosition(footPos);
    this.body.getWorldPosition(bodyBase);
    this.torsoGroup.getWorldPosition(torsoBase);
    this.headGroup.getWorldPosition(headBase);

    const pelvisPos = bodyBase.clone();
    pelvisPos.y += 0.85 * s;
    const chestPos = torsoBase.clone();
    chestPos.y += 0.48 * s;
    const headCenterPos = headBase.clone();
    headCenterPos.y += 0.30 * s;

    let topPos;
    let sideRadius = 0.68 * s;
    if (this.badgeSprite && this.badgeSprite.visible) {
      const badgePos = new THREE.Vector3();
      this.badgeSprite.getWorldPosition(badgePos);
      const badgeHalfH = Math.abs(this.badgeSprite.scale.y) * 0.52 * s;
      const badgeHalfW = Math.abs(this.badgeSprite.scale.x) * 0.54 * s;
      topPos = badgePos.clone();
      topPos.y += badgeHalfH + 0.05 * s;
      sideRadius = Math.max(sideRadius, badgeHalfW);
    } else {
      topPos = headBase.clone();
      topPos.y += 0.72 * s;
    }

    return { footPos, pelvisPos, chestPos, headCenterPos, topPos, sideRadius };
  }
}

// engine/props.js — Rick's Clips 3B Zengin Film Seti Ortam & Görsel Espri (Sight Gag) Fabrikası (v2)
import * as THREE from '../three.module.js';
import { toonMesh, toonMat, createCanvasTexture, createRng } from './toon.js';

/**
 * Zenginleştirilmiş 3B Oda / Hangar / Savaş Odası Seti (v2):
 * - Duvar dokuları (fayans, ahşap lambri, tuğla, endüstriyel beton)
 * - Opsiyonel alt duvar lambrisi (wainscoting) ve köşe kolonları (pillars)
 * - Tavan kirişleri / çelik hangar makasları (`ceilingStyle: 'grid' | 'beams' | 'trusses'`)
 * - 3 cephe süpürgelik (baseboard) ve siyah mürekkep kenar çizgileri
 */
export function createRoom(opts = {}) {
  const {
    width = 8.0,
    height = 4.8,
    depth = 8.0,
    wallStyle = 'tiles', // 'tiles' | 'wood' | 'wainscot' | 'industrial' | 'clean'
    wallColor = '#7cb982',
    wainscotColor = '#4a2e1b',
    floorColor = '#4c75c4',
    floorStyle = 'grid', // 'grid' | 'planks' | 'concrete'
    ceilingColor = '#eef2fa',
    ceilingStyle = 'grid', // 'grid' | 'beams' | 'trusses'
    openBack = false,
  } = opts;

  const group = new THREE.Group();

  // --- 1. DUVAR DOKUSU ---
  let wallTex = null;
  if (wallStyle === 'tiles') {
    wallTex = createCanvasTexture(
      512,
      512,
      (ctx, w, h) => {
        ctx.fillStyle = wallColor;
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = 'rgba(17, 24, 20, 0.36)';
        ctx.lineWidth = 5;
        const rows = 8;
        const rowH = h / rows;
        for (let r = 0; r < rows; r++) {
          const y = r * rowH;
          ctx.fillStyle = r % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.03)';
          ctx.fillRect(0, y, w, rowH);
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(w, y);
          ctx.stroke();
          const offset = (r % 2) * 64;
          for (let x = offset; x < w; x += 128) {
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x, y + rowH);
            ctx.stroke();
          }
        }
      },
      { repeat: [2.4, 1.5] }
    );
  } else if (wallStyle === 'wood' || wallStyle === 'wainscot') {
    wallTex = createCanvasTexture(
      512,
      512,
      (ctx, w, h) => {
        ctx.fillStyle = wallColor;
        ctx.fillRect(0, 0, w, h);
        if (wallStyle === 'wainscot') {
          // Ust yari sicak krem/haki duvar kagidi, alt yari koyu ahsap lambri!
          ctx.fillStyle = wainscotColor;
          ctx.fillRect(0, h * 0.58, w, h * 0.42);
          ctx.fillStyle = '#2b190e';
          ctx.fillRect(0, h * 0.56, w, 16);
          for (let x = 24; x < w; x += 96) {
            ctx.strokeStyle = '#1b1009';
            ctx.lineWidth = 6;
            ctx.strokeRect(x, h * 0.63, 68, h * 0.31);
          }
        } else {
          for (let x = 0; x < w; x += 64) {
            ctx.fillStyle = (x / 64) % 2 === 0 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.04)';
            ctx.fillRect(x, 0, 64, h);
            ctx.strokeStyle = 'rgba(20, 10, 4, 0.48)';
            ctx.lineWidth = 5;
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, h);
            ctx.stroke();
          }
        }
      },
      { repeat: [wallStyle === 'wainscot' ? 2.2 : 2.0, 1] }
    );
  } else if (wallStyle === 'industrial') {
    wallTex = createCanvasTexture(
      512,
      512,
      (ctx, w, h) => {
        ctx.fillStyle = wallColor;
        ctx.fillRect(0, 0, w, h);
        // Oluklu sac / percinli hangar panel dokusu
        for (let y = 0; y < h; y += 128) {
          ctx.strokeStyle = 'rgba(15, 20, 28, 0.45)';
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(w, y);
          ctx.stroke();
        }
        for (let x = 0; x < w; x += 128) {
          ctx.strokeStyle = 'rgba(15, 20, 28, 0.35)';
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, h);
          ctx.stroke();
          ctx.fillStyle = 'rgba(15, 20, 28, 0.45)';
          for (let y = 20; y < h; y += 64) {
            ctx.beginPath();
            ctx.arc(x + 12, y, 4, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      },
      { repeat: [2.5, 1.4] }
    );
  }

  const wallMat = toonMat(wallTex ? 0xffffff : wallColor, { map: wallTex, steps: 3 });

  // --- 2. ZEMIN DOKUSU ---
  const floorTex = createCanvasTexture(
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = floorColor;
      ctx.fillRect(0, 0, w, h);
      if (floorStyle === 'planks') {
        for (let y = 0; y < h; y += 64) {
          ctx.fillStyle = (y / 64) % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.05)';
          ctx.fillRect(0, y, w, 64);
          ctx.strokeStyle = 'rgba(15, 10, 6, 0.45)';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(w, y);
          ctx.stroke();
        }
      } else if (floorStyle === 'concrete') {
        ctx.strokeStyle = 'rgba(15, 20, 28, 0.32)';
        ctx.lineWidth = 5;
        ctx.strokeRect(4, 4, w - 8, h - 8);
        ctx.beginPath();
        ctx.moveTo(w / 2, 0);
        ctx.lineTo(w / 2, h);
        ctx.moveTo(0, h / 2);
        ctx.lineTo(w, h / 2);
        ctx.stroke();
      } else {
        ctx.strokeStyle = 'rgba(255,255,255,0.1)';
        ctx.lineWidth = 4;
        for (let i = 0; i <= 512; i += 64) {
          ctx.beginPath();
          ctx.moveTo(i, 0);
          ctx.lineTo(i, h);
          ctx.moveTo(0, i);
          ctx.lineTo(w, i);
          ctx.stroke();
        }
      }
    },
    { repeat: [2.4, 2.4] }
  );

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(width, depth),
    toonMat(0xffffff, { map: floorTex, steps: 3 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  // --- 3. DUVARLAR ---
  if (!openBack) {
    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(width, height), wallMat);
    backWall.position.set(0, height / 2, -depth / 2);
    backWall.receiveShadow = true;
    group.add(backWall);
  }

  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(depth, height), wallMat);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(-width / 2, height / 2, 0);
  leftWall.receiveShadow = true;
  group.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(depth, height), wallMat);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(width / 2, height / 2, 0);
  rightWall.receiveShadow = true;
  group.add(rightWall);

  // Tek-yuzlu (+Z disaridan gorunmez, oda icinden +Z'ye bakildiginda bosluk yerine duvar gosterir!) 4. duvar
  const frontWall = new THREE.Mesh(new THREE.PlaneGeometry(width, height), wallMat);
  frontWall.rotation.y = Math.PI;
  frontWall.position.set(0, height / 2, depth / 2);
  frontWall.receiveShadow = true;
  group.add(frontWall);
  group.userData.rcRoomBounds = { halfW: width * 0.5, halfD: depth * 0.5, height };

  // Kose kolonlari ve supurgelikler (cizgi roman mimari derinligi!)
  const trimCol = 0x222733;
  if (!openBack) {
    const baseBack = toonMesh(new THREE.BoxGeometry(width, 0.16, 0.08), trimCol, {
      outline: 0,
      edges: true,
    });
    baseBack.position.set(0, 0.08, -depth / 2 + 0.04);
    group.add(baseBack);
  }
  for (const s of [-1, 1]) {
    const baseSide = toonMesh(new THREE.BoxGeometry(0.08, 0.16, depth), trimCol, {
      outline: 0,
      edges: true,
    });
    baseSide.position.set(s * (width / 2 - 0.04), 0.08, 0);
    group.add(baseSide);

    const cornerPillar = toonMesh(new THREE.BoxGeometry(0.24, height, 0.24), trimCol, {
      outline: 0.014,
      edges: true,
    });
    cornerPillar.position.set(s * (width / 2 - 0.12), height / 2, -depth / 2 + 0.12);
    group.add(cornerPillar);
  }

  // --- 4. TAVAN VE KIRISLER ---
  const ceilTex = createCanvasTexture(
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = ceilingColor;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(17,20,30,0.25)';
      ctx.lineWidth = 5;
      for (let i = 0; i <= 512; i += 128) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, h);
        ctx.moveTo(0, i);
        ctx.lineTo(w, i);
        ctx.stroke();
      }
    },
    { repeat: [2, 2] }
  );
  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(width, depth),
    toonMat(0xffffff, { map: ceilTex, steps: 2 })
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = height;
  group.add(ceiling);

  if (ceilingStyle === 'beams' || ceilingStyle === 'trusses') {
    const beamCol = ceilingStyle === 'trusses' ? 0x2c3545 : 0x3b2314;
    for (let z = -depth * 0.36; z <= depth * 0.36; z += depth * 0.36) {
      const beam = toonMesh(new THREE.BoxGeometry(width, 0.24, 0.22), beamCol, {
        outline: 0.015,
        edges: true,
        castShadow: false,
      });
      beam.position.set(0, height - 0.12, z);
      group.add(beam);
    }
  }

  return group;
}

/**
 * Tavandan Sarkan Sicak Abajurlu Lamba + Gorunur Volumetrik Isik Konisi (Practical Light — Ref 2 & 3 sirlari!).
 */
export function createPendantLamp({
  wireLen = 0.85,
  shadeColor = 0x234e3c,
  glowColor = 0xffe49e,
  coneHeight = 1.15,
  coneRadius = 0.85,
  coneOpacity = 0.09,
  lightIntensity = 1.1,
} = {}) {
  const g = new THREE.Group();

  const cord = toonMesh(new THREE.CylinderGeometry(0.022, 0.022, wireLen, 8), 0x161821, {
    outline: 0,
    castShadow: false,
  });
  cord.position.y = -wireLen / 2;
  g.add(cord);

  const shade = toonMesh(new THREE.ConeGeometry(0.38, 0.26, 20, 1, true), shadeColor, {
    outline: 0.018,
    side: THREE.DoubleSide,
    castShadow: false,
  });
  shade.position.y = -wireLen - 0.1;
  g.add(shade);

  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 14, 12),
    new THREE.MeshBasicMaterial({ color: 0xfffbeb })
  );
  bulb.position.y = -wireLen - 0.16;
  g.add(bulb);

  // Kompakt ust additive isik halesi (karakterlerin onune sis perdesi cekmez, siyah konturlari korur!)
  if (coneOpacity > 0) {
    const h = Math.min(coneHeight, 1.35);
    const r = Math.min(coneRadius, 0.95);
    const coneTex = createCanvasTexture(128, 256, (ctx, cw, ch) => {
      const grad = ctx.createLinearGradient(0, 0, 0, ch);
      grad.addColorStop(0, 'rgba(255, 244, 196, 0.95)');
      grad.addColorStop(0.55, 'rgba(255, 232, 158, 0.35)');
      grad.addColorStop(1, 'rgba(255, 232, 158, 0.0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, cw, ch);
    });
    const coneMat = new THREE.MeshBasicMaterial({
      color: glowColor,
      map: coneTex,
      transparent: true,
      opacity: Math.min(coneOpacity, 0.11),
      blending: THREE.AdditiveBlending,
      side: THREE.FrontSide,
      depthWrite: false,
    });
    const cone = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, r, h, 24, 1, true),
      coneMat
    );
    cone.position.y = -wireLen - 0.18 - h / 2;
    g.add(cone);
  }

  if (lightIntensity > 0) {
    const pt = new THREE.PointLight(glowColor, lightIntensity, 9.5, 1.4);
    pt.position.y = -wireLen - 0.28;
    g.add(pt);
  }

  return g;
}

/**
 * Pencereden İceri Suzulen Parlak Çerçeveli Pencere + Güneş Huzmesi!
 */
export function createWindow({
  width = 1.8,
  height = 2.1,
  frameColor = 0x2c3444,
  skyColor = '#93c5fd',
  sunColor = 0xffe58f,
  hasBeam = true,
} = {}) {
  const g = new THREE.Group();
  const outer = toonMesh(new THREE.BoxGeometry(width + 0.16, height + 0.16, 0.1), frameColor, {
    outline: 0.018,
    edges: true,
  });
  g.add(outer);

  const glassTex = createCanvasTexture(256, 256, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, skyColor);
    grad.addColorStop(1, '#fffbeb');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    // Dışarıdaki bulut silueti
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.beginPath();
    ctx.arc(w * 0.4, h * 0.62, 46, 0, Math.PI * 2);
    ctx.arc(w * 0.65, h * 0.64, 38, 0, Math.PI * 2);
    ctx.fill();
  });
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({ map: glassTex })
  );
  glass.position.z = 0.056;
  g.add(glass);

  // Pencere kayıt çıtaları (artı çerçeve)
  const vBar = toonMesh(new THREE.BoxGeometry(0.07, height, 0.05), frameColor, { outline: 0.01 });
  vBar.position.z = 0.065;
  const hBar = toonMesh(new THREE.BoxGeometry(width, 0.07, 0.05), frameColor, { outline: 0.01 });
  hBar.position.z = 0.065;
  g.add(vBar, hBar);

  if (hasBeam) {
    const beam = createSunbeam({ width: width * 1.15, height: 3.6, color: sunColor, opacity: 0.2 });
    beam.position.set(0.55, -0.85, 1.1);
    beam.rotation.set(0.38, -0.25, -0.28);
    g.add(beam);
  }
  return g;
}

/**
 * Çekmeceli Metal/Ahşap Evrak Dolabı (`"ÇOK GİZLİ"`, `"1943"` etiketli).
 */
export function createFilingCabinet({
  color = 0x475569,
  height = 1.95,
  topLabel = 'GİZLİ',
} = {}) {
  const g = new THREE.Group();
  const body = toonMesh(new THREE.BoxGeometry(0.76, height, 0.68), color, {
    outline: 0.02,
    edges: true,
  });
  body.position.y = height / 2;
  g.add(body);

  const drawers = 4;
  const dh = (height - 0.22) / drawers;
  for (let i = 0; i < drawers; i++) {
    const dy = 0.14 + dh * (i + 0.5);
    const face = toonMesh(new THREE.BoxGeometry(0.64, dh - 0.05, 0.04), color, {
      outline: 0.012,
      edges: true,
    });
    face.position.set(0, dy, 0.35);
    g.add(face);

    const handle = toonMesh(new THREE.BoxGeometry(0.18, 0.035, 0.05), 0xcbd5e1, { outline: 0.008 });
    handle.position.set(0, dy - 0.04, 0.38);
    g.add(handle);

    if (i === drawers - 1 && topLabel) {
      const tagTex = createCanvasTexture(160, 64, (ctx, w, h) => {
        ctx.fillStyle = '#fef3c7';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#11131a';
        ctx.lineWidth = 6;
        ctx.strokeRect(3, 3, w - 6, h - 6);
        ctx.fillStyle = '#b91c1c';
        ctx.font = '900 32px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(topLabel, w / 2, h / 2 + 2);
      });
      const tag = new THREE.Mesh(
        new THREE.PlaneGeometry(0.24, 0.09),
        new THREE.MeshBasicMaterial({ map: tagTex })
      );
      tag.position.set(0, dy + 0.06, 0.375);
      g.add(tag);
    }
  }
  return g;
}

/**
 * Dolu Kitaplık / Arşiv Rafı (Ref 2 tarzı renkli sırtlı kitaplar).
 */
export function createBookshelf({
  width = 1.35,
  height = 2.25,
  depth = 0.45,
  woodColor = 0x5c361c,
  seed = 42,
} = {}) {
  const g = new THREE.Group();
  const rng = createRng(seed);
  const frame = toonMesh(new THREE.BoxGeometry(width, height, depth), woodColor, {
    outline: 0.02,
    edges: true,
  });
  frame.position.y = height / 2;
  g.add(frame);

  const bookColors = [0xdc2626, 0x2563eb, 0x16a34a, 0xd97706, 0x7c3aed, 0x0891b2];
  const shelves = 4;
  for (let s = 0; s < shelves; s++) {
    const sy = 0.15 + s * ((height - 0.3) / shelves);
    const shelf = toonMesh(new THREE.BoxGeometry(width - 0.08, 0.06, depth + 0.03), 0x3f2411, {
      outline: 0.01,
      edges: true,
    });
    shelf.position.set(0, sy, 0.02);
    g.add(shelf);

    let bx = -width / 2 + 0.16;
    while (bx < width / 2 - 0.18) {
      const bw = 0.08 + rng() * 0.05;
      const bh = 0.28 + rng() * 0.12;
      const col = bookColors[Math.floor(rng() * bookColors.length)];
      const book = toonMesh(new THREE.BoxGeometry(bw, bh, depth * 0.65), col, {
        outline: 0.01,
        edges: true,
        castShadow: false,
      });
      book.position.set(bx + bw / 2, sy + 0.03 + bh / 2, 0.06);
      g.add(book);
      bx += bw + 0.015;
    }
  }
  return g;
}

/**
 * Masada Komik Yazılı Kahve Kupası (`"#1 KOMUTAN"`, `"#1 PATRON"`).
 */
export function createMug({ color = '#f8fafc', label = '#1', textColor = '#b91c1c' } = {}) {
  const g = new THREE.Group();
  const tex = createCanvasTexture(512, 160, (ctx, w, h) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = textColor;
    const fSize = label.length > 5 ? Math.max(26, Math.round(210 / label.length)) : 52;
    ctx.font = `900 ${fSize}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // CylinderGeometry u=0.5 +Z (on yuz) tarafina bakar!
    ctx.fillText(label, w * 0.5, h * 0.52);
  });
  const cup = toonMesh(new THREE.CylinderGeometry(0.085, 0.078, 0.2, 18), 0xffffff, {
    map: tex,
    outline: 0.012,
  });
  cup.position.y = 0.1;
  const handle = toonMesh(new THREE.TorusGeometry(0.055, 0.016, 8, 14, Math.PI), 0xf8fafc, {
    outline: 0.008,
  });
  handle.rotation.z = -Math.PI / 2;
  handle.position.set(0.085, 0.1, 0);
  g.add(cup, handle);
  return g;
}

/**
 * Çekmeceli 3B Toon Ofis Masası.
 */
export function createDesk(opts = {}) {
  const { width = 2.2, depth = 1.1, height = 0.86, topColor = 0xd6d3cb, bodyColor = 0x8ea0b5 } = opts;
  const g = new THREE.Group();

  const top = toonMesh(new THREE.BoxGeometry(width, 0.09, depth), topColor, {
    outline: 0.02,
    edges: true,
  });
  top.position.y = height - 0.045;
  g.add(top);

  const leftLeg = toonMesh(new THREE.BoxGeometry(0.1, height - 0.09, depth - 0.08), bodyColor, {
    outline: 0.018,
    edges: true,
  });
  leftLeg.position.set(-width / 2 + 0.09, (height - 0.09) / 2, 0);
  g.add(leftLeg);

  const drawers = toonMesh(new THREE.BoxGeometry(0.56, height - 0.09, depth - 0.08), bodyColor, {
    outline: 0.018,
    edges: true,
  });
  drawers.position.set(width / 2 - 0.32, (height - 0.09) / 2, 0);
  g.add(drawers);

  for (let i = 0; i < 3; i++) {
    const h = toonMesh(new THREE.BoxGeometry(0.18, 0.035, 0.04), 0x262c3a, { outline: 0 });
    h.position.set(width / 2 - 0.32, 0.18 + i * 0.23, depth / 2 - 0.02);
    g.add(h);
  }

  return g;
}

/**
 * Patron veya çalışan koltuğu.
 */
export function createChair({ color = 0x9b3939, executive = true } = {}) {
  const g = new THREE.Group();
  const seat = toonMesh(new THREE.BoxGeometry(0.95, 0.14, 0.85), color, {
    outline: 0.022,
    edges: true,
  });
  seat.position.y = 0.52;
  const backH = executive ? 1.15 : 0.72;
  const back = toonMesh(new THREE.BoxGeometry(0.95, backH, 0.16), color, {
    outline: 0.022,
    edges: true,
  });
  back.position.set(0, 0.52 + backH / 2, -0.36);

  const stem = toonMesh(new THREE.CylinderGeometry(0.06, 0.06, 0.45, 10), 0x262830, {
    outline: 0.012,
  });
  stem.position.y = 0.25;
  const base = toonMesh(new THREE.CylinderGeometry(0.42, 0.46, 0.07, 6), 0x262830, {
    outline: 0.014,
  });
  base.position.y = 0.04;
  g.add(seat, back, stem, base);

  if (executive) {
    for (const s of [-1, 1]) {
      const arm = toonMesh(new THREE.BoxGeometry(0.14, 0.35, 0.72), color, {
        outline: 0.018,
        edges: true,
      });
      arm.position.set(s * 0.52, 0.72, -0.02);
      g.add(arm);
    }
  }
  return g;
}

/**
 * Rick's Clips ikonik kırmızı "KOVMA / FIRE" butonu (sarı-siyah tehlike halkalı).
 */
export function createRedButton({ label = 'KOVMA', sublabel = 'BUTONU' } = {}) {
  const g = new THREE.Group();

  const mat = toonMesh(new THREE.BoxGeometry(1.15, 0.03, 0.95), 0x1c6b58, {
    outline: 0.012,
    edges: true,
  });
  mat.position.y = 0.015;
  g.add(mat);

  const box = toonMesh(new THREE.BoxGeometry(0.76, 0.24, 0.62), 0x3b4861, {
    outline: 0.02,
    edges: true,
  });
  box.position.y = 0.14;
  g.add(box);

  const hazardTex = createCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#f2b705';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#18181f';
    for (let i = -w; i < w * 2; i += 36) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 18, 0);
      ctx.lineTo(i - 60, h);
      ctx.lineTo(i - 78, h);
      ctx.closePath();
      ctx.fill();
    }
  });
  const ring = toonMesh(new THREE.CylinderGeometry(0.24, 0.27, 0.05, 24), 0xffffff, {
    map: hazardTex,
    outline: 0.014,
  });
  ring.position.y = 0.27;
  g.add(ring);

  const dome = toonMesh(
    new THREE.SphereGeometry(0.19, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55),
    0xe62e2e,
    {
      outline: 0.018,
      emissive: 0x660a0a,
      emissiveIntensity: 0.45,
    }
  );
  dome.position.y = 0.28;
  g.add(dome);

  const signTex = createCanvasTexture(512, 220, (ctx, w, h) => {
    ctx.fillStyle = '#f4b938';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#11131a';
    ctx.lineWidth = 14;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = '#cc1f1f';
    ctx.font = '900 105px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, w / 2, h * 0.44);
    ctx.fillStyle = '#11131a';
    ctx.font = '800 44px sans-serif';
    ctx.fillText(sublabel, w / 2, h * 0.81);
  });
  const plate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.58, 0.2),
    toonMat(0xffffff, { map: signTex, steps: 2 })
  );
  plate.position.set(0, 0.14, 0.315);
  g.add(plate);

  g.userData.dome = dome;
  g.userData.setPressed = (amount) => {
    dome.position.y = 0.28 - amount * 0.08;
  };
  return g;
}

/**
 * Yazılı duvar posteri / çerçeveli tablo / koli bantlı sight-gag notu oluşturur.
 */
export function createPoster({
  width = 1.1,
  height = 1.4,
  bgColor = '#fbf3d5',
  borderColor = '#1b1d24',
  title = '',
  subtitle = '',
  titleColor = '#11131a',
  subtitleColor = '#334155',
  titleSize = 96,
  tapeNote = '', // Ustune koli bandiyla egri yapistirilmis ikinci espri kagidi!
} = {}) {
  const g = new THREE.Group();
  const frame = toonMesh(new THREE.BoxGeometry(width + 0.1, height + 0.1, 0.06), borderColor, {
    outline: 0.016,
    edges: true,
  });
  g.add(frame);

  const tex = createCanvasTexture(512, Math.max(180, Math.round(512 * (height / width))), (ctx, w, h) => {
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#11131a';
    ctx.lineWidth = 12;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.fillStyle = titleColor;
    ctx.font = `900 ${titleSize}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const lines = String(title).split('\n');
    const lineH = titleSize * 1.12;
    const startY = h * (subtitle ? 0.42 : 0.5) - ((lines.length - 1) * lineH) / 2;
    lines.forEach((ln, idx) => ctx.fillText(ln, w / 2, startY + idx * lineH, w - 48));

    if (subtitle) {
      ctx.fillStyle = subtitleColor;
      ctx.font = '800 34px sans-serif';
      ctx.fillText(subtitle, w / 2, h * 0.82, w - 48);
    }
  });

  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    toonMat(0xffffff, { map: tex, steps: 2 })
  );
  face.position.z = 0.034;
  g.add(face);

  if (tapeNote) {
    const noteTex = createCanvasTexture(384, 180, (ctx, w, h) => {
      ctx.fillStyle = '#fffbeb';
      ctx.fillRect(12, 16, w - 24, h - 28);
      ctx.strokeStyle = '#11131a';
      ctx.lineWidth = 8;
      ctx.strokeRect(12, 16, w - 24, h - 28);
      // Sari koli bantlari
      ctx.fillStyle = 'rgba(245, 198, 66, 0.9)';
      ctx.fillRect(4, 2, 78, 30);
      ctx.fillRect(w - 82, 2, 78, 30);
      ctx.fillStyle = '#dc2626';
      ctx.font = '900 44px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      String(tapeNote)
        .split('\n')
        .forEach((ln, idx, arr) => {
          ctx.fillText(ln, w / 2, h * 0.52 + (idx - (arr.length - 1) / 2) * 48, w - 44);
        });
    });
    const noteMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(width * 0.78, height * 0.42),
      new THREE.MeshBasicMaterial({ map: noteTex, transparent: true })
    );
    noteMesh.position.set(0.06, -height * 0.12, 0.048);
    noteMesh.rotation.z = -0.09;
    g.add(noteMesh);
  }

  return g;
}

/**
 * Gerçek dönen ibreli duvar saati (t zamanına göre deterministik!).
 */
export function createWallClock({ radius = 0.44, rimColor = 0xcc3737 } = {}) {
  const g = new THREE.Group();
  const rim = toonMesh(new THREE.CylinderGeometry(radius, radius, 0.09, 28), rimColor, {
    outline: 0.022,
  });
  rim.rotation.x = Math.PI / 2;
  g.add(rim);

  const dialTex = createCanvasTexture(512, 512, (ctx, w, h) => {
    const cx = w / 2,
      cy = h / 2,
      r = w * 0.46;
    ctx.fillStyle = '#fcfaf5';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#11131a';
    ctx.lineWidth = 10;
    ctx.stroke();

    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.lineWidth = i % 3 === 0 ? 12 : 6;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (r - 45), cy + Math.sin(a) * (r - 45));
      ctx.lineTo(cx + Math.cos(a) * (r - 14), cy + Math.sin(a) * (r - 14));
      ctx.stroke();
    }
  });
  const dial = new THREE.Mesh(
    new THREE.CircleGeometry(radius * 0.9, 28),
    toonMat(0xffffff, { map: dialTex, steps: 2 })
  );
  dial.position.z = 0.048;
  g.add(dial);

  const hourPivot = new THREE.Group();
  hourPivot.position.z = 0.056;
  const hourHand = new THREE.Mesh(
    new THREE.BoxGeometry(0.038, radius * 0.5, 0.01),
    new THREE.MeshBasicMaterial({ color: 0x11131a })
  );
  hourHand.position.y = radius * 0.22;
  hourPivot.add(hourHand);

  const minPivot = new THREE.Group();
  minPivot.position.z = 0.062;
  const minHand = new THREE.Mesh(
    new THREE.BoxGeometry(0.026, radius * 0.72, 0.01),
    new THREE.MeshBasicMaterial({ color: 0x11131a })
  );
  minHand.position.y = radius * 0.32;
  minPivot.add(minHand);

  const secPivot = new THREE.Group();
  secPivot.position.z = 0.068;
  const secHand = new THREE.Mesh(
    new THREE.BoxGeometry(0.014, radius * 0.78, 0.01),
    new THREE.MeshBasicMaterial({ color: 0xd92626 })
  );
  secHand.position.y = radius * 0.35;
  secPivot.add(secHand);

  g.add(hourPivot, minPivot, secPivot);

  g.userData.setTime = (hours, minutes, seconds = 0) => {
    hourPivot.rotation.z = -((hours % 12) + minutes / 60) * (Math.PI / 6);
    minPivot.rotation.z = -(minutes + seconds / 60) * (Math.PI / 30);
    secPivot.rotation.z = -Math.floor(seconds) * (Math.PI / 30);
  };
  g.userData.setTime(9, 10, 0);
  return g;
}

/**
 * Video 2 ikonik şalter panosu ("UMUT", "KLİMA", "WI-FI", "ARKADAŞLAR" vb.).
 */
export function createBreakerPanel(items = ['UMUT', 'KLİMA', 'ÖĞLE', 'WI-FI', 'İŞ', 'ARKADAŞ']) {
  const g = new THREE.Group();

  const box = toonMesh(new THREE.BoxGeometry(0.86, 1.05, 0.16), 0x262e3d, {
    outline: 0.02,
    edges: true,
  });
  g.add(box);

  const switches = [];
  items.slice(0, 6).forEach((label, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const sx = col === 0 ? -0.2 : 0.2;
    const sy = 0.28 - row * 0.28;

    const tagTex = createCanvasTexture(220, 72, (ctx, w, h) => {
      ctx.fillStyle = '#f5d24a';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#11131a';
      ctx.lineWidth = 6;
      ctx.strokeRect(3, 3, w - 6, h - 6);
      ctx.fillStyle = '#11131a';
      ctx.font = '900 36px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, w / 2, h / 2 + 2);
    });
    const tag = new THREE.Mesh(
      new THREE.PlaneGeometry(0.32, 0.1),
      new THREE.MeshBasicMaterial({ map: tagTex })
    );
    tag.position.set(sx, sy + 0.09, 0.084);
    g.add(tag);

    const lever = toonMesh(new THREE.BoxGeometry(0.14, 0.07, 0.09), 0x12151c, { outline: 0.01 });
    lever.position.set(sx - 0.03, sy - 0.02, 0.1);
    g.add(lever);

    const ledMat = new THREE.MeshBasicMaterial({ color: 0x22e55a });
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), ledMat);
    led.position.set(sx + 0.12, sy - 0.02, 0.088);
    g.add(led);

    switches.push({ label, lever, ledMat });
  });

  const doorPivot = new THREE.Group();
  doorPivot.position.set(0.43, 0, 0.08);
  const door = toonMesh(new THREE.BoxGeometry(0.86, 1.05, 0.04), 0x45536b, {
    outline: 0.018,
    edges: true,
  });
  door.position.x = -0.43;
  doorPivot.add(door);
  g.add(doorPivot);

  g.userData.setDoorAngle = (rad) => {
    doorPivot.rotation.y = rad;
  };
  g.userData.setSwitch = (index, isOn) => {
    const sw = switches[index];
    if (!sw) return;
    sw.lever.rotation.x = isOn ? -0.45 : 0.45;
    sw.ledMat.color.setHex(isOn ? 0x22e55a : 0xef2b2b);
  };
  items.forEach((_, i) => g.userData.setSwitch(i, true));
  return g;
}

/**
 * Patronun salladığı kırmızı etiketli anahtarlık.
 */
export function createKeychain({ text = 'DEPO', tagColor = '#e3342f' } = {}) {
  const g = new THREE.Group();
  const ring = toonMesh(new THREE.TorusGeometry(0.065, 0.016, 8, 16), 0xd8dee9, { outline: 0.008 });
  g.add(ring);

  const key = toonMesh(new THREE.BoxGeometry(0.055, 0.22, 0.02), 0xf5c542, { outline: 0.01 });
  key.position.set(-0.04, -0.15, 0);
  key.rotation.z = 0.22;
  g.add(key);

  const tex = createCanvasTexture(128, 320, (ctx, w, h) => {
    ctx.fillStyle = tagColor;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#11131a';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, w - 10, h - 10);
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 58px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 0, 4);
    ctx.restore();
  });
  const tag = toonMesh(new THREE.BoxGeometry(0.13, 0.34, 0.025), 0xffffff, {
    map: tex,
    outline: 0.012,
  });
  tag.position.set(0.05, -0.22, 0.01);
  g.add(tag);
  return g;
}

/**
 * Pencereden süzülen yumuşak kenarlı sıcak altın güneş ışığı huzmesi.
 */
export function createSunbeam({
  width = 2.6,
  height = 2.4,
  color = 0xffdd66,
  opacity = 0.28,
} = {}) {
  const tex = createCanvasTexture(256, 256, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, 'rgba(255,255,255,0.95)');
    grad.addColorStop(0.65, 'rgba(255,255,255,0.45)');
    grad.addColorStop(1, 'rgba(255,255,255,0.0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(w * 0.22, 0);
    ctx.lineTo(w * 0.78, 0);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();
  });
  const mat = new THREE.MeshBasicMaterial({
    color,
    map: tex,
    transparent: true,
    opacity,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(width, height), mat);
}

/**
 * Bantlanmış yazılı kapı (ör. DEPO üstüne bantlanmış KARİYER ODASI esprisi).
 */
export function createDoor({
  doorColor = 0x7b9cc7,
  topSign = 'KARİYER\nODASI',
  underSign = 'DEPO',
} = {}) {
  const g = new THREE.Group();
  const frame = toonMesh(new THREE.BoxGeometry(1.42, 2.75, 0.14), 0xf0f4fa, {
    outline: 0.018,
    edges: true,
  });
  frame.position.y = 1.375;
  g.add(frame);

  const pivot = new THREE.Group();
  pivot.position.set(-0.62, 0, 0.04);
  const panel = toonMesh(new THREE.BoxGeometry(1.24, 2.62, 0.08), doorColor, {
    outline: 0.02,
    edges: true,
  });
  panel.position.set(0.62, 1.31, 0);
  pivot.add(panel);

  const underTex = createCanvasTexture(384, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#1b263b';
    ctx.font = '900 84px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(underSign, w / 2, h / 2);
  });
  const underMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 0.32),
    new THREE.MeshBasicMaterial({ map: underTex, transparent: true })
  );
  underMesh.position.set(0.62, 1.28, 0.046);
  pivot.add(underMesh);

  const paperTex = createCanvasTexture(384, 240, (ctx, w, h) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(14, 14, w - 28, h - 28);
    ctx.strokeStyle = '#11131a';
    ctx.lineWidth = 8;
    ctx.strokeRect(14, 14, w - 28, h - 28);
    ctx.fillStyle = 'rgba(244, 211, 94, 0.85)';
    ctx.fillRect(0, 0, 72, 34);
    ctx.fillRect(w - 72, 0, 72, 34);
    ctx.fillStyle = '#1d4ed8';
    ctx.font = '900 58px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const lines = topSign.split('\n');
    lines.forEach((l, i) => ctx.fillText(l, w / 2, h * 0.38 + i * 68));
  });
  const paper = new THREE.Mesh(
    new THREE.PlaneGeometry(0.84, 0.52),
    new THREE.MeshBasicMaterial({ map: paperTex, transparent: true })
  );
  paper.position.set(0.62, 1.24, 0.052);
  paper.rotation.z = -0.05;
  pivot.add(paper);

  const handle = toonMesh(new THREE.BoxGeometry(0.16, 0.045, 0.08), 0xe6b83c, { outline: 0.01 });
  handle.position.set(1.06, 1.12, 0.08);
  pivot.add(handle);

  g.add(pivot);
  g.userData.setOpenAngle = (rad) => {
    pivot.rotation.y = rad;
  };
  return g;
}

// engine/roblox-props.js — Zengin 3B Roblox Kasabasi, Belediye/Mahkeme, Ic Mekan, Kalabalik & Prop Fabrikalari
import * as THREE from '../three.module.js';
import { createCanvasTexture, createRng } from './toon.js';
import { createRoundedBoxGeometry, robloxMat, robloxMesh, RobloxRig } from './roblox.js';

/**
 * Referans-2 ikonik krem-bej tas doseme kaldirim zemini!
 */
export function createCobblestoneGround(w = 36, d = 36, opts = {}) {
  const { repeat = [9, 9], baseColor = '#efe8d5', groutColor = '#9b9687' } = opts;
  const tex = createCanvasTexture(
    512,
    512,
    (ctx, cw, ch) => {
      ctx.fillStyle = groutColor;
      ctx.fillRect(0, 0, cw, ch);
      const rng = createRng(771);
      const rows = 8;
      const cols = 4;
      const rh = ch / rows;
      const colW = cw / cols;
      for (let r = 0; r < rows; r++) {
        const offset = (r % 2) * (colW * 0.5);
        for (let c = -1; c <= cols; c++) {
          const x = c * colW + offset;
          const y = r * rh;
          const tint = (rng() - 0.5) * 16;
          const base = new THREE.Color(baseColor);
          base.offsetHSL(0, 0, tint / 255);
          ctx.fillStyle = `#${base.getHexString()}`;
          ctx.beginPath();
          ctx.roundRect(x + 4, y + 4, colW - 8, rh - 8, 6);
          ctx.fill();
        }
      }
    },
    { repeat }
  );

  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    robloxMat('#ffffff', { map: tex, roughness: 0.72 })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Canli Roblox yesil cimen zemini (referans-1 ve referans-2 bahceleri).
 */
export function createGrassGround(w = 60, d = 60, opts = {}) {
  const { color = '#56d636' } = opts;
  const tex = createCanvasTexture(
    256,
    256,
    (ctx, cw, ch) => {
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, cw, ch);
      const rng = createRng(991);
      for (let i = 0; i < 180; i++) {
        ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(20,90,15,0.09)';
        ctx.fillRect(rng() * cw, rng() * ch, 12 + rng() * 18, 12 + rng() * 18);
      }
    },
    { repeat: [12, 12] }
  );
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    robloxMat('#ffffff', { map: tex, roughness: 0.82 })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Referans-2 ikonik 2 katli pastel Roblox dukkan binasi:
 * Beyaz cati disleri (dentils), beyaz cerceveli pencereler, cicek kutulari, cizgili tente & vitrin!
 */
export function createRobloxShopBuilding(opts = {}) {
  const {
    width = 5.4,
    height = 6.2,
    depth = 3.8,
    wallColor = '#9ee9ff',
    awningColor = '#ffb703',
    awningStripe = '#ffffff',
    signText = '',
    signBg = '#e63946',
  } = opts;

  const g = new THREE.Group();

  // Ana pastel duvar bloku
  const wall = robloxMesh(createRoundedBoxGeometry(width, height, depth, 0.08, 3), wallColor, {
    roughness: 0.55,
  });
  wall.position.y = height * 0.5;
  g.add(wall);

  // Beyaz cati kornisi + dekoratif disler (dentils — ref2_01 & ref2_02 birebir!)
  const cornice = robloxMesh(createRoundedBoxGeometry(width + 0.24, 0.26, depth + 0.24, 0.04, 3), '#ffffff', {
    roughness: 0.4,
  });
  cornice.position.y = height + 0.1;
  g.add(cornice);

  const dentilCount = Math.floor(width / 0.65);
  for (let i = 0; i < dentilCount; i++) {
    const dx = -width * 0.44 + (i / Math.max(1, dentilCount - 1)) * width * 0.88;
    const dBox = robloxMesh(new THREE.BoxGeometry(0.18, 0.22, 0.16), '#ffffff', { roughness: 0.4 });
    dBox.position.set(dx, height - 0.12, depth * 0.5 + 0.08);
    g.add(dBox);
  }

  // Alt kat genis cam vitrin + koyu cerceve
  const storeFrame = robloxMesh(new THREE.BoxGeometry(width * 0.82, 2.35, 0.12), '#242c3c', { roughness: 0.45 });
  storeFrame.position.set(0, 1.32, depth * 0.5 + 0.02);
  g.add(storeFrame);

  const storeGlass = robloxMesh(new THREE.BoxGeometry(width * 0.76, 2.15, 0.08), '#bfeaff', {
    roughness: 0.15,
    metalness: 0.18,
  });
  storeGlass.position.set(0, 1.32, depth * 0.5 + 0.06);
  g.add(storeGlass);

  // Cizgili dukkan tentesi + yuvarlak etek uclari (ref2_01 & ref2_02!)
  const stripeCount = 10;
  const sw = (width * 0.94) / stripeCount;
  const awningGroup = new THREE.Group();
  awningGroup.position.set(0, 2.82, depth * 0.5 + 0.42);
  for (let i = 0; i < stripeCount; i++) {
    const col = i % 2 === 0 ? awningColor : awningStripe;
    const sx = -width * 0.47 + (i + 0.5) * sw;
    const slat = robloxMesh(new THREE.BoxGeometry(sw + 0.005, 0.10, 1.05), col, { roughness: 0.42 });
    slat.rotation.x = 0.42;
    slat.position.set(sx, 0, 0);
    awningGroup.add(slat);

    const scallop = robloxMesh(new THREE.CylinderGeometry(sw * 0.48, sw * 0.48, 0.08, 12), col, {
      roughness: 0.42,
    });
    scallop.rotation.x = Math.PI / 2;
    scallop.position.set(sx, -0.22, 0.47);
    awningGroup.add(scallop);
  }
  g.add(awningGroup);

  // Ust kat 2 adet beyaz cerceveli cok-bolmeli pencere + cicek kutusu
  for (const wx of [-width * 0.25, width * 0.25]) {
    const winG = new THREE.Group();
    winG.position.set(wx, 4.45, depth * 0.5 + 0.04);

    const frame = robloxMesh(new THREE.BoxGeometry(1.42, 1.56, 0.12), '#ffffff', { roughness: 0.4 });
    winG.add(frame);
    const glass = robloxMesh(new THREE.BoxGeometry(1.18, 1.32, 0.08), '#7dd3fc', { roughness: 0.16, metalness: 0.15 });
    glass.position.z = 0.04;
    winG.add(glass);

    // Pencere artisi
    const vBar = robloxMesh(new THREE.BoxGeometry(0.08, 1.36, 0.12), '#ffffff');
    vBar.position.z = 0.05;
    const hBar = robloxMesh(new THREE.BoxGeometry(1.22, 0.08, 0.12), '#ffffff');
    hBar.position.z = 0.05;
    winG.add(vBar, hBar);

    // Kahverengi cicek kutusu + renkli cicekler
    const box = robloxMesh(createRoundedBoxGeometry(1.46, 0.22, 0.28, 0.03, 3), '#8c542d');
    box.position.set(0, -0.84, 0.14);
    winG.add(box);

    const flowerColors = ['#ff4d6d', '#ffbe0b', '#ff7b00', '#c77dff'];
    for (let f = 0; f < 4; f++) {
      const fl = robloxMesh(new THREE.SphereGeometry(0.10, 10, 8), flowerColors[f % flowerColors.length]);
      fl.position.set(-0.42 + f * 0.28, -0.68, 0.16);
      winG.add(fl);
    }
    g.add(winG);
  }

  // Opsiyonel dukkan tabelasi
  if (signText) {
    const signTex = createCanvasTexture(512, 160, (ctx, cw, ch) => {
      ctx.fillStyle = signBg;
      ctx.beginPath();
      ctx.roundRect(8, 8, cw - 16, ch - 16, 22);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 10;
      ctx.stroke();
      ctx.font = "900 58px 'RCBlack', 'Noto Sans Black', sans-serif";
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(signText, cw * 0.5, ch * 0.52);
    });
    const sign = new THREE.Mesh(
      createRoundedBoxGeometry(2.6, 0.76, 0.12, 0.04, 3),
      robloxMat('#ffffff', { map: signTex, roughness: 0.35 })
    );
    sign.position.set(0, 3.25, depth * 0.5 + 0.14);
    g.add(sign);
  }

  return g;
}

/**
 * Referans-2 ikonik neo-klasik "CITY HALL" / "MAHKEME" / "PEPSİ MERKEZİ" anit binasi!
 * Uzun beyaz sutunlar, ucgen alinlik, buyuk tabela, genis merdiven + KIRMIZI HALI!
 */
export function createCivicBuilding(opts = {}) {
  const {
    title = 'MAHKEME',
    wallColor = '#fce28b',
    accentColor = '#1d6ef3',
    carpetColor = '#e62238',
  } = opts;

  const g = new THREE.Group();

  // Ana genis bina govdesi
  const body = robloxMesh(createRoundedBoxGeometry(14.5, 8.2, 6.0, 0.1, 3), wallColor, { roughness: 0.52 });
  body.position.set(0, 4.7, -3.2);
  g.add(body);

  // Tas taban platformu + 4 basamakli merdiven
  for (let s = 0; s < 4; s++) {
    const step = robloxMesh(
      createRoundedBoxGeometry(11.6 + s * 0.6, 0.24, 2.8 + s * 0.55, 0.03, 3),
      '#f1ece2',
      { roughness: 0.55 }
    );
    step.position.set(0, 0.84 - s * 0.24, 0.55 + s * 0.28);
    g.add(step);
  }

  // Kirmizi hali (merdivenden meydana uzanan!)
  const carpetFlat = robloxMesh(new THREE.BoxGeometry(2.8, 0.04, 8.5), carpetColor, { roughness: 0.65 });
  carpetFlat.position.set(0, 0.025, 6.2);
  g.add(carpetFlat);

  const carpetStairs = robloxMesh(new THREE.BoxGeometry(2.8, 0.06, 2.7), carpetColor, { roughness: 0.65 });
  carpetStairs.position.set(0, 0.50, 1.25);
  carpetStairs.rotation.x = 0.36;
  g.add(carpetStairs);

  // 4 adet devasa beyaz sutun (ref2_04!)
  for (const px of [-3.8, -1.5, 1.5, 3.8]) {
    const col = robloxMesh(new THREE.CylinderGeometry(0.36, 0.42, 6.6, 16), '#ffffff', { roughness: 0.35 });
    col.position.set(px, 4.2, 0.45);
    g.add(col);
    const cap = robloxMesh(createRoundedBoxGeometry(1.0, 0.28, 1.0, 0.04, 3), '#ffffff');
    cap.position.set(px, 7.55, 0.45);
    g.add(cap);
    const base = robloxMesh(createRoundedBoxGeometry(1.0, 0.32, 1.0, 0.04, 3), '#f1ece2');
    base.position.set(px, 1.05, 0.45);
    g.add(base);
  }

  // Ucgen neo-klasik alinlik + baslik tabelasi
  const frieze = robloxMesh(createRoundedBoxGeometry(10.6, 1.15, 2.0, 0.06, 3), '#fffdf7', { roughness: 0.42 });
  frieze.position.set(0, 8.2, 0.0);
  g.add(frieze);

  const roofPeak = robloxMesh(new THREE.ConeGeometry(7.2, 2.1, 4), '#ffe270', { roughness: 0.48 });
  roofPeak.rotation.y = Math.PI / 4;
  roofPeak.scale.set(1.08, 1.0, 0.42);
  roofPeak.position.set(0, 9.8, -0.2);
  g.add(roofPeak);

  // Baslik plaketi ("PEPSİ MERKEZİ" / "MAHKEME" / "CITY HALL")
  const signTex = createCanvasTexture(768, 160, (ctx, cw, ch) => {
    ctx.fillStyle = '#fffdf7';
    ctx.fillRect(0, 0, cw, ch);
    ctx.strokeStyle = '#c8bfb0';
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, cw - 16, ch - 16);
    ctx.font = "900 72px 'RCBlack', 'Noto Sans Black', Georgia, serif";
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#1e293b';
    ctx.fillText(title, cw * 0.5, ch * 0.52);
  });
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 0.96, 0.14),
    robloxMat('#ffffff', { map: signTex, roughness: 0.35 })
  );
  sign.position.set(0, 8.22, 1.04);
  g.add(sign);

  // Dikey mavi & kirmizi bayrak flamalar (ref2_04!)
  for (const [fx, fc] of [
    [-2.65, accentColor],
    [2.65, accentColor],
    [-5.4, '#e62238'],
    [5.4, '#e62238'],
  ]) {
    const banner = robloxMesh(new THREE.BoxGeometry(0.82, 2.2, 0.08), fc, { roughness: 0.48 });
    banner.position.set(fx, 5.4, 0.15);
    g.add(banner);
  }

  // Buyuk giris kapisi
  const door = robloxMesh(createRoundedBoxGeometry(2.3, 3.0, 0.18, 0.04, 3), '#6e4226', { roughness: 0.5 });
  door.position.set(0, 2.45, -0.18);
  g.add(door);

  // Coklu bina pencereleri
  for (const wx of [-5.8, -4.4, -2.5, 2.5, 4.4, 5.8]) {
    for (const wy of [2.9, 5.6]) {
      const f = robloxMesh(new THREE.BoxGeometry(1.12, 1.65, 0.12), '#ffffff');
      f.position.set(wx, wy, -0.16);
      g.add(f);
      const gl = robloxMesh(new THREE.BoxGeometry(0.92, 1.45, 0.08), '#7dd3fc', { roughness: 0.15, metalness: 0.18 });
      gl.position.set(wx, wy, -0.11);
      g.add(gl);
    }
  }

  return g;
}

/**
 * Kabarik cok-loblu parlak Roblox agaci (yesil veya pembe kiraz cicegi!).
 */
export function createRobloxTree(opts = {}) {
  const { leafColor = '#38cf3e', trunkColor = '#7d4d27', scale = 1.0, seed = 11 } = opts;
  const rng = createRng(seed);
  const g = new THREE.Group();
  g.scale.setScalar(scale);

  const trunk = robloxMesh(new THREE.CylinderGeometry(0.24, 0.34, 1.9, 10), trunkColor, { roughness: 0.65 });
  trunk.position.y = 0.95;
  g.add(trunk);

  const offsets = [
    [0, 2.55, 0, 1.05],
    [-0.65, 2.15, 0.3, 0.74],
    [0.68, 2.18, -0.25, 0.78],
    [0.12, 2.22, 0.65, 0.72],
    [-0.25, 2.28, -0.62, 0.74],
    [0.05, 3.12, 0.05, 0.68],
  ];

  for (const [x, y, z, r] of offsets) {
    const col = new THREE.Color(leafColor);
    col.offsetHSL(0, 0, (rng() - 0.5) * 0.08);
    const puff = robloxMesh(new THREE.SphereGeometry(r, 16, 14), `#${col.getHexString()}`, { roughness: 0.45 });
    puff.position.set(x, y, z);
    g.add(puff);
  }
  return g;
}

/**
 * Sokak ustune gerili renkli ucgen festival bayraklari (ref2_01 & ref2_02!).
 */
export function createBuntingFlags(p1, p2, opts = {}) {
  const { sag = 0.65, count = 14 } = opts;
  const g = new THREE.Group();
  const a = new THREE.Vector3(...p1);
  const b = new THREE.Vector3(...p2);

  const pts = [];
  for (let i = 0; i <= 20; i++) {
    const u = i / 20;
    const p = new THREE.Vector3().lerpVectors(a, b, u);
    p.y -= Math.sin(u * Math.PI) * sag;
    pts.push(p);
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const rope = robloxMesh(new THREE.TubeGeometry(curve, 24, 0.018, 6, false), '#1e2430', { castShadow: false });
  g.add(rope);

  const colors = ['#ff3b4e', '#ffbe0b', '#2ec4b6', '#2a7fff', '#a855f7', '#40d650'];
  const flagGeo = new THREE.ConeGeometry(0.18, 0.38, 3);
  flagGeo.rotateX(Math.PI);

  for (let i = 1; i < count; i++) {
    const u = i / count;
    const pos = curve.getPoint(u);
    const flag = robloxMesh(flagGeo, colors[i % colors.length], { roughness: 0.45, castShadow: false });
    flag.position.set(pos.x, pos.y - 0.19, pos.z);
    g.add(flag);
  }
  return g;
}

/**
 * Gokyuzunde suzulen renkli sicak hava balonu (ref2_grid1 arka plan!).
 */
export function createHotAirBalloon(opts = {}) {
  const { colorA = '#ff3b4e', colorB = '#ffbe0b', scale = 1.0 } = opts;
  const g = new THREE.Group();
  g.scale.setScalar(scale);

  const tex = createCanvasTexture(256, 128, (ctx, w, h) => {
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i % 2 === 0 ? colorA : colorB;
      ctx.fillRect((i * w) / 8, 0, w / 8 + 1, h);
    }
  });
  const env = new THREE.Mesh(
    new THREE.SphereGeometry(1.0, 20, 16),
    robloxMat('#ffffff', { map: tex, roughness: 0.45 })
  );
  env.scale.set(1, 1.22, 1);
  env.position.y = 1.3;
  g.add(env);

  const basket = robloxMesh(createRoundedBoxGeometry(0.45, 0.36, 0.45, 0.04, 3), '#8c5a2b');
  basket.position.y = -0.3;
  g.add(basket);

  return g;
}

/**
 * Sokak lambasi (gunduz sus, gece/firtinada parlak isik!).
 */
export function createStreetLamp(opts = {}) {
  const { glowing = false } = opts;
  const g = new THREE.Group();
  const pole = robloxMesh(new THREE.CylinderGeometry(0.06, 0.09, 3.6, 10), '#1f2937', { roughness: 0.35, metalness: 0.3 });
  pole.position.y = 1.8;
  g.add(pole);

  const lantern = robloxMesh(
    createRoundedBoxGeometry(0.36, 0.46, 0.36, 0.05, 3),
    glowing ? '#fff4b8' : '#e2f1ff',
    {
      emissive: glowing ? '#ffca52' : '#000000',
      emissiveIntensity: glowing ? 1.6 : 0,
      roughness: 0.25,
    }
  );
  lantern.position.y = 3.72;
  g.add(lantern);

  const cap = robloxMesh(new THREE.ConeGeometry(0.32, 0.24, 4), '#1f2937');
  cap.rotation.y = Math.PI / 4;
  cap.position.y = 4.06;
  g.add(cap);

  if (glowing) {
    const pt = new THREE.PointLight(0xffcf6b, 4.5, 11, 1.5);
    pt.position.y = 3.6;
    g.add(pt);
  }
  return g;
}

/**
 * Parlak Roblox ic mekan odasi (bal rengi ahsap parke, kare tavan karosu, pastel duvarlar, gunesli pencere, duvar saati!).
 */
export function createRobloxRoom(opts = {}) {
  const {
    width = 10,
    height = 5.0,
    depth = 9,
    wallColor = '#fff3b8',
    floorColor = '#f0a944',
    hasWindow = true,
    hasClock = true,
  } = opts;

  const g = new THREE.Group();

  // Bal rengi parke zemin (ref2_03!)
  const floorTex = createCanvasTexture(
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = floorColor;
      ctx.fillRect(0, 0, w, h);
      const rows = 10;
      const rh = h / rows;
      const rng = createRng(555);
      for (let r = 0; r < rows; r++) {
        const y = r * rh;
        const c = new THREE.Color(floorColor);
        c.offsetHSL(0, 0, (rng() - 0.5) * 0.06);
        ctx.fillStyle = `#${c.getHexString()}`;
        ctx.fillRect(0, y, w, rh);
        ctx.strokeStyle = 'rgba(120, 62, 16, 0.42)';
        ctx.lineWidth = 3;
        ctx.strokeRect(0, y, w, rh);
        const splitX = ((r * 173 + 90) % (w - 80)) + 40;
        ctx.beginPath();
        ctx.moveTo(splitX, y);
        ctx.lineTo(splitX, y + rh);
        ctx.stroke();
      }
    },
    { repeat: [3, 3] }
  );

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(width, depth),
    robloxMat('#ffffff', { map: floorTex, roughness: 0.46 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  g.add(floor);

  // Kare beyaz asma tavan (ref2_grid1 sinif!)
  const ceilTex = createCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#f8f8f5';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#d4d0c5';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, w - 4, h - 4);
    },
    { repeat: [6, 6] }
  );
  const ceil = new THREE.Mesh(
    new THREE.PlaneGeometry(width, depth),
    robloxMat('#ffffff', { map: ceilTex, roughness: 0.7 })
  );
  ceil.rotation.x = Math.PI / 2;
  ceil.position.y = height;
  g.add(ceil);

  // Arka ve yan duvarlar
  const wallMat = robloxMat(wallColor, { roughness: 0.6 });
  const backW = new THREE.Mesh(new THREE.PlaneGeometry(width, height), wallMat);
  backW.position.set(0, height * 0.5, -depth * 0.5);
  backW.receiveShadow = true;
  g.add(backW);

  const leftW = new THREE.Mesh(new THREE.PlaneGeometry(depth, height), wallMat);
  leftW.rotation.y = Math.PI / 2;
  leftW.position.set(-width * 0.5, height * 0.5, 0);
  leftW.receiveShadow = true;
  g.add(leftW);

  const rightW = new THREE.Mesh(new THREE.PlaneGeometry(depth, height), wallMat);
  rightW.rotation.y = -Math.PI / 2;
  rightW.position.set(width * 0.5, height * 0.5, 0);
  rightW.receiveShadow = true;
  g.add(rightW);

  const frontW = new THREE.Mesh(new THREE.PlaneGeometry(width, height), wallMat);
  frontW.rotation.y = Math.PI;
  frontW.position.set(0, height * 0.5, depth * 0.5);
  frontW.receiveShadow = true;
  g.add(frontW);
  g.userData.rcRoomBounds = { halfW: width * 0.5, halfD: depth * 0.5, height };

  // Supurgelik
  const trim = robloxMesh(new THREE.BoxGeometry(width, 0.22, 0.08), '#ffffff');
  trim.position.set(0, 0.11, -depth * 0.5 + 0.04);
  g.add(trim);

  // Gunesli buyuk pencere (ref1_02 gibi disarida parlak mavi gokyuzu!)
  if (hasWindow) {
    const winG = new THREE.Group();
    winG.position.set(-2.3, 2.75, -depth * 0.5 + 0.06);
    const frame = robloxMesh(createRoundedBoxGeometry(2.6, 2.2, 0.14, 0.04, 3), '#ffffff');
    winG.add(frame);
    const skyTex = createCanvasTexture(256, 256, (ctx, w, h) => {
      const gr = ctx.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, '#2aa8ff');
      gr.addColorStop(0.75, '#8ee0ff');
      gr.addColorStop(0.76, '#5cd63a');
      gr.addColorStop(1, '#5cd63a');
      ctx.fillStyle = gr;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.fillRect(34, 48, 84, 18);
      ctx.fillRect(142, 86, 76, 16);
    });
    const pane = new THREE.Mesh(
      new THREE.PlaneGeometry(2.26, 1.88),
      new THREE.MeshBasicMaterial({ map: skyTex })
    );
    pane.position.z = 0.08;
    winG.add(pane);
    g.add(winG);
  }

  // Kirmizi cerceveli yuvarlak duvar saati (ref2_grid1!)
  if (hasClock) {
    const clockG = new THREE.Group();
    clockG.position.set(2.4, 3.6, -depth * 0.5 + 0.08);
    const rim = robloxMesh(new THREE.CylinderGeometry(0.46, 0.46, 0.10, 24), '#d62828');
    rim.rotation.x = Math.PI / 2;
    clockG.add(rim);
    const face = robloxMesh(new THREE.CylinderGeometry(0.38, 0.38, 0.12, 24), '#ffffff');
    face.rotation.x = Math.PI / 2;
    clockG.add(face);
    const hHand = robloxMesh(new THREE.BoxGeometry(0.05, 0.22, 0.04), '#1a1d26');
    hHand.position.set(0.04, 0.06, 0.07);
    hHand.rotation.z = -0.5;
    const mHand = robloxMesh(new THREE.BoxGeometry(0.04, 0.28, 0.04), '#1a1d26');
    mHand.position.set(-0.08, 0.02, 0.08);
    mHand.rotation.z = 1.25;
    clockG.add(hHand, mHand);
    g.add(clockG);
  }

  return g;
}

/**
 * Roblox masa (opsiyonel kareli masa ortusu veya ofis/okul masasi!).
 */
export function createRobloxDesk(opts = {}) {
  const { width = 2.6, height = 0.80, depth = 1.35, topColor = '#d48b45', checkered = false } = opts;
  const g = new THREE.Group();

  let topMat;
  if (checkered) {
    const tex = createCanvasTexture(256, 256, (ctx, w, h) => {
      const cells = 6;
      const cw = w / cells;
      for (let r = 0; r < cells; r++) {
        for (let c = 0; c < cells; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? '#ffffff' : '#ff6b6b';
          ctx.fillRect(c * cw, r * cw, cw, cw);
        }
      }
    });
    topMat = robloxMat('#ffffff', { map: tex, roughness: 0.5 });
  } else {
    topMat = robloxMat(topColor, { roughness: 0.45 });
  }

  const top = new THREE.Mesh(createRoundedBoxGeometry(width, 0.14, depth, 0.04, 3), topMat);
  top.position.y = height;
  top.castShadow = true;
  top.receiveShadow = true;
  g.add(top);

  const legGeo = createRoundedBoxGeometry(0.14, height, 0.14, 0.03, 3);
  for (const lx of [-width * 0.43, width * 0.43]) {
    for (const lz of [-depth * 0.4, depth * 0.4]) {
      const leg = robloxMesh(legGeo, '#8a5528', { roughness: 0.5 });
      leg.position.set(lx, height * 0.5, lz);
      g.add(leg);
    }
  }
  return g;
}

/**
 * Yakin cekim POV belge / kural kagidi / dev cek (ref2_03 "MATH TEST F" sahnesi gibi!).
 */
export function createDocumentProp(opts = {}) {
  const {
    width = 1.15,
    height = 1.48,
    bg = '#ffffff',
    drawFn,
  } = opts;

  const tex = createCanvasTexture(512, 640, (ctx, w, h) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    if (drawFn) drawFn(ctx, w, h);
  });

  const faceMat = robloxMat('#ffffff', { map: tex, roughness: 0.55 });
  const sideMat = robloxMat('#e2e8f0');
  const mesh = new THREE.Mesh(
    createRoundedBoxGeometry(width, 0.025, height, 0.008, 2),
    [sideMat, sideMat, faceMat, faceMat, sideMat, sideMat]
  );
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.userData.rcDoc = true;
  return mesh;
}

/**
 * Destelerce parlak yesil nakit para yigini.
 */
export function createCashStack(count = 6) {
  const g = new THREE.Group();
  const billTex = createCanvasTexture(256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#38c764';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#1b6e35';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.fillStyle = '#ffd60a';
    ctx.fillRect(w * 0.42, 0, w * 0.16, h);
    ctx.font = "900 54px 'RCBlack', sans-serif";
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#14532d';
    ctx.fillText('$', w * 0.5, h * 0.52);
  });
  const topMat = robloxMat('#ffffff', { map: billTex, roughness: 0.45 });
  const sideMat = robloxMat('#c9f2d4', { roughness: 0.55 });
  const mats = [sideMat, sideMat, topMat, sideMat, sideMat, sideMat];

  for (let i = 0; i < count; i++) {
    const b = new THREE.Mesh(createRoundedBoxGeometry(0.46, 0.09, 0.24, 0.015, 2), mats);
    const col = i % 3;
    const row = Math.floor(i / 3);
    b.position.set((col - 1) * 0.38, 0.045 + row * 0.092, (col % 2) * 0.12);
    b.rotation.y = (col - 1) * 0.16;
    b.castShadow = true;
    g.add(b);
  }
  return g;
}

/**
 * Tek satirda canli, rengarenk Roblox kalabaligi uretir (ref2_04 "CITY HALL" meydani gibi!).
 */
export function createRobloxCrowd(count = 16, opts = {}) {
  const {
    seed = 2026,
    spreadX = 9.0,
    spreadZ = 4.5,
    faceZ = -1, // -1: binaya donuk (arkalari kameraya), +1: kameraya donuk
    withBadges = true,
    badgeValues = null,
  } = opts;

  const rng = createRng(seed);
  const group = new THREE.Group();
  const rigs = [];

  const skins = ['#f6cf9f', '#e7b27f', '#c98a55', '#965d34', '#ffdbb4'];
  const shirts = ['#ff4d6d', '#ff9f1c', '#2ec4b6', '#3a86ff', '#8338ec', '#ffbe0b', '#40d650', '#fb5607'];
  const pants = ['#2b3d63', '#1e293b', '#334155', '#3b5998', '#4a3a6b'];
  const hairs = ['spiky_brown', 'curly_blonde', 'dreads_dark', 'pompadour_black', 'pigtails', 'bob', 'cap', 'straw_hat'];
  const hairColors = ['#4a2c17', '#e5b84b', '#1c1917', '#b8421a', '#8c5628', '#d4d8e0'];
  const hatColors = ['#ff4d6d', '#2ec4b6', '#3a86ff', '#ffbe0b'];

  for (let i = 0; i < count; i++) {
    const row = Math.floor(i / 6);
    const colsInRow = Math.min(6, Math.max(1, count - row * 6));
    const col = i % 6;
    const u = colsInRow > 1 ? col / (colsInRow - 1) - 0.5 : 0;
    let x = u * (count <= 6 ? Math.min(spreadX, 5.2) : spreadX) + (rng() - 0.5) * 0.45;
    // Arkalari kameraya donuk izleyici kalabaliginda orta gorus koridorunu acik birak (tabela/sahne kapanmasin!)
    if (faceZ < 0 && count <= 8 && Math.abs(x) < 1.45) {
      const side = col < colsInRow * 0.5 ? -1 : 1;
      x = side * (1.48 + Math.abs(x) * 0.42);
    }
    const z = row * (spreadZ / Math.max(1, Math.ceil(count / 6))) + (rng() - 0.5) * 0.45;

    let badge = null;
    if (withBadges) {
      const val = badgeValues
        ? badgeValues[i % badgeValues.length]
        : `${Math.floor(1 + rng() * 45) * 100}`;
      badge = { type: 'number', text: String(val), color: '#22f55e', scale: 0.72 };
    }

    const baseScale = faceZ < 0 && count <= 8 ? 0.80 + rng() * 0.08 : 0.92 + rng() * 0.14;
    const rig = new RobloxRig({
      skinColor: skins[Math.floor(rng() * skins.length)],
      shirtColor: shirts[Math.floor(rng() * shirts.length)],
      shirtEmblem: rng() > 0.65 ? 'stripe' : rng() > 0.35 ? 'heart' : 'plain',
      pantsColor: pants[Math.floor(rng() * pants.length)],
      shoeColor: rng() > 0.5 ? '#e62e36' : '#1f2937',
      hair: hairs[Math.floor(rng() * hairs.length)],
      hairColor: hairColors[Math.floor(rng() * hairColors.length)],
      hatColor: hatColors[Math.floor(rng() * hatColors.length)],
      expression: rng() > 0.5 ? 'happy' : 'shocked',
      badge,
      scale: baseScale,
    });

    rig.isCrowdExtra = true;
    rig.root.userData.rig = rig;
    rig.root.position.set(x, 0, z);
    rig.root.rotation.y = faceZ < 0 ? Math.PI + (rng() - 0.5) * 0.32 : (rng() - 0.5) * 0.32;
    group.add(rig.root);
    rigs.push({ rig, seed: i * 1.37 });
  }

  group.userData.updateCrowd = (t, mode = 'idle') => {
    for (const item of rigs) {
      if (mode === 'cheer') item.rig.applyCelebrate(t, item.seed);
      else if (mode === 'panic') item.rig.applyPanic(t, item.seed);
      else item.rig.applyIdle(t, item.seed);
    }
  };
  return group;
}

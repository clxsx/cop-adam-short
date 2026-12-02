// engine/tarih-props.js — El Cizimi Tarihi Hikaye Mekanlari, Haritalar, Proplar ve Cizgi Roman Ogeleri
// Referans tarih-ornek-1 & 2 estetigi: zengin 2.5B katmanlar, sicak cel-shading, sifir bos duvar!
import {
  INK,
  PALETTE,
  celShape,
  roundRectPath,
  drawSoftGroundShadow,
  drawVolumetricBeam,
  makeRng,
  lerp,
  clamp01,
} from './tarih.js';

// ============================================================================
// GOKYUZU, BULUTLAR VE DOGA ARKA PLANLARI
// ============================================================================

export function drawSkyBackdrop(ctx, w, h, { mode = 'day', t = 0 } = {}) {
  ctx.save();
  const g = ctx.createLinearGradient(0, 0, 0, h * 0.72);
  if (mode === 'sunset') {
    g.addColorStop(0, '#c84b26');
    g.addColorStop(0.42, '#ea862d');
    g.addColorStop(0.78, '#f6c252');
    g.addColorStop(1, '#fbe098');
  } else if (mode === 'night') {
    g.addColorStop(0, '#0a1226');
    g.addColorStop(0.55, '#152445');
    g.addColorStop(1, '#223863');
  } else if (mode === 'dusk') {
    g.addColorStop(0, '#2e3847');
    g.addColorStop(0.55, '#5b6673');
    g.addColorStop(1, '#8c8a82');
  } else if (mode === 'foundry') {
    g.addColorStop(0, '#1c120f');
    g.addColorStop(0.55, '#3b1d12');
    g.addColorStop(1, '#6e2f14');
  } else {
    // Referans tarih-ornek-1 & 2 acik gunduz gokyuzu
    g.addColorStop(0, '#5d9cd6');
    g.addColorStop(0.55, '#99c5ec');
    g.addColorStop(1, '#d7ebf9');
  }
  ctx.fillStyle = g;
  ctx.fillRect(-140, -140, w + 280, h + 280);

  if (mode === 'night') {
    // Yildizlar & parlak hilal ay (tarih-ornek-1 gece plani!)
    const rng = makeRng(912);
    for (let i = 0; i < 45; i++) {
      const sx = rng() * w;
      const sy = rng() * h * 0.45;
      const r = 1.5 + rng() * 3.0;
      const tw = 0.55 + 0.45 * Math.sin(t * 2.5 + i);
      ctx.fillStyle = `rgba(255, 250, 232, ${tw})`;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Parlak hilal
    ctx.save();
    ctx.translate(w * 0.52, h * 0.16);
    const mg = ctx.createRadialGradient(0, 0, 25, 0, 0, 170);
    mg.addColorStop(0, 'rgba(220, 238, 255, 0.35)');
    mg.addColorStop(1, 'rgba(220, 238, 255, 0)');
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.arc(0, 0, 170, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8f9fc';
    ctx.beginPath();
    ctx.arc(0, 0, 82, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f1b36';
    ctx.beginPath();
    ctx.arc(30, -14, 72, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (mode === 'day' || mode === 'sunset') {
    // Yumusak boyali bulutlar (referans tarz: koyu kontursuz, alt kismi hafif golgeli!)
    const cloudCol = mode === 'sunset' ? 'rgba(255, 224, 165, 0.85)' : 'rgba(252, 253, 255, 0.92)';
    const cloudShade = mode === 'sunset' ? 'rgba(218, 126, 72, 0.5)' : 'rgba(165, 200, 232, 0.55)';
    const clouds = [
      { x: 180 + t * 8, y: 210, s: 1.15 },
      { x: 760 + t * 6, y: 155, s: 1.35 },
      { x: 460 + t * 5, y: 340, s: 0.9 },
      { x: 960 + t * 7, y: 310, s: 1.0 },
    ];
    for (const cl of clouds) {
      const cx = ((cl.x + 200) % (w + 420)) - 200;
      ctx.save();
      ctx.translate(cx, cl.y);
      ctx.scale(cl.s, cl.s);
      // Alt yumusak golge
      ctx.fillStyle = cloudShade;
      ctx.beginPath();
      ctx.ellipse(6, 18, 130, 32, 0, 0, Math.PI * 2);
      ctx.fill();
      // Ana beyaz kabarık bulut
      ctx.fillStyle = cloudCol;
      ctx.beginPath();
      ctx.arc(-68, 4, 38, 0, Math.PI * 2);
      ctx.arc(-18, -14, 52, 0, Math.PI * 2);
      ctx.arc(44, -6, 44, 0, Math.PI * 2);
      ctx.arc(88, 8, 30, 0, Math.PI * 2);
      ctx.ellipse(10, 14, 118, 28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
}

/**
 * El cizimi cel-shaded kabarık cali / agac kumesi (referans tarih-ornek-1_f5 & f6!).
 */
export function drawPuffyBush(ctx, x, y, scale = 1, { flowers = true, dark = false } = {}) {
  const s = scale;
  const fill = dark ? '#4c5f2c' : '#6f853c';
  const shade = dark ? '#32401b' : '#4a5c24';
  const hi = dark ? '#637a3b' : '#8ea652';

  ctx.save();
  ctx.translate(x, y);
  celShape(
    ctx,
    (c) => {
      c.moveTo(-110 * s, 28 * s);
      c.quadraticCurveTo(-136 * s, -22 * s, -86 * s, -48 * s);
      c.quadraticCurveTo(-74 * s, -98 * s, -16 * s, -88 * s);
      c.quadraticCurveTo(32 * s, -112 * s, 72 * s, -68 * s);
      c.quadraticCurveTo(132 * s, -54 * s, 118 * s, 12 * s);
      c.quadraticCurveTo(96 * s, 44 * s, 0, 42 * s);
      c.quadraticCurveTo(-86 * s, 46 * s, -110 * s, 28 * s);
      c.closePath();
    },
    { fill, shadow: shade, shadowOffset: [16 * s, 18 * s], highlight: hi, lineWidth: 7 * s, bounds: [-140 * s, -116 * s, 280 * s, 165 * s] }
  );

  // Ic yaprak kemeri cizgileri
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.2 * s;
  ctx.beginPath();
  ctx.arc(-44 * s, -18 * s, 28 * s, Math.PI * 1.1, Math.PI * 1.8);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(34 * s, -22 * s, 26 * s, Math.PI * 1.2, Math.PI * 1.9);
  ctx.stroke();

  if (flowers) {
    const pts = [[-62, -16], [-12, -52], [44, -36], [68, 4], [-24, 6]];
    for (const [fx, fy] of pts) {
      ctx.fillStyle = '#f6f2e2';
      ctx.beginPath();
      ctx.arc(fx * s, fy * s, 6.5 * s, 0, Math.PI * 2);
      ctx.arc((fx + 6) * s, (fy - 3) * s, 5 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawCypressTree(ctx, x, y, scale = 1) {
  const s = scale;
  ctx.save();
  ctx.translate(x, y);
  // Govde
  celShape(
    ctx,
    (c) => roundRectPath(c, -16 * s, -20 * s, 32 * s, 80 * s, 6 * s),
    { fill: '#6b472b', shadow: '#442b17', shadowOffset: [7 * s, 4 * s], lineWidth: 6 * s }
  );
  // Servi agaci (Osmanli/Istanbul siluetinin imzasi!)
  celShape(
    ctx,
    (c) => {
      c.moveTo(0, -290 * s);
      c.bezierCurveTo(64 * s, -195 * s, 68 * s, -54 * s, 38 * s, 6 * s);
      c.quadraticCurveTo(0, 26 * s, -38 * s, 6 * s);
      c.bezierCurveTo(-68 * s, -54 * s, -64 * s, -195 * s, 0, -290 * s);
      c.closePath();
    },
    { fill: '#456134', shadow: '#2b401e', shadowOffset: [16 * s, 12 * s], lineWidth: 7 * s, bounds: [-70 * s, -294 * s, 140 * s, 325 * s] }
  );
  ctx.restore();
}

export function drawRollingHills(ctx, w, h, { horizonY = 780, palette = 'day', road = false } = {}) {
  const farCol = palette === 'sunset' ? '#703d2a' : palette === 'dusk' ? '#4a5244' : '#6e8145';
  const midCol = palette === 'sunset' ? '#522c1e' : palette === 'dusk' ? '#3d4537' : '#5e7336';
  const groundCol = palette === 'sunset' ? '#3b2016' : palette === 'dusk' ? '#635644' : '#9c8360';
  const groundDark = palette === 'sunset' ? '#24120c' : palette === 'dusk' ? '#43382c' : '#735e43';

  // Uzak tepeler
  celShape(
    ctx,
    (c) => {
      c.moveTo(-140, horizonY + 80);
      c.quadraticCurveTo(w * 0.25, horizonY - 120, w * 0.54, horizonY - 20);
      c.quadraticCurveTo(w * 0.82, horizonY - 135, w + 160, horizonY + 40);
      c.lineTo(w + 160, h + 120);
      c.lineTo(-140, h + 120);
      c.closePath();
    },
    { fill: farCol, shadow: midCol, shadowOffset: [0, -24], lineWidth: 6.5 }
  );

  // Orta tepe
  celShape(
    ctx,
    (c) => {
      c.moveTo(-140, horizonY + 120);
      c.quadraticCurveTo(w * 0.35, horizonY + 20, w * 0.68, horizonY + 115);
      c.quadraticCurveTo(w * 0.92, horizonY + 55, w + 160, horizonY + 140);
      c.lineTo(w + 160, h + 120);
      c.lineTo(-140, h + 120);
      c.closePath();
    },
    { fill: midCol, shadow: '#3a4921', shadowOffset: [0, -18], lineWidth: 6.8 }
  );

  // Zemin (toprak/yol + cakil taslari — tarih-ornek-2_f1!)
  celShape(
    ctx,
    (c) => {
      c.moveTo(-140, horizonY + 260);
      c.quadraticCurveTo(w * 0.5, horizonY + 215, w + 160, horizonY + 275);
      c.lineTo(w + 160, h + 180);
      c.lineTo(-140, h + 180);
      c.closePath();
    },
    { fill: groundCol, fill2: groundDark, lineWidth: 7, bounds: [0, horizonY + 200, w, h - horizonY] }
  );

  if (road) {
    // Kıvrılan toprak sefer yolu
    celShape(
      ctx,
      (c) => {
        c.moveTo(w * 0.42, horizonY + 235);
        c.quadraticCurveTo(w * 0.34, horizonY + 560, w * 0.14, h + 80);
        c.lineTo(w * 0.96, h + 80);
        c.quadraticCurveTo(w * 0.72, horizonY + 540, w * 0.58, horizonY + 235);
        c.closePath();
      },
      { fill: '#b39972', shadow: '#876f4e', shadowOffset: [22, 0], lineWidth: 6.5 }
    );
  }

  // Zemin cakil taslari ve cimen cizgileri
  const rng = makeRng(453);
  for (let i = 0; i < 36; i++) {
    const px = rng() * w;
    const py = horizonY + 290 + rng() * (h - horizonY - 310);
    const rx = 5 + rng() * 11;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(54, 40, 26, 0.42)' : 'rgba(220, 200, 168, 0.34)';
    ctx.beginPath();
    ctx.ellipse(px, py, rx, rx * 0.45, rng() * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ============================================================================
// BIZANS & OSMANLI SARAY IC MEKANLARI (Sifir Bos Duvar!)
// ============================================================================

export function drawPalaceInterior(ctx, w, h, { style = 'byzantine', windowSky = 'day', t = 0 } = {}) {
  const isOttoman = style === 'ottoman';

  // 1. Ana duvar gradyani
  const wg = ctx.createLinearGradient(0, 0, w, h * 0.75);
  if (isOttoman) {
    wg.addColorStop(0, '#c8b694');
    wg.addColorStop(0.55, '#a8926e');
    wg.addColorStop(1, '#786245');
  } else {
    wg.addColorStop(0, '#8d8174');
    wg.addColorStop(0.55, '#6e6257');
    wg.addColorStop(1, '#4c433b');
  }
  ctx.fillStyle = wg;
  ctx.fillRect(-140, -140, w + 280, h + 280);

  // 2. Duvar alt panosu (Osmanli: turkuaz Iznik cini bandi! Bizans: tas bloklar + bordo perde!)
  if (isOttoman) {
    // Iznik cinisi alt pano
    celShape(
      ctx,
      (c) => c.rect(-120, 620, w + 240, 660),
      { fill: '#2c6d7a', shadow: '#1c4a54', shadowOffset: [20, 16], lineWidth: 7, bounds: [0, 620, w, 660] }
    );
    // Cini karo izgara ve altin rozetler
    ctx.strokeStyle = 'rgba(20, 32, 36, 0.45)';
    ctx.lineWidth = 3.5;
    for (let x = -40; x < w + 80; x += 92) {
      ctx.beginPath();
      ctx.moveTo(x, 620);
      ctx.lineTo(x, 1280);
      ctx.stroke();
    }
    for (let y = 620; y <= 1280; y += 92) {
      ctx.beginPath();
      ctx.moveTo(-120, y);
      ctx.lineTo(w + 120, y);
      ctx.stroke();
    }
    for (let y = 666; y < 1260; y += 92) {
      for (let x = 6; x < w + 40; x += 92) {
        ctx.fillStyle = '#d7e8eb';
        ctx.beginPath();
        ctx.arc(x, y, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#c4963c';
        ctx.beginPath();
        ctx.arc(x, y, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Ust altin serit
    celShape(
      ctx,
      (c) => c.rect(-120, 594, w + 240, 34),
      { fill: PALETTE.ottomanGold, shadow: PALETTE.ottomanGoldDark, shadowOffset: [0, 8], lineWidth: 6 }
    );
  } else {
    // Bizans tas tugla duvari (tarih-ornek-1 tugla stili!)
    ctx.strokeStyle = 'rgba(28, 20, 17, 0.45)';
    ctx.lineWidth = 4;
    for (let row = 0; row < 14; row++) {
      const y = 80 + row * 86;
      ctx.beginPath();
      ctx.moveTo(-120, y);
      ctx.lineTo(w + 120, y);
      ctx.stroke();
      const offset = (row % 2) * 85;
      for (let x = -80 + offset; x < w + 120; x += 170) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 86);
        ctx.stroke();
      }
    }
    // Bordo Bizans saray perdesi (sol kenarda)
    celShape(
      ctx,
      (c) => {
        c.moveTo(-80, -40);
        c.lineTo(220, -40);
        c.quadraticCurveTo(175, 420, 140, 1180);
        c.lineTo(-80, 1180);
        c.closePath();
      },
      { fill: '#6c2c3c', shadow: '#441925', shadowOffset: [26, 0], lineWidth: 7.5, bounds: [-80, -40, 300, 1220] }
    );
  }

  // 3. Kemerli buyuk saray penceresi (disaridaki gokyuzu + kubbeler / serviler gorunur — tarih-ornek-1_f3!)
  const winX = isOttoman ? 640 : 620;
  const winY = 140;
  const winW = 340;
  const winH = 520;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(winX, winY + winH);
  ctx.lineTo(winX, winY + 145);
  ctx.quadraticCurveTo(winX + winW * 0.5, winY - 45, winX + winW, winY + 145);
  ctx.lineTo(winX + winW, winY + winH);
  ctx.closePath();
  ctx.clip();

  // Pencere ici gokyuzu
  const sg = ctx.createLinearGradient(winX, winY, winX, winY + winH);
  if (windowSky === 'dusk') {
    sg.addColorStop(0, '#50647c');
    sg.addColorStop(1, '#c9b092');
  } else {
    sg.addColorStop(0, '#62a3dc');
    sg.addColorStop(1, '#d9eefc');
  }
  ctx.fillStyle = sg;
  ctx.fillRect(winX, winY, winW, winH);
  // Pencere disi bulut
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.beginPath();
  ctx.arc(winX + 120, winY + 150, 42, 0, Math.PI * 2);
  ctx.arc(winX + 170, winY + 140, 52, 0, Math.PI * 2);
  ctx.arc(winX + 225, winY + 155, 36, 0, Math.PI * 2);
  ctx.fill();
  // Disari tepe + kubbe/minare veya servi
  ctx.fillStyle = '#6c8041';
  ctx.beginPath();
  ctx.moveTo(winX - 20, winY + 410);
  ctx.quadraticCurveTo(winX + 160, winY + 340, winX + winW + 20, winY + 400);
  ctx.lineTo(winX + winW + 20, winY + winH + 20);
  ctx.lineTo(winX - 20, winY + winH + 20);
  ctx.closePath();
  ctx.fill();
  drawCypressTree(ctx, winX + 74, winY + 420, 0.55);
  if (isOttoman) {
    // Edirne kubbe & minare silueti
    ctx.fillStyle = '#9e8f7a';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(winX + 235, winY + 385, 58, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(winX + 286, winY + 250, 18, 150);
    ctx.strokeRect(winX + 286, winY + 250, 18, 150);
  }
  // Pencere kafes/bolme cizgileri
  ctx.strokeStyle = '#3d2a1d';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(winX + winW * 0.5, winY);
  ctx.lineTo(winX + winW * 0.5, winY + winH);
  ctx.moveTo(winX, winY + 260);
  ctx.lineTo(winX + winW, winY + 260);
  ctx.moveTo(winX, winY + 390);
  ctx.lineTo(winX + winW, winY + 390);
  ctx.stroke();
  ctx.restore();

  // Pencere cercevesi
  ctx.save();
  ctx.strokeStyle = isOttoman ? '#5b3920' : '#4a4038';
  ctx.lineWidth = 24;
  ctx.beginPath();
  ctx.moveTo(winX, winY + winH);
  ctx.lineTo(winX, winY + 145);
  ctx.quadraticCurveTo(winX + winW * 0.5, winY - 45, winX + winW, winY + 145);
  ctx.lineTo(winX + winW, winY + winH);
  ctx.closePath();
  ctx.stroke();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 7.5;
  ctx.stroke();
  ctx.restore();

  // 4. Ust kemer / sutun mimarisi
  celShape(
    ctx,
    (c) => {
      c.moveTo(-120, -100);
      c.lineTo(w + 120, -100);
      c.lineTo(w + 120, 155);
      c.quadraticCurveTo(w * 0.5, -10, -120, 155);
      c.closePath();
    },
    { fill: isOttoman ? '#8b5e36' : '#584e46', shadow: isOttoman ? '#5c3b1e' : '#3a322c', shadowOffset: [0, 20], lineWidth: 8 }
  );

  // Asili pirinc kandil (hafif sallanan!)
  const swing = Math.sin(t * 1.4) * 0.04;
  ctx.save();
  ctx.translate(290, 20);
  ctx.rotate(swing);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 190);
  ctx.stroke();
  // Kandil sicak isik halesi
  const lg = ctx.createRadialGradient(0, 220, 12, 0, 220, 150);
  lg.addColorStop(0, 'rgba(255, 212, 118, 0.45)');
  lg.addColorStop(1, 'rgba(255, 212, 118, 0)');
  ctx.fillStyle = lg;
  ctx.beginPath();
  ctx.arc(0, 220, 150, 0, Math.PI * 2);
  ctx.fill();
  celShape(
    ctx,
    (c) => {
      c.moveTo(-42, 195);
      c.lineTo(42, 195);
      c.quadraticCurveTo(32, 245, 0, 260);
      c.quadraticCurveTo(-32, 245, -42, 195);
      c.closePath();
    },
    { fill: PALETTE.ottomanGold, shadow: PALETTE.ottomanGoldDark, shadowOffset: [10, 8], lineWidth: 6 }
  );
  ctx.restore();

  // 5. Zemin (ahsap parke veya mermer)
  celShape(
    ctx,
    (c) => c.rect(-140, 1230, w + 280, h - 1080),
    { fill: isOttoman ? '#824b28' : '#7a6f62', fill2: isOttoman ? '#4d2913' : '#52493f', lineWidth: 7.5, bounds: [0, 1230, w, 720] }
  );
  // Zemin cizgileri
  ctx.strokeStyle = 'rgba(24, 16, 12, 0.45)';
  ctx.lineWidth = 4.5;
  for (let i = 0; i < 9; i++) {
    const xTop = -60 + i * 160;
    const xBot = -260 + i * 220;
    ctx.beginPath();
    ctx.moveTo(xTop, 1230);
    ctx.lineTo(xBot, h + 100);
    ctx.stroke();
  }

  // 6. Pencereden odaya dusen capraz gun isigi huzmesi (tarih-ornek-2_f2.png!)
  drawVolumetricBeam(ctx, winX + winW * 0.48, winY + 120, winX - 360, 1460, 280, 620, 'rgba(255, 240, 200, 0.16)');
}

/**
 * On planda 3/4 perspektifli ahsap masa (tarih-ornek-1_f3.png'deki cekmeceli, bacakli masa!).
 */
export function drawWoodenDesk(ctx, x, y, w = 880, h = 520, { angled = true } = {}) {
  ctx.save();
  ctx.translate(x, y);

  if (angled) {
    // 3/4 acili masa (sola/saga egik perspektif + gorunur bacaklar + cekmece derinligi!)
    // Masa alti golgesi
    drawSoftGroundShadow(ctx, -20, h * 0.72, w * 0.48, 70, 0.32);

    // Masa bacaklari
    for (const [lx, ly, lh] of [[-w * 0.44, 155, 420], [w * 0.14, 240, 400], [w * 0.42, 115, 420]]) {
      celShape(ctx, (c) => roundRectPath(c, lx - 26, ly, 52, lh, 6), {
        fill: '#6f3e1b',
        shadow: '#43230d',
        shadowOffset: [12, 8],
        lineWidth: 7.5,
      });
    }

    // Masa on cekmece govdesi (sol yuz)
    celShape(
      ctx,
      (c) => {
        c.moveTo(-w * 0.48, 86);
        c.lineTo(w * 0.16, 212);
        c.lineTo(w * 0.16, 396);
        c.lineTo(-w * 0.48, 258);
        c.closePath();
      },
      { fill: '#8e5124', shadow: '#5f3414', shadowOffset: [18, 16], lineWidth: 8, bounds: [-w * 0.5, 80, w * 0.7, 330] }
    );
    // Sag yan yuz (golgede!)
    celShape(
      ctx,
      (c) => {
        c.moveTo(w * 0.16, 212);
        c.lineTo(w * 0.48, 88);
        c.lineTo(w * 0.48, 258);
        c.lineTo(w * 0.16, 396);
        c.closePath();
      },
      { fill: '#6b3b18', shadow: '#47250d', shadowOffset: [14, 12], lineWidth: 8 }
    );
    // Cekmece cercevesi + pirinc kulp
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-w * 0.42, 130);
    ctx.lineTo(w * 0.1, 232);
    ctx.lineTo(w * 0.1, 344);
    ctx.lineTo(-w * 0.42, 236);
    ctx.closePath();
    ctx.stroke();
    celShape(ctx, (c) => c.ellipse(-w * 0.16, 236, 26, 18, 0.2, 0, Math.PI * 2), {
      fill: '#ede0b5',
      shadow: '#ab955f',
      shadowOffset: [5, 5],
      lineWidth: 5.5,
    });

    // Ust masa tablasi (parlak kenarli ahsap yuzey!)
    celShape(
      ctx,
      (c) => {
        c.moveTo(-w * 0.52, 68);
        c.lineTo(-w * 0.12, -26);
        c.lineTo(w * 0.54, 68);
        c.lineTo(w * 0.16, 206);
        c.closePath();
      },
      { fill: '#b36e38', fill2: '#8e5124', shadow: '#6d3b17', shadowOffset: [16, 18], highlight: '#e0a268', lineWidth: 8.5, bounds: [-w * 0.54, -30, w * 1.1, 240] }
    );
    // Ahsap doku cizgileri
    ctx.strokeStyle = 'rgba(42, 22, 10, 0.35)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-w * 0.32, 60);
    ctx.lineTo(w * 0.18, 148);
    ctx.moveTo(-w * 0.18, 22);
    ctx.lineTo(w * 0.34, 102);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Duz gorunum (opsiyonel)
  celShape(
    ctx,
    (c) => {
      c.moveTo(-w * 0.48, 0);
      c.lineTo(w * 0.48, 0);
      c.lineTo(w * 0.54, 115);
      c.lineTo(-w * 0.54, 115);
      c.closePath();
    },
    { fill: '#a56534', shadow: '#7a451e', shadowOffset: [16, 16], lineWidth: 8, bounds: [-w * 0.55, 0, w * 1.1, 120] }
  );
  celShape(
    ctx,
    (c) => c.rect(-w * 0.5, 115, w, h - 115),
    { fill: '#864e24', shadow: '#593215', shadowOffset: [22, 18], lineWidth: 8, bounds: [-w * 0.5, 115, w, h - 115] }
  );
  celShape(
    ctx,
    (c) => roundRectPath(c, -w * 0.36, 148, w * 0.72, 120, 8),
    { fill: '#7a451e', shadow: '#542d11', shadowOffset: [10, 10], lineWidth: 6.2 }
  );
  celShape(
    ctx,
    (c) => c.ellipse(0, 208, 28, 17, 0, 0, Math.PI * 2),
    { fill: '#e8d7a8', shadow: '#a99360', shadowOffset: [5, 5], lineWidth: 5.5 }
  );
  ctx.restore();
}

// ============================================================================
// KONSTANTINOPOLIS BIN YILLIK SURLARI (Catlama & Yikilma Destekli!)
// ============================================================================

export function drawConstantinopleWalls(ctx, w, h, { crackLevel = 0, timeOfDay = 'day', t = 0 } = {}) {
  const stoneMain = timeOfDay === 'sunset' ? '#9e7c64' : '#b7ab97';
  const stoneDark = timeOfDay === 'sunset' ? '#684c3c' : '#857966';
  const stoneDeep = timeOfDay === 'sunset' ? '#493227' : '#63594a';

  // Arka planda Ayasofya & Konstantinopolis kubbe silueti
  celShape(
    ctx,
    (c) => {
      c.arc(w * 0.52, 740, 165, Math.PI, 0);
      c.lineTo(w * 0.52 + 185, 920);
      c.lineTo(w * 0.52 - 185, 920);
      c.closePath();
    },
    { fill: timeOfDay === 'sunset' ? '#8c5a44' : '#a79582', shadow: stoneDark, shadowOffset: [26, 0], lineWidth: 6.5 }
  );

  // Ic yuksek sur duvarı
  const wallY = 740;
  celShape(
    ctx,
    (c) => {
      c.moveTo(-80, wallY);
      for (let x = -60; x < w + 80; x += 68) {
        c.lineTo(x, wallY);
        c.lineTo(x, wallY - 34);
        c.lineTo(x + 38, wallY - 34);
        c.lineTo(x + 38, wallY);
      }
      c.lineTo(w + 100, 1460);
      c.lineTo(-80, 1460);
      c.closePath();
    },
    { fill: stoneMain, shadow: stoneDark, shadowOffset: [28, 22], lineWidth: 7.5, bounds: [0, wallY - 40, w, 750] }
  );

  // Kuleler (sol & sag devasa Bizans burclari)
  const towers = [
    { x: 40, y: 540, tw: 240, th: 920 },
    { x: 780, y: 520, tw: 255, th: 940 },
  ];
  for (const tw of towers) {
    celShape(
      ctx,
      (c) => {
        c.moveTo(tw.x, tw.y);
        for (let bx = tw.x; bx < tw.x + tw.tw; bx += 60) {
          c.lineTo(bx, tw.y);
          c.lineTo(bx, tw.y - 42);
          c.lineTo(bx + 34, tw.y - 42);
          c.lineTo(bx + 34, tw.y);
        }
        c.lineTo(tw.x + tw.tw, tw.y + tw.th);
        c.lineTo(tw.x, tw.y + tw.th);
        c.closePath();
      },
      { fill: stoneMain, shadow: stoneDark, shadowOffset: [32, 16], lineWidth: 8, bounds: [tw.x, tw.y - 45, tw.tw, tw.th] }
    );
    // Kule mazgal penceresi
    celShape(
      ctx,
      (c) => roundRectPath(c, tw.x + tw.tw * 0.42, tw.y + 115, 36, 92, 16),
      { fill: '#2a221d', lineWidth: 6 }
    );
  }

  // Tas tugla dokusu + kirmizi Bizans tugla kusaklari (Theodosius surlarinin gercek imzasi!)
  for (const bandY of [880, 1080, 1260]) {
    ctx.fillStyle = timeOfDay === 'sunset' ? '#6d3328' : '#8c4b3f';
    ctx.fillRect(-80, bandY, w + 160, 26);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(-80, bandY);
    ctx.lineTo(w + 100, bandY);
    ctx.moveTo(-80, bandY + 26);
    ctx.lineTo(w + 100, bandY + 26);
    ctx.stroke();
  }

  // Tugla cizgileri
  ctx.strokeStyle = 'rgba(28, 20, 17, 0.42)';
  ctx.lineWidth = 3.5;
  for (let row = 0; row < 12; row++) {
    const ry = 760 + row * 56;
    ctx.beginPath();
    ctx.moveTo(-80, ry);
    ctx.lineTo(w + 100, ry);
    ctx.stroke();
    for (let x = (row % 2) * 55; x < w + 80; x += 110) {
      ctx.beginPath();
      ctx.moveTo(x, ry);
      ctx.lineTo(x, ry + 56);
      ctx.stroke();
    }
  }

  // Sur onu toprak zemin (ASLA sur altinda gokyuzu boslugu kalmasin!)
  celShape(
    ctx,
    (c) => c.rect(-140, 1438, w + 280, h - 1340),
    {
      fill: timeOfDay === 'sunset' ? '#4a291c' : '#73823e',
      fill2: timeOfDay === 'sunset' ? '#26130c' : '#4a5724',
      lineWidth: 7.5,
      bounds: [0, 1438, w, 580],
    }
  );

  // Kemerli buyuk kale kapisi
  celShape(
    ctx,
    (c) => {
      c.moveTo(w * 0.5 - 115, 1445);
      c.lineTo(w * 0.5 - 115, 1180);
      c.arc(w * 0.5, 1180, 115, Math.PI, 0);
      c.lineTo(w * 0.5 + 115, 1445);
      c.closePath();
    },
    { fill: '#573720', shadow: '#382212', shadowOffset: [18, 0], lineWidth: 8 }
  );

  // Catlaklar ve ucan molozlar (crackLevel 0..1!)
  if (crackLevel > 0.01) {
    const cx = w * 0.5;
    const cy = 980;
    const cl = clamp01(crackLevel);

    // Gedik karanligi
    if (cl > 0.35) {
      const rHole = (cl - 0.35) * 180;
      celShape(
        ctx,
        (c) => {
          c.moveTo(cx - rHole, cy - rHole * 0.6);
          c.lineTo(cx - rHole * 0.2, cy - rHole * 1.05);
          c.lineTo(cx + rHole * 0.9, cy - rHole * 0.45);
          c.lineTo(cx + rHole * 0.7, cy + rHole * 0.85);
          c.lineTo(cx - rHole * 0.5, cy + rHole * 0.95);
          c.closePath();
        },
        { fill: '#1e1613', shadow: '#0e0a08', lineWidth: 7 }
      );
    }

    // Orumcek agi catlak cizgileri
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 7.5;
    const branches = [
      [[-30, -25], [-110, -110], [-210, -165]],
      [[28, -22], [120, -95], [225, -145]],
      [[-20, 32], [-95, 130], [-180, 210]],
      [[30, 28], [135, 115], [230, 195]],
      [[0, -35], [18, -145], [-25, -245]],
    ];
    for (const br of branches) {
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      for (let i = 0; i < br.length; i++) {
        const seg = clamp01(cl * br.length - i);
        if (seg <= 0) break;
        const prev = i === 0 ? [0, 0] : br[i - 1];
        const nx = cx + lerp(prev[0], br[i][0], seg);
        const ny = cy + lerp(prev[1], br[i][1], seg);
        ctx.lineTo(nx, ny);
      }
      ctx.stroke();
    }

    // Ucan tas bloklari
    const rng = makeRng(14539);
    for (let i = 0; i < 14; i++) {
      const ang = (i / 14) * Math.PI * 2 + 0.3;
      const spd = 120 + rng() * 260;
      const dist = cl * spd;
      const rx = cx + Math.cos(ang) * dist;
      const ry = cy + Math.sin(ang) * dist + cl * cl * 240;
      const sz = 16 + rng() * 24;
      ctx.save();
      ctx.translate(rx, ry);
      ctx.rotate(cl * (i % 2 === 0 ? 4 : -4));
      celShape(
        ctx,
        (c) => roundRectPath(c, -sz * 0.5, -sz * 0.4, sz, sz * 0.8, 4),
        { fill: stoneMain, shadow: stoneDeep, shadowOffset: [4, 4], lineWidth: 4.5 }
      );
      ctx.restore();
    }
    ctx.restore();
  }
}

// ============================================================================
// OSMANLI TOPHANE / DOKUMHANE IC MEKANI (Alevli Eritme Ocagi!)
// ============================================================================

export function drawFoundryInterior(ctx, w, h, { t = 0 } = {}) {
  // Sicak kor rengi karanlik tugla duvar
  const bg = ctx.createRadialGradient(w * 0.5, 920, 80, w * 0.5, 860, 960);
  bg.addColorStop(0, '#a84418');
  bg.addColorStop(0.45, '#4b2012');
  bg.addColorStop(1, '#1a0e0b');
  ctx.fillStyle = bg;
  ctx.fillRect(-140, -140, w + 280, h + 280);

  // Kemerli tugla dokum ocagi + tugla tas kemeri!
  celShape(
    ctx,
    (c) => {
      c.moveTo(110, 1340);
      c.lineTo(110, 540);
      c.arc(540, 540, 430, Math.PI, 0);
      c.lineTo(970, 1340);
      c.closePath();
    },
    { fill: '#643827', shadow: '#391c12', shadowOffset: [38, 18], lineWidth: 9, bounds: [110, 110, 860, 1230] }
  );
  // Ocak tugla cizgileri
  ctx.strokeStyle = 'rgba(26, 14, 10, 0.5)';
  ctx.lineWidth = 4;
  for (let ry = 260; ry < 1260; ry += 72) {
    ctx.beginPath();
    ctx.moveTo(120, ry);
    ctx.lineTo(960, ry);
    ctx.stroke();
  }

  // Ocagin parlayan atesli agzi!
  const pulse = 0.88 + 0.12 * Math.sin(t * 14);
  celShape(
    ctx,
    (c) => {
      c.moveTo(295, 1080);
      c.lineTo(295, 670);
      c.arc(540, 670, 245, Math.PI, 0);
      c.lineTo(785, 1080);
      c.closePath();
    },
    { fill: '#ff7b14', fill2: '#fff4a8', lineWidth: 8.5, bounds: [295, 425, 490, 655] }
  );

  // Alev dilleri
  ctx.save();
  ctx.fillStyle = '#ffe566';
  for (let i = 0; i < 7; i++) {
    const fx = 340 + i * 66;
    const fh = (120 + 48 * Math.sin(t * 12 + i * 1.4)) * pulse;
    ctx.beginPath();
    ctx.moveTo(fx - 34, 1080);
    ctx.quadraticCurveTo(fx + Math.sin(t * 9 + i) * 18, 1080 - fh, fx + 34, 1080);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Zincirle asili egik demir pota (icinden kizgin erimis bronz dokuluyor!)
  ctx.strokeStyle = INK;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(455, -40);
  ctx.lineTo(455, 735);
  ctx.stroke();
  ctx.save();
  ctx.translate(465, 795);
  ctx.rotate(0.45 + Math.sin(t * 2.5) * 0.04);
  celShape(
    ctx,
    (c) => {
      c.moveTo(-78, -62);
      c.lineTo(86, -62);
      c.lineTo(66, 74);
      c.quadraticCurveTo(0, 96, -64, 74);
      c.closePath();
    },
    { fill: '#4f5357', shadow: '#2b2e31', shadowOffset: [16, 12], lineWidth: 8, bounds: [-80, -64, 168, 164] }
  );
  // Potadaki parlak eriyik agzi
  celShape(ctx, (c) => c.ellipse(4, -58, 76, 20, 0, 0, Math.PI * 2), { fill: '#ffe966', lineWidth: 5.5 });
  ctx.restore();

  // Erimis altin-bronz dokulme akisi (kavisli sicak akiş!)
  const streamW = 30 + Math.sin(t * 16) * 5;
  celShape(
    ctx,
    (c) => {
      c.moveTo(525 - streamW * 0.4, 780);
      c.quadraticCurveTo(552, 1040, 540 + streamW * 0.55, 1340);
      c.lineTo(540 - streamW * 0.55, 1340);
      c.quadraticCurveTo(518, 1040, 525 - streamW * 0.4, 780);
      c.closePath();
    },
    { fill: '#fff188', fill2: '#ff7d14', lineWidth: 5.5, bounds: [500, 780, 80, 560] }
  );

  // Zemin ve dev toprak top kalibi
  celShape(
    ctx,
    (c) => c.rect(-140, 1280, w + 280, 720),
    { fill: '#3f281d', shadow: '#22140d', shadowOffset: [0, 30], lineWidth: 8 }
  );
  celShape(
    ctx,
    (c) => roundRectPath(c, 220, 1290, 640, 210, 32),
    { fill: '#6c523b', shadow: '#443222', shadowOffset: [22, 16], lineWidth: 8, bounds: [220, 1290, 640, 210] }
  );
  // Kalip icinden tasan sicak kivilcim isigi
  const sg = ctx.createRadialGradient(540, 1340, 20, 540, 1340, 220 * pulse);
  sg.addColorStop(0, 'rgba(255, 215, 85, 0.72)');
  sg.addColorStop(1, 'rgba(255, 110, 20, 0)');
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.arc(540, 1340, 220 * pulse, 0, Math.PI * 2);
  ctx.fill();

  // Ucusan kor kivilcimlar
  const rng = makeRng(2026);
  for (let i = 0; i < 28; i++) {
    const baseX = 240 + rng() * 600;
    const phase = (t * (0.45 + rng() * 0.65) + rng()) % 1;
    const sx = baseX + Math.sin(phase * 8 + i) * 38;
    const sy = 1360 - phase * 1100;
    const r = (1 - phase) * (5 + rng() * 6);
    ctx.fillStyle = phase < 0.4 ? '#fff3a0' : '#ff8c24';
    ctx.beginPath();
    ctx.arc(sx, sy, Math.max(1.5, r), 0, Math.PI * 2);
    ctx.fill();
  }
}

// ============================================================================
// USTTEN EL CIZIMI TARIHI HARITA (Referans tarih-ornek-2 Harita Plani!)
// ============================================================================

export function drawThraceMap(ctx, w, h, { routeProgress = 0.5, reverse = false, t = 0 } = {}) {
  ctx.save();
  // Deniz (Marmara & Karadeniz) — el cizimi tarihi harita mavisi!
  const seaG = ctx.createLinearGradient(0, 0, w, h);
  seaG.addColorStop(0, '#3e6e94');
  seaG.addColorStop(1, '#2b5272');
  ctx.fillStyle = seaG;
  ctx.fillRect(-100, -100, w + 200, h + 200);

  // Deniz dalga cizgileri
  ctx.strokeStyle = 'rgba(220, 240, 255, 0.2)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 16; i++) {
    const wx = (i * 137) % w;
    const wy = 140 + ((i * 211) % (h - 280));
    ctx.beginPath();
    ctx.moveTo(wx, wy);
    ctx.quadraticCurveTo(wx + 24, wy - 10, wx + 48, wy);
    ctx.quadraticCurveTo(wx + 72, wy + 10, wx + 96, wy);
    ctx.stroke();
  }

  // Trakya kiyi sig su halesi (haritaya zenginlik katar!)
  ctx.save();
  ctx.strokeStyle = 'rgba(130, 192, 224, 0.35)';
  ctx.lineWidth = 34;
  ctx.beginPath();
  ctx.moveTo(w * 0.72, -120);
  ctx.quadraticCurveTo(w * 0.76, 360, w * 0.85, 760);
  ctx.quadraticCurveTo(w * 0.90, 960, w * 0.76, 1080);
  ctx.quadraticCurveTo(w * 0.60, 1140, w * 0.42, 1240);
  ctx.quadraticCurveTo(w * 0.16, 1340, -120, 1480);
  ctx.stroke();
  ctx.restore();

  // Trakya kara parcasi (sol-ust Edirne, sag-alt Konstantinopolis!)
  celShape(
    ctx,
    (c) => {
      c.moveTo(-120, -120);
      c.lineTo(w * 0.72, -120);
      c.quadraticCurveTo(w * 0.76, 360, w * 0.85, 760);
      c.quadraticCurveTo(w * 0.90, 960, w * 0.76, 1080); // Bogaz kiyisi
      c.quadraticCurveTo(w * 0.60, 1140, w * 0.42, 1240); // Marmara kiyisi
      c.quadraticCurveTo(w * 0.16, 1340, -120, 1480);
      c.closePath();
    },
    { fill: '#889958', shadow: '#5e6f38', shadowOffset: [16, 16], lineWidth: 8.5, bounds: [0, 0, w, h] }
  );

  // Anadolu yakasi (sag alt)
  celShape(
    ctx,
    (c) => {
      c.moveTo(w * 0.96, 860);
      c.quadraticCurveTo(w * 0.84, 1120, w * 0.82, 1380);
      c.lineTo(w * 0.92, h + 120);
      c.lineTo(w + 140, h + 120);
      c.lineTo(w + 140, 820);
      c.closePath();
    },
    { fill: '#97a362', shadow: '#68753e', shadowOffset: [-14, 14], lineWidth: 8.5 }
  );

  // Meric & Ergene nehirleri + yan kollar
  ctx.strokeStyle = '#477ea6';
  ctx.lineWidth = 16;
  ctx.beginPath();
  ctx.moveTo(120, -40);
  ctx.quadraticCurveTo(210, 320, 260, 560);
  ctx.quadraticCurveTo(210, 920, 80, 1280);
  ctx.moveTo(260, 560);
  ctx.quadraticCurveTo(430, 620, 580, 595);
  ctx.stroke();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.5;
  ctx.stroke();

  // Tarihi dag sirtlari (el cizimi gravur tarama!)
  ctx.strokeStyle = '#3c4a22';
  ctx.lineWidth = 4.5;
  for (const [mx, my, ms] of [[440, 220, 1.1], [540, 270, 0.9], [610, 420, 1.0], [180, 820, 1.05], [340, 980, 0.95], [520, 870, 0.85]]) {
    ctx.beginPath();
    ctx.moveTo(mx - 42 * ms, my + 24 * ms);
    ctx.lineTo(mx, my - 28 * ms);
    ctx.lineTo(mx + 44 * ms, my + 24 * ms);
    ctx.stroke();
  }

  // Minyatur el cizimi sehir bloklari (Konstantinopolis & Edirne — tarih-ornek-2 Hiroshima haritasi hissi!)
  const drawMiniCityGrid = (cx, cy, count, seedBase) => {
    const r2 = makeRng(seedBase);
    for (let i = 0; i < count; i++) {
      const ang = r2() * Math.PI * 2;
      const dist = 16 + r2() * 92;
      const bx = cx + Math.cos(ang) * dist;
      const by = cy + Math.sin(ang) * dist;
      const bw = 12 + r2() * 18;
      const bh = 10 + r2() * 14;
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate((r2() - 0.5) * 0.5);
      ctx.fillStyle = i % 3 === 0 ? '#c9724e' : '#e0d1b0';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.fillRect(-bw * 0.5, -bh * 0.5, bw, bh);
      ctx.strokeRect(-bw * 0.5, -bh * 0.5, bw, bh);
      ctx.restore();
    }
  };
  drawMiniCityGrid(265, 495, 22, 111);
  drawMiniCityGrid(745, 995, 30, 222);

  // Harita uzerinde orman agac kümeleri
  const rng = makeRng(777);
  for (let i = 0; i < 34; i++) {
    const tx = 50 + rng() * 640;
    const ty = 80 + rng() * 1020;
    const tr = 12 + rng() * 14;
    ctx.fillStyle = i % 2 === 0 ? '#4e632a' : '#637a36';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(tx, ty, tr, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Sehir noktalari: Edirne (sol ust) & Konstantinopolis (sag orta-alt)
  const edirne = { x: 265, y: 495 };
  const konst = { x: 755, y: 1015 };

  // Kesikli kirmizi rota cizgisi!
  const p0 = reverse ? edirne : konst;
  const p1 = reverse ? konst : edirne;
  const ctrl = { x: 465, y: 785 };

  ctx.save();
  ctx.strokeStyle = '#d42c24';
  ctx.lineWidth = 13;
  ctx.setLineDash([26, 18]);
  ctx.beginPath();
  const steps = 40;
  const maxStep = Math.floor(steps * clamp01(routeProgress));
  for (let i = 0; i <= maxStep; i++) {
    const u = i / steps;
    const bx = (1 - u) * (1 - u) * p0.x + 2 * (1 - u) * u * ctrl.x + u * u * p1.x;
    const by = (1 - u) * (1 - u) * p0.y + 2 * (1 - u) * u * ctrl.y + u * u * p1.y;
    if (i === 0) ctx.moveTo(bx, by);
    else ctx.lineTo(bx, by);
  }
  ctx.stroke();
  ctx.restore();

  // Hareket eden rota ucu isaretcisi
  const uNow = clamp01(routeProgress);
  const mx = (1 - uNow) * (1 - uNow) * p0.x + 2 * (1 - uNow) * uNow * ctrl.x + uNow * uNow * p1.x;
  const my = (1 - uNow) * (1 - uNow) * p0.y + 2 * (1 - uNow) * uNow * ctrl.y + uNow * uNow * p1.y;
  celShape(
    ctx,
    (c) => c.arc(mx, my, 22 + Math.sin(t * 8) * 3, 0, Math.PI * 2),
    { fill: '#f2c12e', shadow: '#b38212', shadowOffset: [4, 4], lineWidth: 6 }
  );

  // Sehir etiketleri ve minik kale ikonlari
  const drawCityPin = (pt, label, bgCol) => {
    celShape(
      ctx,
      (c) => roundRectPath(c, pt.x - 28, pt.y - 44, 56, 44, 6),
      { fill: '#d6c8ad', shadow: '#9e8f75', shadowOffset: [6, 4], lineWidth: 5.5 }
    );
    // Etiket kagit seridi
    celShape(
      ctx,
      (c) => roundRectPath(c, pt.x - 165, pt.y + 18, 330, 58, 12),
      { fill: bgCol, shadow: 'rgba(0,0,0,0.2)', shadowOffset: [5, 5], lineWidth: 6 }
    );
    ctx.fillStyle = '#ffffff';
    ctx.font = "900 30px 'RCBlack', 'Noto Sans', sans-serif";
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, pt.x, pt.y + 48);
  };

  drawCityPin(edirne, 'EDİRNE (OSMANLI)', '#9f2a2a');
  drawCityPin(konst, 'KONSTANTİNOPOLİS', '#6c3963');

  // Dekoratif pusula gulu (sag ust)
  ctx.save();
  ctx.translate(895, 240);
  ctx.rotate(Math.sin(t * 0.9) * 0.04);
  celShape(ctx, (c) => c.arc(0, 0, 74, 0, Math.PI * 2), { fill: PALETTE.parchment, shadow: PALETTE.parchmentDark, shadowOffset: [8, 8], lineWidth: 6.5 });
  ctx.fillStyle = '#9f2a2a';
  ctx.beginPath();
  ctx.moveTo(0, -56);
  ctx.lineTo(16, 0);
  ctx.lineTo(0, 56);
  ctx.lineTo(-16, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();

  // Harita parşömen çerçevesi
  ctx.strokeStyle = 'rgba(234, 220, 184, 0.35)';
  ctx.lineWidth = 18;
  ctx.strokeRect(24, 24, w - 48, h - 48);
  ctx.restore();
}

// ============================================================================
// SAHI TOPU, OKUZLER, SANDIK, PARSOMEN, KONUSMA BALONLARI VE IKONLAR
// ============================================================================

export function drawSahiCannon(ctx, { x = 540, y = 1120, scale = 1, recoil = 0, firing = 0, fuseBurn = 0, t = 0 } = {}) {
  const s = scale;
  ctx.save();
  ctx.translate(x - recoil * 48 * s, y);

  drawSoftGroundShadow(ctx, 0, 150 * s, 390 * s, 52 * s, 0.34);

  // Dev ahsap kizak / araba (tekerlekler + kalin mese kirisler!)
  celShape(
    ctx,
    (c) => roundRectPath(c, -350 * s, 32 * s, 680 * s, 88 * s, 14 * s),
    { fill: PALETTE.wood, shadow: PALETTE.woodDark, shadowOffset: [16, 20], lineWidth: 8 * s, bounds: [-350 * s, 32 * s, 680 * s, 88 * s] }
  );
  // Demir kusaklar
  for (const bx of [-240, -60, 120, 260]) {
    celShape(
      ctx,
      (c) => roundRectPath(c, bx * s, 26 * s, 26 * s, 98 * s, 5 * s),
      { fill: '#575c61', shadow: '#32363a', shadowOffset: [5 * s, 5 * s], lineWidth: 5 * s }
    );
  }
  // Ahsap dev tekerlekler
  for (const wx of [-210, 40, 235]) {
    ctx.save();
    ctx.translate(wx * s, 118 * s);
    ctx.rotate(-recoil * 0.4 + t * 0.0);
    celShape(ctx, (c) => c.arc(0, 0, 56 * s, 0, Math.PI * 2), { fill: '#6c4122', shadow: '#442712', shadowOffset: [8 * s, 8 * s], lineWidth: 7.5 * s });
    celShape(ctx, (c) => c.arc(0, 0, 22 * s, 0, Math.PI * 2), { fill: '#565a5e', shadow: '#2f3336', shadowOffset: [4 * s, 4 * s], lineWidth: 5.5 * s });
    ctx.restore();
  }

  // DEVASA BRONZ SAHI NAMLU (8 metre hissiyati!)
  celShape(
    ctx,
    (c) => {
      c.moveTo(-360 * s, -68 * s);
      c.lineTo(310 * s, -96 * s);
      c.quadraticCurveTo(345 * s, -96 * s, 345 * s, 0);
      c.quadraticCurveTo(345 * s, 88 * s, 310 * s, 88 * s);
      c.lineTo(-360 * s, 62 * s);
      c.quadraticCurveTo(-396 * s, 0, -360 * s, -68 * s);
      c.closePath();
    },
    {
      fill: PALETTE.bronzeLight,
      fill2: PALETTE.bronze,
      shadow: PALETTE.bronzeDark,
      shadowOffset: [16 * s, 34 * s],
      highlight: '#ffe9b0',
      lineWidth: 8.5 * s,
      bounds: [-400 * s, -100 * s, 760 * s, 200 * s],
    }
  );

  // Bronz takviye bilezikleri (Sahi topunun imzasi!)
  for (const rx of [-260, -110, 45, 205, 300]) {
    const hRing = rx > 100 ? 188 : 162;
    celShape(
      ctx,
      (c) => roundRectPath(c, rx * s, (-hRing * 0.5 - 4) * s, 28 * s, hRing * s, 10 * s),
      { fill: '#c89e52', shadow: '#6b4d22', shadowOffset: [7 * s, 14 * s], lineWidth: 6.2 * s }
    );
  }

  // Namlu agzi karanlik deligi
  celShape(
    ctx,
    (c) => c.ellipse(336 * s, -4 * s, 26 * s, 76 * s, 0, 0, Math.PI * 2),
    { fill: '#221a16', lineWidth: 7 * s }
  );

  // Fitil ve kivilcim!
  if (fuseBurn > 0) {
    const fuseLen = lerp(110, 12, clamp01(fuseBurn)) * s;
    ctx.strokeStyle = '#3d2a1b';
    ctx.lineWidth = 8 * s;
    ctx.beginPath();
    ctx.moveTo(-290 * s, -70 * s);
    ctx.quadraticCurveTo(-310 * s, -70 * s - fuseLen * 0.6, -280 * s - fuseLen * 0.3, -70 * s - fuseLen);
    ctx.stroke();

    const spX = -280 * s - fuseLen * 0.3;
    const spY = -70 * s - fuseLen;
    const spR = (26 + Math.sin(t * 42) * 8) * s;
    const fg = ctx.createRadialGradient(spX, spY, 4, spX, spY, spR * 2.2);
    fg.addColorStop(0, '#ffffff');
    fg.addColorStop(0.35, '#ffdf42');
    fg.addColorStop(0.7, 'rgba(255, 96, 18, 0.7)');
    fg.addColorStop(1, 'rgba(255, 60, 0, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.arc(spX, spY, spR * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Atesleme patlamasi + duman bulutu!
  if (firing > 0.01) {
    const f = clamp01(firing);
    const fx = 365 * s;
    const fy = -8 * s;
    // Altin-turuncu ates patlamasi
    const bg = ctx.createRadialGradient(fx + 80 * f * s, fy, 15, fx + 80 * f * s, fy, 360 * f * s);
    bg.addColorStop(0, '#ffffff');
    bg.addColorStop(0.28, '#ffe354');
    bg.addColorStop(0.62, 'rgba(255, 108, 22, 0.85)');
    bg.addColorStop(1, 'rgba(255, 60, 10, 0)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(fx + 80 * f * s, fy, 360 * f * s, 0, Math.PI * 2);
    ctx.fill();

    // El cizimi duman halkalari
    for (let i = 0; i < 5; i++) {
      const puffX = fx + (60 + i * 70 * f) * s;
      const puffY = fy + Math.sin(i * 2.1) * 85 * f * s;
      const puffR = (45 + i * 24) * f * s;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - f * 0.45);
      celShape(ctx, (c) => c.arc(puffX, puffY, puffR, 0, Math.PI * 2), {
        fill: '#e3dcd2',
        shadow: '#ada397',
        shadowOffset: [10 * s, 12 * s],
        lineWidth: 6 * s,
      });
      ctx.restore();
    }
  }
  ctx.restore();
}

export function drawOx(ctx, x, y, scale = 1, t = 0, seed = 0) {
  const s = scale;
  const step = Math.sin(t * 6.5 + seed * 1.7);
  ctx.save();
  ctx.translate(x, y + Math.abs(step) * 5 * s);
  drawSoftGroundShadow(ctx, 0, 82 * s, 96 * s, 22 * s, 0.25);

  // Bacaklar
  const legOffsets = [[-54, step * 12], [-22, -step * 12], [28, -step * 12], [58, step * 12]];
  for (const [lx, dx] of legOffsets) {
    celShape(
      ctx,
      (c) => roundRectPath(c, (lx - 11 + dx * 0.35) * s, 26 * s, 22 * s, 56 * s, 8 * s),
      { fill: '#5b3f2b', shadow: '#3a2618', shadowOffset: [5 * s, 0], lineWidth: 5.5 * s }
    );
  }
  // Govde
  celShape(
    ctx,
    (c) => c.ellipse(0, 0, 88 * s, 52 * s, 0, 0, Math.PI * 2),
    { fill: '#7a563b', shadow: '#513724', shadowOffset: [16 * s, 14 * s], lineWidth: 7 * s, bounds: [-90 * s, -54 * s, 180 * s, 108 * s] }
  );
  // Kafa (saga bakan)
  celShape(
    ctx,
    (c) => c.ellipse(84 * s, -12 * s, 40 * s, 34 * s, 0.1, 0, Math.PI * 2),
    { fill: '#866044', shadow: '#5a3d28', shadowOffset: [8 * s, 8 * s], lineWidth: 6.5 * s }
  );
  // Boynuzlar
  ctx.strokeStyle = '#efe5cf';
  ctx.lineWidth = 10 * s;
  ctx.beginPath();
  ctx.moveTo(74 * s, -42 * s);
  ctx.quadraticCurveTo(82 * s, -72 * s, 104 * s, -66 * s);
  ctx.stroke();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4 * s;
  ctx.stroke();
  // Goz
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(96 * s, -18 * s, 5.5 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawGoldPouch(ctx, x, y, scale = 1, { glow = false, crossedOut = false } = {}) {
  const s = scale;
  ctx.save();
  ctx.translate(x, y);
  if (glow) {
    const gg = ctx.createRadialGradient(0, 0, 10 * s, 0, 0, 95 * s);
    gg.addColorStop(0, 'rgba(255, 224, 96, 0.55)');
    gg.addColorStop(1, 'rgba(255, 224, 96, 0)');
    ctx.fillStyle = gg;
    ctx.beginPath();
    ctx.arc(0, 0, 95 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  // Kese govdesi
  celShape(
    ctx,
    (c) => {
      c.moveTo(-20 * s, -36 * s);
      c.quadraticCurveTo(-56 * s, -8 * s, -48 * s, 34 * s);
      c.quadraticCurveTo(0, 58 * s, 48 * s, 34 * s);
      c.quadraticCurveTo(56 * s, -8 * s, 20 * s, -36 * s);
      c.lineTo(30 * s, -54 * s);
      c.lineTo(-30 * s, -54 * s);
      c.closePath();
    },
    { fill: '#c89b4b', shadow: '#8c6525', shadowOffset: [12 * s, 10 * s], lineWidth: 6.5 * s, bounds: [-60 * s, -58 * s, 120 * s, 120 * s] }
  );
  // Kirmizi ip bagi
  celShape(ctx, (c) => roundRectPath(c, -24 * s, -40 * s, 48 * s, 12 * s, 5 * s), { fill: '#b62a2a', lineWidth: 4.5 * s });
  // Altin sikke sembolu
  celShape(ctx, (c) => c.arc(0, 10 * s, 18 * s, 0, Math.PI * 2), { fill: '#f6d149', shadow: '#be8e1a', shadowOffset: [4 * s, 4 * s], lineWidth: 4.5 * s });

  if (crossedOut) {
    // Referans tarih-ornek-1_f6: kalin kirmizi yasak isareti!
    ctx.strokeStyle = '#d92620';
    ctx.lineWidth = 13 * s;
    ctx.beginPath();
    ctx.arc(0, -2 * s, 60 * s, 0, Math.PI * 2);
    ctx.moveTo(-42 * s, -44 * s);
    ctx.lineTo(42 * s, 40 * s);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawBlueprintScroll(ctx, x, y, w = 360, h = 230, { rolled = false } = {}) {
  ctx.save();
  ctx.translate(x, y);
  if (rolled) {
    celShape(ctx, (c) => roundRectPath(c, -26, -110, 52, 220, 18), {
      fill: PALETTE.parchment,
      shadow: PALETTE.parchmentDark,
      shadowOffset: [10, 6],
      lineWidth: 6.5,
    });
    celShape(ctx, (c) => roundRectPath(c, -28, -14, 56, 26, 6), { fill: '#a62a2a', lineWidth: 5 });
    ctx.restore();
    return;
  }

  // Acik parsomen cizimi (Sahi topu plani!)
  celShape(ctx, (c) => roundRectPath(c, -w * 0.5, -h * 0.5, w, h, 10), {
    fill: PALETTE.parchment,
    shadow: PALETTE.parchmentDark,
    shadowOffset: [12, 12],
    lineWidth: 7,
    bounds: [-w * 0.5, -h * 0.5, w, h],
  });
  // Sol & sag rulo kenarlari
  for (const sx of [-w * 0.5, w * 0.5]) {
    celShape(ctx, (c) => roundRectPath(c, sx - 16, -h * 0.5 - 10, 32, h + 20, 12), {
      fill: '#dfd0a8',
      shadow: '#b49f71',
      shadowOffset: [6, 0],
      lineWidth: 6,
    });
  }
  // Murekkep top eskizi (parsomen uzerinde!)
  ctx.strokeStyle = '#3b2b1d';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(-w * 0.3, -18);
  ctx.lineTo(w * 0.28, -28);
  ctx.lineTo(w * 0.28, 22);
  ctx.lineTo(-w * 0.3, 14);
  ctx.closePath();
  ctx.stroke();
  // Gulle cizimi
  ctx.beginPath();
  ctx.arc(w * 0.34, -4, 16, 0, Math.PI * 2);
  ctx.stroke();
  // Olcu ok cizgileri
  ctx.lineWidth = 3;
  ctx.setLineDash([7, 6]);
  ctx.beginPath();
  ctx.moveTo(-w * 0.3, 46);
  ctx.lineTo(w * 0.28, 46);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

export function drawTreasureChest(ctx, x, y, scale = 1, { open = true, empty = true, t = 0 } = {}) {
  const s = scale;
  ctx.save();
  ctx.translate(x, y);
  drawSoftGroundShadow(ctx, 0, 120 * s, 185 * s, 34 * s, 0.34);

  // Acik kapak (arkada)
  if (open) {
    celShape(
      ctx,
      (c) => {
        c.moveTo(-155 * s, -40 * s);
        c.quadraticCurveTo(0, -185 * s, 155 * s, -40 * s);
        c.lineTo(145 * s, -15 * s);
        c.lineTo(-145 * s, -15 * s);
        c.closePath();
      },
      { fill: '#4e311d', shadow: '#2d1a0e', shadowOffset: [12 * s, 12 * s], lineWidth: 7.5 * s }
    );
  }
  // Sandik alt govdesi
  celShape(
    ctx,
    (c) => roundRectPath(c, -158 * s, -22 * s, 316 * s, 146 * s, 12 * s),
    { fill: '#7d4d2a', shadow: '#4f2e17', shadowOffset: [20 * s, 16 * s], lineWidth: 8 * s, bounds: [-160 * s, -24 * s, 320 * s, 150 * s] }
  );
  // Demir seritler + kilit
  for (const bx of [-115, 90]) {
    celShape(ctx, (c) => c.rect(bx * s, -22 * s, 25 * s, 146 * s), { fill: '#575b60', shadow: '#34383c', lineWidth: 5.5 * s });
  }
  celShape(ctx, (c) => roundRectPath(c, -24 * s, 12 * s, 48 * s, 54 * s, 8 * s), { fill: PALETTE.ottomanGold, shadow: PALETTE.ottomanGoldDark, lineWidth: 5.5 * s });

  if (open && empty) {
    // Ic karanlik + tek minik sikke + orumcek agi + ucan guve (gorsel espri!)
    ctx.fillStyle = '#241710';
    ctx.fillRect(-136 * s, -20 * s, 272 * s, 28 * s);
    // Orumcek agi
    ctx.strokeStyle = 'rgba(235, 232, 225, 0.65)';
    ctx.lineWidth = 2.8 * s;
    ctx.beginPath();
    ctx.moveTo(-140 * s, -100 * s);
    ctx.lineTo(-65 * s, -16 * s);
    ctx.moveTo(-140 * s, -55 * s);
    ctx.lineTo(-90 * s, -14 * s);
    ctx.moveTo(-115 * s, -85 * s);
    ctx.quadraticCurveTo(-105 * s, -50 * s, -135 * s, -35 * s);
    ctx.stroke();

    // Ucan sevimli guve!
    const mx = 24 * s + Math.sin(t * 4.5) * 46 * s;
    const my = -88 * s - ((t * 42) % 95) * s;
    const flap = Math.sin(t * 28) * 10 * s;
    ctx.fillStyle = '#d6c9b4';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5 * s;
    ctx.beginPath();
    ctx.ellipse(mx - 12 * s, my + flap * 0.4, 14 * s, 9 * s, -0.4, 0, Math.PI * 2);
    ctx.ellipse(mx + 12 * s, my - flap * 0.4, 14 * s, 9 * s, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Referans tarih-ornek-1_f3 & f6'daki ikonik beyaz cizgi roman konusma balonu!
 */
export function drawSpeechBubble(ctx, { x = 680, y = 420, rx = 175, ry = 115, tailX = 560, tailY = 610, scale = 1, drawContent } = {}) {
  if (scale <= 0.01) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const tx = (tailX - x) / scale;
  const ty = (tailY - y) / scale;

  celShape(
    ctx,
    (c) => {
      c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    },
    { fill: '#ffffff', shadow: '#dbd5cf', shadowOffset: [12, 16], lineWidth: 8, bounds: [-rx, -ry, rx * 2, ry * 2] }
  );

  // Kuyruk
  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 8;
  ctx.beginPath();
  const baseAngle = Math.atan2(ty, tx);
  const bx1 = Math.cos(baseAngle - 0.25) * rx * 0.78;
  const by1 = Math.sin(baseAngle - 0.25) * ry * 0.78;
  const bx2 = Math.cos(baseAngle + 0.25) * rx * 0.78;
  const by2 = Math.sin(baseAngle + 0.25) * ry * 0.78;
  ctx.moveTo(bx1, by1);
  ctx.lineTo(tx, ty);
  ctx.lineTo(bx2, by2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Iceri birlesen cizgiyi temizle
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(0, 0, rx - 5, ry - 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (typeof drawContent === 'function') {
    drawContent(ctx);
  }
  ctx.restore();
}

/**
 * Referans tarih-ornek-1_f1'deki gibi havada suzulen kalkan / can ikon bari!
 */
export function drawShieldStatusBar(ctx, { x = 540, y = 420, total = 5, intact = 5, crackingIdx = -1, t = 0 } = {}) {
  ctx.save();
  ctx.translate(x, y);
  const gap = 88;
  const startX = -((total - 1) * gap) * 0.5;
  for (let i = 0; i < total; i++) {
    const ix = startX + i * gap;
    const bob = Math.sin(t * 3.4 + i * 0.8) * 6;
    const isAlive = i < intact;
    const isCrack = i === crackingIdx;
    ctx.save();
    ctx.translate(ix, bob);
    if (isCrack) ctx.rotate(Math.sin(t * 38) * 0.14);
    celShape(
      ctx,
      (c) => {
        c.moveTo(0, -32);
        c.lineTo(28, -22);
        c.lineTo(24, 10);
        c.quadraticCurveTo(0, 34, 0, 36);
        c.quadraticCurveTo(0, 34, -24, 10);
        c.lineTo(-28, -22);
        c.closePath();
      },
      {
        fill: isAlive ? '#c43129' : '#26201d',
        shadow: isAlive ? '#7d1b16' : '#120e0c',
        shadowOffset: [6, 6],
        lineWidth: 5.5,
      }
    );
    if (isAlive) {
      // Kalkan ustunde altin hac/serit
      ctx.strokeStyle = PALETTE.ottomanGold;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(0, -22);
      ctx.lineTo(0, 22);
      ctx.moveTo(-15, -4);
      ctx.lineTo(15, -4);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
}

/**
 * Tarihi olcu / bilgi etiketi (orn. "8 METRE", "18 TON", "600 KG").
 */
export function drawCalloutTag(ctx, { x, y, title, sub = '', scale = 1, accent = '#c92a24' } = {}) {
  if (scale <= 0.01) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  celShape(
    ctx,
    (c) => roundRectPath(c, -148, -50, 296, sub ? 104 : 76, 16),
    { fill: PALETTE.parchment, shadow: PALETTE.parchmentDark, shadowOffset: [8, 10], lineWidth: 7 }
  );
  ctx.fillStyle = accent;
  ctx.font = "900 42px 'RCBlack', 'Noto Sans', sans-serif";
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 0, sub ? -12 : -10);
  if (sub) {
    ctx.fillStyle = INK;
    ctx.font = "900 26px 'RCBlack', 'Noto Sans', sans-serif";
    ctx.fillText(sub, 0, 28);
  }
  ctx.restore();
}

export function drawCheckmark(ctx, x, y, scale = 1) {
  const s = scale;
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 18 * s;
  ctx.beginPath();
  ctx.moveTo(-24 * s, 2 * s);
  ctx.lineTo(-4 * s, 24 * s);
  ctx.lineTo(32 * s, -22 * s);
  ctx.stroke();
  ctx.strokeStyle = '#6da336';
  ctx.lineWidth = 10 * s;
  ctx.stroke();
  ctx.restore();
}

/**
 * On planda tas sur mazgali / korkulugu (Shot 14 Bizans muhafizlari icin tuglali derinlikli korkuluk!).
 */
export function drawBattlementParapet(ctx, w, y = 1410, h = 560) {
  // Ust tas pervaz + golgeli tugla duvari
  celShape(
    ctx,
    (c) => {
      c.moveTo(-120, y + 60);
      c.lineTo(-40, y + 60);
      c.lineTo(-40, y - 36);
      c.lineTo(130, y - 36);
      c.lineTo(130, y + 60);
      c.lineTo(445, y + 60);
      c.lineTo(445, y - 36);
      c.lineTo(635, y - 36);
      c.lineTo(635, y + 60);
      c.lineTo(950, y + 60);
      c.lineTo(950, y - 36);
      c.lineTo(1140, y - 36);
      c.lineTo(1140, y + h);
      c.lineTo(-120, y + h);
      c.closePath();
    },
    { fill: '#9f9382', shadow: '#695f52', shadowOffset: [22, 26], lineWidth: 8.5, bounds: [0, y - 40, w, h + 40] }
  );
  // Yatay tas siralari ve dikey derzler
  ctx.strokeStyle = 'rgba(28, 20, 17, 0.5)';
  ctx.lineWidth = 4.5;
  for (let row = 0; row < 6; row++) {
    const ry = y + 95 + row * 78;
    ctx.beginPath();
    ctx.moveTo(-100, ry);
    ctx.lineTo(w + 100, ry);
    ctx.stroke();
    for (let x = (row % 2) * 85 - 60; x < w + 100; x += 170) {
      ctx.beginPath();
      ctx.moveTo(x, ry);
      ctx.lineTo(x, ry + 78);
      ctx.stroke();
    }
  }
}

/**
 * Cok katmanli el cizimi cel-shaded duman / patlama bulutu!
 */
export function drawCartoonSmokeCloud(ctx, x, y, scale = 1, { dark = false, alpha = 1 } = {}) {
  const s = scale;
  const fill = dark ? '#6e625a' : '#ebe3d6';
  const shade = dark ? '#413833' : '#b5aa9c';
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = alpha;
  celShape(
    ctx,
    (c) => {
      c.moveTo(-110 * s, 32 * s);
      c.quadraticCurveTo(-150 * s, -22 * s, -92 * s, -54 * s);
      c.quadraticCurveTo(-78 * s, -124 * s, -8 * s, -104 * s);
      c.quadraticCurveTo(48 * s, -138 * s, 96 * s, -72 * s);
      c.quadraticCurveTo(156 * s, -48 * s, 124 * s, 26 * s);
      c.quadraticCurveTo(84 * s, 72 * s, 0, 56 * s);
      c.quadraticCurveTo(-80 * s, 74 * s, -110 * s, 32 * s);
      c.closePath();
    },
    { fill, shadow: shade, shadowOffset: [18 * s, 20 * s], lineWidth: 7.5 * s, bounds: [-160 * s, -140 * s, 320 * s, 220 * s] }
  );
  ctx.restore();
}

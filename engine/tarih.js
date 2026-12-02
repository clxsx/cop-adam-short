// engine/tarih.js — El Cizimi 2B Cel-Shaded Tarihi Hikaye Motoru (Referans tarih-ornek-1 & 2 Estetigi)
// ShortDirector'in dogrudan 2B Canvas yoluyla (sifir WebGL yukleme darboğazi, HyperFrames hf-seek %100 uyumlu) calisir.

export const INK = '#1c1411';
export const INK_SOFT = '#2c201b';

export const PALETTE = {
  // Sicak tarihi hikaye paleti (referans tarih-ornek-1 & 2 renk harmonisi)
  headWhite: '#faf7f2',
  headShadow: '#c7beb7',
  headHighlight: '#ffffff',

  // Osmanli & Bizans kumas renkleri
  ottomanCrimson: '#9f2a2a',
  ottomanCrimsonDark: '#691818',
  ottomanGold: '#d8a53a',
  ottomanGoldDark: '#9d711e',
  ottomanTeal: '#2d686b',
  ottomanTealDark: '#1b4346',
  ottomanNavy: '#2b3d59',
  ottomanNavyDark: '#1a263a',
  iznikBlue: '#2c7a96',
  iznikCream: '#ebe1cc',

  byzantinePurple: '#6c3963',
  byzantinePurpleDark: '#472141',
  byzantineOchre: '#b88c46',
  byzantineStone: '#aba08e',
  byzantineStoneDark: '#7b7162',

  craftsmanBrown: '#73533a',
  craftsmanBrownDark: '#4a3322',
  craftsmanOlive: '#5a6345',
  craftsmanOliveDark: '#3c432d',
  leather: '#5c3c28',
  leatherDark: '#3a2316',

  // Ortam & doga
  wood: '#8b5732',
  woodDark: '#5b361c',
  woodLight: '#b3784c',
  parchment: '#eadcb8',
  parchmentDark: '#c5b084',
  bronze: '#8d6c3d',
  bronzeLight: '#c49b59',
  bronzeDark: '#533d20',
  grass: '#6a7d3d',
  grassDark: '#485927',
  dirt: '#937b5b',
  dirtDark: '#6b563d',
  skyTop: '#6aa4da',
  skyBottom: '#d6e9f8',
};

// Deterministik PRNG
export function makeRng(seed = 1453) {
  let s = seed >>> 0;
  return () => {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp01(x) {
  return Math.max(0, Math.min(1, x));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export const ease2D = {
  linear: (x) => x,
  inOutCubic: (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
  outCubic: (x) => 1 - Math.pow(1 - x, 3),
  inCubic: (x) => x * x * x,
  whip: (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    return x < 0.36 ? 0.5 * Math.pow(x / 0.36, 2.6) : 1 - 0.5 * Math.pow((1 - x) / 0.64, 3.4);
  },
  outBack: (x) => {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  },
  smoothstep: (x) => x * x * (3 - 2 * x),
};

function hermite2D(u, u0, u1, p0, p1, m0, m1) {
  const h = u1 - u0;
  const t = clamp01((u - u0) / h);
  const t2 = t * t;
  const t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * p0 + (t3 - 2 * t2 + t) * h * m0 + (-2 * t3 + 3 * t2) * p1 + (t3 - t2) * h * m1;
}

function autoSpeedRamp2D(u) {
  if (u <= 0) return 0;
  if (u >= 1) return 1;
  if (u < 0.38) return hermite2D(u, 0.0, 0.38, 0.0, 0.2, 0.36, 0.92);
  if (u < 0.58) return hermite2D(u, 0.38, 0.58, 0.2, 0.82, 0.92, 0.86);
  return hermite2D(u, 0.58, 1.0, 0.82, 1.0, 0.86, 0.18);
}

export function segProgress(t, start, end, fn = ease2D.inOutCubic) {
  if (end <= start) return t >= end ? 1 : 0;
  return fn(clamp01((t - start) / (end - start)));
}

// ============================================================================
// SHORTDIRECTOR 2B SHOT FABRIKASI (1080x1920 Dogrudan 2B Canvas)
// ============================================================================
export function createTarihShot({
  start,
  end,
  fadeIn,
  fadeMode,
  hud = null,
  draw,
}) {
  return {
    start,
    end,
    ...(fadeIn !== undefined ? { fadeIn } : {}),
    ...(fadeMode !== undefined ? { fadeMode } : {}),
    hud,
    draw,
    update() {},
  };
}

// ============================================================================
// 2.5B PARALAKS KAMERA (Zoom, Pan, Nefes Salinimi, Sarsinti)
// ============================================================================
export class TarihCamera2D {
  constructor(opts = {}) {
    this.width = opts.width || 1080;
    this.height = opts.height || 1920;
    this.x = opts.x || 0;
    this.y = opts.y || 0;
    this.zoom = opts.zoom || 1.0;
    this.roll = opts.roll || 0;
  }

  static fromTrack(keyframes, localT, opts = {}) {
    const { drift = 5.5, shake = 0, shakeFreq = 38, width = 1080, height = 1920 } = opts;
    let x = 0, y = 0, zoom = 1, roll = 0;

    if (keyframes && keyframes.length > 0) {
      let idx = 0;
      if (localT <= keyframes[0].t) idx = 0;
      else if (localT >= keyframes[keyframes.length - 1].t) idx = Math.max(0, keyframes.length - 2);
      else {
        for (let i = 0; i < keyframes.length - 1; i++) {
          if (localT >= keyframes[i].t && localT <= keyframes[i + 1].t) {
            idx = i;
            break;
          }
        }
      }
      const k0 = keyframes[idx];
      const k1 = keyframes[Math.min(keyframes.length - 1, idx + 1)];
      const segDur = k1.t - k0.t;
      const easeName = k1.ease || 'inOutCubic';
      const useAutoRamp =
        opts.autoSpeedRamp !== false &&
        k0 !== k1 &&
        segDur >= 1.3 &&
        easeName !== 'linear' &&
        easeName !== 'whip';
      const u = k0 === k1 || segDur <= 0 ? 0 : clamp01((localT - k0.t) / segDur);
      const fn = ease2D[easeName] || ease2D.inOutCubic;
      const rawP = fn(u);
      const p =
        k0 === k1
          ? 0
          : keyframes.length === 2 && useAutoRamp && segDur >= 2.0
            ? autoSpeedRamp2D(u)
            : easeName === 'outCubic' && segDur >= 1.2
              ? 0.65 * rawP + 0.35 * u
              : rawP;
      x = lerp(k0.x ?? 0, k1.x ?? 0, p);
      y = lerp(k0.y ?? 0, k1.y ?? 0, p);
      zoom = lerp(k0.zoom ?? 1, k1.zoom ?? 1, p);

      // 2.5B Tarih sahnelerinin duragan kalmasini onleyen sinematik pan + speed-ramp zoom vurusu!
      if (useAutoRamp) {
        const isLong = segDur >= 3.4;
        const b1 = ease2D.smoothstep(clamp01((u - (isLong ? 0.26 : 0.38)) / 0.15));
        const b2 = isLong ? ease2D.smoothstep(clamp01((u - 0.64) / 0.15)) : 0;
        const settle = 1 - 0.32 * ease2D.smoothstep(clamp01((u - 0.80) / 0.20));
        const snapEnv = (isLong ? 0.55 * b1 + 0.68 * b2 : b1) * settle;
        const zSign = (k1.zoom ?? 1) < (k0.zoom ?? 1) ? -1 : 1;
        zoom += zSign * 0.145 * snapEnv;

        const rawPanSpeed = Math.abs((k1.x ?? 0) - (k0.x ?? 0)) / Math.max(0.3, segDur);
        if (rawPanSpeed < 78) {
          const dirSign = (idx + Math.round(Math.abs(k0.x ?? 0) + k1.t * 5)) % 2 === 0 ? 1 : -1;
          const isLastSeg = idx >= keyframes.length - 2;
          const sweepProfile =
            keyframes.length === 2 || isLastSeg
              ? (u - 0.5) * 2.0
              : Math.sin(u * Math.PI);
          const amp = Math.min(138, (78 - rawPanSpeed) * Math.min(2.35, segDur * 0.80));
          x += (sweepProfile * 0.68 + (b1 - 0.5) * 0.60) * amp * dirSign;
          y += Math.sin(u * Math.PI) * 28 * -dirSign;
        }
      }
      roll = lerp(k0.roll ?? 0, k1.roll ?? 0, p);
    }

    if (drift > 0) {
      const pxDrift = Math.max(30, drift * 6.4);
      x += (Math.sin(localT * 1.82) * 0.72 + Math.sin(localT * 3.35) * 0.28) * pxDrift;
      y += (Math.cos(localT * 1.42) * 0.68 + Math.sin(localT * 2.75) * 0.22) * pxDrift * 0.74;
      zoom += Math.sin(localT * 1.55 + 0.6) * 0.026;
      roll += Math.sin(localT * 1.15) * 0.0046;
    }
    if (shake > 0) {
      x += Math.sin(localT * shakeFreq * 1.17) * shake;
      y += Math.cos(localT * shakeFreq * 0.93) * shake * 0.85;
      roll += Math.sin(localT * shakeFreq * 0.77) * (shake / 1600);
    }

    return new TarihCamera2D({ x, y, zoom, roll, width, height });
  }

  /**
   * 2.5B derinlikli katman transformu uygular (parallax: 0.25 arka plan, 1.0 ana sahne, 1.25 on plan).
   */
  beginLayer(ctx, parallax = 1.0) {
    ctx.save();
    const cx = this.width * 0.5;
    const cy = this.height * 0.5;
    const effP = 0.64 + 0.36 * parallax;
    const layerZoom = 1 + (this.zoom - 1) * (0.62 + 0.38 * parallax);
    ctx.translate(cx, cy);
    if (this.roll) ctx.rotate(this.roll * (0.55 + 0.45 * parallax));
    ctx.scale(layerZoom, layerZoom);
    ctx.translate(-cx - this.x * effP, -cy - this.y * effP);
  }

  endLayer(ctx) {
    ctx.restore();
  }
}

// ============================================================================
// EL CIZIMI CEL-SHADED CIZIM PRIMITIFLERI
// ============================================================================

/**
 * Herhangi bir 2B yolu referanstaki el cizimi cel-shaded teknikle boyar:
 * 1) Taban renk (veya yumusak gradyan)
 * 2) Kirpma icinde cel golge bandi + opsiyonel aydinlik kenar
 * 3) Kalin yuvarlatilmis sicak koyu murekkep konturu (#1c1411)
 */
export function celShape(ctx, pathFn, opts = {}) {
  const {
    fill = '#c8b89a',
    fill2 = null,
    shadow = null,
    shadowOffset = [14, 14],
    highlight = null,
    highlightOffset = [-10, -10],
    lineWidth = 7.5,
    ink = INK,
    bounds = null, // [x, y, w, h] gradyan icin
  } = opts;

  ctx.save();
  ctx.beginPath();
  pathFn(ctx);

  // 1. Taban dolgu
  let baseFill = fill;
  if (fill2 && bounds) {
    const g = ctx.createLinearGradient(bounds[0], bounds[1], bounds[0] + bounds[2], bounds[1] + bounds[3]);
    g.addColorStop(0, fill);
    g.addColorStop(1, fill2);
    baseFill = g;
  }
  ctx.fillStyle = baseFill;
  ctx.fill();

  // 2. Ic cel golge ve parlama (sekil icine kirpilarak)
  if (shadow || highlight) {
    ctx.save();
    ctx.clip();

    if (shadow) {
      // Tum kirpilmis alani golgele, sonra isik yonune kaydirilmis taban renkle kes!
      ctx.save();
      ctx.fillStyle = shadow;
      if (bounds) {
        ctx.fillRect(bounds[0] - 40, bounds[1] - 40, bounds[2] + 80, bounds[3] + 80);
      } else {
        ctx.fillRect(-2000, -2000, 4000, 4000);
      }
      ctx.translate(-shadowOffset[0], -shadowOffset[1]);
      ctx.beginPath();
      pathFn(ctx);
      ctx.fillStyle = baseFill;
      ctx.fill();
      ctx.restore();
    }

    if (highlight) {
      ctx.save();
      ctx.translate(highlightOffset[0], highlightOffset[1]);
      ctx.strokeStyle = highlight;
      ctx.lineWidth = Math.max(6, lineWidth * 1.4);
      ctx.globalAlpha = 0.32;
      ctx.beginPath();
      pathFn(ctx);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  // 3. Kalin murekkep kontur
  if (lineWidth > 0) {
    ctx.beginPath();
    pathFn(ctx);
    ctx.strokeStyle = ink;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
  ctx.restore();
}

export function roundRectPath(ctx, x, y, w, h, r = 14) {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

export function drawSoftGroundShadow(ctx, x, y, rx, ry, alpha = 0.28) {
  ctx.save();
  const g = ctx.createRadialGradient(x, y, rx * 0.1, x, y, rx);
  g.addColorStop(0, `rgba(24, 16, 12, ${alpha})`);
  g.addColorStop(0.75, `rgba(24, 16, 12, ${alpha * 0.65})`);
  g.addColorStop(1, 'rgba(24, 16, 12, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawVolumetricBeam(ctx, x1, y1, x2, y2, w1, w2, color = 'rgba(255, 240, 198, 0.17)') {
  ctx.save();
  const g = ctx.createLinearGradient(x1, y1, x2, y2);
  g.addColorStop(0, color);
  g.addColorStop(0.75, color.replace(/[\d.]+\)$/, '0.07)'));
  g.addColorStop(1, 'rgba(255, 240, 198, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x1 - w1 * 0.5, y1);
  ctx.lineTo(x1 + w1 * 0.5, y1);
  ctx.lineTo(x2 + w2 * 0.5, y2);
  ctx.lineTo(x2 - w2 * 0.5, y2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawAtmosphereOverlay(ctx, w, h, opts = {}) {
  const { tint = null, tintAlpha = 0, vignette = 0.24, warmTop = 0.0 } = opts;
  ctx.save();
  if (tint && tintAlpha > 0) {
    ctx.fillStyle = tint;
    ctx.globalAlpha = tintAlpha;
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 1;
  }
  if (warmTop > 0) {
    const tg = ctx.createLinearGradient(0, 0, 0, h * 0.45);
    tg.addColorStop(0, `rgba(255, 190, 110, ${warmTop})`);
    tg.addColorStop(1, 'rgba(255, 190, 110, 0)');
    ctx.fillStyle = tg;
    ctx.fillRect(0, 0, w, h * 0.45);
  }
  if (vignette > 0) {
    const vg = ctx.createRadialGradient(w * 0.5, h * 0.48, w * 0.26, w * 0.5, h * 0.5, h * 0.76);
    vg.addColorStop(0, 'rgba(20, 14, 10, 0)');
    vg.addColorStop(0.7, `rgba(20, 14, 10, ${vignette * 0.35})`);
    vg.addColorStop(1, `rgba(18, 11, 8, ${vignette})`);
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.restore();
}

// ============================================================================
// EL CIZIMI TARİHİ KUKLA KARAKTER MOTORU (Referans Beyaz Kafali Storybook Stil)
// ============================================================================

function drawHand(ctx, x, y, angle = 0, scale = 1, flipX = 1, pose = 'open') {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flipX, 1);
  ctx.rotate(angle);
  const s = scale;

  celShape(
    ctx,
    (c) => {
      if (pose === 'fist') {
        c.ellipse(0, 0, 26 * s, 23 * s, 0, 0, Math.PI * 2);
      } else if (pose === 'point') {
        // Isaret parmagi yukari/ileri uzanan el (tarih-ornek-1_f6.png gibi!)
        c.moveTo(-18 * s, 14 * s);
        c.quadraticCurveTo(-24 * s, -8 * s, -10 * s, -22 * s);
        c.lineTo(14 * s, -34 * s);
        c.quadraticCurveTo(25 * s, -34 * s, 21 * s, -20 * s);
        c.lineTo(10 * s, -10 * s);
        c.quadraticCurveTo(26 * s, -6 * s, 24 * s, 6 * s);
        c.quadraticCurveTo(22 * s, 20 * s, 4 * s, 22 * s);
        c.quadraticCurveTo(-12 * s, 24 * s, -18 * s, 14 * s);
        c.closePath();
      } else {
        // 4 parmakli sevimli el cizimi beyaz eldiven/el (tarih-ornek-1_f1 & f3!)
        c.moveTo(-20 * s, 10 * s);
        c.quadraticCurveTo(-24 * s, -12 * s, -12 * s, -20 * s);
        // Basparmak
        c.quadraticCurveTo(-4 * s, -28 * s, 4 * s, -18 * s);
        // Parmaklar
        c.quadraticCurveTo(18 * s, -24 * s, 24 * s, -12 * s);
        c.quadraticCurveTo(30 * s, -2 * s, 24 * s, 6 * s);
        c.quadraticCurveTo(24 * s, 18 * s, 12 * s, 20 * s);
        c.quadraticCurveTo(-8 * s, 24 * s, -20 * s, 10 * s);
        c.closePath();
      }
    },
    {
      fill: PALETTE.headWhite,
      shadow: PALETTE.headShadow,
      shadowOffset: [7 * s, 8 * s],
      lineWidth: 6.5 * s,
      bounds: [-30 * s, -38 * s, 64 * s, 64 * s],
    }
  );

  // Parmak ayrim cizgileri
  if (pose !== 'fist') {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.0 * s;
    ctx.beginPath();
    ctx.moveTo(8 * s, -8 * s);
    ctx.lineTo(20 * s, -6 * s);
    ctx.moveTo(8 * s, 3 * s);
    ctx.lineTo(20 * s, 5 * s);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSleeveArm(ctx, sx, sy, ex, ey, hx, hy, color, shadowColor, cuffColor, scale = 1, handPose = 'open', propFn = null) {
  const s = scale;
  const wUpper = 56 * s;
  const wElbow = 52 * s;
  const wWrist = 38 * s;

  // Plump, organic curved storybook sleeve (tarih-ornek-1_f3 & f6 stili!)
  const ang1 = Math.atan2(ey - sy, ex - sx);
  const ang2 = Math.atan2(hy - ey, hx - ex);
  const n1x = -Math.sin(ang1), n1y = Math.cos(ang1);
  const n2x = -Math.sin(ang2), n2y = Math.cos(ang2);
  const m1x = lerp(sx, ex, 0.5), m1y = lerp(sy, ey, 0.5);

  celShape(
    ctx,
    (c) => {
      c.moveTo(sx + n1x * wUpper * 0.5, sy + n1y * wUpper * 0.5);
      c.quadraticCurveTo(m1x + n1x * wUpper * 0.55, m1y + n1y * wUpper * 0.55, ex + n1x * wElbow * 0.5, ey + n1y * wElbow * 0.5);
      c.quadraticCurveTo(lerp(ex, hx, 0.5) + n2x * wElbow * 0.45, lerp(ey, hy, 0.5) + n2y * wElbow * 0.45, hx + n2x * wWrist * 0.5, hy + n2y * wWrist * 0.5);
      c.lineTo(hx - n2x * wWrist * 0.5, hy - n2y * wWrist * 0.5);
      c.quadraticCurveTo(lerp(ex, hx, 0.5) - n2x * wElbow * 0.45, lerp(ey, hy, 0.5) - n2y * wElbow * 0.45, ex - n1x * wElbow * 0.5, ey - n1y * wElbow * 0.5);
      c.quadraticCurveTo(m1x - n1x * wUpper * 0.55, m1y - n1y * wUpper * 0.55, sx - n1x * wUpper * 0.5, sy - n1y * wUpper * 0.5);
      c.closePath();
    },
    {
      fill: color,
      shadow: shadowColor,
      shadowOffset: [11 * s, 11 * s],
      lineWidth: 7.8 * s,
      bounds: [Math.min(sx, ex, hx) - 70, Math.min(sy, ey, hy) - 70, 300 * s, 300 * s],
    }
  );

  // Dirsek kumas kirisikligi
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.2 * s;
  ctx.beginPath();
  ctx.moveTo(ex - n1x * 10 * s, ey - n1y * 10 * s);
  ctx.lineTo(ex + n1x * 12 * s, ey + n1y * 12 * s);
  ctx.stroke();

  // Manset (cuff)
  if (cuffColor) {
    const cx = lerp(ex, hx, 0.78);
    const cy = lerp(ey, hy, 0.78);
    celShape(
      ctx,
      (c) => {
        c.moveTo(cx + n2x * (wWrist * 0.62), cy + n2y * (wWrist * 0.62));
        c.lineTo(hx + n2x * (wWrist * 0.60), hy + n2y * (wWrist * 0.60));
        c.lineTo(hx - n2x * (wWrist * 0.60), hy - n2y * (wWrist * 0.60));
        c.lineTo(cx - n2x * (wWrist * 0.62), cy - n2y * (wWrist * 0.62));
        c.closePath();
      },
      {
        fill: cuffColor,
        shadow: 'rgba(20,14,10,0.22)',
        shadowOffset: [5 * s, 5 * s],
        lineWidth: 6.5 * s,
      }
    );
  }

  // Elde tutulan obje (varsa elin arkasinda veya icinde ciz)
  if (typeof propFn === 'function') {
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(ang2);
    propFn(ctx, s);
    ctx.restore();
  }

  // Beyaz el
  drawHand(ctx, hx + Math.cos(ang2) * 14 * s, hy + Math.sin(ang2) * 14 * s, ang2, s * 1.05, 1, handPose);
}

function drawTorso(ctx, costume, colors, scale = 1, facing = 0) {
  const s = scale;
  const base = colors.robe || PALETTE.craftsmanOlive;
  const dark = colors.robeDark || PALETTE.craftsmanOliveDark;
  const accent = colors.accent || PALETTE.ottomanGold;
  const accentDark = colors.accentDark || PALETTE.ottomanGoldDark;
  const sash = colors.sash || '#e4d8c0';
  const shift = facing * 18 * s;

  // Bacaklar / cizmeler (govdenin altinda)
  const legSpread = 42 * s;
  for (const side of [-1, 1]) {
    const lx = side * legSpread;
    celShape(
      ctx,
      (c) => {
        roundRectPath(c, lx - 24 * s, 212 * s, 48 * s, 64 * s, 18 * s);
      },
      {
        fill: colors.boots || '#4a3326',
        shadow: '#2b1b13',
        shadowOffset: [8 * s, 6 * s],
        lineWidth: 7 * s,
        bounds: [lx - 26 * s, 210 * s, 52 * s, 68 * s],
      }
    );
  }

  // Ana tombul tarihi govde (kaftan / tunik / pelerinli cucce-sevimli oran!)
  celShape(
    ctx,
    (c) => {
      c.moveTo(-76 * s, 16 * s);
      c.quadraticCurveTo(-116 * s, 118 * s, -108 * s, 224 * s);
      c.quadraticCurveTo(0, 248 * s, 108 * s, 224 * s);
      c.quadraticCurveTo(116 * s, 118 * s, 76 * s, 16 * s);
      c.quadraticCurveTo(0, -4 * s, -76 * s, 16 * s);
      c.closePath();
    },
    {
      fill: base,
      shadow: dark,
      shadowOffset: [24 * s, 16 * s],
      lineWidth: 8.2 * s,
      bounds: [-120 * s, -10 * s, 240 * s, 265 * s],
    }
  );

  // Kostum ozel detaylari (ic kumas, kurk yaka, kusak, caprazlar, zirh)
  if (costume === 'sultan_kaftan') {
    // Ic beyaz/altin gomlek acikligi + altin caprastlar (Fatih Sultan Mehmet kaftani!)
    celShape(
      ctx,
      (c) => {
        c.moveTo(shift - 26 * s, 16 * s);
        c.lineTo(shift + 26 * s, 16 * s);
        c.lineTo(shift + 34 * s, 232 * s);
        c.lineTo(shift - 34 * s, 232 * s);
        c.closePath();
      },
      { fill: '#e8d8b0', shadow: '#bfa979', shadowOffset: [10 * s, 0], lineWidth: 5.5 * s, bounds: [shift - 40 * s, 14 * s, 80 * s, 220 * s] }
    );
    // Altin sirmali kaftan seritleri
    for (let row = 0; row < 4; row++) {
      const ry = (64 + row * 34) * s;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 7 * s;
      ctx.beginPath();
      ctx.moveTo(shift - 46 * s, ry);
      ctx.lineTo(shift + 46 * s, ry);
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.2 * s;
      ctx.strokeRect(shift - 46 * s, ry - 4 * s, 92 * s, 8 * s);
    }
    // Koyu samur kurk yaka!
    celShape(
      ctx,
      (c) => {
        c.moveTo(-84 * s, 12 * s);
        c.quadraticCurveTo(0, 68 * s, 84 * s, 12 * s);
        c.quadraticCurveTo(96 * s, 44 * s, 68 * s, 64 * s);
        c.quadraticCurveTo(0, 92 * s, -68 * s, 64 * s);
        c.quadraticCurveTo(-96 * s, 44 * s, -84 * s, 12 * s);
        c.closePath();
      },
      { fill: '#4e3528', shadow: '#2d1c14', shadowOffset: [10 * s, 10 * s], lineWidth: 6.8 * s, bounds: [-96 * s, 8 * s, 192 * s, 90 * s] }
    );
    // Kemer / kusak
    celShape(
      ctx,
      (c) => roundRectPath(c, -96 * s, 148 * s, 192 * s, 28 * s, 10 * s),
      { fill: accent, shadow: accentDark, shadowOffset: [8 * s, 8 * s], lineWidth: 5.5 * s, bounds: [-98 * s, 146 * s, 196 * s, 32 * s] }
    );
  } else if (costume === 'byzantine_robe') {
    // Bizans imparatorluk altin islemeli loros (capraz/dik serit + murevherler!)
    celShape(
      ctx,
      (c) => {
        c.moveTo(shift - 30 * s, 10 * s);
        c.lineTo(shift + 30 * s, 10 * s);
        c.lineTo(shift + 38 * s, 232 * s);
        c.lineTo(shift - 38 * s, 232 * s);
        c.closePath();
      },
      { fill: accent, shadow: accentDark, shadowOffset: [10 * s, 6 * s], lineWidth: 6 * s, bounds: [shift - 40 * s, 8 * s, 80 * s, 228 * s] }
    );
    // Loros uzeri kare mucevher desenleri
    for (let r = 0; r < 4; r++) {
      const ry = (46 + r * 44) * s;
      ctx.fillStyle = r % 2 === 0 ? '#b62b38' : '#2d6ea3';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.5 * s;
      ctx.beginPath();
      ctx.arc(shift, ry, 10 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    // Omuzdan dusen altin yakalik (maniakion)
    celShape(
      ctx,
      (c) => {
        c.moveTo(-80 * s, 10 * s);
        c.quadraticCurveTo(0, 56 * s, 80 * s, 10 * s);
        c.lineTo(84 * s, 38 * s);
        c.quadraticCurveTo(0, 82 * s, -84 * s, 38 * s);
        c.closePath();
      },
      { fill: '#e0b34c', shadow: '#a67b24', shadowOffset: [8 * s, 8 * s], lineWidth: 6 * s, bounds: [-88 * s, 8 * s, 176 * s, 76 * s] }
    );
  } else if (costume === 'janissary_coat') {
    // Yeniceri dolamasi + kalin bel kusagi + altin dugmeler
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5.5 * s;
    ctx.beginPath();
    ctx.moveTo(shift, 22 * s);
    ctx.lineTo(shift - 6 * s, 228 * s);
    ctx.stroke();
    // Beyaz ic yaka
    celShape(
      ctx,
      (c) => {
        c.moveTo(-42 * s, 10 * s);
        c.lineTo(shift, 56 * s);
        c.lineTo(42 * s, 10 * s);
        c.closePath();
      },
      { fill: '#eee6d4', shadow: '#c5bba6', shadowOffset: [6 * s, 6 * s], lineWidth: 5.5 * s, bounds: [-46 * s, 8 * s, 92 * s, 52 * s] }
    );
    // Genis kumas kusak + toka
    celShape(
      ctx,
      (c) => roundRectPath(c, -98 * s, 136 * s, 196 * s, 36 * s, 12 * s),
      { fill: sash, shadow: '#9f2a2a', shadowOffset: [8 * s, 8 * s], lineWidth: 6 * s, bounds: [-100 * s, 134 * s, 200 * s, 40 * s] }
    );
    celShape(
      ctx,
      (c) => roundRectPath(c, shift - 20 * s, 140 * s, 40 * s, 28 * s, 6 * s),
      { fill: PALETTE.ottomanGold, shadow: PALETTE.ottomanGoldDark, shadowOffset: [4 * s, 4 * s], lineWidth: 4.5 * s }
    );
  } else if (costume === 'byzantine_armor') {
    // Muhafiz zırh plakası + çapraz deri kayış + kemer
    celShape(
      ctx,
      (c) => roundRectPath(c, -74 * s, 24 * s, 148 * s, 118 * s, 26 * s),
      { fill: '#8a8d8e', shadow: '#5b5e61', shadowOffset: [14 * s, 12 * s], lineWidth: 6.2 * s, bounds: [-78 * s, 20 * s, 156 * s, 126 * s] }
    );
    // Zirh yatay cizgileri
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4 * s;
    for (const yOff of [64, 98]) {
      ctx.beginPath();
      ctx.moveTo(-66 * s, yOff * s);
      ctx.quadraticCurveTo(0, (yOff + 10) * s, 66 * s, yOff * s);
      ctx.stroke();
    }
    // Deri kemer
    celShape(
      ctx,
      (c) => roundRectPath(c, -96 * s, 140 * s, 192 * s, 28 * s, 8 * s),
      { fill: PALETTE.leather, shadow: PALETTE.leatherDark, shadowOffset: [6 * s, 6 * s], lineWidth: 5.5 * s }
    );
  } else {
    // craftsman_tunic / foundry_worker: yaka fular + deri onluk + kemer (referans tarz!)
    celShape(
      ctx,
      (c) => {
        c.moveTo(-36 * s, 12 * s);
        c.quadraticCurveTo(shift, 56 * s, 36 * s, 12 * s);
        c.lineTo(shift + 18 * s, 72 * s);
        c.lineTo(shift - 18 * s, 72 * s);
        c.closePath();
      },
      { fill: sash, shadow: '#b9ac94', shadowOffset: [6 * s, 6 * s], lineWidth: 5.5 * s, bounds: [-40 * s, 10 * s, 80 * s, 66 * s] }
    );
    // Deri usta onlugu
    celShape(
      ctx,
      (c) => {
        c.moveTo(-66 * s, 64 * s);
        c.lineTo(66 * s, 64 * s);
        c.lineTo(80 * s, 224 * s);
        c.quadraticCurveTo(0, 238 * s, -80 * s, 224 * s);
        c.closePath();
      },
      { fill: colors.apron || PALETTE.leather, shadow: PALETTE.leatherDark, shadowOffset: [16 * s, 12 * s], lineWidth: 6.2 * s, bounds: [-84 * s, 60 * s, 168 * s, 180 * s] }
    );
    // Kemer + toka
    celShape(
      ctx,
      (c) => roundRectPath(c, -94 * s, 138 * s, 188 * s, 24 * s, 8 * s),
      { fill: '#3d2618', shadow: '#22140c', shadowOffset: [5 * s, 5 * s], lineWidth: 5.2 * s }
    );
    celShape(
      ctx,
      (c) => roundRectPath(c, shift - 16 * s, 136 * s, 32 * s, 28 * s, 5 * s),
      { fill: PALETTE.ottomanGold, shadow: PALETTE.ottomanGoldDark, shadowOffset: [4 * s, 4 * s], lineWidth: 4.5 * s }
    );
  }

  // Kumas kirisiklik cizgileri (el cizimi derinlik!)
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.2 * s;
  ctx.beginPath();
  ctx.moveTo(-58 * s, 188 * s);
  ctx.quadraticCurveTo(-52 * s, 206 * s, -58 * s, 222 * s);
  ctx.moveTo(46 * s, 192 * s);
  ctx.quadraticCurveTo(52 * s, 208 * s, 48 * s, 222 * s);
  ctx.stroke();
}

function drawBackHairOrDrape(ctx, headgear, hairColor, hairDark, scale = 1, facing = 0) {
  const s = scale;
  if (headgear === 'engineer_hair' || headgear === 'flowing_hair') {
    // Omuzlara inen asimetrik dalgali el cizimi arka sac bukleleri (tarih-ornek-1_f3 & f6!)
    celShape(
      ctx,
      (c) => {
        c.moveTo(-114 * s, -94 * s);
        c.bezierCurveTo(-158 * s, -30 * s, -156 * s, 28 * s, -172 * s, 44 * s);
        c.quadraticCurveTo(-132 * s, 76 * s, -88 * s, 48 * s);
        c.lineTo(86 * s, 48 * s);
        c.quadraticCurveTo(136 * s, 78 * s, 168 * s, 38 * s);
        c.bezierCurveTo(148 * s, 14 * s, 154 * s, -34 * s, 114 * s, -94 * s);
        c.closePath();
      },
      { fill: hairColor, shadow: hairDark, shadowOffset: [18 * s, 16 * s], lineWidth: 8 * s, bounds: [-176 * s, -96 * s, 352 * s, 180 * s] }
    );
  } else if (headgear === 'janissary_bork') {
    // Yeniceri borkunun arkadan sarkan beyaz kece yatirmasi!
    const dir = facing >= 0 ? -1 : 1;
    celShape(
      ctx,
      (c) => {
        c.moveTo(dir * 40 * s, -135 * s);
        c.quadraticCurveTo(dir * 138 * s, -90 * s, dir * 134 * s, 55 * s);
        c.quadraticCurveTo(dir * 92 * s, 74 * s, dir * 56 * s, 48 * s);
        c.lineTo(dir * 32 * s, -75 * s);
        c.closePath();
      },
      { fill: '#f3eee2', shadow: '#cfc6b6', shadowOffset: [10 * s, 10 * s], lineWidth: 7 * s, bounds: [-145 * s, -140 * s, 290 * s, 220 * s] }
    );
  }
}

function drawFaceFeatures(ctx, opts) {
  const {
    expression = 'neutral',
    facialHair = 'none',
    hairColor = '#4c3424',
    hairDark = '#2d1d13',
    facing = 0,
    scale = 1,
    t = 0,
    talking = false,
    sweat = false,
    seed = 1,
  } = opts;

  const s = scale;
  const fx = facing * 32 * s;
  const eyeY = -68 * s;
  const eyeSep = 44 * s;
  const lx = fx - eyeSep;
  const rx = fx + eyeSep * (1 - Math.abs(facing) * 0.16);

  // Deterministik goz kirpma (her ~3.6 sn'de 0.12 sn)
  const blinkPhase = (t + seed * 0.73) % 3.6;
  const isBlinking = blinkPhase > 3.48 && expression !== 'shocked' && expression !== 'angry';

  // --- GOZLER ---
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.fillStyle = INK;

  if (isBlinking || expression === 'happy_closed') {
    ctx.lineWidth = 6 * s;
    for (const ex of [lx, rx]) {
      ctx.beginPath();
      ctx.arc(ex, eyeY + 4 * s, 14 * s, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }
  } else if (expression === 'shocked' || expression === 'worried' || expression === 'scared') {
    // Referans tarih-ornek-1_f1 & tarih-ornek-2_f1: beyaz buyuk oval gozler + kucuk siyah goz bebegi!
    for (const ex of [lx, rx]) {
      ctx.fillStyle = '#ffffff';
      ctx.lineWidth = 5.5 * s;
      ctx.beginPath();
      ctx.ellipse(ex, eyeY, 17 * s, 20 * s, ex === lx ? -0.15 : 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(ex + facing * 3 * s, eyeY + 1 * s, 4.8 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Referans tarih-ornek-1_f3 & f6: egik koyu oval gozler + sevimli alt goz kapagi cizgisi!
    const eyH = expression === 'suspicious' || expression === 'smug' ? 9.5 * s : 12.5 * s;
    for (const [idx, ex] of [lx, rx].entries()) {
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.ellipse(ex, eyeY, 16 * s, eyH, idx === 0 ? -0.12 : 0.12, 0, Math.PI * 2);
      ctx.fill();

      // Alt goz cizgisi (yas/karakter/sevimlilik!)
      ctx.lineWidth = 3.2 * s;
      ctx.beginPath();
      ctx.arc(ex, eyeY + 6 * s, 14 * s, 0.25, Math.PI - 0.25);
      ctx.stroke();
    }
  }

  // --- KASLAR ---
  ctx.lineWidth = 6.2 * s;
  ctx.strokeStyle = INK;
  if (expression === 'angry' || expression === 'determined') {
    ctx.beginPath();
    ctx.moveTo(lx - 18 * s, eyeY - 26 * s);
    ctx.lineTo(lx + 18 * s, eyeY - 12 * s);
    ctx.moveTo(rx + 18 * s, eyeY - 26 * s);
    ctx.lineTo(rx - 18 * s, eyeY - 12 * s);
    ctx.stroke();
  } else if (expression === 'worried' || expression === 'sad' || expression === 'scared') {
    ctx.beginPath();
    ctx.moveTo(lx - 18 * s, eyeY - 16 * s);
    ctx.lineTo(lx + 14 * s, eyeY - 28 * s);
    ctx.moveTo(rx + 18 * s, eyeY - 16 * s);
    ctx.lineTo(rx - 14 * s, eyeY - 28 * s);
    ctx.stroke();
  } else if (expression === 'suspicious' || expression === 'thinking') {
    ctx.beginPath();
    ctx.moveTo(lx - 18 * s, eyeY - 22 * s);
    ctx.lineTo(lx + 18 * s, eyeY - 16 * s);
    ctx.moveTo(rx - 16 * s, eyeY - 28 * s);
    ctx.quadraticCurveTo(rx, eyeY - 36 * s, rx + 18 * s, eyeY - 24 * s);
    ctx.stroke();
  } else if (expression === 'smug') {
    ctx.beginPath();
    ctx.moveTo(lx - 16 * s, eyeY - 20 * s);
    ctx.lineTo(lx + 16 * s, eyeY - 16 * s);
    ctx.moveTo(rx - 16 * s, eyeY - 26 * s);
    ctx.lineTo(rx + 18 * s, eyeY - 20 * s);
    ctx.stroke();
  } else if (expression === 'shocked') {
    ctx.beginPath();
    ctx.arc(lx, eyeY - 24 * s, 14 * s, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(rx, eyeY - 24 * s, 14 * s, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  }

  // --- AGIZ ---
  const mx = fx;
  const my = -36 * s;
  const talkOpen = talking ? Math.abs(Math.sin(t * 16 + seed)) : 0;

  if (talking && talkOpen > 0.35) {
    // Konusan acik agiz (pembe dil + koyu ic)
    ctx.fillStyle = '#5c1d1d';
    ctx.lineWidth = 5.5 * s;
    ctx.beginPath();
    ctx.ellipse(mx, my + 4 * s, 16 * s, (8 + talkOpen * 11) * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#df8a8a';
    ctx.beginPath();
    ctx.ellipse(mx, my + (10 + talkOpen * 4) * s, 10 * s, 5 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (expression === 'happy' || expression === 'smug' || expression === 'happy_closed') {
    ctx.lineWidth = 5.8 * s;
    ctx.beginPath();
    ctx.arc(mx, my - 6 * s, 18 * s, 0.25, Math.PI - 0.25);
    ctx.stroke();
  } else if (expression === 'angry' || expression === 'scared') {
    // Referans tarih-ornek-1_f1: sikili beyaz disli agiz!
    ctx.fillStyle = '#ffffff';
    ctx.lineWidth = 5.2 * s;
    ctx.beginPath();
    roundRectPath(ctx, mx - 24 * s, my - 10 * s, 48 * s, 24 * s, 9 * s);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 3.5 * s;
    ctx.beginPath();
    ctx.moveTo(mx - 20 * s, my + 2 * s);
    ctx.lineTo(mx + 20 * s, my + 2 * s);
    ctx.stroke();
  } else if (expression === 'shocked') {
    ctx.fillStyle = '#5c1d1d';
    ctx.lineWidth = 5.5 * s;
    ctx.beginPath();
    ctx.ellipse(mx, my + 4 * s, 14 * s, 19 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (expression === 'worried') {
    // Referans tarih-ornek-2_f1: dalgali endiseli agiz!
    ctx.lineWidth = 5.5 * s;
    ctx.beginPath();
    ctx.moveTo(mx - 20 * s, my + 4 * s);
    ctx.quadraticCurveTo(mx - 10 * s, my - 7 * s, mx, my + 2 * s);
    ctx.quadraticCurveTo(mx + 10 * s, my + 10 * s, mx + 20 * s, my - 2 * s);
    ctx.stroke();
  } else if (expression === 'sad' || expression === 'determined' || expression === 'suspicious') {
    ctx.lineWidth = 5.5 * s;
    ctx.beginPath();
    ctx.arc(mx, my + 16 * s, 16 * s, Math.PI + 0.35, -0.35);
    ctx.stroke();
  } else {
    // Neutral / thinking hafif gulumseme
    ctx.lineWidth = 5.5 * s;
    ctx.beginPath();
    ctx.moveTo(mx - 13 * s, my + 2 * s);
    ctx.quadraticCurveTo(mx, my + 7 * s, mx + 14 * s, my + 1 * s);
    ctx.stroke();
  }

  // --- BIYIK & SAKAL (Referans tarih-ornek-2_f3 & f4 stili: agiz ACIKTA kalir, kus gagasi OLMAZ!) ---
  if (facialHair === 'sultan_beard' || facialHair === 'byzantine_beard' || facialHair === 'foundry_beard') {
    const bColor = facialHair === 'byzantine_beard' ? '#8c7e74' : hairColor;
    const bDark = facialHair === 'byzantine_beard' ? '#5e524a' : hairDark;
    const bDrop = facialHair === 'foundry_beard' ? 42 * s : 30 * s;
    const bTop = my + 12 * s; // Agzin ALTINDAN baslar ki agiz ifadesi %100 okunsun!
    // Cene alti sakal tutami (disli/organik tuylerle)
    celShape(
      ctx,
      (c) => {
        c.moveTo(mx - 34 * s, bTop);
        c.quadraticCurveTo(mx - 38 * s, bTop + bDrop * 0.72, mx - 14 * s, bTop + bDrop * 0.92);
        c.lineTo(mx, bTop + bDrop + 12 * s);
        c.lineTo(mx + 14 * s, bTop + bDrop * 0.92);
        c.quadraticCurveTo(mx + 38 * s, bTop + bDrop * 0.72, mx + 34 * s, bTop);
        c.quadraticCurveTo(mx + 14 * s, bTop + 10 * s, mx, bTop + 8 * s);
        c.quadraticCurveTo(mx - 14 * s, bTop + 10 * s, mx - 34 * s, bTop);
        c.closePath();
      },
      { fill: bColor, shadow: bDark, shadowOffset: [7 * s, 6 * s], lineWidth: 5.0 * s, bounds: [mx - 42 * s, bTop - 4 * s, 84 * s, bDrop + 24 * s] }
    );
    // Sakal tuy cizgileri (el cizimi doku — tarih-ornek-2_f4!)
    ctx.strokeStyle = bDark;
    ctx.lineWidth = 3.0 * s;
    ctx.beginPath();
    ctx.moveTo(mx - 12 * s, bTop + 12 * s);
    ctx.lineTo(mx - 8 * s, bTop + bDrop * 0.78);
    ctx.moveTo(mx + 12 * s, bTop + 12 * s);
    ctx.lineTo(mx + 8 * s, bTop + bDrop * 0.78);
    ctx.stroke();
  }

  if (
    facialHair === 'ottoman_mustache' ||
    facialHair === 'sultan_beard' ||
    facialHair === 'byzantine_beard' ||
    facialHair === 'craftsman_mustache' ||
    facialHair === 'foundry_beard'
  ) {
    const mColor = facialHair === 'byzantine_beard' ? '#8c7e74' : hairColor;
    const mDark = facialHair === 'byzantine_beard' ? '#5e524a' : hairDark;
    const curl = facialHair === 'ottoman_mustache' || facialHair === 'craftsman_mustache' ? 48 * s : 38 * s;
    const mY = my - 15 * s; // Agzin USTUNDE ince kivrimli biyik!
    celShape(
      ctx,
      (c) => {
        c.moveTo(mx, mY - 6 * s);
        c.quadraticCurveTo(mx - curl * 0.5, mY - 14 * s, mx - curl, mY + 8 * s);
        c.quadraticCurveTo(mx - curl * 0.55, mY + 13 * s, mx, mY + 2 * s);
        c.quadraticCurveTo(mx + curl * 0.55, mY + 13 * s, mx + curl, mY + 8 * s);
        c.quadraticCurveTo(mx + curl * 0.5, mY - 14 * s, mx, mY - 6 * s);
        c.closePath();
      },
      { fill: mColor, shadow: mDark, shadowOffset: [4 * s, 4 * s], lineWidth: 4.8 * s, bounds: [mx - curl - 5, mY - 18 * s, curl * 2 + 10, 36 * s] }
    );
  }

  // Panik ter damlasi
  if (sweat) {
    const swX = rx + 42 * s;
    const swY = eyeY - 22 * s + Math.sin(t * 7) * 4 * s;
    celShape(
      ctx,
      (c) => {
        c.moveTo(swX, swY - 20 * s);
        c.quadraticCurveTo(swX + 16 * s, swY + 4 * s, swX, swY + 14 * s);
        c.quadraticCurveTo(swX - 16 * s, swY + 4 * s, swX, swY - 20 * s);
        c.closePath();
      },
      { fill: '#7dd3fc', shadow: '#3b82f6', shadowOffset: [4 * s, 4 * s], lineWidth: 4.5 * s }
    );
  }

  ctx.restore();
}

function drawHeadgear(ctx, headgear, hairColor, hairDark, scale = 1, facing = 0) {
  const s = scale;
  const fx = facing * 14 * s;

  if (headgear === 'sultan_turban') {
    // Fatih Sultan Mehmet'in ikonik beyaz dilimli kavugu + kirmizi tac + sorguc!
    // Ust kirmizi tac
    celShape(
      ctx,
      (c) => {
        c.moveTo(fx - 54 * s, -172 * s);
        c.quadraticCurveTo(fx, -252 * s, fx + 54 * s, -172 * s);
        c.closePath();
      },
      { fill: PALETTE.ottomanCrimson, shadow: PALETTE.ottomanCrimsonDark, shadowOffset: [12 * s, 6 * s], lineWidth: 7.2 * s, bounds: [fx - 60 * s, -256 * s, 120 * s, 90 * s] }
    );
    // Beyaz sarik katlari (tombul kumas kıvrımları)
    celShape(
      ctx,
      (c) => {
        c.moveTo(-124 * s, -104 * s);
        c.bezierCurveTo(-152 * s, -170 * s, -98 * s, -222 * s, 0, -214 * s);
        c.bezierCurveTo(98 * s, -222 * s, 152 * s, -170 * s, 124 * s, -104 * s);
        c.quadraticCurveTo(0, -138 * s, -124 * s, -104 * s);
        c.closePath();
      },
      { fill: '#f7f3ea', shadow: '#cfc6b8', shadowOffset: [20 * s, 14 * s], lineWidth: 7.8 * s, bounds: [-156 * s, -226 * s, 312 * s, 130 * s] }
    );
    // Sarik katlama cizgileri
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.5 * s;
    ctx.beginPath();
    ctx.moveTo(-98 * s, -126 * s);
    ctx.quadraticCurveTo(-24 * s, -178 * s, 62 * s, -204 * s);
    ctx.moveTo(98 * s, -126 * s);
    ctx.quadraticCurveTo(24 * s, -176 * s, -54 * s, -202 * s);
    ctx.moveTo(-116 * s, -158 * s);
    ctx.quadraticCurveTo(0, -148 * s, 116 * s, -158 * s);
    ctx.stroke();

    // Altin mucevherli sorguc + tuy!
    celShape(
      ctx,
      (c) => {
        c.moveTo(fx + 2 * s, -170 * s);
        c.quadraticCurveTo(fx + 28 * s, -242 * s, fx + 8 * s, -276 * s);
        c.quadraticCurveTo(fx - 14 * s, -240 * s, fx - 4 * s, -170 * s);
        c.closePath();
      },
      { fill: '#f8f5ef', shadow: '#c5beb2', shadowOffset: [5 * s, 4 * s], lineWidth: 5.5 * s }
    );
    celShape(
      ctx,
      (c) => c.ellipse(fx, -162 * s, 16 * s, 21 * s, 0, 0, Math.PI * 2),
      { fill: PALETTE.ottomanGold, shadow: PALETTE.ottomanGoldDark, shadowOffset: [4 * s, 4 * s], lineWidth: 5 * s }
    );
    ctx.fillStyle = '#c4242b';
    ctx.beginPath();
    ctx.arc(fx, -162 * s, 7 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (headgear === 'byzantine_crown') {
    // Bizans Imparatorluk taci (kubbeli altin stemma + inci sarkitlar + yan sac bukleleri — tarih-ornek-1_f3 gibi!)
    // Yan sac bukleleri
    for (const side of [-1, 1]) {
      celShape(
        ctx,
        (c) => {
          c.arc(side * 102 * s, -72 * s, 24 * s, 0, Math.PI * 2);
          c.arc(side * 106 * s, -40 * s, 22 * s, 0, Math.PI * 2);
        },
        { fill: '#8a7e76', shadow: '#5e544d', shadowOffset: [6 * s, 6 * s], lineWidth: 6 * s }
      );
    }
    // Tac kubbesi (koyu bordo kadife + altin seritler)
    celShape(
      ctx,
      (c) => {
        c.moveTo(-98 * s, -124 * s);
        c.bezierCurveTo(-114 * s, -228 * s, 114 * s, -228 * s, 98 * s, -124 * s);
        c.quadraticCurveTo(0, -142 * s, -98 * s, -124 * s);
        c.closePath();
      },
      { fill: '#832939', shadow: '#511722', shadowOffset: [16 * s, 10 * s], lineWidth: 7.5 * s, bounds: [-116 * s, -230 * s, 232 * s, 115 * s] }
    );
    // Altin kemerler ve alt bant
    celShape(
      ctx,
      (c) => roundRectPath(c, -104 * s, -148 * s, 208 * s, 32 * s, 10 * s),
      { fill: PALETTE.ottomanGold, shadow: PALETTE.ottomanGoldDark, shadowOffset: [8 * s, 8 * s], lineWidth: 6.5 * s, bounds: [-106 * s, -150 * s, 212 * s, 36 * s] }
    );
    // Ortadaki altin dik serit + kucuk tac alemi
    celShape(
      ctx,
      (c) => roundRectPath(c, fx - 14 * s, -214 * s, 28 * s, 70 * s, 8 * s),
      { fill: PALETTE.ottomanGold, shadow: PALETTE.ottomanGoldDark, shadowOffset: [5 * s, 4 * s], lineWidth: 5.5 * s }
    );
    // Tac uzeri mucevherler
    for (const [jx, col] of [[-62, '#2d6ea3'], [0, '#c82832'], [62, '#2d6ea3']]) {
      ctx.fillStyle = col;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4 * s;
      ctx.beginPath();
      ctx.arc(jx * s, -132 * s, 10 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    // Yan inci sarkitlari (pendilia)
    for (const side of [-1, 1]) {
      for (let p = 0; p < 3; p++) {
        ctx.fillStyle = '#f5efe2';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3.5 * s;
        ctx.beginPath();
        ctx.arc(side * 94 * s, (-108 + p * 17) * s, 6.5 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
  } else if (headgear === 'janissary_bork') {
    // Yeniceri uzun beyaz kece borku + altin kasiklik
    celShape(
      ctx,
      (c) => {
        c.moveTo(-104 * s, -110 * s);
        c.quadraticCurveTo(-114 * s, -216 * s, -48 * s, -242 * s);
        c.quadraticCurveTo(22 * s, -254 * s, 72 * s, -220 * s);
        c.quadraticCurveTo(110 * s, -182 * s, 102 * s, -110 * s);
        c.quadraticCurveTo(0, -134 * s, -104 * s, -110 * s);
        c.closePath();
      },
      { fill: '#f6f1e6', shadow: '#cbc2b2', shadowOffset: [18 * s, 12 * s], lineWidth: 7.5 * s, bounds: [-118 * s, -256 * s, 232 * s, 152 * s] }
    );
    // Alt altin serit
    celShape(
      ctx,
      (c) => roundRectPath(c, -104 * s, -136 * s, 208 * s, 26 * s, 8 * s),
      { fill: PALETTE.ottomanGold, shadow: PALETTE.ottomanGoldDark, shadowOffset: [8 * s, 6 * s], lineWidth: 6 * s }
    );
    // On altin kasiklik
    celShape(
      ctx,
      (c) => roundRectPath(c, fx - 12 * s, -206 * s, 24 * s, 78 * s, 9 * s),
      { fill: '#e0b34c', shadow: '#9f721e', shadowOffset: [5 * s, 4 * s], lineWidth: 5 * s }
    );
  } else if (headgear === 'byzantine_helmet') {
    // Bizans muhafiz bronz/demir migferi + kirmizi sorguc
    celShape(
      ctx,
      (c) => {
        c.moveTo(-112 * s, -104 * s);
        c.bezierCurveTo(-118 * s, -216 * s, 118 * s, -216 * s, 112 * s, -104 * s);
        c.quadraticCurveTo(0, -124 * s, -112 * s, -104 * s);
        c.closePath();
      },
      { fill: '#94989a', shadow: '#5e6265', shadowOffset: [18 * s, 12 * s], lineWidth: 7.5 * s, bounds: [-120 * s, -218 * s, 240 * s, 120 * s] }
    );
    // Altin serit + burun koruyucu
    celShape(
      ctx,
      (c) => roundRectPath(c, -110 * s, -126 * s, 220 * s, 22 * s, 7 * s),
      { fill: PALETTE.bronzeLight, shadow: PALETTE.bronzeDark, shadowOffset: [8 * s, 5 * s], lineWidth: 5.5 * s }
    );
    celShape(
      ctx,
      (c) => roundRectPath(c, fx - 9 * s, -114 * s, 18 * s, 44 * s, 6 * s),
      { fill: '#888c8e', shadow: '#5a5e60', shadowOffset: [4 * s, 4 * s], lineWidth: 5 * s }
    );
  } else if (headgear === 'engineer_hair' || headgear === 'flowing_hair') {
    // Referans tarih-ornek-1_f3 & f6: asimetrik dalgali on sac perçemleri + yumusak parlama!
    celShape(
      ctx,
      (c) => {
        c.moveTo(-122 * s, -68 * s);
        c.bezierCurveTo(-136 * s, -166 * s, -44 * s, -212 * s, 12 * s, -184 * s);
        c.bezierCurveTo(68 * s, -206 * s, 140 * s, -164 * s, 124 * s, -68 * s);
        c.quadraticCurveTo(106 * s, -112 * s, 74 * s, -124 * s);
        c.quadraticCurveTo(38 * s, -114 * s, 12 * s, -150 * s);
        c.quadraticCurveTo(-24 * s, -104 * s, -72 * s, -120 * s);
        c.quadraticCurveTo(-102 * s, -116 * s, -122 * s, -68 * s);
        c.closePath();
      },
      { fill: hairColor, shadow: hairDark, shadowOffset: [18 * s, 14 * s], highlight: '#a88464', lineWidth: 8.2 * s, bounds: [-140 * s, -214 * s, 280 * s, 155 * s] }
    );
    // Sac ayrim & bukle ic cizgisi
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.5 * s;
    ctx.beginPath();
    ctx.moveTo(12 * s, -184 * s);
    ctx.quadraticCurveTo(4 * s, -162 * s, 12 * s, -148 * s);
    ctx.stroke();
  } else if (headgear === 'worker_cap') {
    // Dokumhane ustasi bas ortusu / bere (tarih-ornek-1_f1!)
    celShape(
      ctx,
      (c) => {
        c.moveTo(-116 * s, -102 * s);
        c.bezierCurveTo(-116 * s, -198 * s, 108 * s, -208 * s, 118 * s, -104 * s);
        c.quadraticCurveTo(0, -132 * s, -116 * s, -102 * s);
        c.closePath();
      },
      { fill: '#8a4635', shadow: '#58291e', shadowOffset: [16 * s, 10 * s], lineWidth: 7.2 * s, bounds: [-120 * s, -206 * s, 240 * s, 112 * s] }
    );
  } else if (headgear === 'vizier_turban') {
    celShape(
      ctx,
      (c) => {
        c.moveTo(-114 * s, -104 * s);
        c.bezierCurveTo(-136 * s, -196 * s, 136 * s, -196 * s, 114 * s, -104 * s);
        c.quadraticCurveTo(0, -130 * s, -114 * s, -104 * s);
        c.closePath();
      },
      { fill: '#f2ece0', shadow: '#c5bca9', shadowOffset: [18 * s, 12 * s], lineWidth: 7.5 * s, bounds: [-138 * s, -198 * s, 276 * s, 105 * s] }
    );
    ctx.strokeStyle = PALETTE.ottomanGold;
    ctx.lineWidth = 10 * s;
    ctx.beginPath();
    ctx.moveTo(-74 * s, -124 * s);
    ctx.lineTo(54 * s, -176 * s);
    ctx.stroke();
  }
}

/**
 * Ana El Cizimi Tarihi Karakter Cizici!
 * (x, y) karakterin govde ust/boyun merkezine yakindir (ayak tabani y + 275 * scale).
 */
export function drawTarihCharacter(ctx, cfg = {}) {
  const {
    x = 540,
    y = 1000,
    scale = 1.0,
    facing = 0, // -1 sola, 0 onde, +1 saga (yumusak -0.5..0.5 destekler)
    lean = 0,
    headTilt = 0,
    expression = 'neutral',
    costume = 'craftsman_tunic',
    headgear = 'engineer_hair',
    facialHair = 'none',
    hairColor = '#664a36',
    hairDark = '#3e2b1d',
    colors = {},
    leftArm = { angle: 1.85, bend: 0.25, pose: 'open', prop: null },
    rightArm = { angle: 1.25, bend: -0.25, pose: 'open', prop: null },
    crossedArms = false,
    talking = false,
    sweat = false,
    groundShadow = true,
    t = 0,
    seed = 1,
    bobAmp = 5.0,
  } = cfg;

  const s = scale;
  const bob = Math.sin(t * 2.7 + seed * 1.4) * bobAmp * s;

  // Ekran altinda "cikmak uzere bekleyen" karakterin (orn. y=1880) kafasinin yarisinin
  // alt sinirdan (1920px) yarim kafa olarak gorunmesini engelle + yan/ust kenar kesilmesini koru!
  let safeX = x;
  let safeY = y + bob;
  if (ctx.getTransform) {
    const m = ctx.getTransform();
    const canvasW = ctx.canvas?.width || 1080;
    const canvasH = ctx.canvas?.height || 1920;
    const screenNeckY = m.b * safeX + m.d * safeY + m.f;
    if (screenNeckY > canvasH * 0.90) {
      // Govdenin tamami ekran disindaysa (alt kenarda yarim kafa kalmissa) tamamen alt sinirin altina indir
      const hideT = clamp01((screenNeckY - canvasH * 0.90) / (canvasH * 0.06));
      safeY += (hideT * hideT * (3 - 2 * hideT) * (260 * s)) / Math.max(0.5, Math.abs(m.d));
    } else {
      const headRadX = 132 * s * Math.hypot(m.a, m.b);
      const headTopOffY = 215 * s * Math.hypot(m.c, m.d);
      const screenCenterX = m.a * safeX + m.c * safeY + m.e;
      const screenTopY = screenNeckY - headTopOffY;
      const pad = 26;
      if (screenCenterX - headRadX < pad) {
        safeX += (pad - (screenCenterX - headRadX)) / Math.max(0.5, Math.abs(m.a));
      } else if (screenCenterX + headRadX > canvasW - pad) {
        safeX -= (screenCenterX + headRadX - (canvasW - pad)) / Math.max(0.5, Math.abs(m.a));
      }
      if (screenTopY < pad) {
        safeY += (pad - screenTopY) / Math.max(0.5, Math.abs(m.d));
      }
    }
  }

  ctx.save();
  ctx.translate(safeX, safeY);

  if (groundShadow) {
    drawSoftGroundShadow(ctx, 0, 272 * s - bob, 118 * s, 30 * s, 0.3);
  }

  ctx.rotate(lean);

  const sleeveCol = colors.sleeve || colors.robe || PALETTE.craftsmanOlive;
  const sleeveDark = colors.sleeveDark || colors.robeDark || PALETTE.craftsmanOliveDark;
  const cuffCol = colors.cuff || colors.accent || '#e4d8c0';

  const armLen1 = 84 * s;
  const armLen2 = 74 * s;
  const computeArmPts = (sx, sy, arm) => {
    const a1 = arm.angle ?? 1.5;
    const a2 = a1 + (arm.bend ?? 0.2);
    const ex = sx + Math.cos(a1) * armLen1;
    const ey = sy + Math.sin(a1) * armLen1;
    const hx = ex + Math.cos(a2) * armLen2;
    const hy = ey + Math.sin(a2) * armLen2;
    return { sx, sy, ex, ey, hx, hy };
  };

  // Arka kol (yonune gore hangisi arkadaysa once ciz)
  const drawLeftFirst = facing >= 0;
  if (!crossedArms) {
    if (drawLeftFirst) {
      const p = computeArmPts(-78 * s, 56 * s, leftArm);
      drawSleeveArm(ctx, p.sx, p.sy, p.ex, p.ey, p.hx, p.hy, sleeveCol, sleeveDark, cuffCol, s, leftArm.pose || 'open', leftArm.prop);
    } else {
      const p = computeArmPts(78 * s, 56 * s, rightArm);
      drawSleeveArm(ctx, p.sx, p.sy, p.ex, p.ey, p.hx, p.hy, sleeveCol, sleeveDark, cuffCol, s, rightArm.pose || 'open', rightArm.prop);
    }
  }

  // Govde & kostum
  drawTorso(ctx, costume, colors, s, facing);

  // Kafa (arka sac -> saf beyaz cel-shaded kafa -> yuz -> sapka/kavuk/tac)
  ctx.save();
  ctx.rotate(headTilt + Math.sin(t * 1.9 + seed) * 0.018);

  drawBackHairOrDrape(ctx, headgear, hairColor, hairDark, s, facing);

  // Saf beyaz yuvarlak kafa (ic yumusak gradyan + kuresel cel hilal golgesi + kalin murekkep kontur!)
  celShape(
    ctx,
    (c) => {
      c.ellipse(0, -78 * s, 116 * s, 107 * s, 0, 0, Math.PI * 2);
    },
    {
      fill: PALETTE.headWhite,
      fill2: '#e9e2dc',
      shadow: '#b8aea6',
      shadowOffset: [28 * s, 26 * s],
      highlight: '#ffffff',
      highlightOffset: [-9 * s, -9 * s],
      lineWidth: 9.0 * s,
      bounds: [-120 * s, -190 * s, 240 * s, 220 * s],
    }
  );

  drawFaceFeatures(ctx, { expression, facialHair, hairColor, hairDark, facing, scale: s, t, talking, sweat, seed });
  drawHeadgear(ctx, headgear, hairColor, hairDark, s, facing);

  ctx.restore(); // kafa sonu

  // On kol veya kollar kavusturulmus poz (tarih-ornek-2_f4.png!)
  if (crossedArms) {
    celShape(
      ctx,
      (c) => roundRectPath(c, -96 * s, 88 * s, 192 * s, 54 * s, 26 * s),
      { fill: sleeveCol, shadow: sleeveDark, shadowOffset: [10 * s, 12 * s], lineWidth: 7.2 * s, bounds: [-100 * s, 84 * s, 200 * s, 64 * s] }
    );
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5.5 * s;
    ctx.beginPath();
    ctx.moveTo(-48 * s, 116 * s);
    ctx.quadraticCurveTo(6 * s, 100 * s, 58 * s, 124 * s);
    ctx.stroke();
    drawHand(ctx, 74 * s, 110 * s, -0.35, s * 0.88, 1, 'open');
  } else if (drawLeftFirst) {
    const p = computeArmPts(78 * s, 56 * s, rightArm);
    drawSleeveArm(ctx, p.sx, p.sy, p.ex, p.ey, p.hx, p.hy, sleeveCol, sleeveDark, cuffCol, s, rightArm.pose || 'open', rightArm.prop);
  } else {
    const p = computeArmPts(-78 * s, 56 * s, leftArm);
    drawSleeveArm(ctx, p.sx, p.sy, p.ex, p.ey, p.hx, p.hy, sleeveCol, sleeveDark, cuffCol, s, leftArm.pose || 'open', leftArm.prop);
  }

  ctx.restore();
}

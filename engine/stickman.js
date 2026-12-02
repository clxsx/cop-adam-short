// engine/stickman.js — Rick's Clips 3B Cel-Shaded Kukla Motoru (v2: Kagit-Beyaz Kafa, Bezier Noodle Kollar, 3B Sac/Sapka)
import * as THREE from '../three.module.js';
import { toonMat, toonMesh, characterHeadMat, addOutline, createCanvasTexture } from './toon.js';

/**
 * Kiyafet desenini kapsul govdenin UV haritasina cizen yuksek kontrastli 2B canvas ureticisi.
 */
function buildOutfitTexture(style, opts = {}) {
  const {
    primary = '#3f84e5',
    secondary = '#1f2c4a',
    accent = '#e0352b',
    shirt = '#ffffff',
  } = opts;

  return createCanvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = primary;
    ctx.fillRect(0, 0, w, h);

    const cx = w * 0.5;
    const ink = '#11131a';

    if (style === 'suit') {
      ctx.fillStyle = primary;
      ctx.fillRect(0, 0, w, h);

      // Beyaz gomlek V
      ctx.fillStyle = shirt;
      ctx.beginPath();
      ctx.moveTo(cx - 60, 0);
      ctx.lineTo(cx + 60, 0);
      ctx.lineTo(cx, 188);
      ctx.closePath();
      ctx.fill();

      // Ceket yakalari (lapels)
      ctx.strokeStyle = ink;
      ctx.lineWidth = 11;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 62, 0);
      ctx.lineTo(cx - 84, 88);
      ctx.lineTo(cx - 10, 192);
      ctx.moveTo(cx + 62, 0);
      ctx.lineTo(cx + 84, 88);
      ctx.lineTo(cx + 10, 192);
      ctx.stroke();

      // Cizgili kravat
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx - 17, 34);
      ctx.lineTo(cx + 17, 34);
      ctx.lineTo(cx + 24, 318);
      ctx.lineTo(cx, 362);
      ctx.lineTo(cx - 24, 318);
      ctx.closePath();
      ctx.fillStyle = accent;
      ctx.fill();
      ctx.clip();
      ctx.strokeStyle = 'rgba(255,255,255,0.52)';
      ctx.lineWidth = 9;
      for (let y = 68; y < 340; y += 40) {
        ctx.beginPath();
        ctx.moveTo(cx - 30, y + 15);
        ctx.lineTo(cx + 30, y - 15);
        ctx.stroke();
      }
      ctx.restore();

      ctx.strokeStyle = ink;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(cx - 17, 34);
      ctx.lineTo(cx + 17, 34);
      ctx.lineTo(cx + 24, 318);
      ctx.lineTo(cx, 362);
      ctx.lineTo(cx - 24, 318);
      ctx.closePath();
      ctx.stroke();

      // Cep mendili
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(cx - 105, 170);
      ctx.lineTo(cx - 66, 146);
      ctx.lineTo(cx - 56, 180);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (style === 'office_shirt') {
      ctx.fillStyle = primary;
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = ink;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(cx - 66, 16);
      ctx.lineTo(cx - 16, 78);
      ctx.lineTo(cx, 42);
      ctx.lineTo(cx + 16, 78);
      ctx.lineTo(cx + 66, 16);
      ctx.stroke();

      ctx.fillStyle = secondary;
      ctx.beginPath();
      ctx.moveTo(cx - 16, 42);
      ctx.lineTo(cx + 16, 42);
      ctx.lineTo(cx + 22, 312);
      ctx.lineTo(cx, 350);
      ctx.lineTo(cx - 22, 312);
      ctx.closePath();
      ctx.fill();
      ctx.lineWidth = 8;
      ctx.stroke();

      // Yaka karti
      ctx.strokeStyle = '#1b263b';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(cx + 44, 0);
      ctx.lineTo(cx + 60, 220);
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx + 30, 215, 66, 90);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 8;
      ctx.strokeRect(cx + 30, 215, 66, 90);
      ctx.fillStyle = '#3b82f6';
      ctx.fillRect(cx + 41, 229, 44, 28);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(cx + 41, 269, 44, 8);
      ctx.fillRect(cx + 41, 284, 30, 8);
    } else if (style === 'vest') {
      // Akademisyen / Muhendis / Matematikci tuvit yelek + temiz beyaz gomlek + kravat/papyon + cep saati zinciri
      ctx.fillStyle = primary;
      ctx.fillRect(0, 0, w, h);

      // Yanlarda gomlek kolu / omuz acikligi detayi
      ctx.fillStyle = shirt;
      ctx.beginPath();
      ctx.moveTo(cx - 64, 0);
      ctx.lineTo(cx + 64, 0);
      ctx.lineTo(cx, 178);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 10;
      ctx.stroke();

      // Gomlek yakasi
      ctx.beginPath();
      ctx.moveTo(cx - 52, 8);
      ctx.lineTo(cx - 16, 56);
      ctx.lineTo(cx, 36);
      ctx.lineTo(cx + 16, 56);
      ctx.lineTo(cx + 52, 8);
      ctx.stroke();

      // Koyu bordo/kahve kravat veya papyon
      ctx.fillStyle = secondary;
      ctx.beginPath();
      ctx.moveTo(cx - 36, 46);
      ctx.lineTo(cx, 66);
      ctx.lineTo(cx - 36, 86);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx + 36, 46);
      ctx.lineTo(cx, 66);
      ctx.lineTo(cx + 36, 86);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Yelek orta cizgisi + dugmeler
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(cx, 178);
      ctx.lineTo(cx, h - 24);
      ctx.stroke();

      for (const y of [212, 272, 332]) {
        ctx.fillStyle = ink;
        ctx.beginPath();
        ctx.arc(cx, y, 11, 0, Math.PI * 2);
        ctx.fill();
      }

      // Cep agzi + altin cep saati zinciri + kalem
      ctx.strokeStyle = ink;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(cx + 46, 268);
      ctx.lineTo(cx + 108, 268);
      ctx.stroke();

      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.moveTo(cx + 4, 272);
      ctx.quadraticCurveTo(cx + 46, 328, cx + 88, 272);
      ctx.stroke();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3;
      ctx.stroke();
    } else if (style === 'chef') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(cx - 42, 0);
      ctx.lineTo(cx + 42, 0);
      ctx.lineTo(cx, 84);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 9;
      ctx.stroke();

      ctx.strokeRect(cx - 92, 98, 184, 320);
      ctx.strokeRect(cx - 56, 255, 112, 85);
    } else if (style === 'engineer') {
      ctx.fillStyle = primary;
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(cx - 62, 0);
      ctx.lineTo(cx + 62, 0);
      ctx.lineTo(cx, 128);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 9;
      ctx.stroke();

      ctx.strokeRect(cx - 74, 110, 42, 265);
      ctx.strokeRect(cx + 32, 110, 42, 265);
    } else if (style === 'military') {
      // 2. Dunya Savasi General Uniformasi (keskin ceket yakasi, apolet cizgisi, madalyalar, kemer)
      ctx.fillStyle = primary;
      ctx.fillRect(0, 0, w, h);

      // Acik bej gomlek + koyu haki kravat
      ctx.fillStyle = '#ece4cc';
      ctx.beginPath();
      ctx.moveTo(cx - 56, 0);
      ctx.lineTo(cx + 56, 0);
      ctx.lineTo(cx, 165);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#2d2618';
      ctx.beginPath();
      ctx.moveTo(cx - 15, 22);
      ctx.lineTo(cx + 15, 22);
      ctx.lineTo(cx + 20, 225);
      ctx.lineTo(cx, 258);
      ctx.lineTo(cx - 20, 225);
      ctx.closePath();
      ctx.fill();

      // Ceket klapalari
      ctx.strokeStyle = ink;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(cx - 58, 0);
      ctx.lineTo(cx - 78, 82);
      ctx.lineTo(cx - 8, 170);
      ctx.moveTo(cx + 58, 0);
      ctx.lineTo(cx + 78, 82);
      ctx.lineTo(cx + 8, 170);
      ctx.stroke();

      // Renkli madalya barlari + altin yildiz madalya
      const medals = ['#ef4444', '#fbbf24', '#3b82f6', '#22c55e'];
      medals.forEach((mc, idx) => {
        const mx = cx - 106 + idx * 22;
        ctx.fillStyle = mc;
        ctx.fillRect(mx, 152, 20, 18);
        ctx.strokeStyle = ink;
        ctx.lineWidth = 5;
        ctx.strokeRect(mx, 152, 20, 18);
      });
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(cx - 64, 198, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.stroke();

      // capraz sam-browne kemeri + bel kemeri + parlak altin toka
      ctx.fillStyle = '#4a2c14';
      ctx.beginPath();
      ctx.moveTo(cx + 88, 0);
      ctx.lineTo(cx + 118, 0);
      ctx.lineTo(cx - 18, 300);
      ctx.lineTo(cx - 48, 300);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 7;
      ctx.stroke();

      ctx.fillStyle = '#4a2c14';
      ctx.fillRect(0, 294, w, 50);
      ctx.lineWidth = 9;
      ctx.strokeRect(0, 294, w, 50);

      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(cx - 32, 288, 64, 62);
      ctx.strokeRect(cx - 32, 288, 64, 62);
      ctx.fillStyle = '#92400e';
      ctx.fillRect(cx - 14, 304, 28, 30);
    } else if (style === 'pilot') {
      // Kahverengi deri bombardiman ceketi + koyun yunu yaka!
      ctx.fillStyle = primary;
      ctx.fillRect(0, 0, w, h);

      // Krem koyun yunu (shearling) yaka
      ctx.fillStyle = '#f8f3e3';
      ctx.beginPath();
      ctx.moveTo(cx - 88, 0);
      ctx.lineTo(cx + 88, 0);
      ctx.lineTo(cx + 52, 118);
      ctx.lineTo(cx, 150);
      ctx.lineTo(cx - 52, 118);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 10;
      ctx.stroke();

      // Fermuar cizgisi
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(cx, 148);
      ctx.lineTo(cx, h);
      ctx.stroke();
    } else if (style === 'captain') {
      ctx.fillStyle = primary;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(cx, 0);
      ctx.lineTo(cx, h);
      ctx.stroke();

      ctx.fillStyle = '#fbbf24';
      for (const y of [130, 210, 290]) {
        for (const dx of [-36, 36]) {
          ctx.beginPath();
          ctx.arc(cx + dx, y, 13, 0, Math.PI * 2);
          ctx.fill();
          ctx.lineWidth = 6;
          ctx.stroke();
        }
      }
    } else {
      ctx.strokeStyle = 'rgba(17,19,26,0.5)';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.arc(cx, 16, 60, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();
    }
  });
}

/**
 * 768x768 Yuksek Cozunurluklu 2B Vektor Yuz Cizer (Rick's Clips stepped ifade sistemi).
 */
function drawFaceCanvas(ctx, w, h, state) {
  ctx.clearRect(0, 0, w, h);
  const {
    expression = 'neutral',
    mouthOpen = 0,
    sweat = false,
    mustache = false,
    glasses = false,
    blush = false,
  } = state;

  const ink = '#11131a';
  ctx.strokeStyle = ink;
  ctx.fillStyle = ink;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const s = w / 512; // 1.5x cozunurluk carpani
  const lx = w * 0.365;
  const rx = w * 0.635;
  const ey = h * 0.445;
  const my = h * 0.665;

  if (blush) {
    ctx.fillStyle = 'rgba(255, 108, 128, 0.44)';
    ctx.beginPath();
    ctx.ellipse(lx - 28 * s, ey + 52 * s, 30 * s, 17 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(rx + 28 * s, ey + 52 * s, 30 * s, 17 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = ink;
  }

  // Gozluk takiliysa kaslar cercevenin biraz daha ustune cikar ki asla cerceveyle binismesin!
  const browLift = glasses ? 18 * s : 0;

  // --- GOZLER VE KASLAR ---
  if (expression === 'boss_grin' || expression === 'happy') {
    ctx.lineWidth = 17 * s;
    for (const x of [lx, rx]) {
      ctx.beginPath();
      ctx.arc(x, ey + 18 * s, 33 * s, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }
    ctx.lineWidth = 13 * s;
    ctx.beginPath();
    ctx.moveTo(lx - 34 * s, ey - 54 * s - browLift);
    ctx.quadraticCurveTo(lx, ey - 72 * s - browLift, lx + 28 * s, ey - 52 * s - browLift);
    ctx.moveTo(rx - 28 * s, ey - 52 * s - browLift);
    ctx.quadraticCurveTo(rx, ey - 72 * s - browLift, rx + 34 * s, ey - 54 * s - browLift);
    ctx.stroke();
  } else if (expression === 'deadpan' || expression === 'skeptical') {
    // Rick's Clips bilge/sakin yarim-kapali net gozler (cerceve icinde tertemiz okunur!)
    for (const x of [lx, rx]) {
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.arc(x, ey + 6 * s, 21 * s, 0.02 * Math.PI, 0.98 * Math.PI);
      ctx.closePath();
      ctx.fill();

      // Parlak minik goz isigi
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(x - 6 * s, ey + 14 * s, 4.5 * s, 0, Math.PI * 2);
      ctx.fill();

      // Kalin duz ust goz kapagi cizgisi
      ctx.strokeStyle = ink;
      ctx.lineWidth = 14 * s;
      ctx.beginPath();
      ctx.moveTo(x - 28 * s, ey + 5 * s);
      ctx.lineTo(x + 28 * s, ey + 5 * s);
      ctx.stroke();
    }
    ctx.fillStyle = ink;
    ctx.lineWidth = 14 * s;
    ctx.beginPath();
    if (expression === 'skeptical') {
      ctx.moveTo(lx - 32 * s, ey - 44 * s - browLift);
      ctx.lineTo(lx + 26 * s, ey - 38 * s - browLift);
      ctx.moveTo(rx - 26 * s, ey - 56 * s - browLift);
      ctx.quadraticCurveTo(rx + 2 * s, ey - 78 * s - browLift, rx + 34 * s, ey - 50 * s - browLift);
    } else {
      ctx.moveTo(lx - 30 * s, ey - 46 * s - browLift);
      ctx.lineTo(lx + 26 * s, ey - 42 * s - browLift);
      ctx.moveTo(rx - 26 * s, ey - 48 * s - browLift);
      ctx.lineTo(rx + 30 * s, ey - 52 * s - browLift);
    }
    ctx.stroke();
  } else if (expression === 'angry') {
    for (const x of [lx, rx]) {
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.ellipse(x, ey + 12 * s, 19 * s, 23 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(x - 5 * s, ey + 6 * s, 5 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = ink;
    ctx.lineWidth = 22 * s;
    ctx.beginPath();
    ctx.moveTo(lx - 42 * s, ey - 50 * s - browLift * 0.5);
    ctx.lineTo(lx + 32 * s, ey - 8 * s);
    ctx.moveTo(rx + 42 * s, ey - 50 * s - browLift * 0.5);
    ctx.lineTo(rx - 32 * s, ey - 8 * s);
    ctx.stroke();
  } else if (expression === 'shocked' || expression === 'worried') {
    ctx.lineWidth = 14 * s;
    for (const x of [lx, rx]) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(x, ey + 4 * s, 35 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.arc(x, ey + 6 * s, 10 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.lineWidth = 14 * s;
    ctx.beginPath();
    if (expression === 'worried') {
      ctx.moveTo(lx - 38 * s, ey - 38 * s - browLift);
      ctx.lineTo(lx + 24 * s, ey - 62 * s - browLift);
      ctx.moveTo(rx + 38 * s, ey - 38 * s - browLift);
      ctx.lineTo(rx - 24 * s, ey - 62 * s - browLift);
    } else {
      ctx.moveTo(lx - 34 * s, ey - 58 * s - browLift);
      ctx.quadraticCurveTo(lx, ey - 78 * s - browLift, lx + 30 * s, ey - 56 * s - browLift);
      ctx.moveTo(rx - 30 * s, ey - 56 * s - browLift);
      ctx.quadraticCurveTo(rx, ey - 78 * s - browLift, rx + 34 * s, ey - 58 * s - browLift);
    }
    ctx.stroke();
  } else if (expression === 'smug' || expression === 'eureka') {
    for (const x of [lx, rx]) {
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.ellipse(x, ey + 5 * s, 18 * s, 23 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(x - 5 * s, ey - 2 * s, 5.5 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = ink;
    ctx.lineWidth = 15 * s;
    ctx.beginPath();
    ctx.moveTo(lx - 30 * s, ey - 42 * s - browLift);
    ctx.lineTo(lx + 28 * s, ey - 36 * s - browLift);
    ctx.moveTo(rx - 28 * s, ey - 54 * s - browLift);
    ctx.quadraticCurveTo(rx + 2 * s, ey - 78 * s - browLift, rx + 34 * s, ey - 48 * s - browLift);
    ctx.stroke();
  } else if (expression === 'cool') {
    ctx.fillStyle = '#101218';
    ctx.strokeStyle = '#101218';
    ctx.lineWidth = 14 * s;
    ctx.beginPath();
    ctx.roundRect(lx - 58 * s, ey - 32 * s, 108 * s, 66 * s, 22 * s);
    ctx.roundRect(rx - 50 * s, ey - 32 * s, 108 * s, 66 * s, 22 * s);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(lx + 46 * s, ey - 6 * s);
    ctx.lineTo(rx - 46 * s, ey - 6 * s);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 9 * s;
    ctx.beginPath();
    ctx.moveTo(lx - 36 * s, ey - 14 * s);
    ctx.lineTo(lx - 12 * s, ey + 14 * s);
    ctx.moveTo(rx - 26 * s, ey - 14 * s);
    ctx.lineTo(rx - 2 * s, ey + 14 * s);
    ctx.stroke();
    ctx.strokeStyle = ink;
    ctx.fillStyle = ink;
  } else {
    const rY = (expression === 'big_smile' ? 26 : 23) * s;
    for (const x of [lx, rx]) {
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.ellipse(x, ey + 4 * s, 18 * s, rY, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(x - 5 * s, ey - 3 * s, 5 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = ink;
    ctx.lineWidth = 13 * s;
    ctx.beginPath();
    ctx.moveTo(lx - 26 * s, ey - 46 * s - browLift);
    ctx.quadraticCurveTo(lx, ey - 58 * s - browLift, lx + 24 * s, ey - 46 * s - browLift);
    ctx.moveTo(rx - 24 * s, ey - 46 * s - browLift);
    ctx.quadraticCurveTo(rx, ey - 58 * s - browLift, rx + 26 * s, ey - 46 * s - browLift);
    ctx.stroke();
  }

  // --- YUVARLAK GOZLUK (Temiz tel cerceve + parlak cam isigi) ---
  if (glasses) {
    const gr = 53 * s;
    ctx.strokeStyle = '#151821';
    ctx.lineWidth = 11 * s;
    ctx.fillStyle = 'rgba(186, 230, 253, 0.16)';
    for (const x of [lx, rx]) {
      ctx.beginPath();
      ctx.arc(x, ey + 6 * s, gr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    // Burun koprusu + kulak saplari
    ctx.beginPath();
    ctx.moveTo(lx + gr - 2 * s, ey + 2 * s);
    ctx.quadraticCurveTo(w * 0.5, ey - 12 * s, rx - gr + 2 * s, ey + 2 * s);
    ctx.moveTo(lx - gr, ey + 2 * s);
    ctx.lineTo(lx - gr - 28 * s, ey - 6 * s);
    ctx.moveTo(rx + gr, ey + 2 * s);
    ctx.lineTo(rx + gr + 28 * s, ey - 6 * s);
    ctx.stroke();

    // Cam kenar parlamasi (gozbebegini kapatmaz!)
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 7 * s;
    ctx.beginPath();
    ctx.arc(lx, ey + 6 * s, gr - 11 * s, Math.PI * 1.12, Math.PI * 1.34);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(rx, ey + 6 * s, gr - 11 * s, Math.PI * 1.12, Math.PI * 1.34);
    ctx.stroke();
    ctx.strokeStyle = ink;
  }

  // --- BIYIK ---
  if (mustache) {
    ctx.fillStyle = '#4a2a14';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 9 * s;
    ctx.beginPath();
    ctx.moveTo(w * 0.5, my - 42 * s);
    ctx.quadraticCurveTo(w * 0.36, my - 52 * s, w * 0.32, my - 22 * s);
    ctx.quadraticCurveTo(w * 0.42, my - 14 * s, w * 0.5, my - 24 * s);
    ctx.quadraticCurveTo(w * 0.58, my - 14 * s, w * 0.68, my - 22 * s);
    ctx.quadraticCurveTo(w * 0.64, my - 52 * s, w * 0.5, my - 42 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = ink;
  }

  // --- AGIZ ---
  if (mouthOpen > 0) {
    ctx.fillStyle = ink;
    const rxM = (mouthOpen === 2 ? 50 : 31) * s;
    const ryM = (mouthOpen === 2 ? 34 : 19) * s;
    ctx.beginPath();
    ctx.ellipse(w * 0.5, my + 10 * s, rxM, ryM, 0, 0, Math.PI * 2);
    ctx.fill();
    if (mouthOpen === 2) {
      ctx.fillStyle = '#d94858';
      ctx.beginPath();
      ctx.ellipse(w * 0.5, my + 26 * s, 26 * s, 12 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (expression === 'boss_grin') {
    const gw = 118 * s;
    const gh = 56 * s;
    const gx = w * 0.5 - gw / 2;
    const gy = my - 12 * s;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 13 * s;
    ctx.beginPath();
    ctx.roundRect(gx, gy, gw, gh, 24 * s);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 8 * s;
    ctx.beginPath();
    ctx.moveTo(gx + 6 * s, gy + gh / 2);
    ctx.lineTo(gx + gw - 6 * s, gy + gh / 2);
    for (let i = 1; i <= 3; i++) {
      const tx = gx + (gw / 4) * i;
      ctx.moveTo(tx, gy + 5 * s);
      ctx.lineTo(tx, gy + gh - 5 * s);
    }
    ctx.stroke();
  } else if (expression === 'big_smile' || expression === 'eureka') {
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 13 * s;
    ctx.beginPath();
    ctx.arc(w * 0.5, my - 8 * s, 54 * s, 0.08 * Math.PI, 0.92 * Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (expression === 'happy' || expression === 'cool') {
    ctx.lineWidth = 15 * s;
    ctx.beginPath();
    ctx.arc(w * 0.5, my - 12 * s, 35 * s, 0.18 * Math.PI, 0.82 * Math.PI);
    ctx.stroke();
  } else if (expression === 'angry') {
    const gw = 98 * s;
    const gh = 44 * s;
    const gx = w * 0.5 - gw / 2;
    const gy = my - 4 * s;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 12 * s;
    ctx.beginPath();
    ctx.roundRect(gx, gy, gw, gh, 16 * s);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 7 * s;
    ctx.beginPath();
    ctx.moveTo(gx + 5 * s, gy + gh / 2);
    ctx.lineTo(gx + gw - 5 * s, gy + gh / 2);
    for (let i = 1; i <= 2; i++) {
      const tx = gx + (gw / 3) * i;
      ctx.moveTo(tx, gy + 4 * s);
      ctx.lineTo(tx, gy + gh - 4 * s);
    }
    ctx.stroke();
  } else if (expression === 'shocked') {
    ctx.lineWidth = 14 * s;
    ctx.beginPath();
    ctx.arc(w * 0.5, my + 24 * s, 25 * s, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  } else if (expression === 'worried') {
    ctx.lineWidth = 14 * s;
    ctx.beginPath();
    ctx.moveTo(w * 0.5 - 38 * s, my + 14 * s);
    ctx.quadraticCurveTo(w * 0.5 - 16 * s, my - 6 * s, w * 0.5, my + 10 * s);
    ctx.quadraticCurveTo(w * 0.5 + 16 * s, my + 26 * s, w * 0.5 + 38 * s, my + 8 * s);
    ctx.stroke();
  } else if (expression === 'deadpan' || expression === 'skeptical') {
    ctx.lineWidth = 14 * s;
    ctx.beginPath();
    ctx.moveTo(w * 0.5 - 26 * s, my + 6 * s);
    ctx.lineTo(w * 0.5 + 26 * s, my + 2 * s);
    ctx.stroke();
  } else if (expression === 'smug') {
    ctx.lineWidth = 14 * s;
    ctx.beginPath();
    ctx.moveTo(w * 0.5 - 24 * s, my + 12 * s);
    ctx.quadraticCurveTo(w * 0.5 + 14 * s, my + 18 * s, w * 0.5 + 40 * s, my - 8 * s);
    ctx.stroke();
  } else {
    ctx.lineWidth = 14 * s;
    ctx.beginPath();
    ctx.arc(w * 0.5, my - 12 * s, 27 * s, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();
  }

  // --- MAVI ANIME TER DAMLASI ---
  if (sweat) {
    const sx = w * 0.83;
    const sy = h * 0.24;
    ctx.fillStyle = '#60c8ff';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 10 * s;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 36 * s);
    ctx.bezierCurveTo(sx + 29 * s, sy + 4 * s, sx + 27 * s, sy + 38 * s, sx, sy + 38 * s);
    ctx.bezierCurveTo(sx - 27 * s, sy + 38 * s, sx - 29 * s, sy + 4 * s, sx, sy - 36 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(sx - 6 * s, sy + 12 * s, 5 * s, 12 * s, -0.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * 3B Heykelsi Sac ve Sapka Fabrikasi (v2 — cizgili bere gorunumu %100 kaldirildi, hacimli 3B kalip + siyah kontur!).
 */
function buildHeadwear(type, hairColor = 0x2a1d15) {
  const g = new THREE.Group();
  if (!type || type === 'none') return g;

  if (type === 'side_part_dark' || type === 'side_part_gray' || type === 'bowl_brown') {
    const col =
      type === 'side_part_gray' ? 0x6b7280 : type === 'bowl_brown' ? 0x5c3a21 : hairColor;

    // 1. Ana ust-arka 3B sac kubbesi (duz temiz toon renk + ince tek parca ayirma cizgisi, yatay zebra cizgisi YOK!)
    const hairTex = createCanvasTexture(256, 256, (ctx, w, h) => {
      ctx.fillStyle = `#${new THREE.Color(col).getHexString()}`;
      ctx.fillRect(0, 0, w, h);
      // Yalnizca tek bir dogal parlama lekesi + yan ayirma cizgisi
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.beginPath();
      ctx.ellipse(w * 0.42, h * 0.34, 52, 16, -0.2, 0, Math.PI * 2);
      ctx.fill();
      if (type !== 'bowl_brown') {
        ctx.strokeStyle = '#11131a';
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.moveTo(w * 0.32, h * 0.15);
        ctx.quadraticCurveTo(w * 0.36, h * 0.55, w * 0.28, h * 0.95);
        ctx.stroke();
      }
    });

    const domeGeo = new THREE.SphereGeometry(0.478, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.42);
    const dome = toonMesh(domeGeo, 0xffffff, {
      map: hairTex,
      outline: 0.025,
      castShadow: false,
      receiveShadow: false,
    });
    dome.scale.set(1.08, 0.98, 0.96);
    dome.position.y = 0.045;
    g.add(dome);

    // 2. On yan tarali hacimli 3B percem (swept fringe) — Ref 2 Patron & Calisan silueti!
    if (type !== 'bowl_brown') {
      const fringe = toonMesh(new THREE.SphereGeometry(0.24, 20, 14), col, {
        outline: 0.022,
        castShadow: false,
        receiveShadow: false,
      });
      fringe.scale.set(1.55, 0.52, 0.72);
      fringe.position.set(0.11, 0.31, 0.31);
      fringe.rotation.set(0.22, 0.18, -0.22);
      g.add(fringe);

      // Yan favoriler (kulak ustu temiz bitis)
      for (const side of [-1, 1]) {
        const temple = toonMesh(new THREE.SphereGeometry(0.13, 14, 10), col, {
          outline: 0.018,
          castShadow: false,
          receiveShadow: false,
        });
        temple.scale.set(0.55, 1.15, 0.85);
        temple.position.set(side * 0.46, 0.14, 0.06);
        g.add(temple);
      }
    }
  } else if (type === 'bowler') {
    const brim = toonMesh(new THREE.TorusGeometry(0.47, 0.075, 12, 28), 0x262830, {
      outline: 0.022,
      castShadow: false,
    });
    brim.rotation.x = Math.PI / 2;
    brim.scale.set(1.12, 1.02, 0.55);
    brim.position.y = 0.34;
    const crown = toonMesh(
      new THREE.SphereGeometry(0.42, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.55),
      0x262830,
      { outline: 0.026, castShadow: false }
    );
    crown.position.y = 0.34;
    const band = toonMesh(new THREE.CylinderGeometry(0.425, 0.425, 0.08, 26), 0x11131a, {
      outline: 0,
      castShadow: false,
    });
    band.position.y = 0.39;
    g.add(brim, crown, band);
  } else if (type === 'top_hat') {
    const brim = toonMesh(new THREE.CylinderGeometry(0.6, 0.6, 0.055, 28), 0x1b1d24, {
      outline: 0.024,
      castShadow: false,
    });
    brim.position.y = 0.35;
    const crown = toonMesh(new THREE.CylinderGeometry(0.4, 0.36, 0.6, 28), 0x1b1d24, {
      outline: 0.026,
      castShadow: false,
    });
    crown.position.y = 0.66;
    const ribbon = toonMesh(new THREE.CylinderGeometry(0.375, 0.368, 0.1, 28), 0xfbbf24, {
      outline: 0.01,
      castShadow: false,
    });
    ribbon.position.y = 0.43;
    g.add(brim, crown, ribbon);
  } else if (type === 'chef_hat') {
    const base = toonMesh(new THREE.CylinderGeometry(0.42, 0.4, 0.36, 24), 0xffffff, {
      outline: 0.026,
      castShadow: false,
    });
    base.position.y = 0.51;
    const puffOffsets = [
      [0, 0.78, 0, 0.35],
      [-0.26, 0.74, 0.05, 0.26],
      [0.26, 0.74, 0.05, 0.26],
      [0, 0.74, -0.2, 0.25],
    ];
    for (const [x, y, z, r] of puffOffsets) {
      const p = toonMesh(new THREE.SphereGeometry(r, 18, 14), 0xffffff, {
        outline: 0.024,
        castShadow: false,
      });
      p.position.set(x, y, z);
      g.add(p);
    }
    g.add(base);
  } else if (type === 'captain_hat') {
    const main = toonMesh(new THREE.CylinderGeometry(0.56, 0.43, 0.34, 8), 0x1e3c8a, {
      outline: 0.026,
      castShadow: false,
    });
    main.scale.set(1.26, 1, 0.68);
    main.position.y = 0.52;
    const trim = toonMesh(new THREE.TorusGeometry(0.45, 0.032, 8, 24), 0xfbbf24, {
      outline: 0.012,
      castShadow: false,
    });
    trim.rotation.x = Math.PI / 2;
    trim.scale.set(1.25, 0.68, 1);
    trim.position.y = 0.38;
    const badge = toonMesh(new THREE.CylinderGeometry(0.09, 0.09, 0.04, 16), 0xef4444, {
      outline: 0.014,
      castShadow: false,
    });
    badge.rotation.x = Math.PI / 2;
    badge.position.set(0, 0.53, 0.3);
    g.add(main, trim, badge);
  } else if (type === 'military_cap') {
    // Otantik 2. Dunya Savasi Subay/General Kepi (yuksek on tepe + altin kordon + parlak siperlik + arma)
    const band = toonMesh(new THREE.CylinderGeometry(0.445, 0.445, 0.13, 28), 0x262e1d, {
      outline: 0.02,
      castShadow: false,
      receiveShadow: false,
    });
    band.position.y = 0.36;

    const crown = toonMesh(new THREE.CylinderGeometry(0.58, 0.44, 0.22, 28), 0x4d5d3b, {
      outline: 0.025,
      castShadow: false,
      receiveShadow: false,
    });
    crown.scale.set(1.04, 1.0, 1.08);
    crown.position.set(0, 0.5, 0.03);
    crown.rotation.x = -0.14;

    // Ust kenar fitili
    const topLip = toonMesh(new THREE.TorusGeometry(0.57, 0.025, 10, 28), 0x3b482c, {
      outline: 0.014,
      castShadow: false,
    });
    topLip.rotation.x = Math.PI / 2 - 0.14;
    topLip.scale.set(1.04, 1.08, 1);
    topLip.position.set(0, 0.6, 0.045);

    // Parlak siyah kavisli siperlik
    const visor = toonMesh(
      new THREE.CylinderGeometry(0.49, 0.49, 0.042, 24, 1, false, -Math.PI * 0.4, Math.PI * 0.8),
      0x14161d,
      { outline: 0.018, castShadow: false, receiveShadow: false }
    );
    visor.position.set(0, 0.31, 0.17);
    visor.rotation.x = 0.22;

    // Altin cenelik kordonu
    const cord = toonMesh(
      new THREE.TorusGeometry(0.452, 0.02, 8, 22, Math.PI * 0.82),
      0xfbbf24,
      { outline: 0.008, castShadow: false }
    );
    cord.rotation.x = Math.PI / 2;
    cord.rotation.z = Math.PI * 0.09;
    cord.position.set(0, 0.33, 0.02);

    // On altin kanatli kokart rozeti
    const badgeBase = toonMesh(new THREE.CylinderGeometry(0.085, 0.085, 0.035, 18), 0xfbbf24, {
      outline: 0.014,
      castShadow: false,
    });
    badgeBase.rotation.x = Math.PI / 2 - 0.12;
    badgeBase.position.set(0, 0.51, 0.53);

    const wingBar = toonMesh(new THREE.BoxGeometry(0.26, 0.045, 0.025), 0xfbbf24, {
      outline: 0.01,
      castShadow: false,
    });
    wingBar.position.set(0, 0.51, 0.52);

    g.add(band, crown, topLip, visor, cord, badgeBase, wingBar);
  } else if (type === 'pilot_helmet') {
    // Deri pilot basligi + alinda havaci gozlugu!
    const helm = toonMesh(
      new THREE.SphereGeometry(0.485, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.56),
      0x5c361c,
      { outline: 0.024, castShadow: false }
    );
    helm.scale.set(1.08, 0.98, 0.96);
    helm.position.y = 0.02;
    g.add(helm);

    // Kulaklik kapaklari
    for (const side of [-1, 1]) {
      const ear = toonMesh(new THREE.CylinderGeometry(0.13, 0.13, 0.08, 16), 0x3f2411, {
        outline: 0.016,
        castShadow: false,
      });
      ear.rotation.z = Math.PI / 2;
      ear.position.set(side * 0.5, 0.02, 0.02);
      g.add(ear);
    }

    // Alinda gumus cerceveli mavi havaci gozlugu (goggles)
    for (const side of [-1, 1]) {
      const rim = toonMesh(new THREE.CylinderGeometry(0.13, 0.13, 0.08, 18), 0xcbd5e1, {
        outline: 0.014,
        castShadow: false,
      });
      rim.rotation.x = Math.PI / 2 - 0.35;
      rim.position.set(side * 0.16, 0.3, 0.42);
      const lens = toonMesh(new THREE.CylinderGeometry(0.1, 0.1, 0.09, 16), 0x38bdf8, {
        outline: 0,
        emissive: 0x0ea5e9,
        emissiveIntensity: 0.25,
        castShadow: false,
      });
      lens.rotation.x = Math.PI / 2 - 0.35;
      lens.position.set(side * 0.16, 0.3, 0.425);
      g.add(rim, lens);
    }
  } else if (type === 'train_cap') {
    const stripeTex = createCanvasTexture(256, 128, (ctx, w, h) => {
      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#1e3a8a';
      for (let x = 0; x < w; x += 22) ctx.fillRect(x, 0, 10, h);
    });
    const crown = toonMesh(new THREE.CylinderGeometry(0.44, 0.45, 0.28, 24), 0xffffff, {
      map: stripeTex,
      outline: 0.024,
      castShadow: false,
    });
    crown.position.y = 0.47;
    const visor = toonMesh(
      new THREE.CylinderGeometry(0.47, 0.47, 0.048, 20, 1, false, -Math.PI * 0.4, Math.PI * 0.8),
      0x1e293b,
      { outline: 0.018, castShadow: false }
    );
    visor.position.set(0, 0.35, 0.15);
    g.add(crown, visor);
  }
  return g;
}

/**
 * Gercek Rick's Clips Kavisli "Noodle" Uzuv (Quadratic Bezier Tube — Sifir Robotik Dirsek Kirilmasi!).
 * Her karede GC uretmeden tek bir BufferGeometry uzerinde puruzsuz 3B kavisli tup hesaplar.
 */
function createNoodleLimb({
  upperLen,
  lowerLen,
  radius = 0.048,
  endType = 'hand',
  shoeColor = 0x4f301b,
}) {
  const root = new THREE.Group();
  const inkHex = 0x14161e;
  const limbMat = new THREE.MeshBasicMaterial({ color: inkHex });

  const rings = 14;
  const radialSegs = 10;
  const vertCount = (rings + 1) * (radialSegs + 1);
  const positions = new Float32Array(vertCount * 3);
  const normals = new Float32Array(vertCount * 3);
  const indices = [];

  for (let i = 0; i < rings; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * (radialSegs + 1) + j;
      const b = (i + 1) * (radialSegs + 1) + j;
      const c = (i + 1) * (radialSegs + 1) + (j + 1);
      const d = i * (radialSegs + 1) + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  const tubeGeo = new THREE.BufferGeometry();
  tubeGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  tubeGeo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  tubeGeo.setIndex(indices);

  const tubeMesh = new THREE.Mesh(tubeGeo, limbMat);
  tubeMesh.frustumCulled = false;
  tubeMesh.castShadow = true;
  root.add(tubeMesh);

  // Omuz/kalca baslangic yuvarlagi (govdeyle sifir bosluk!)
  const capStart = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.02, 10, 8), limbMat);
  root.add(capStart);

  // Uc nokta (topuz el veya karikatur ayakkabi — prop baglantisi icin tip Group korunur!)
  const tip = new THREE.Group();
  if (endType === 'hand') {
    const hand = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.85, 14, 12), limbMat);
    hand.castShadow = true;
    tip.add(hand);
  } else if (endType === 'shoe') {
    // Yuvarlatilmis sik 3B karikatur ayakkabi
    const shoeGroup = new THREE.Group();
    const sole = toonMesh(new THREE.BoxGeometry(0.17, 0.05, 0.3), 0x18181f, { outline: 0.014 });
    sole.position.set(0, -0.065, 0.07);
    const upperShoe = toonMesh(new THREE.SphereGeometry(0.11, 16, 12), shoeColor, { outline: 0.02 });
    upperShoe.scale.set(0.82, 0.68, 1.42);
    upperShoe.position.set(0, -0.02, 0.065);
    shoeGroup.add(sole, upperShoe);
    tip.add(shoeGroup);
  } else {
    const foot = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.92, radius * 0.92, 0.19, 10),
      limbMat
    );
    foot.rotation.x = Math.PI / 2;
    foot.position.set(0, 0, 0.07);
    tip.add(foot);
  }
  root.add(tip);

  // Gecici calisma degiskenleri (0 allocation!)
  const eUpper = new THREE.Euler();
  const eLower = new THREE.Euler();
  const qUpper = new THREE.Quaternion();
  const qLower = new THREE.Quaternion();
  const qTotal = new THREE.Quaternion();
  const p0 = new THREE.Vector3(0, 0, 0);
  const p1 = new THREE.Vector3();
  const p2 = new THREE.Vector3();
  const pt = new THREE.Vector3();
  const tang = new THREE.Vector3();
  const normalVec = new THREE.Vector3();
  const binormVec = new THREE.Vector3();
  const refVec = new THREE.Vector3();
  const downAxis = new THREE.Vector3(0, -1, 0);

  // Geriye donuk uyumluluk icin sanal joint/root objeleri
  const state = { sx: 0, sz: 0, ex: 0, ez: 0 };

  function updateCurve() {
    eUpper.set(state.sx, 0, state.sz, 'XYZ');
    qUpper.setFromEuler(eUpper);

    eLower.set(state.ex, 0, state.ez, 'XYZ');
    qLower.setFromEuler(eLower);
    qTotal.multiplyQuaternions(qUpper, qLower);

    p1.set(0, -upperLen, 0).applyQuaternion(qUpper);
    p2.set(0, -lowerLen, 0).applyQuaternion(qTotal).add(p1);

    const posArr = tubeGeo.attributes.position.array;
    const normArr = tubeGeo.attributes.normal.array;

    for (let i = 0; i <= rings; i++) {
      const u = i / rings;
      const inv = 1 - u;

      // Quadratic Bezier B(u) = (1-u)^2 p0 + 2(1-u)u p1 + u^2 p2 (p0 = 0)
      const w1 = 2 * inv * u;
      const w2 = u * u;
      pt.set(w1 * p1.x + w2 * p2.x, w1 * p1.y + w2 * p2.y, w1 * p1.z + w2 * p2.z);

      // Turev B'(u) = 2(1-u)(p1 - p0) + 2u(p2 - p1)
      tang.set(
        2 * inv * p1.x + 2 * u * (p2.x - p1.x),
        2 * inv * p1.y + 2 * u * (p2.y - p1.y),
        2 * inv * p1.z + 2 * u * (p2.z - p1.z)
      );
      if (tang.lengthSq() < 1e-8) tang.set(0, -1, 0);
      else tang.normalize();

      // Kararli dik cerceve
      if (Math.abs(tang.z) < 0.92) refVec.set(0, 0, 1);
      else refVec.set(1, 0, 0);
      normalVec.crossVectors(tang, refVec).normalize();
      binormVec.crossVectors(tang, normalVec).normalize();

      for (let j = 0; j <= radialSegs; j++) {
        const phi = (j / radialSegs) * Math.PI * 2;
        const cs = Math.cos(phi);
        const sn = Math.sin(phi);
        const nx = normalVec.x * cs + binormVec.x * sn;
        const ny = normalVec.y * cs + binormVec.y * sn;
        const nz = normalVec.z * cs + binormVec.z * sn;

        const vIdx = (i * (radialSegs + 1) + j) * 3;
        posArr[vIdx + 0] = pt.x + nx * radius;
        posArr[vIdx + 1] = pt.y + ny * radius;
        posArr[vIdx + 2] = pt.z + nz * radius;

        normArr[vIdx + 0] = nx;
        normArr[vIdx + 1] = ny;
        normArr[vIdx + 2] = nz;
      }
    }

    tubeGeo.attributes.position.needsUpdate = true;
    tubeGeo.attributes.normal.needsUpdate = true;

    // El/ayak uc noktasini egri sonuna ve alt uzuv yonelimine yerlestir
    tip.position.copy(p2);
    if (endType === 'hand') {
      tip.quaternion.copy(qTotal);
    } else {
      // Ayakkabi yere paralel veya bacak uzantisina dogal otursun
      tip.quaternion.setFromUnitVectors(downAxis, tang);
    }
  }

  updateCurve();

  return {
    root,
    tip,
    setPose(sx = 0, sz = 0, ex = 0, ez = 0) {
      if (state.sx === sx && state.sz === sz && state.ex === ex && state.ez === ez) return;
      state.sx = sx;
      state.sz = sz;
      state.ex = ex;
      state.ez = ez;
      updateCurve();
    },
  };
}

/**
 * Rick's Clips 3B Cel-Shaded Kukla (v2).
 * Toplam boy: ~2.14 birim (ayak tabani y = 0).
 */
export class StickmanRig {
  constructor(opts = {}) {
    const {
      skinColor = '#ffffff', // Orijinal Rick's Clips saf kagit-beyazi kafa!
      outfit = 'office_shirt',
      primaryColor = '#4688e8',
      secondaryColor = '#1c2b4a',
      accentColor = '#e0352b',
      headwear = 'side_part_dark',
      hairColor = 0x261c16,
      expression = 'neutral',
      mustache = false,
      glasses = false,
      shoeStyle = 'shoe',
      shoeColor = 0x4f301b,
      scale = 1.0,
    } = opts;

    this.root = new THREE.Group();
    this.root.scale.setScalar(scale);
    this.root.userData.rcRig = this;
    this._headwearType = headwear;

    // Govde/kalca ana pivotu
    this.pelvis = new THREE.Group();
    this.pelvis.position.y = 0.72;
    this.root.add(this.pelvis);

    // 1. GOVDE (Kompakt Puruzsuz Fasulye/Hap Govde — dar omuzlu Rick's Clips orani)
    const profile = [];
    const segs = 24;
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const y = u * 0.78;
      const capsule = Math.sin(u * Math.PI);
      const pear = 1.0 + (0.48 - u) * 0.22;
      const r = u === 0 || u === 1 ? 0 : Math.max(0.01, Math.pow(capsule, 0.44) * 0.295 * pear);
      profile.push(new THREE.Vector2(r, y));
    }
    const bodyGeo = new THREE.LatheGeometry(profile, 36);
    bodyGeo.rotateY(Math.PI);

    const outfitTex = buildOutfitTexture(outfit, {
      primary: primaryColor,
      secondary: secondaryColor,
      accent: accentColor,
    });
    this.bodyMesh = toonMesh(bodyGeo, 0xffffff, {
      map: outfitTex,
      outline: 0.03,
      receiveShadow: false,
    });
    this.pelvis.add(this.bodyMesh);

    // 2. KAFA (Kagit-Beyazi Ozel Cel-Shader + Sifir Sapka Golgesi Kirlenmesi!)
    this.headGroup = new THREE.Group();
    this.headGroup.position.y = 1.19;
    this.pelvis.add(this.headGroup);

    const headGeo = new THREE.SphereGeometry(0.465, 36, 26);
    this.headMat = characterHeadMat(skinColor);
    this.headMesh = new THREE.Mesh(headGeo, this.headMat);
    this.headMesh.scale.set(1.08, 0.97, 0.93);
    this.headMesh.castShadow = true;
    this.headMesh.receiveShadow = false; // Yuzun ortasina kirli golge dusmesini %100 engeller!
    addOutline(this.headMesh, 0.032, 0x11131a);
    this.headGroup.add(this.headMesh);

    // 2B Vektor Yuz Decal (768x768 jilet gibi keskin murekkep)
    this.faceCanvas = document.createElement('canvas');
    this.faceCanvas.width = 768;
    this.faceCanvas.height = 768;
    this.faceCtx = this.faceCanvas.getContext('2d');
    this.faceTex = new THREE.CanvasTexture(this.faceCanvas);
    this.faceTex.colorSpace = THREE.SRGBColorSpace;
    this.faceTex.anisotropy = 8;

    const faceGeo = new THREE.SphereGeometry(
      0.478,
      28,
      20,
      Math.PI * 0.19,
      Math.PI * 0.62,
      Math.PI * 0.23,
      Math.PI * 0.55
    );
    const faceMat = new THREE.MeshBasicMaterial({
      map: this.faceTex,
      transparent: true,
      depthWrite: false,
    });
    this.faceMesh = new THREE.Mesh(faceGeo, faceMat);
    this.faceMesh.scale.set(1.08, 0.97, 0.93);
    this.headGroup.add(this.faceMesh);

    // Sapka / Sac
    this.headwearGroup = buildHeadwear(headwear, hairColor);
    this.headGroup.add(this.headwearGroup);

    // Kizginlik karikatur buhar bulutlari (kulaklardan fiskiran siyah konturlu beyaz bulutlar!)
    this.steamGroup = new THREE.Group();
    this.steamPuffs = [];
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const puff = toonMesh(
          new THREE.SphereGeometry(0.095 + i * 0.035, 14, 10),
          0xffffff,
          {
            outline: 0.02,
            castShadow: false,
            receiveShadow: false,
            emissive: 0xffffff,
            emissiveIntensity: 0.25,
          }
        );
        puff.userData = { side, idx: i };
        this.steamGroup.add(puff);
        this.steamPuffs.push(puff);
      }
    }
    this.steamGroup.visible = false;
    this.headGroup.add(this.steamGroup);

    // 3. KAVISLI NOODLE KOLLAR & BACAKLAR (Dar omuz baglantisi -> govdeden puruzsuz cikar!)
    this.leftArm = createNoodleLimb({ upperLen: 0.34, lowerLen: 0.33, radius: 0.045, endType: 'hand' });
    this.leftArm.root.position.set(-0.24, 0.61, 0.02);
    this.pelvis.add(this.leftArm.root);

    this.rightArm = createNoodleLimb({ upperLen: 0.34, lowerLen: 0.33, radius: 0.045, endType: 'hand' });
    this.rightArm.root.position.set(0.24, 0.61, 0.02);
    this.pelvis.add(this.rightArm.root);

    this.leftLeg = createNoodleLimb({
      upperLen: 0.36,
      lowerLen: 0.36,
      radius: 0.046,
      endType: shoeStyle,
      shoeColor,
    });
    this.leftLeg.root.position.set(-0.12, 0.05, 0);
    this.pelvis.add(this.leftLeg.root);

    this.rightLeg = createNoodleLimb({
      upperLen: 0.36,
      lowerLen: 0.36,
      radius: 0.046,
      endType: shoeStyle,
      shoeColor,
    });
    this.rightLeg.root.position.set(0.12, 0.05, 0);
    this.pelvis.add(this.rightLeg.root);

    this.leftHand = this.leftArm.tip;
    this.rightHand = this.rightArm.tip;

    this._baseSkinColor = new THREE.Color(skinColor);
    this._faceState = { expression, mouthOpen: 0, sweat: false, mustache, glasses, blush: false };
    this._faceKey = '';
    this.setFace(this._faceState);
  }

  /**
   * Anlik (stepped) yuz ifadesi guncellemesi.
   */
  setFace(partial) {
    Object.assign(this._faceState, partial);
    const key = JSON.stringify(this._faceState);
    if (key === this._faceKey) return;
    this._faceKey = key;
    drawFaceCanvas(this.faceCtx, 768, 768, this._faceState);
    this.faceTex.needsUpdate = true;
  }

  /**
   * Kafa rengini degistirir (orn. ofkelenince '#9b4dca' morarma efekti; sifirlamak icin null).
   */
  setHeadColor(hexOrNull) {
    if (!hexOrNull) this.headMat.color.copy(this._baseSkinColor);
    else this.headMat.color.set(hexOrNull);
  }

  /**
   * Kizginlik buhar bulutlarini ve kafa titremesini t zamanina gore deterministik canlandirir.
   */
  setSteam(active, t = 0) {
    this.steamGroup.visible = active;
    if (!active) return;
    for (const p of this.steamPuffs) {
      const { side, idx } = p.userData;
      const phase = (t * 2.4 + idx * 0.33) % 1;
      p.position.set(
        side * (0.48 + phase * 0.44),
        0.14 + phase * 0.45,
        0.04
      );
      const s = 0.55 + Math.sin(phase * Math.PI) * 0.78;
      p.scale.setScalar(s);
    }
    this.headGroup.position.x = Math.sin(t * 48) * 0.022;
  }

  /**
   * Kavisli noodle kol pozu ayarla.
   */
  poseArm(side, { sx = 0, sz = 0, ex = 0, ez = 0 } = {}) {
    const arm = side === 'left' ? this.leftArm : this.rightArm;
    arm.setPose(sx, sz, ex, ez);
  }

  /**
   * Kavisli noodle bacak pozu ayarla.
   */
  poseLeg(side, { hx = 0, hz = 0, kx = 0 } = {}) {
    const leg = side === 'left' ? this.leftLeg : this.rightLeg;
    leg.setPose(hx, hz, kx, 0);
  }

  /**
   * Canli bosta durma (idle) salinimi.
   */
  applyIdle(t, seed = 0) {
    const breath = Math.sin(t * 2.6 + seed);
    this.pelvis.position.y = 0.72 + breath * 0.016;
    this.pelvis.rotation.x = 0;
    this.pelvis.rotation.z = Math.sin(t * 1.3 + seed) * 0.015;
    this.headGroup.position.x = 0;
    this.headGroup.rotation.z = Math.sin(t * 1.45 + seed) * 0.038;
    this.poseArm('left', { sx: 0.05, sz: -0.22 - breath * 0.03, ex: -0.22 });
    this.poseArm('right', { sx: 0.05, sz: 0.22 + breath * 0.03, ex: -0.22 });
    this.poseLeg('left', { hx: 0, hz: -0.03, kx: 0.04 });
    this.poseLeg('right', { hx: 0, hz: 0.03, kx: 0.04 });
  }

  /**
   * Deterministik canli karikatur yurume dongusu.
   */
  applyWalk(t, speed = 7.8, amp = 0.58) {
    const w = t * speed;
    const s = Math.sin(w);
    const bob = Math.abs(Math.cos(w)) * 0.075;
    this.pelvis.position.y = 0.72 + bob;
    this.pelvis.rotation.z = s * 0.045;
    this.headGroup.position.x = 0;
    this.headGroup.rotation.z = -s * 0.045;

    this.poseLeg('left', { hx: s * amp, kx: Math.max(0, -Math.cos(w)) * 0.52 });
    this.poseLeg('right', { hx: -s * amp, kx: Math.max(0, Math.cos(w)) * 0.52 });
    this.poseArm('left', { sx: -s * amp * 0.8, sz: -0.22, ex: -0.32 });
    this.poseArm('right', { sx: s * amp * 0.8, sz: 0.22, ex: -0.32 });
  }

  /**
   * Sandalyeye oturma pozu (feetUp=true ise masaya ayak uzatir!).
   */
  applySeated(t = 0, { feetUp = false } = {}) {
    this.pelvis.position.y = 0.55;
    this.headGroup.position.x = 0;
    if (feetUp) {
      this.pelvis.rotation.x = -0.22;
      this.poseLeg('left', { hx: -1.35, hz: -0.06, kx: 0.14 });
      this.poseLeg('right', { hx: -1.35, hz: 0.06, kx: 0.14 });
    } else {
      this.pelvis.rotation.x = 0;
      this.poseLeg('left', { hx: -1.45, kx: 1.4 });
      this.poseLeg('right', { hx: -1.45, kx: 1.4 });
    }
    this.headGroup.rotation.z = Math.sin(t * 1.8) * 0.032;
  }

  /**
   * Basit 3-durumlu karikatur replik agzi + canli bas vurgusu.
   */
  applyTalking(t, active = true) {
    if (!active) {
      this.setFace({ mouthOpen: 0 });
      this.headGroup.rotation.x = 0;
      return;
    }
    const step = Math.floor(t * 9.5) % 3;
    this.setFace({ mouthOpen: step });
    this.headGroup.rotation.x = step === 2 ? -0.055 : step === 1 ? -0.02 : 0;
  }

  /**
   * ShortDirector kadraj koruyucusu icin dunya uzayinda karakter sinir noktalarini doner.
   */
  getFramingAnchorsWorld() {
    const scl = new THREE.Vector3();
    this.root.getWorldScale(scl);
    const s = Math.max(0.05, Math.abs(scl.y));

    const footPos = new THREE.Vector3();
    const pelvisPos = new THREE.Vector3();
    const headCenterPos = new THREE.Vector3();
    this.root.getWorldPosition(footPos);
    this.pelvis.getWorldPosition(pelvisPos);
    this.headGroup.getWorldPosition(headCenterPos);

    const chestPos = pelvisPos.clone().lerp(headCenterPos, 0.46);
    const hatExtra =
      this._headwearType === 'top_hat' || this._headwearType === 'general_cap' ? 0.66 : 0.57;
    const topPos = headCenterPos.clone();
    topPos.y += hatExtra * s;

    const sideRadius = (this.steamGroup?.visible ? 0.84 : 0.55) * s;
    return { footPos, pelvisPos, chestPos, headCenterPos, topPos, sideRadius };
  }
}

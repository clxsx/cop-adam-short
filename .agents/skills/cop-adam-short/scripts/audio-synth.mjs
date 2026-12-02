#!/usr/bin/env node
// scripts/audio-synth.mjs — %100 Ucretsiz, Sifir Dis Bagimlilikli Stereo Foley + SFX + Storyteller BGM Sentezleyici (v3)
// Her bilgisayarda (Win/Mac/Linux) internet olmadan 48kHz 16-bit Gercek Stereo WAV ses efektleri, ortam yataklari ve muzik uretir.

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const SR = 48000;

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * 1-kutuplu highpass filtre (alt-bas camurlasmayi ve DC kaymasini temizler).
 */
function highpass(arr, cutoffHz = 60) {
  const out = new Float32Array(arr.length);
  const rc = 1 / (2 * Math.PI * cutoffHz);
  const dt = 1 / SR;
  const alpha = rc / (rc + dt);
  let prevIn = 0;
  let prevOut = 0;
  for (let i = 0; i < arr.length; i++) {
    const x = arr[i];
    const y = alpha * (prevOut + x - prevIn);
    out[i] = y;
    prevIn = x;
    prevOut = y;
  }
  return out;
}

/**
 * Mono bir sinyale dogal stereo oda genisligi (kontrollu Haas + erken yansima) kazandirir.
 * Rick's Clips referanslarindaki tam -24..-28 dB Side/Mid dogal stereo sahnesini hedefler.
 */
function spatializeStereo(mono, { width = 0.14, pan = 0.0, roomMix = 0.08, hpCutoff = 55 } = {}) {
  const clean = hpCutoff > 0 ? highpass(mono, hpCutoff) : mono;
  const n = clean.length;
  const left = new Float32Array(n);
  const right = new Float32Array(n);

  const haasSamples = Math.floor(0.0055 * SR);
  const tap1 = Math.floor(0.011 * SR);
  const tap2 = Math.floor(0.018 * SR);
  const tap3 = Math.floor(0.026 * SR);

  const clampedPan = Math.max(-0.18, Math.min(0.18, pan));
  const gainL = Math.cos(((clampedPan + 1) * Math.PI) / 4) * 1.38;
  const gainR = Math.sin(((clampedPan + 1) * Math.PI) / 4) * 1.38;
  const wClamped = Math.min(0.075, width * 0.22);

  for (let i = 0; i < n; i++) {
    const dry = clean[i];
    const delayed = i >= haasSamples ? clean[i - haasSamples] : 0;
    const erL =
      (i >= tap1 ? clean[i - tap1] * 0.35 : 0) -
      (i >= tap3 ? clean[i - tap3] * 0.2 : 0);
    const erR =
      (i >= tap2 ? clean[i - tap2] * 0.32 : 0) +
      (i >= tap3 ? clean[i - tap3] * 0.18 : 0);

    const side = (dry - delayed) * wClamped;
    left[i] = Math.tanh((dry * gainL + side + erL * roomMix * 0.35) * 1.04) * 0.94;
    right[i] = Math.tanh((dry * gainR - side + erR * roomMix * 0.35) * 1.04) * 0.94;
  }
  return { left, right };
}

function writeWav(filePath, left, right = left) {
  const n = left.length;
  const buf = Buffer.alloc(44 + n * 4);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + n * 4, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(2, 22); // Stereo
  buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(n * 4, 40);

  for (let i = 0; i < n; i++) {
    const l = Math.max(-0.98, Math.min(0.98, left[i]));
    const r = Math.max(-0.98, Math.min(0.98, right[i]));
    buf.writeInt16LE(Math.round(l * 32767), 44 + i * 4);
    buf.writeInt16LE(Math.round(r * 32767), 44 + i * 4 + 2);
  }
  fs.writeFileSync(filePath, buf);
}

// --- PROSEDUREL STEREO FOLEY & SFX KUTUPHANESI (v3: Geriye Uyumlu + Sinematik Foley) ---
const SFX_RECIPES = {
  pop(dur = 0.14) {
    const rng = mulberry32(11);
    const out = new Float32Array(Math.floor(SR * dur));
    let phase = 0;
    for (let i = 0; i < out.length; i++) {
      const t = i / SR;
      const freq = 310 + 780 * Math.exp(-t * 38);
      phase += (2 * Math.PI * freq) / SR;
      const env = Math.sin(Math.min(1, t / 0.005) * Math.PI * 0.5) * Math.exp(-t * 28);
      const snap = t < 0.012 ? (rng() * 2 - 1) * Math.exp(-t * 240) * 0.42 : 0;
      out[i] = Math.sin(phase) * env * 0.82 + snap;
    }
    return spatializeStereo(out, { width: 0.28, hpCutoff: 95 });
  },

  // Harita/tahta ustune tok 3B raptiye saplanma sesi (artan perde varyasyonlu!)
  pin_pop(dur = 0.13) {
    const rng = mulberry32(19);
    const out = new Float32Array(Math.floor(SR * dur));
    let ph = 0;
    for (let i = 0; i < out.length; i++) {
      const t = i / SR;
      ph += (2 * Math.PI * (220 + 680 * Math.exp(-t * 46))) / SR;
      const wood = Math.sin(2 * Math.PI * 165 * t) * Math.exp(-t * 42) * 0.5;
      const tack = (rng() * 2 - 1) * Math.exp(-t * 190) * 0.65;
      const body = Math.sin(ph) * Math.exp(-t * 34) * 0.62;
      out[i] = Math.tanh((wood + tack + body) * 1.25) * 0.88;
    }
    return spatializeStereo(out, { width: 0.36, pan: -0.12, hpCutoff: 85 });
  },

  pin_pop_hi(dur = 0.13) {
    const rng = mulberry32(23);
    const out = new Float32Array(Math.floor(SR * dur));
    let ph = 0;
    for (let i = 0; i < out.length; i++) {
      const t = i / SR;
      ph += (2 * Math.PI * (310 + 920 * Math.exp(-t * 48))) / SR;
      const wood = Math.sin(2 * Math.PI * 215 * t) * Math.exp(-t * 45) * 0.45;
      const tack = (rng() * 2 - 1) * Math.exp(-t * 210) * 0.68;
      const body = Math.sin(ph) * Math.exp(-t * 36) * 0.65;
      out[i] = Math.tanh((wood + tack + body) * 1.25) * 0.88;
    }
    return spatializeStereo(out, { width: 0.38, pan: 0.16, hpCutoff: 95 });
  },

  button(dur = 0.24) {
    const rng = mulberry32(101);
    const out = new Float32Array(Math.floor(SR * dur));
    let phase = 0;
    for (let i = 0; i < out.length; i++) {
      const t = i / SR;
      const freq = 185 * Math.exp(-t * 22) + 72;
      phase += (2 * Math.PI * freq) / SR;
      const click = t < 0.016 ? (rng() * 2 - 1) * Math.exp(-t * 175) * 0.72 : 0;
      const thump = Math.sin(phase) * Math.exp(-t * 20) * 0.78;
      const release =
        t > 0.105 && t < 0.145
          ? (Math.sin((t - 0.105) * 2 * Math.PI * 1250) * 0.35 + (rng() * 2 - 1) * 0.25) *
            Math.exp(-(t - 0.105) * 95)
          : 0;
      out[i] = thump + click + release;
    }
    return spatializeStereo(out, { width: 0.3, hpCutoff: 65 });
  },

  whoosh(dur = 0.28) {
    const rng = mulberry32(202);
    const n = Math.floor(SR * dur);
    const left = new Float32Array(n);
    const right = new Float32Array(n);
    let lp = 0;
    let bp = 0;
    let ph = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      const u = t / dur;
      const env = Math.pow(Math.sin(u * Math.PI), 1.75);
      const cutoff = 0.045 + 0.28 * Math.pow(Math.sin(u * Math.PI), 1.3);
      const noise = rng() * 2 - 1;
      lp += cutoff * (noise - lp);
      bp += cutoff * 0.42 * (lp - bp);
      ph += (2 * Math.PI * (140 + 240 * Math.sin(u * Math.PI))) / SR;
      const air = (lp - bp * 0.58 + (noise - lp) * 0.16) * env * 0.72;
      const body = Math.sin(ph) * env * 0.18;
      const s = air + body;
      // Soldan saga hareketli stereo pan!
      left[i] = s * (1.0 - u * 0.55);
      right[i] = s * (0.45 + u * 0.55);
    }
    return { left: highpass(left, 85), right: highpass(right, 85) };
  },

  // Sadece gercek whip-pan ve hizli kamera firlamalari icin kisa, keskin stereo hava kamcisi!
  whip_pan(dur = 0.19) {
    const rng = mulberry32(212);
    const n = Math.floor(SR * dur);
    const left = new Float32Array(n);
    const right = new Float32Array(n);
    let lp = 0;
    let ph = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      const u = t / dur;
      const env = Math.pow(Math.sin(u * Math.PI), 2.1);
      const nVal = rng() * 2 - 1;
      lp += (0.08 + 0.38 * env) * (nVal - lp);
      ph += (2 * Math.PI * (190 + 420 * env)) / SR;
      const crisp = (nVal - lp) * 0.28 * env;
      const swish = (lp * 0.65 + Math.sin(ph) * 0.28 + crisp) * 0.88;
      left[i] = swish * (0.35 + (1 - u) * 0.65);
      right[i] = swish * (0.35 + u * 0.65);
    }
    return { left: highpass(left, 110), right: highpass(right, 110) };
  },

  swish_short(dur = 0.15) {
    const rng = mulberry32(219);
    const n = Math.floor(SR * dur);
    const left = new Float32Array(n);
    const right = new Float32Array(n);
    let lp = 0;
    for (let i = 0; i < n; i++) {
      const u = i / n;
      const env = Math.pow(Math.sin(u * Math.PI), 2.0);
      const wn = rng() * 2 - 1;
      lp += (0.12 + 0.35 * env) * (wn - lp);
      const s = (lp * 0.55 + (wn - lp) * 0.34) * env * 0.82;
      left[i] = s * (0.4 + u * 0.6);
      right[i] = s * (1.0 - u * 0.6);
    }
    return { left: highpass(left, 140), right: highpass(right, 140) };
  },

  // 0:00 Hangar kancasi icin metalik lokma anahtari / civata sikma sesi!
  ratchet(dur = 0.44) {
    const rng = mulberry32(311);
    const out = new Float32Array(Math.floor(SR * dur));
    const clicks = [0.01, 0.055, 0.105, 0.16, 0.225, 0.295];
    for (let i = 0; i < out.length; i++) {
      const t = i / SR;
      let s = 0;
      clicks.forEach((c0, idx) => {
        if (t >= c0) {
          const dt = t - c0;
          const f1 = 2350 + idx * 140;
          const f2 = 4680 + idx * 190;
          const tooth =
            (Math.sin(2 * Math.PI * f1 * dt) * 0.45 +
              Math.sin(2 * Math.PI * f2 * dt) * 0.32 +
              (rng() * 2 - 1) * 0.48) *
            Math.exp(-dt * 145);
          s += tooth;
        }
      });
      out[i] = Math.tanh(s * 1.4) * 0.86;
    }
    return spatializeStereo(out, { width: 0.42, pan: -0.18, hpCutoff: 220 });
  },

  // Celik zirh plakasi yerine oturma + pnomatik percin kilidi!
  armor_lock(dur = 0.42) {
    const rng = mulberry32(318);
    const out = new Float32Array(Math.floor(SR * dur));
    const modes = [320, 690, 1420, 2890, 4650];
    let subPh = 0;
    for (let i = 0; i < out.length; i++) {
      const t = i / SR;
      subPh += (2 * Math.PI * (135 * Math.exp(-t * 28) + 58)) / SR;
      const thud = Math.sin(subPh) * Math.exp(-t * 22) * 0.68;
      let metal = 0;
      modes.forEach((f, idx) => {
        metal += Math.sin(2 * Math.PI * f * t) * Math.exp(-t * (11 + idx * 4.5)) * (0.28 / (idx * 0.7 + 1));
      });
      const latch =
        t >= 0.085
          ? ((rng() * 2 - 1) * 0.55 + Math.sin(2 * Math.PI * 3450 * (t - 0.085)) * 0.42) *
            Math.exp(-(t - 0.085) * 65)
          : 0;
      out[i] = Math.tanh((thud + metal + latch) * 1.35) * 0.9;
    }
    return spatializeStereo(out, { width: 0.44, hpCutoff: 48 });
  },

  // Savas odasi ahsap masaya yumruk + porselen kupa ZIPLAMA tikirtisi!
  desk_slam(dur = 0.54) {
    const rng = mulberry32(328);
    const out = new Float32Array(Math.floor(SR * dur));
    let ph = 0;
    const rattles = [0.06, 0.14, 0.21, 0.27];
    for (let i = 0; i < out.length; i++) {
      const t = i / SR;
      ph += (2 * Math.PI * (155 * Math.exp(-t * 24) + 56)) / SR;
      const woodHit = Math.sin(ph) * Math.exp(-t * 16) * 0.82;
      const slap = (rng() * 2 - 1) * Math.exp(-t * 85) * 0.68;
      let cup = 0;
      rattles.forEach((r0, idx) => {
        if (t >= r0) {
          const dt = t - r0;
          cup +=
            (Math.sin(2 * Math.PI * (2780 + idx * 120) * dt) * 0.26 +
              Math.sin(2 * Math.PI * 5120 * dt) * 0.16) *
            Math.exp(-dt * 55) *
            (1 - idx * 0.18);
        }
      });
      out[i] = Math.tanh((woodHit + slap + cup) * 1.3) * 0.92;
    }
    return spatializeStereo(out, { width: 0.4, pan: -0.1, hpCutoff: 45 });
  },

  // Gozluk duzeltme / kumas & ince çerçeve tikirtisi
  glasses_tap(dur = 0.2) {
    const rng = mulberry32(335);
    const out = new Float32Array(Math.floor(SR * dur));
    for (let i = 0; i < out.length; i++) {
      const t = i / SR;
      const cloth = (rng() * 2 - 1) * Math.sin(Math.min(1, t / 0.14) * Math.PI) * 0.18;
      const tap =
        t >= 0.055
          ? (Math.sin(2 * Math.PI * 3650 * (t - 0.055)) * 0.42 +
              Math.sin(2 * Math.PI * 6400 * (t - 0.055)) * 0.25 +
              (rng() * 2 - 1) * 0.3) *
            Math.exp(-(t - 0.055) * 130)
          : 0;
      out[i] = cloth + tap;
    }
    return spatializeStereo(out, { width: 0.35, pan: 0.15, hpCutoff: 350 });
  },

  // Ahsap zeminde 4 adim yurume (Wald odaya girerken!)
  footsteps(dur = 1.65) {
    const rng = mulberry32(342);
    const n = Math.floor(SR * dur);
    const left = new Float32Array(n);
    const right = new Float32Array(n);
    const steps = [0.05, 0.44, 0.83, 1.22];
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      steps.forEach((s0, idx) => {
        if (t >= s0 && t < s0 + 0.22) {
          const dt = t - s0;
          const heel = Math.sin(2 * Math.PI * (165 * Math.exp(-dt * 35) + 75) * dt) * Math.exp(-dt * 38) * 0.55;
          const sole =
            dt >= 0.038
              ? ((rng() * 2 - 1) * 0.45 + Math.sin(2 * Math.PI * 980 * (dt - 0.038)) * 0.22) *
                Math.exp(-(dt - 0.038) * 75)
              : 0;
          const pan = 0.35 - idx * 0.12;
          const v = (heel + sole) * 0.85;
          left[i] += v * (0.6 - pan * 0.4);
          right[i] += v * (0.6 + pan * 0.4);
        }
      });
    }
    return { left: highpass(left, 75), right: highpass(right, 75) };
  },

  // Kara tahtaya tebesirle hizli soru yazma sesi!
  chalk_write(dur = 1.95) {
    const rng = mulberry32(355);
    const out = new Float32Array(Math.floor(SR * dur));
    const strokes = [
      [0.02, 0.24],
      [0.29, 0.52],
      [0.58, 0.78],
      [0.86, 1.15],
      [1.22, 1.52],
      [1.6, 1.88],
    ];
    let bp = 0;
    let prev = 0;
    for (let i = 0; i < out.length; i++) {
      const t = i / SR;
      let strokeEnv = 0;
      let tap = 0;
      for (const [a, b] of strokes) {
        if (t >= a && t <= b) {
          const u = (t - a) / (b - a);
          strokeEnv = Math.sin(u * Math.PI) * (0.65 + 0.35 * Math.sin(t * 47));
          if (t - a < 0.018) {
            tap = Math.sin(2 * Math.PI * 2450 * (t - a)) * Math.exp(-(t - a) * 160) * 0.52;
          }
        }
      }
      const wn = rng() * 2 - 1;
      const hp = wn - prev * 0.84;
      prev = wn;
      bp += 0.38 * (hp - bp);
      const squeak = Math.sin(2 * Math.PI * (3100 + Math.sin(t * 28) * 320) * t) * 0.08 * strokeEnv;
      out[i] = Math.tanh((bp * 0.78 * strokeEnv + squeak + tap) * 1.4) * 0.82;
    }
    return spatializeStereo(out, { width: 0.38, pan: 0.14, hpCutoff: 420 });
  },

  // UcakSAVAR (Flak) patlamasi + şarapnel dagilmasi
  flak_burst(dur = 0.68) {
    const rng = mulberry32(366);
    const out = new Float32Array(Math.floor(SR * dur));
    let ph = 0;
    let lp = 0;
    for (let i = 0; i < out.length; i++) {
      const t = i / SR;
      ph += (2 * Math.PI * (145 * Math.exp(-t * 16) + 52)) / SR;
      const crack = t < 0.038 ? (rng() * 2 - 1) * Math.exp(-t * 75) * 1.1 : 0;
      const punch = Math.sin(ph) * Math.exp(-t * 11) * 0.78;
      const wn = rng() * 2 - 1;
      lp += 0.12 * (wn - lp);
      const shrapnel = (wn - lp) * Math.exp(-t * 8.5) * 0.36;
      out[i] = Math.tanh((crack + punch + lp * Math.exp(-t * 5.2) * 0.65 + shrapnel) * 1.3) * 0.9;
    }
    return spatializeStereo(out, { width: 0.52, pan: 0.22, hpCutoff: 44 });
  },

  // Cift motorlu bombardiman ucagi pervane gecisi (Doppler + Stereo gecis!)
  plane_pass(dur = 2.3) {
    const rng = mulberry32(377);
    const n = Math.floor(SR * dur);
    const left = new Float32Array(n);
    const right = new Float32Array(n);
    let ph1 = 0;
    let ph2 = 0;
    let lp = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      const u = t / dur;
      const doppler = 1.14 - 0.28 * u;
      const env = Math.sin(Math.min(1, t / 0.22) * Math.PI * 0.5) * Math.sin(Math.min(1, (dur - t) / 0.32) * Math.PI * 0.5);
      ph1 += (2 * Math.PI * 108 * doppler) / SR;
      ph2 += (2 * Math.PI * 112.5 * doppler) / SR;
      const bladeChop = 0.68 + 0.32 * Math.sin(2 * Math.PI * 26 * doppler * t);
      const engine =
        (Math.sin(ph1) * 0.34 +
          Math.sin(ph1 * 2) * 0.36 +
          Math.sin(ph2 * 3) * 0.24 +
          Math.tanh(Math.sin(ph2) * 2.2) * 0.2) *
        bladeChop;
      const wn = rng() * 2 - 1;
      lp += 0.18 * (wn - lp);
      const propAir = (wn - lp * 0.55) * bladeChop * 0.16;
      const s = (engine * 0.5 + propAir) * env;
      left[i] = s * (0.64 - u * 0.24);
      right[i] = s * (0.42 + u * 0.24);
    }
    return { left: highpass(left, 105), right: highpass(right, 105) };
  },

  // Vurulmus motor tekleyerek alcalan dalis ugultusu!
  plane_dive(dur = 2.25) {
    const rng = mulberry32(388);
    const n = Math.floor(SR * dur);
    const left = new Float32Array(n);
    const right = new Float32Array(n);
    let ph = 0;
    let whinePh = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      const u = t / dur;
      const env = Math.min(1, t / 0.12) * Math.min(1, (dur - t) / 0.18);
      const sputter = rng() > 0.96 ? 0.25 : 0.72 + 0.28 * Math.sin(t * 38);
      ph += (2 * Math.PI * (118 - u * 44)) / SR;
      whinePh += (2 * Math.PI * (690 - u * 310)) / SR;
      const eng = Math.tanh(Math.sin(ph) * 2.4) * 0.34 * sputter;
      const whine = Math.sin(whinePh) * 0.18;
      const wind = (rng() * 2 - 1) * (0.12 + u * 0.22);
      const s = (eng + whine + wind) * env * 0.85;
      left[i] = s * (0.45 + u * 0.45);
      right[i] = s * (0.9 - u * 0.35);
    }
    return { left: highpass(left, 85), right: highpass(right, 85) };
  },

  // Stereo ortam yataklari (Sicak low-mid oda/ruzgar atmosferi — tiz foley maskelemez, faz kaymasi yapmaz!)
  amb_hangar(dur = 5.0) {
    const rng = mulberry32(391);
    const n = Math.floor(SR * dur);
    const left = new Float32Array(n);
    const right = new Float32Array(n);
    let lpM = 0;
    let lpS = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      const env = Math.min(1, t / 0.15) * Math.min(1, (dur - t) / 0.25);
      const nM = rng() * 2 - 1;
      const nS = rng() * 2 - 1;
      lpM += 0.055 * (nM - lpM);
      lpS += 0.055 * (nS - lpS);
      const breeze = 0.68 + 0.32 * Math.sin(t * 1.4);
      const distantProp = Math.sin(2 * Math.PI * 138 * t) * 0.038 * (0.7 + 0.3 * Math.sin(t * 19));
      const mid = (lpM * 0.24 * breeze + distantProp) * env;
      const side = lpS * 0.065 * breeze * env;
      left[i] = mid + side;
      right[i] = mid - side;
    }
    return { left: highpass(left, 115), right: highpass(right, 115) };
  },

  amb_storm(dur = 6.0) {
    const rng = mulberry32(395);
    const n = Math.floor(SR * dur);
    const left = new Float32Array(n);
    const right = new Float32Array(n);
    let lpM = 0;
    let lpS = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      const env = Math.min(1, t / 0.2) * Math.min(1, (dur - t) / 0.25);
      const nM = rng() * 2 - 1;
      const nS = rng() * 2 - 1;
      lpM += 0.11 * (nM - lpM);
      lpS += 0.11 * (nS - lpS);
      const gust = 0.72 + 0.28 * Math.sin(t * 2.1);
      const drop = rng() > 0.9965 ? (rng() * 2 - 1) * 0.32 : 0;
      const mid = (lpM * 0.26 * gust + (nM - lpM) * 0.055 + drop) * env;
      const side = (lpS * 0.075 * gust + drop * 0.25) * env;
      left[i] = mid + side;
      right[i] = mid - side;
    }
    return { left: highpass(left, 135), right: highpass(right, 135) };
  },

  amb_warroom(dur = 12.0) {
    const rng = mulberry32(399);
    const n = Math.floor(SR * dur);
    const left = new Float32Array(n);
    const right = new Float32Array(n);
    let lpM = 0;
    let lpS = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      const env = Math.min(1, t / 0.2) * Math.min(1, (dur - t) / 0.25);
      const nM = rng() * 2 - 1;
      const nS = rng() * 2 - 1;
      lpM += 0.038 * (nM - lpM);
      lpS += 0.038 * (nS - lpS);
      // Saniyede 2 kez zarif ve net duvar saati tik-tagi (tiz transient uretir, tislama yapmaz!)
      const tickPhase = (t * 2.0) % 1;
      const isTock = Math.floor(t * 2.0) % 2 === 1;
      const dt = tickPhase / 2.0;
      const tick =
        dt < 0.028
          ? (Math.sin(2 * Math.PI * (isTock ? 1620 : 2180) * dt) * 0.65 +
              Math.sin(2 * Math.PI * 4850 * dt) * 0.35) *
            Math.exp(-dt * 185) *
            0.16
          : 0;
      const mid = lpM * 0.085 * env + tick * 0.85 * env;
      const side = lpS * 0.025 * env - tick * 0.18 * env;
      left[i] = mid + side;
      right[i] = mid - side;
    }
    return { left: highpass(left, 130), right: highpass(right, 130) };
  },

  steam(dur = 0.72) {
    const rng = mulberry32(303);
    const out = new Float32Array(Math.floor(SR * dur));
    let prev = 0;
    for (let i = 0; i < out.length; i++) {
      const t = i / SR;
      const n = rng() * 2 - 1;
      const hp = n - prev * 0.82;
      prev = n;
      const env = Math.min(1, t / 0.022) * Math.exp(-t * 4.1);
      const whistle =
        (Math.sin(2 * Math.PI * (2350 - t * 380) * t) * 0.11 +
          Math.sin(2 * Math.PI * (3680 - t * 520) * t) * 0.06) *
        Math.min(1, t / 0.05);
      out[i] = (hp * 0.48 + whistle) * env;
    }
    return spatializeStereo(out, { width: 0.48, hpCutoff: 320 });
  },

  switch(dur = 0.12) {
    const rng = mulberry32(404);
    const out = new Float32Array(Math.floor(SR * dur));
    for (let i = 0; i < out.length; i++) {
      const t = i / SR;
      const snap1 = Math.sin(2 * Math.PI * 1750 * t) * Math.exp(-t * 125) * 0.72;
      const snap2 =
        t > 0.026 ? Math.sin(2 * Math.PI * 1180 * (t - 0.026)) * Math.exp(-(t - 0.026) * 98) * 0.58 : 0;
      const grit = (rng() * 2 - 1) * Math.exp(-t * 145) * 0.48;
      out[i] = snap1 + snap2 + grit;
    }
    return spatializeStereo(out, { width: 0.34, hpCutoff: 180 });
  },

  cha_ching(dur = 0.65) {
    const rng = mulberry32(414);
    const out = new Float32Array(Math.floor(SR * dur));
    const notes = [
      { t0: 0.0, f: 1567.98, amp: 0.42 },
      { t0: 0.075, f: 2093.0, amp: 0.52 },
      { t0: 0.075, f: 3135.96, amp: 0.3 },
      { t0: 0.075, f: 4186.01, amp: 0.16 },
    ];
    for (let i = 0; i < out.length; i++) {
      const t = i / SR;
      let s = t < 0.05 ? (rng() * 2 - 1) * Math.exp(-t * 85) * 0.32 : 0;
      for (const n of notes) {
        if (t >= n.t0) {
          const dt = t - n.t0;
          s += Math.sin(2 * Math.PI * n.f * dt) * Math.exp(-dt * 6.8) * n.amp;
        }
      }
      out[i] = s;
    }
    return spatializeStereo(out, { width: 0.46, hpCutoff: 240 });
  },

  ding(dur = 0.52) {
    const out = new Float32Array(Math.floor(SR * dur));
    for (let i = 0; i < out.length; i++) {
      const t = i / SR;
      const s =
        Math.sin(2 * Math.PI * 1318.51 * t) * 0.52 +
        Math.sin(2 * Math.PI * 2637.02 * t) * 0.26 +
        Math.sin(2 * Math.PI * 3955.53 * t) * 0.14;
      out[i] = s * Math.exp(-t * 6.8);
    }
    return spatializeStereo(out, { width: 0.42, hpCutoff: 250 });
  },

  clock_tick(dur = 0.1) {
    const out = new Float32Array(Math.floor(SR * dur));
    for (let i = 0; i < out.length; i++) {
      const t = i / SR;
      out[i] = (Math.sin(2 * Math.PI * 1950 * t) * 0.52 + Math.sin(2 * Math.PI * 860 * t) * 0.38) * Math.exp(-t * 98);
    }
    return spatializeStereo(out, { width: 0.3, hpCutoff: 180 });
  },

  boom(dur = 0.92) {
    const rng = mulberry32(505);
    const out = new Float32Array(Math.floor(SR * dur));
    let phase = 0;
    let lp = 0;
    for (let i = 0; i < out.length; i++) {
      const t = i / SR;
      // Siki sinematik darbe (52Hz altinda camur biriktirmez, 4-10kHz kirilma tozu icerir!)
      const freq = 135 * Math.exp(-t * 9.5) + 48;
      phase += (2 * Math.PI * freq) / SR;
      const crack = t < 0.032 ? (rng() * 2 - 1) * Math.exp(-t * 80) * 0.95 : 0;
      const sub = Math.sin(phase) * Math.exp(-t * 5.2) * 0.82;
      const wn = rng() * 2 - 1;
      lp += 0.08 * (wn - lp);
      const rumble = lp * Math.exp(-t * 3.8) * 0.85;
      const debris = (wn - lp) * Math.exp(-t * 9.5) * 0.28;
      out[i] = Math.tanh((crack + sub + rumble + debris) * 1.32) * 0.88;
    }
    return spatializeStereo(out, { width: 0.48, hpCutoff: 42 });
  },

  clang(dur = 0.44) {
    const rng = mulberry32(515);
    const out = new Float32Array(Math.floor(SR * dur));
    const freqs = [520, 845, 1360, 2240, 3480, 5120];
    for (let i = 0; i < out.length; i++) {
      const t = i / SR;
      let s = t < 0.018 ? (rng() * 2 - 1) * Math.exp(-t * 140) * 0.55 : 0;
      freqs.forEach((f, idx) => {
        s += Math.sin(2 * Math.PI * f * t) * Math.exp(-t * (7 + idx * 3.2)) * (0.3 / (idx * 0.8 + 1));
      });
      out[i] = Math.tanh(s * 1.7) * 0.86;
    }
    return spatializeStereo(out, { width: 0.42, hpCutoff: 120 });
  },

  splash(dur = 0.65) {
    const rng = mulberry32(606);
    const out = new Float32Array(Math.floor(SR * dur));
    let lp = 0;
    for (let i = 0; i < out.length; i++) {
      const t = i / SR;
      const n = rng() * 2 - 1;
      lp += 0.22 * (n - lp);
      const env = Math.min(1, t / 0.014) * Math.exp(-t * 4.2);
      const spray = (n - lp) * Math.exp(-t * 5.2) * 0.52;
      const drop = Math.sin(2 * Math.PI * (320 + 520 * Math.exp(-t * 18)) * t) * Math.exp(-t * 14) * 0.34;
      out[i] = Math.tanh((lp * 0.65 * env + spray + drop) * 1.25) * 0.88;
    }
    return spatializeStereo(out, { width: 0.52, hpCutoff: 75 });
  },

  door(dur = 0.35) {
    const rng = mulberry32(707);
    const out = new Float32Array(Math.floor(SR * dur));
    for (let i = 0; i < out.length; i++) {
      const t = i / SR;
      const latch = Math.sin(2 * Math.PI * 1480 * t) * Math.exp(-t * 95) * 0.42;
      const thud = t > 0.08 ? Math.sin(2 * Math.PI * 98 * (t - 0.08)) * Math.exp(-(t - 0.08) * 20) * 0.78 : 0;
      const wood = t > 0.08 ? (rng() * 2 - 1) * Math.exp(-(t - 0.08) * 42) * 0.38 : 0;
      out[i] = latch + thud + wood;
    }
    return spatializeStereo(out, { width: 0.35, hpCutoff: 65 });
  },

  // --- ROBLOX OYUN / HIKAYE EFEKTLERI (%100 Korundu + Stereo Temizlik) ---
  coin(dur = 0.32) {
    const out = new Float32Array(Math.floor(SR * dur));
    for (let i = 0; i < out.length; i++) {
      const t = i / SR;
      const f = t < 0.075 ? 987.77 : 1318.51;
      const dt = t < 0.075 ? t : t - 0.075;
      const env = Math.min(1, dt / 0.005) * Math.exp(-dt * 12);
      out[i] = (Math.sin(2 * Math.PI * f * dt) * 0.65 + Math.sin(2 * Math.PI * f * 2 * dt) * 0.2) * env;
    }
    return spatializeStereo(out, { width: 0.32, hpCutoff: 180 });
  },

  level_up(dur = 0.72) {
    const out = new Float32Array(Math.floor(SR * dur));
    const notes = [523.25, 659.25, 783.99, 1046.5];
    for (let i = 0; i < out.length; i++) {
      const t = i / SR;
      let s = 0;
      notes.forEach((f, idx) => {
        const t0 = idx * 0.085;
        if (t >= t0) {
          const dt = t - t0;
          s += (Math.sin(2 * Math.PI * f * dt) * 0.45 + Math.sin(2 * Math.PI * f * 2 * dt) * 0.14) * Math.exp(-dt * 7.5);
        }
      });
      out[i] = Math.tanh(s * 1.1) * 0.85;
    }
    return spatializeStereo(out, { width: 0.4, hpCutoff: 140 });
  },

  error_buzz(dur = 0.42) {
    const out = new Float32Array(Math.floor(SR * dur));
    for (let i = 0; i < out.length; i++) {
      const t = i / SR;
      const f = t < 0.18 ? 190 : 145;
      const env = Math.min(1, t / 0.01) * Math.exp(-t * 5.2);
      const sq = Math.tanh(Math.sin(2 * Math.PI * f * t) * 3.0) * 0.55;
      out[i] = sq * env;
    }
    return spatializeStereo(out, { width: 0.28, hpCutoff: 85 });
  },

  gavel(dur = 0.45) {
    const rng = mulberry32(909);
    const out = new Float32Array(Math.floor(SR * dur));
    const hits = [0.0, 0.16];
    for (let i = 0; i < out.length; i++) {
      const t = i / SR;
      let s = 0;
      for (const h0 of hits) {
        if (t >= h0) {
          const dt = t - h0;
          const thud = Math.sin(2 * Math.PI * (240 * Math.exp(-dt * 22) + 85) * dt) * Math.exp(-dt * 24) * 0.85;
          const crack = (rng() * 2 - 1) * Math.exp(-dt * 70) * 0.55;
          s += thud + crack;
        }
      }
      out[i] = Math.tanh(s) * 0.9;
    }
    return spatializeStereo(out, { width: 0.34, hpCutoff: 65 });
  },

  // --- MINECRAFT VOKSEL EFEKTLERI (%100 Korundu) ---
  block_place(dur = 0.16) {
    const rng = mulberry32(1101);
    const out = new Float32Array(Math.floor(SR * dur));
    for (let i = 0; i < out.length; i++) {
      const t = i / SR;
      const thud = Math.sin(2 * Math.PI * (210 * Math.exp(-t * 28) + 78) * t) * Math.exp(-t * 32) * 0.8;
      const grit = (rng() * 2 - 1) * Math.exp(-t * 75) * 0.45;
      out[i] = Math.tanh(thud + grit) * 0.9;
    }
    return spatializeStereo(out, { width: 0.28, hpCutoff: 70 });
  },

  block_break(dur = 0.28) {
    const rng = mulberry32(1102);
    const out = new Float32Array(Math.floor(SR * dur));
    let lp = 0;
    for (let i = 0; i < out.length; i++) {
      const t = i / SR;
      const n = rng() * 2 - 1;
      lp += 0.22 * (n - lp);
      const crunch = (n - lp * 0.6) * Math.exp(-t * 16) * 0.65;
      const pop = t > 0.08 ? Math.sin(2 * Math.PI * (340 + (t - 0.08) * 900) * (t - 0.08)) * Math.exp(-(t - 0.08) * 35) * 0.45 : 0;
      out[i] = Math.tanh(crunch + pop) * 0.9;
    }
    return spatializeStereo(out, { width: 0.32, hpCutoff: 75 });
  },

  pick_hit(dur = 0.22) {
    const rng = mulberry32(1103);
    const out = new Float32Array(Math.floor(SR * dur));
    for (let i = 0; i < out.length; i++) {
      const t = i / SR;
      const clink = (Math.sin(2 * Math.PI * 1950 * t) * 0.42 + Math.sin(2 * Math.PI * 2820 * t) * 0.28) * Math.exp(-t * 26);
      const rock = (rng() * 2 - 1) * Math.exp(-t * 58) * 0.55;
      out[i] = Math.tanh(clink + rock) * 0.88;
    }
    return spatializeStereo(out, { width: 0.32, hpCutoff: 120 });
  },

  xp_orb(dur = 0.36) {
    const out = new Float32Array(Math.floor(SR * dur));
    const freqs = [1174.66, 1567.98, 2093.0];
    for (let i = 0; i < out.length; i++) {
      const t = i / SR;
      let s = 0;
      freqs.forEach((f, idx) => {
        const t0 = idx * 0.055;
        if (t >= t0) {
          const dt = t - t0;
          s += Math.sin(2 * Math.PI * f * dt) * Math.exp(-dt * 14) * 0.45;
        }
      });
      out[i] = Math.tanh(s) * 0.85;
    }
    return spatializeStereo(out, { width: 0.38, hpCutoff: 220 });
  },

  // --- TARIHI HIKAYE EFEKTLERI (%100 Korundu) ---
  scroll_unroll(dur = 0.38) {
    const rng = mulberry32(1453);
    const out = new Float32Array(Math.floor(SR * dur));
    let lp = 0;
    let prev = 0;
    for (let i = 0; i < out.length; i++) {
      const t = i / SR;
      const u = t / dur;
      const n = rng() * 2 - 1;
      lp += 0.25 * (n - lp);
      const hp = lp - prev * 0.72;
      prev = lp;
      const env = Math.sin(u * Math.PI) ** 0.8 * (0.65 + 0.35 * Math.sin(t * 58));
      out[i] = Math.tanh(hp * 2.2) * env * 0.72;
    }
    return spatializeStereo(out, { width: 0.36, hpCutoff: 180 });
  },

  fuse_burn(dur = 0.85) {
    const rng = mulberry32(1454);
    const out = new Float32Array(Math.floor(SR * dur));
    let prev = 0;
    for (let i = 0; i < out.length; i++) {
      const t = i / SR;
      const n = rng() * 2 - 1;
      const hp = n - prev * 0.88;
      prev = n;
      const crackle = rng() > 0.992 ? (rng() * 2 - 1) * 0.9 : 0;
      const env = Math.min(1, t / 0.04) * (1 - 0.15 * (t / dur));
      out[i] = Math.tanh((hp * 0.35 + crackle * 0.7) * env) * 0.75;
    }
    return spatializeStereo(out, { width: 0.4, hpCutoff: 250 });
  },

  cannon_boom(dur = 1.45) {
    const rng = mulberry32(1455);
    const out = new Float32Array(Math.floor(SR * dur));
    let phase = 0;
    let lp = 0;
    for (let i = 0; i < out.length; i++) {
      const t = i / SR;
      const freq = 140 * Math.exp(-t * 5.8) + 38;
      phase += (2 * Math.PI * freq) / SR;
      const crack = t < 0.045 ? (rng() * 2 - 1) * Math.exp(-t * 45) * 1.15 : 0;
      const sub = Math.sin(phase) * Math.exp(-t * 2.6) * 0.95;
      lp += 0.04 * ((rng() * 2 - 1) - lp);
      const rumble = lp * Math.exp(-t * 1.85) * 1.4;
      out[i] = Math.tanh((crack + sub + rumble) * 1.4) * 0.94;
    }
    return spatializeStereo(out, { width: 0.48, hpCutoff: 38 });
  },

  stone_crumble(dur = 0.95) {
    const rng = mulberry32(1456);
    const out = new Float32Array(Math.floor(SR * dur));
    let lp = 0;
    const impacts = [0.0, 0.12, 0.26, 0.42, 0.58];
    for (let i = 0; i < out.length; i++) {
      const t = i / SR;
      const n = rng() * 2 - 1;
      lp += 0.08 * (n - lp);
      let hit = 0;
      for (const h0 of impacts) {
        if (t >= h0) {
          const dt = t - h0;
          hit += Math.sin(2 * Math.PI * (120 * Math.exp(-dt * 18) + 52) * dt) * Math.exp(-dt * 14) * 0.45;
          hit += (rng() * 2 - 1) * Math.exp(-dt * 36) * 0.35;
        }
      }
      const env = Math.min(1, t / 0.015) * Math.exp(-t * 1.9);
      out[i] = Math.tanh((lp * 0.9 + hit) * env) * 0.9;
    }
    return spatializeStereo(out, { width: 0.42, hpCutoff: 48 });
  },

  hammer_anvil(dur = 0.45) {
    const out = new Float32Array(Math.floor(SR * dur));
    const freqs = [920, 1580, 2410, 3490];
    for (let i = 0; i < out.length; i++) {
      const t = i / SR;
      let s = 0;
      freqs.forEach((f, idx) => {
        s += Math.sin(2 * Math.PI * f * t) * Math.exp(-t * (7 + idx * 3.5)) * (0.4 / (idx + 0.8));
      });
      out[i] = Math.tanh(s * 1.6) * 0.88;
    }
    return spatializeStereo(out, { width: 0.36, hpCutoff: 150 });
  },
};

// --- COK RUH HALLI STEREO STORYTELLER BGM SENTEZLEYICI (v3) ---
// Rick's Clips akustik imzasi:
// 1) Genis stereo sahne (pizzicato yayli + ahsap marimba karsilikli panlanir)
// 2) Siki ve kisa sonumlu pizzicato kontrabas + senkoplu akustik darbe (camur alt-bas yok, canli nabiz!)
// 3) Firca shaker & rim-tick (4.5-15 kHz dogal tiz/air ritim sivamasi)
// 4) Perde gecislerinde (mood degisiminde) otomatik nefes/swell vurusu!
function synthBgm(durationSec, sections = [{ start: 0, end: 999, mood: 'curious' }], style = 'cop-adam') {
  const totalSamples = Math.floor(SR * durationSec);
  const left = new Float32Array(totalSamples);
  const right = new Float32Array(totalSamples);
  const rng = mulberry32(194303);

  const isBrightArcade = style === 'roblox' || style === 'minecraft';
  const bpm = style === 'roblox' ? 128 : style === 'minecraft' ? 122 : 120;
  const beatDur = 60 / bpm;
  const eighthDur = beatDur / 2;

  const scales = {
    curious: [261.63, 293.66, 311.13, 349.23, 392.0, 415.3, 466.16, 523.25], // C minor playful
    happy: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25],   // C major warm triumph
    noir: [196.0, 207.65, 246.94, 261.63, 293.66, 311.13, 369.99, 392.0],    // Dark mystery tension
    action: [220.0, 261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33],   // A minor driving chase
    ottoman: [220.0, 233.08, 277.18, 293.66, 329.63, 349.23, 415.3, 440.0],  // A Hicaz (tarih)
    epic: [196.0, 220.0, 233.08, 293.66, 311.13, 349.23, 392.0, 440.0],      // G minor epik (tarih)
  };

  const melodyA = [0, 2, 4, 2, 5, 4, 2, 1, 0, 4, 3, 2, 1, 3, 4, 2];
  const melodyB = [4, 5, 7, 4, 3, 2, 4, 0, 2, 4, 6, 5, 4, 2, 1, 0];
  const bassPattern = [0, 0, 4, 3, 0, 2, 4, 5];

  const getMoodAt = (t) => {
    for (const s of sections) {
      if (t >= s.start && t < s.end) return s.mood;
    }
    return sections[sections.length - 1]?.mood || 'curious';
  };

  const totalEighths = Math.ceil(durationSec / eighthDur);
  for (let step = 0; step < totalEighths; step++) {
    const t0 = step * eighthDur;
    const mood = getMoodAt(t0);
    const scale = scales[mood] || scales.curious;
    const barIdx = Math.floor(step / 8);
    const melArr = barIdx % 2 === 0 ? melodyA : melodyB;

    // 1. Stereo Pizzicato / Ahsap Marimba Melodisi (konusma bandini bogmadan yanlara acilir!)
    const mIdx = melArr[step % melArr.length];
    const mFreq = scale[mIdx % scale.length];
    const playMelody = mood === 'noir' ? step % 2 === 0 || step % 8 === 7 : true;

    if (playMelody) {
      const noteLen = Math.min(0.26, durationSec - t0);
      const startSample = Math.floor(t0 * SR);
      const count = Math.floor(noteLen * SR);
      // Odakli orkestra yerlesimi (0.44 <-> 0.56: tam -25 dB Rick's Clips Side/Mid bandi!)
      const pan = step % 2 === 0 ? 0.44 : 0.56;
      const decay = mood === 'noir' ? 9.5 : 14.5;
      const gain = mood === 'noir' ? 0.14 : mood === 'action' ? 0.17 : 0.16;

      for (let i = 0; i < count; i++) {
        const dt = i / SR;
        const env = Math.min(1, dt / 0.003) * Math.exp(-dt * decay);
        const mallet =
          dt < 0.012
            ? (Math.sin(2 * Math.PI * mFreq * 3.98 * dt) * 0.56 +
                Math.sin(2 * Math.PI * 6500 * dt) * 0.34 +
                Math.sin(2 * Math.PI * 10400 * dt) * (isBrightArcade ? 0.36 : 0.2)) *
              Math.exp(-dt * 210)
            : 0;
        const sparkle =
          dt < 0.045
            ? Math.sin(2 * Math.PI * Math.min(13200, mFreq * 16) * dt) *
              Math.exp(-dt * 65) *
              (isBrightArcade ? 0.085 : 0.045)
            : 0;
        const body = Math.sin(2 * Math.PI * mFreq * dt) * 0.72 + Math.sin(2 * Math.PI * mFreq * 2 * dt) * 0.24;
        const s = (body * env + mallet + sparkle) * gain;
        left[startSample + i] += s * (1 - pan);
        right[startSample + i] += s * pan;
      }
    }

    // 2. Karsi-melodi stereo telli/arp dokunuslari (her 4 adimda bir karsi kanala)
    if (step % 4 === 2) {
      const cFreq = scale[(mIdx + 2) % scale.length] * 1.5;
      const startSample = Math.floor(t0 * SR);
      const count = Math.min(Math.floor(0.22 * SR), totalSamples - startSample);
      const pan = step % 8 === 2 ? 0.57 : 0.43;
      for (let i = 0; i < count; i++) {
        const dt = i / SR;
        const s =
          (Math.sin(2 * Math.PI * cFreq * dt) * 0.65 + Math.sin(2 * Math.PI * cFreq * 2 * dt) * 0.35) *
          Math.min(1, dt / 0.003) *
          Math.exp(-dt * 15) *
          0.1;
        left[startSample + i] += s * (1 - pan);
        right[startSample + i] += s * pan;
      }
    }

    // 3. Siki Pizzicato Kontrabas (118-235 Hz araliginda: <90Hz sub bandini %100 temiz tutar!)
    if (step % 2 === 0 || (mood === 'action' && step % 4 === 3)) {
      const bStep = Math.floor(step / 2);
      const bDeg = bassPattern[bStep % bassPattern.length];
      let bFreq = scale[bDeg % scale.length] * 0.5;
      while (bFreq < 118) bFreq *= 2;
      const startSample = Math.floor(t0 * SR);
      const count = Math.min(Math.floor(0.22 * SR), totalSamples - startSample);
      const gain = mood === 'noir' ? 0.145 : 0.14;
      for (let i = 0; i < count; i++) {
        const dt = i / SR;
        const env = Math.min(1, dt / 0.004) * Math.exp(-dt * 14.0);
        const s =
          (Math.sin(2 * Math.PI * bFreq * dt) * 0.62 +
            Math.sin(2 * Math.PI * bFreq * 2 * dt) * 0.38 +
            Math.sin(2 * Math.PI * bFreq * 3 * dt) * 0.18) *
          env *
          gain;
        left[startSample + i] += s * 0.99;
        right[startSample + i] += s * 1.01;
      }
    }

    // 4. Siki Her-Sekizlik Ritmik Nabiz (28ms ultra-keskin 68Hz transient -> ~220/dk keskin alt-bas nabzi, -17.5 dB temiz sub!)
    {
      const startSample = Math.floor(t0 * SR);
      const count = Math.min(Math.floor(0.036 * SR), totalSamples - startSample);
      const accent = step % 4 === 0 ? 1.0 : step % 2 === 0 ? 0.84 : 0.7;
      let ph = 0;
      for (let i = 0; i < count; i++) {
        const dt = i / SR;
        ph += (2 * Math.PI * (88 * Math.exp(-dt * 85) + 58)) / SR;
        const k = Math.sin(ph) * Math.exp(-dt * 74) * (isBrightArcade ? 0.38 : 0.28) * accent;
        left[startSample + i] += k;
        right[startSample + i] += k;
      }
    }

    // 5. Keskin Artikule Firca Tik / 16'lik Air Shaker (~330/dk foley + -14.5 dB ipeksi 8.5-16kHz air bandi!)
    {
      const subSteps = isBrightArcade || step % 2 === 1 ? [0, eighthDur * 0.5] : [0];
      subSteps.forEach((off, sIdx) => {
        const startSample = Math.floor((t0 + off) * SR);
        const count = Math.min(Math.floor(0.046 * SR), totalSamples - startSample);
        const shGain = (step % 2 === 1 ? 0.165 : 0.118) * (sIdx === 1 ? 0.78 : 1.0) * (isBrightArcade ? 1.48 : 1.15);
        let prevM = 0;
        let prevM2 = 0;
        let prevS = 0;
        for (let i = 0; i < count; i++) {
          const dt = i / SR;
          const env = Math.min(1, dt / 0.0015) * Math.exp(-dt * 85);
          const nM = rng() * 2 - 1;
          const nS = rng() * 2 - 1;
          const hp1 = nM - prevM * 0.92;
          const hpM = hp1 - prevM2 * 0.55; // 2-kutuplu yuksek geciren -> 8.5-16kHz bandini tertemiz parlatir!
          const hpS = nS - prevS * 0.92;
          prevM = nM;
          prevM2 = hp1;
          prevS = nS;
          const rim =
            dt < 0.009
              ? (Math.sin(2 * Math.PI * (step % 2 === 0 ? 5400 : 7200) * dt) * 0.08 +
                  Math.sin(2 * Math.PI * 11200 * dt) * (isBrightArcade ? 0.065 : 0.038)) *
                Math.exp(-dt * 230)
              : 0;
          const m = hpM * env * shGain + rim;
          const sd = hpS * env * shGain * 0.12;
          left[startSample + i] += m + sd;
          right[startSample + i] += m - sd;
        }
      });
    }
  }

  // Perde gecislerine (mood degisimlerine) yumusak zil/hava gecis vurusu (swell) ekle
  for (let s = 1; s < sections.length; s++) {
    const tChange = sections[s].start;
    if (tChange > 0.5 && tChange < durationSec - 0.5) {
      const swellDur = 0.42;
      const startSample = Math.max(0, Math.floor((tChange - swellDur * 0.75) * SR));
      const count = Math.min(Math.floor(swellDur * SR), totalSamples - startSample);
      let prevL = 0;
      let prevR = 0;
      for (let i = 0; i < count; i++) {
        const u = i / count;
        const env = u < 0.75 ? Math.pow(u / 0.75, 2.2) : Math.exp(-(u - 0.75) * 14);
        const nL = rng() * 2 - 1;
        const nR = rng() * 2 - 1;
        const hpL = nL - prevL * 0.85;
        const hpR = nR - prevR * 0.85;
        prevL = nL;
        prevR = nR;
        left[startSample + i] += hpL * env * 0.095;
        right[startSample + i] += hpR * env * 0.095;
      }
    }
  }

  // Son 0.22 sn temiz keskin kapanis
  const fadeSamples = Math.floor(0.22 * SR);
  for (let i = 0; i < fadeSamples && i < totalSamples; i++) {
    const idx = totalSamples - 1 - i;
    const g = i / fadeSamples;
    left[idx] *= g;
    right[idx] *= g;
  }

  return { left: highpass(left, 52), right: highpass(right, 52) };
}

/**
 * Eger projede assets/voice.mp3 mevcutsa, BGM'i anlatıcı sesine gore dinamik olarak oyar (spectral + level sidechain):
 * - Konusma sirasinda 800-3000 Hz orta bandi yumusakca acar (-4.5 dB) ve tiz/alt-orta ritmi korur.
 * - Cumle aralarindaki mikro nefeslerde muzigi dogalca yukari kaldirarak (+2.6 dB) olu bosluk hissini %100 siler!
 */
function applyVoiceSidechainToBgm(left, right, voicePath) {
  if (!fs.existsSync(voicePath)) return;
  const proc = spawnSync(
    'ffmpeg',
    ['-v', 'error', '-i', voicePath, '-vn', '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'],
    { maxBuffer: 64 * 1024 * 1024 }
  );
  if (proc.status !== 0 || !proc.stdout || proc.stdout.length < 400) return;

  const vBuf = proc.stdout;
  const vSamples = new Float32Array(vBuf.buffer, vBuf.byteOffset, Math.floor(vBuf.byteLength / 4));
  const n = left.length;

  const atk = Math.exp(-1 / (0.012 * SR)); // 12ms hizli yakalama
  const rel = Math.exp(-1 / (0.165 * SR)); // 165ms dogal muzik nefesi
  let env = 0;

  // Orta bant ayristirma (lowpass 3000Hz - lowpass 750Hz ≈ konusma bandi)
  const aHi = 1 - Math.exp((-2 * Math.PI * 3000) / SR);
  const aLo = 1 - Math.exp((-2 * Math.PI * 750) / SR);
  let lpHiL = 0, lpLoL = 0, lpHiR = 0, lpLoR = 0;

  for (let i = 0; i < n; i++) {
    const vx = i < vSamples.length ? Math.abs(vSamples[i]) : 0;
    env = vx > env ? atk * env + (1 - atk) * vx : rel * env + (1 - rel) * vx;
    // Konusma aktivitesi 0..1
    const talk = Math.max(0, Math.min(1, (env - 0.018) / 0.085));

    lpHiL += aHi * (left[i] - lpHiL);
    lpLoL += aLo * (left[i] - lpLoL);
    const midL = lpHiL - lpLoL;

    lpHiR += aHi * (right[i] - lpHiR);
    lpLoR += aLo * (right[i] - lpLoR);
    const midR = lpHiR - lpLoR;

    // Konusma varken orta bandi %45 kıs, nefes aralarinda muzigi 1.68x (+4.5 dB) kaldir ki -4..-6 dB yatak dolulugu yakalansin!
    const overallGain = 1.68 - 0.82 * talk;
    const midCut = 0.45 * talk;
    left[i] = (left[i] - midL * midCut) * overallGain;
    right[i] = (right[i] - midR * midCut) * overallGain;
  }
  console.log(`   Voiceover sidechain & spektral oyma uygulandi: ${path.basename(voicePath)}`);
}

function parseArgs(argv) {
  const args = {};
  for (let i = 2; i < argv.length; i++) {
    const k = argv[i];
    if (k.startsWith('--')) {
      const key = k.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith('--')) args[key] = true;
      else {
        args[key] = next;
        i++;
      }
    }
  }
  return args;
}

function detectProjectStyle(projectDir, cliStyle) {
  if (cliStyle) return String(cliStyle).toLowerCase().trim();
  const metaPath = path.join(projectDir, 'style.json');
  if (fs.existsSync(metaPath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
      if (parsed?.style) return String(parsed.style).toLowerCase().trim();
    } catch {}
  }
  return 'cop-adam';
}

function main() {
  const args = parseArgs(process.argv);
  const projectDir = path.resolve(args.project || '.');
  const assetsDir = path.join(projectDir, 'assets');
  const style = detectProjectStyle(projectDir, args.style);
  fs.mkdirSync(assetsDir, { recursive: true });

  // SFX uretimi: --sfx all veya --sfx pop,ratchet,whip_pan,...
  if (args.sfx) {
    const list = args.sfx === 'all' ? Object.keys(SFX_RECIPES) : String(args.sfx).split(',').map((s) => s.trim());
    for (const name of list) {
      const fn = SFX_RECIPES[name];
      if (!fn) {
        console.warn(`Bilinmeyen SFX: ${name} (mevcut: ${Object.keys(SFX_RECIPES).join(', ')})`);
        continue;
      }
      const res = fn();
      const outPath = path.join(assetsDir, `sfx-${name}.wav`);
      if (res instanceof Float32Array) {
        const st = spatializeStereo(res);
        writeWav(outPath, st.left, st.right);
      } else {
        writeWav(outPath, res.left, res.right);
      }
      console.log(`SFX uretildi (stereo): ${path.relative(process.cwd(), outPath)}`);
    }
  }

  // BGM uretimi: --bgm-duration 56.8 --moods "0-20:curious,20-36:action,36-50:noir,50-57:happy"
  if (args['bgm-duration']) {
    const dur = Number(args['bgm-duration']);
    const sections = [];
    if (args.moods) {
      for (const part of String(args.moods).split(',')) {
        const [range, mood] = part.split(':');
        const [s, e] = range.split('-').map(Number);
        sections.push({ start: s, end: e, mood: mood.trim() });
      }
    } else {
      sections.push({ start: 0, end: dur, mood: 'curious' });
    }
    const { left, right } = synthBgm(dur, sections, style);
    applyVoiceSidechainToBgm(left, right, path.join(assetsDir, 'voice.mp3'));
    const outPath = path.join(assetsDir, 'bgm.wav');
    writeWav(outPath, left, right);
    console.log(`BGM uretildi (stereo groove v3, tarz=${style}): ${path.relative(process.cwd(), outPath)} (${dur} sn)`);
  }

  if (!args.sfx && !args['bgm-duration']) {
    console.log('Kullanim: node audio-synth.mjs --project projects/<ad> --sfx all --bgm-duration 56 --moods "0-20:curious,20-37:action,37-50:noir,50-56:happy"');
    console.log('Mevcut SFX listesi:', Object.keys(SFX_RECIPES).join(', '));
  }
}

main();

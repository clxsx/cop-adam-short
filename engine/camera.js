// engine/camera.js — Surekli 30fps Sinematik Kamera Koreografisi (Rick's Clips v3: Speed-Ramp, Whip, Impulse & Velocity Blur)
import * as THREE from '../three.module.js';

export const ease = {
  linear: (x) => x,
  inOutCubic: (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
  outCubic: (x) => 1 - Math.pow(1 - x, 3),
  inCubic: (x) => x * x * x,
  inOutQuad: (x) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2),
  outQuart: (x) => 1 - Math.pow(1 - x, 4),
  inQuart: (x) => x * x * x * x,
  inOutQuart: (x) => (x < 0.5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2),
  inOutQuint: (x) => (x < 0.5 ? 16 * x * x * x * x * x : 1 - Math.pow(-2 * x + 2, 5) / 2),
  outQuint: (x) => 1 - Math.pow(1 - x, 5),
  outExpo: (x) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x)),
  inExpo: (x) => (x <= 0 ? 0 : Math.pow(2, 10 * x - 10)),
  inOutExpo: (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    return x < 0.5 ? Math.pow(2, 20 * x - 10) / 2 : (2 - Math.pow(2, -20 * x + 10)) / 2;
  },
  // Rick's Clips imza speed-ramp: hizli firlama + yumusak sinematik yerlesme!
  whip: (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    return x < 0.36
      ? 0.5 * Math.pow(x / 0.36, 2.6)
      : 1 - 0.5 * Math.pow((1 - x) / 0.64, 3.4);
  },
  outBack: (x) => {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  },
  // Sert ama kontrollu snap-zoom / punch yerlesmesi
  punch: (x) => {
    const c1 = 1.15;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  },
  smoothstep: (x) => x * x * (3 - 2 * x),
};

export function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

export function progress(t, start, end, easeFn = ease.inOutCubic) {
  if (end <= start) return t >= end ? 1 : 0;
  const fn = typeof easeFn === 'function' ? easeFn : (ease[easeFn] || ease.inOutCubic);
  return fn(clamp01((t - start) / (end - start)));
}

export function lerp(a, b, p) {
  return a + (b - a) * p;
}

export function lerpVec3(a, b, p, out = new THREE.Vector3()) {
  return out.set(lerp(a[0], b[0], p), lerp(a[1], b[1], p), lerp(a[2], b[2], p));
}

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

function catmullRomVec3(v0, v1, v2, v3, t, out = new THREE.Vector3()) {
  return out.set(
    catmullRom(v0[0], v1[0], v2[0], v3[0], t),
    catmullRom(v0[1], v1[1], v2[1], v3[1], t),
    catmullRom(v0[2], v1[2], v2[2], v3[2], t)
  );
}

function hermiteSegment(u, u0, u1, p0, p1, m0, m1) {
  const h = u1 - u0;
  const t = clamp01((u - u0) / h);
  const t2 = t * t;
  const t3 = t2 * t;
  const h00 = 2 * t3 - 3 * t2 + 1;
  const h10 = t3 - 2 * t2 + t;
  const h01 = -2 * t3 + 3 * t2;
  const h11 = t3 - t2;
  return h00 * p0 + h10 * h * m0 + h01 * p1 + h11 * h * m1;
}

/**
 * 2-keyframe'li duz kamera yollarini otomatik olarak Shorts ritminde
 * C1-surekli speed-ramp egrisine donusturur:
 * - 2.0..3.6sn planlarda: tek keskin speed-ramp atilimi (u=0.38..0.54)
 * - >=3.6sn uzun planlarda: cift vuruslu (double-beat) speed-ramp (u=0.26..0.40 ve u=0.64..0.78)
 */
function autoSpeedRampCurve(u, isLong = false) {
  if (u <= 0) return 0;
  if (u >= 1) return 1;
  if (isLong) {
    if (u < 0.25) return hermiteSegment(u, 0.0, 0.25, 0.0, 0.16, 0.58, 0.95);
    if (u < 0.36) return hermiteSegment(u, 0.25, 0.36, 0.16, 0.52, 0.95, 0.95);
    if (u < 0.63) return hermiteSegment(u, 0.36, 0.63, 0.52, 0.66, 0.85, 0.90);
    if (u < 0.74) return hermiteSegment(u, 0.63, 0.74, 0.66, 0.91, 0.90, 0.82);
    return hermiteSegment(u, 0.74, 1.0, 0.91, 1.0, 0.72, 0.40);
  }
  if (u < 0.37) return hermiteSegment(u, 0.0, 0.37, 0.0, 0.22, 0.56, 1.05);
  if (u < 0.49) return hermiteSegment(u, 0.37, 0.49, 0.22, 0.80, 1.05, 1.02);
  return hermiteSegment(u, 0.49, 1.0, 0.80, 1.0, 0.85, 0.40);
}

function applyParallaxOrbit(outPos, outLook, theta, len, extraYaw = 0, extraPitch = 0) {
  // Dunya uzayindaki yanal yayi tepeyi duzlestirmeden (smooth olcekle) sinirla ki P95 speed-ramp tepesi korunsun!
  const arcScale = Math.min(1.0, 1.08 / Math.max(1.0, len));
  const arcTheta = theta * arcScale;
  const relX = outPos.x - outLook.x;
  const relZ = outPos.z - outLook.z;
  const cosT = Math.cos(arcTheta);
  const sinT = Math.sin(arcTheta);
  outPos.x = outLook.x + relX * cosT - relZ * sinT;
  outPos.z = outLook.z + relX * sinT + relZ * cosT;

  const clampedYaw = Math.max(-0.052, Math.min(0.052, extraYaw));
  const fwdX = outLook.x - outPos.x;
  const fwdZ = outLook.z - outPos.z;
  const cosE = Math.cos(clampedYaw);
  const sinE = Math.sin(clampedYaw);
  outLook.x = outPos.x + fwdX * cosE - fwdZ * sinE;
  outLook.z = outPos.z + fwdX * sinE + fwdZ * cosE;
  if (extraPitch !== 0) {
    outLook.y += Math.max(-0.055, Math.min(0.055, extraPitch)) * Math.max(1.0, len);
  }
}

function evalPoseAt(keyframes, localT, smoothSpline, autoSpeedRamp, seed, outPos, outLook) {
  let idx = 0;
  if (localT <= keyframes[0].t) {
    idx = 0;
  } else if (localT >= keyframes[keyframes.length - 1].t) {
    idx = Math.max(0, keyframes.length - 2);
  } else {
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
  const isTwoKfRamp =
    autoSpeedRamp &&
    keyframes.length === 2 &&
    k0 !== k1 &&
    segDur >= 2.0 &&
    easeName !== 'linear' &&
    easeName !== 'whip';

  const isLong = segDur >= 3.6;
  const u = k0 === k1 || segDur <= 0 ? 0 : clamp01((localT - k0.t) / segDur);
  const easeFn = ease[easeName] || ease.inOutCubic;
  const rawP = easeFn(u);
  // Uzun outCubic kuyruklarinda kameranin son 1.5sn tamamen donmasini (%9 statik kare!) %34 lineer tabanla onle
  const isSlowOutEase =
    (easeName === 'outCubic' || easeName === 'outQuart' || easeName === 'outQuint') && segDur >= 1.15;
  const p =
    k0 === k1
      ? 0
      : isTwoKfRamp
        ? autoSpeedRampCurve(u, isLong)
        : isSlowOutEase && autoSpeedRamp
          ? 0.66 * rawP + 0.34 * u
          : rawP;

  if (smoothSpline && keyframes.length >= 3 && k0 !== k1) {
    const km1 = keyframes[Math.max(0, idx - 1)];
    const kp2 = keyframes[Math.min(keyframes.length - 1, idx + 2)];
    catmullRomVec3(km1.pos, k0.pos, k1.pos, kp2.pos, p, outPos);
    catmullRomVec3(km1.look, k0.look, k1.look, kp2.look, p, outLook);
  } else {
    lerpVec3(k0.pos, k1.pos, p, outPos);
    lerpVec3(k0.look, k1.look, p, outLook);
  }

  let fov = lerp(k0.fov ?? 44, k1.fov ?? 44, p);

  const dx = outLook.x - outPos.x;
  const dy = outLook.y - outPos.y;
  const dz = outLook.z - outPos.z;
  const len = Math.hypot(dx, dy, dz) || 1;
  const rightX = -dz / len;
  const rightZ = dx / len;

  if (isTwoKfRamp) {
    // 2-keyframe planlar: özneyi merkezde tutan sabit-yaricapli 3B orbit + keskin speed-ramp dolly vurusu!
    // outLook kaydirilmadigi icin karakter asla kenara savrulmaz ama arka/on plan yuksek paralaksla (%7-9/sn medyan, %19-23/sn P95) akar!
    const fovDelta = (k1.fov ?? 44) - (k0.fov ?? 44);
    const snapSign = fovDelta > 1.5 ? 1 : -1;

    let snapEnv;
    let b1;
    if (isLong) {
      b1 = ease.smoothstep(clamp01((u - 0.25) / 0.10));
      const b2 = ease.smoothstep(clamp01((u - 0.63) / 0.10));
      const settle = 1 - 0.28 * ease.smoothstep(clamp01((u - 0.82) / 0.18));
      snapEnv = (0.58 * b1 + 0.72 * b2) * settle;
    } else {
      b1 = ease.smoothstep(clamp01((u - 0.37) / 0.10));
      const settle = 1 - 0.30 * ease.smoothstep(clamp01((u - 0.60) / 0.40));
      snapEnv = b1 * settle;
    }

    fov += snapSign * 7.8 * snapEnv;
    const push = -snapSign * 0.62 * snapEnv;
    outPos.x += (dx / len) * push;
    outPos.y += (dy / len) * push * 0.22;
    outPos.z += (dz / len) * push;

    const latTravel = Math.hypot(k1.pos[0] - k0.pos[0], k1.pos[2] - k0.pos[2]);
    if (latTravel < 2.6) {
      const orbitScale = latTravel < 1.55 ? 1.0 : 0.62;
      const authoredRight = (k1.pos[0] - k0.pos[0]) * rightX + (k1.pos[2] - k0.pos[2]) * rightZ;
      const fallbackSign = Math.round(seed * 7 + k0.pos[0] * 13 + k1.t * 5) % 2 === 0 ? 1 : -1;
      const dirSign = Math.abs(authoredRight) > 0.06 ? (authoredRight > 0 ? -1 : 1) : fallbackSign;
      const theta = ((u - 0.5) * 0.30 + (b1 - 0.5) * 0.22) * dirSign * orbitScale;
      const extraYaw = ((u - 0.5) * 0.032 + (b1 - 0.5) * 0.068) * dirSign * orbitScale;
      const extraPitch = (b1 - 0.5) * 0.088 * -snapSign * orbitScale;
      applyParallaxOrbit(outPos, outLook, theta, len, extraYaw, extraPitch);
    }
  } else if (
    autoSpeedRamp &&
    keyframes.length >= 3 &&
    k0 !== k1 &&
    segDur >= 0.95 &&
    easeName !== 'linear' &&
    easeName !== 'whip'
  ) {
    // 3+ keyframe'li sahnelerde (orn. ucuz modelin yazdigi duragan outCubic kuyruklari!)
    // yavas segmentleri otomatik tespit edip mevcut hareket yonuyle ayni fazda 3B paralaks + dolly uygula!
    const segPosDist = Math.hypot(k1.pos[0] - k0.pos[0], k1.pos[1] - k0.pos[1], k1.pos[2] - k0.pos[2]);
    const segFovDist = Math.abs((k1.fov ?? 44) - (k0.fov ?? 44));
    const segRate = (segPosDist / Math.max(0.9, len) + segFovDist / 42) / segDur;

    if (segRate < 0.25) {
      const deficit = clamp01((0.25 - segRate) / 0.21);
      const authoredRight = (k1.pos[0] - k0.pos[0]) * rightX + (k1.pos[2] - k0.pos[2]) * rightZ;
      const fallbackSign = (idx + Math.round(Math.abs(seed * 3 + k0.pos[0] * 11))) % 2 === 0 ? 1 : -1;
      const dirSign = Math.abs(authoredRight) > 0.05 ? (authoredRight > 0 ? -1 : 1) : fallbackSign;
      const isLastSeg = idx >= keyframes.length - 2;

      if (isLastSeg) {
        const hasMidSnap = segDur >= 2.0;
        const midSnap = hasMidSnap ? ease.smoothstep(clamp01((u - 0.36) / 0.16)) : 0;
        const profile = hasMidSnap ? 0.58 * u + 0.42 * midSnap : u;
        const maxAngle = deficit * Math.min(0.54, segDur * 0.175) * dirSign;
        const extraYaw = deficit * (hasMidSnap ? (0.042 * u + 0.068 * midSnap) : 0.065 * u) * dirSign;
        applyParallaxOrbit(outPos, outLook, profile * maxAngle, len, extraYaw);

        const pushIn = deficit * (hasMidSnap ? 0.36 * midSnap + 0.20 * u : 0.30 * u);
        outPos.x += (dx / len) * pushIn;
        outPos.z += (dz / len) * pushIn;
        fov -= deficit * (hasMidSnap ? 4.5 * midSnap + 1.6 * u : 3.2 * u);
      } else {
        const arch = Math.sin(u * Math.PI);
        const theta = arch * deficit * Math.min(0.30, segDur * 0.135) * dirSign;
        applyParallaxOrbit(outPos, outLook, theta, len, arch * deficit * 0.045 * dirSign);
        fov -= deficit * 2.8 * arch;
      }
    }
  }

  return {
    fov,
    roll: lerp(k0.roll ?? 0, k1.roll ?? 0, p),
    dof: lerp(k0.dof ?? 0, k1.dof ?? 0, p),
    focusY: lerp(k0.focusY ?? 0.5, k1.focusY ?? 0.5, p),
  };
}

const _tmpPos = new THREE.Vector3();
const _tmpLook = new THREE.Vector3();
const _prevPos = new THREE.Vector3();
const _prevLook = new THREE.Vector3();
const _deltaPos = new THREE.Vector3();
const _deltaLook = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _camUp = new THREE.Vector3();
const _camFwd = new THREE.Vector3();

/**
 * Kamera anahtar kare dizisini t zamanina gore akici 30fps olarak hesaplar.
 * - `smoothSpline: true` verildiginde 3+ keyframe arasinda koseleri kirmadan Catmull-Rom egrisiyle akar.
 * - Cok-oktavli dogal el kamerasi salinimi (drift), darbe tepmesi (`impulses`) ve sarsinti (`shake`) destekler.
 * - Hizli whip-pan / snap-zoom sirasinda otomatik kamera hizi bulanikligi (`camera.userData.velBlur`) hesaplar.
 *
 * Keyframe bicimi:
 *   { t: 0, pos: [x,y,z], look: [x,y,z], fov: 44, roll: 0, dof: 0, focusY: 0.5, ease: 'whip' }
 * Impulse bicimi (`opts.impulses`):
 *   [{ t: 0.9, amp: 0.08, fovKick: -2.2, rollKick: 0.025, decay: 7.5 }]
 */
export function applyCameraTrack(camera, keyframes, localT, opts = {}) {
  const {
    drift = 0.028,
    driftSpeed = 1.35,
    shake = 0,
    shakeFreq = 34,
    smoothSpline = false,
    autoSpeedRamp = true,
    impulses = null,
    motionBlurScale = 1.0,
    seed = 0,
  } = opts;

  if (!keyframes || keyframes.length === 0) return { dof: 0, focusY: 0.5 };

  const cur = evalPoseAt(keyframes, localT, smoothSpline, autoSpeedRamp, seed, _tmpPos, _tmpLook);
  let { fov, roll, dof, focusY } = cur;

  // 1/30sn onceki pozdan gercek ekran-uzayi kamera hizini olc (deterministik, state tutmaz!)
  const dt = 1 / 30;
  const prevT = Math.max(0, localT - dt);
  const prev = evalPoseAt(keyframes, prevT, smoothSpline, autoSpeedRamp, seed, _prevPos, _prevLook);

  _camFwd.subVectors(_tmpLook, _tmpPos);
  const focusDist = Math.max(0.5, _camFwd.length());
  _camFwd.normalize();
  _camRight.crossVectors(_camFwd, camera.up).normalize();
  _camUp.crossVectors(_camRight, _camFwd).normalize();

  _deltaPos.subVectors(_tmpPos, _prevPos);
  _deltaLook.subVectors(_tmpLook, _prevLook);

  // Pan/tilt ekran kaymasi + Z-ekseni dolly/FOV zoom orani
  const panVel = (_deltaPos.dot(_camRight) * 0.65 + _deltaLook.dot(_camRight) * 0.85) / (focusDist * dt);
  const tiltVel = (_deltaPos.dot(_camUp) * 0.65 + _deltaLook.dot(_camUp) * 0.85) / (focusDist * dt);
  const dollyVel = _deltaPos.dot(_camFwd) / (focusDist * dt) - (fov - prev.fov) / (45 * dt);

  // Rick's Clips kurali: kamera asla tamamen olu/statik kalmaz (mesafeye duyarli cok-oktavli canli operator eli!)
  if (drift > 0) {
    const effDrift = Math.max(drift, 0.017 * focusDist);
    const lookDrift = 0.0135 * focusDist;
    const ph = seed * 1.73;
    const s = Math.max(driftSpeed, 1.92);
    _tmpPos.x += (Math.sin(localT * 1.55 * s + ph) * 0.72 + Math.sin(localT * 2.95 * s + ph * 2.1) * 0.28) * effDrift;
    _tmpPos.y += (Math.cos(localT * 1.18 * s + ph * 0.7) * 0.65 + Math.sin(localT * 2.45 * s + ph * 1.4) * 0.22) * effDrift;
    _tmpPos.z += Math.sin(localT * 1.05 * s + ph * 1.3) * effDrift * 0.6;
    _tmpLook.addScaledVector(_camRight, Math.cos(localT * 1.62 * s + ph * 1.15) * lookDrift);
    _tmpLook.addScaledVector(_camUp, Math.sin(localT * 1.24 * s + ph * 0.55) * lookDrift * 0.75);
    fov += Math.sin(localT * 1.48 * s + ph * 0.6) * 0.42;
    roll += Math.sin(localT * 1.12 * s + ph * 0.9) * effDrift * 0.16;
  }

  // Darbe / aksiyon sarsintisi (sönümlü yay tepmesi — tek frekans titresimden cok daha tok!)
  if (Array.isArray(impulses)) {
    for (let i = 0; i < impulses.length; i++) {
      const imp = impulses[i];
      const age = localT - (imp.t || 0);
      if (age >= 0 && age < 1.2) {
        const dec = Math.exp(-age * (imp.decay || 8.0));
        const freq = imp.freq || 26;
        const amp = (imp.amp || 0.05) * dec;
        _tmpPos.x += Math.sin(age * freq * 1.17 + i) * amp;
        _tmpPos.y += Math.cos(age * freq * 0.93) * amp * 0.9;
        fov += (imp.fovKick || 0) * Math.sin(Math.min(1, age * 9) * Math.PI * 0.5) * dec;
        roll += (imp.rollKick || 0) * Math.cos(age * freq * 0.65) * dec;
      }
    }
  }

  // Surekli ofke / patlama sarsintisi (geriye uyumlu)
  if (shake > 0) {
    _tmpPos.x += Math.sin(localT * shakeFreq * 1.13) * shake;
    _tmpPos.y += Math.cos(localT * shakeFreq * 0.97) * shake * 0.85;
    roll += Math.sin(localT * shakeFreq * 0.79) * shake * 0.35;
  }

  camera.position.copy(_tmpPos);
  if (Math.abs(camera.fov - fov) > 0.001) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
  camera.lookAt(_tmpLook);
  if (Math.abs(roll) > 0.0001) camera.rotateZ(roll);

  camera.userData.dof = dof;
  camera.userData.focusY = focusY;
  camera.userData.rcLookAt = (camera.userData.rcLookAt || new THREE.Vector3()).copy(_tmpLook);
  // Yalnizca gercekten hizli whip/snap anlarinda devreye giren temiz hiz bulanikligi vektoru
  const speedMag = Math.hypot(panVel, tiltVel);
  const activePanBlur = speedMag > 0.55 ? (speedMag - 0.55) / speedMag : 0;
  const activeZoomBlur = Math.abs(dollyVel) > 0.65 ? Math.sign(dollyVel) * (Math.abs(dollyVel) - 0.65) : 0;
  camera.userData.velBlurX = Math.max(-1, Math.min(1, panVel * activePanBlur * 0.22 * motionBlurScale));
  camera.userData.velBlurY = Math.max(-1, Math.min(1, tiltVel * activePanBlur * 0.22 * motionBlurScale));
  camera.userData.velBlurZ = Math.max(-1, Math.min(1, activeZoomBlur * 0.24 * motionBlurScale));

  return { dof, focusY };
}

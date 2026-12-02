// engine/director.js — Cok-Tarzli Post-FX (Bloom, Kontrast, Vignette, DOF, Hiz Bulanikligi), Gecisler & HyperFrames Koprusu (v3)
// Secilebilir tarz destegi: style: 'cop-adam' (varsayilan, %100 geriye uyumlu) | 'roblox' | 'minecraft' | 'tarih'
import * as THREE from '../three.module.js';
import { CaptionOverlay } from './captions.js';
import { DEFAULT_STYLE, getStylePreset } from './styles.js';

function whipEase(x) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  return x < 0.5 ? 2 * x * x : 1 - 2 * (1 - x) * (1 - x);
}

function fadeDown(x, fullUntil, zeroAt) {
  if (x <= fullUntil) return 1;
  if (x >= zeroAt) return 0;
  const t = (x - fullUntil) / (zeroAt - fullUntil);
  return 1 - t * t * (3 - 2 * t);
}

function fadeUp(x, zeroUntil, fullAt) {
  if (x <= zeroUntil) return 0;
  if (x >= fullAt) return 1;
  const t = (x - zeroUntil) / (fullAt - zeroUntil);
  return t * t * (3 - 2 * t);
}

function isVisibleInHierarchy(obj) {
  let p = obj;
  while (p) {
    if (!p.visible) return false;
    p = p.parent;
  }
  return true;
}

/**
 * Cok-tarzli Short yonetmeni:
 * - style: 'cop-adam' (Rick's Clips), 'roblox', 'minecraft' veya 'tarih' secilebilir
 * - Birden fazla 3B sahneyi 4x MSAA offscreen render target uzerinden cizer
 * - Her kareye tek geciste deterministik Post-Processing uygular:
 *   1) Sicak highlight bloom/glow
 *   2) Sinematik / canli renk doygunlugu + pozlama
 *   3) Opsiyonel alan derinligi / tilt-shift bokeh + whip kamera hareket bulanikligi
 *   4) Tarza gore ayarlanan vignette
 *   5) Dogru lineer -> sRGB renk uzayi donusumu
 * - Sahneler arasinda sert kesme (fadeIn: 0), cut_punch, cross-dissolve, match_dissolve,
 *   whip_left / whip_right / whip_up, zoom_in / zoom_out veya flash gecisi yapar.
 */
export class ShortDirector {
  constructor(opts = {}) {
    const preset = getStylePreset(opts.style || DEFAULT_STYLE);
    const dCfg = preset.director;
    const cCfg = preset.captions;

    const {
      root = document.getElementById('root'),
      width = 1080,
      height = 1920,
      captions = [],
      captionOptions = {},
      bloomStrength = dCfg.bloomStrength,
      vignetteStrength = dCfg.vignetteStrength,
      saturation = dCfg.saturation,
      exposure = dCfg.exposure,
    } = opts;

    this.style = preset.id;
    this.stylePreset = preset;
    this.isCanvas2D = preset.renderer === 'canvas2d';
    this.enableVelBlur = Boolean(dCfg.enableVelBlur ?? (preset.id === 'cop-adam'));
    this.velBlurScale = dCfg.velBlurScale ?? 1.0;
    this.enableFramingGuard = opts.framingGuard !== false;
    this.root = root;
    this.width = width;
    this.height = height;
    this.shots = [];

    // Ana sahne Canvas'i (3B WebGL veya 2B El Cizimi Tarihi Motor)
    this.canvas = document.createElement('canvas');
    this.canvas.id = 'rc-stage';
    this.canvas.setAttribute('data-layout-allow-overflow', 'true');
    this.canvas.width = width;
    this.canvas.height = height;
    Object.assign(this.canvas.style, {
      position: 'absolute',
      inset: '0',
      width: '100%',
      height: '100%',
      display: 'block',
      zIndex: '1',
    });
    this.root.appendChild(this.canvas);

    if (this.isCanvas2D) {
      this.ctx2d = this.canvas.getContext('2d', { alpha: false });
      this.bufA = document.createElement('canvas');
      this.bufA.width = width;
      this.bufA.height = height;
      this.ctxA = this.bufA.getContext('2d', { alpha: false });
      this.bufB = document.createElement('canvas');
      this.bufB.width = width;
      this.bufB.height = height;
      this.ctxB = this.bufB.getContext('2d', { alpha: false });

      this.captions = new CaptionOverlay(this.root, captions, {
        ...cCfg,
        ...captionOptions,
      });
      return;
    }

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(width, height, false);
    this.renderer.setPixelRatio(1);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // 4x MSAA lineer offscreen render hedefleri
    const rtOpts = {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: THREE.HalfFloatType,
      samples: 4,
    };
    this.rtA = new THREE.WebGLRenderTarget(width, height, rtOpts);
    this.rtB = new THREE.WebGLRenderTarget(width, height, rtOpts);

    this.postScene = new THREE.Scene();
    this.postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.postUniforms = {
      tA: { value: this.rtA.texture },
      tB: { value: this.rtB.texture },
      uMix: { value: 0 },
      // 0: dissolve/match, 1: whip_left, 2: flash, 3: whip_right, 4: whip_up, 5: zoom_in, 6: zoom_out
      uTransitionMode: { value: 0 },
      uCutPunch: { value: 0 },
      uVelBlur: { value: new THREE.Vector3(0, 0, 0) },
      uTexel: { value: new THREE.Vector2(1 / width, 1 / height) },
      uBloom: { value: bloomStrength },
      uVignette: { value: vignetteStrength },
      uSaturation: { value: saturation },
      uExposure: { value: exposure },
      uDofA: { value: 0 },
      uFocusYA: { value: 0.5 },
      uDofB: { value: 0 },
      uFocusYB: { value: 0.5 },
    };

    const postMat = new THREE.ShaderMaterial({
      uniforms: this.postUniforms,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D tA;
        uniform sampler2D tB;
        uniform float uMix;
        uniform int uTransitionMode;
        uniform float uCutPunch;
        uniform vec3 uVelBlur;
        uniform vec2 uTexel;
        uniform float uBloom;
        uniform float uVignette;
        uniform float uSaturation;
        uniform float uExposure;
        uniform float uDofA;
        uniform float uFocusYA;
        uniform float uDofB;
        uniform float uFocusYB;
        varying vec2 vUv;

        // Alan derinligi + yumusak bloom + kamera speed-ramp bulanikligi
        vec3 sampleScene(sampler2D tex, vec2 uv, float dofAmount, float focusY, vec3 velBlur, out vec3 glowAcc) {
          float distFocus = abs(uv.y - focusY);
          float coc = smoothstep(0.16, 0.52, distFocus) * dofAmount;
          vec2 blurStep = uTexel * (1.5 + coc * 14.0);

          vec3 center = texture2D(tex, uv).rgb;
          glowAcc = vec3(0.0);

          vec2 offsets[8];
          offsets[0] = vec2( 1.0,  0.0);
          offsets[1] = vec2(-1.0,  0.0);
          offsets[2] = vec2( 0.0,  1.0);
          offsets[3] = vec2( 0.0, -1.0);
          offsets[4] = vec2( 0.707,  0.707);
          offsets[5] = vec2(-0.707,  0.707);
          offsets[6] = vec2( 0.707, -0.707);
          offsets[7] = vec2(-0.707, -0.707);

          vec3 dofSum = center * 2.0;
          float wSum = 2.0;

          for (int i = 0; i < 8; i++) {
            vec2 bUv = clamp(uv + offsets[i] * blurStep, vec2(0.001), vec2(0.999));
            vec3 s = texture2D(tex, bUv).rgb;
            dofSum += s;
            wSum += 1.0;

            vec2 gUv1 = clamp(uv + offsets[i] * uTexel * 9.0, vec2(0.001), vec2(0.999));
            vec2 gUv2 = clamp(uv + offsets[i] * uTexel * 22.0, vec2(0.001), vec2(0.999));
            vec3 g1 = texture2D(tex, gUv1).rgb;
            vec3 g2 = texture2D(tex, gUv2).rgb;
            float l1 = dot(g1, vec3(0.2126, 0.7152, 0.0722));
            float l2 = dot(g2, vec3(0.2126, 0.7152, 0.0722));
            glowAcc += g1 * smoothstep(0.68, 1.15, l1) * 0.085;
            glowAcc += g2 * smoothstep(0.72, 1.20, l2) * 0.055;
          }

          vec3 base = mix(center, dofSum / wSum, clamp(coc, 0.0, 1.0));

          // Kamera whip/snap-zoom hareket bulanikligi (5-tap yonlu + radyal)
          float vbMag = length(velBlur);
          if (vbMag > 0.003) {
            vec2 dirVec = vec2(-velBlur.x, -velBlur.y) * 0.042 + (uv - 0.5) * velBlur.z * 0.075;
            vec3 mAcc = base * 1.6;
            float mW = 1.6;
            for (int k = -2; k <= 2; k++) {
              if (k == 0) continue;
              vec2 mUv = clamp(uv + dirVec * (float(k) * 0.5), vec2(0.002), vec2(0.998));
              mAcc += texture2D(tex, mUv).rgb;
              mW += 1.0;
            }
            base = mAcc / mW;
          }

          return base;
        }

        vec3 sampleWhip(float p, vec2 dir) {
          float blurAmt = sin(p * 3.14159265) * 0.11;
          vec2 shiftA = uvShift(vUv, dir * p);
          vec2 shiftB = uvShift(vUv, -dir * (1.0 - p));
          // Yumusak tuylu gecis dikisi (keskin cizgi %100 yok!)
          float proj = abs(dir.x) > 0.5
            ? (dir.x > 0.0 ? 1.0 - vUv.x : vUv.x)
            : (1.0 - vUv.y);
          float seam = smoothstep(p - 0.22, p + 0.22, proj);

          vec3 accA = vec3(0.0);
          vec3 accB = vec3(0.0);
          for (int k = -3; k <= 3; k++) {
            vec2 off = dir * (float(k) / 3.0) * blurAmt;
            accA += texture2D(tA, clamp(shiftA + off, vec2(0.002), vec2(0.998))).rgb;
            accB += texture2D(tB, clamp(shiftB + off, vec2(0.002), vec2(0.998))).rgb;
          }
          return mix(accB / 7.0, accA / 7.0, seam);
        }
      `.replace(
        'vec3 sampleWhip',
        `vec2 uvShift(vec2 u, vec2 d) { return u + d; }\n        vec3 sampleWhip`
      ) + `
        void main() {
          vec2 baseUv = (vUv - 0.5) / (1.0 + uCutPunch) + 0.5;
          vec3 glowA = vec3(0.0);
          vec3 glowB = vec3(0.0);
          vec3 col;
          vec3 glow;

          if (uMix <= 0.0001) {
            col = sampleScene(tA, baseUv, uDofA, uFocusYA, uVelBlur, glowA);
            glow = glowA;
          } else if (uTransitionMode == 1 || uTransitionMode == 3 || uTransitionMode == 4) {
            vec2 dir = uTransitionMode == 1 ? vec2(1.0, 0.0)
                     : uTransitionMode == 3 ? vec2(-1.0, 0.0)
                     : vec2(0.0, 1.0);
            col = sampleWhip(uMix, dir);
            // Whip sirasinda bloom kararmasin (parlaklik titremesini onler!)
            sampleScene(tA, baseUv, 0.0, 0.5, vec3(0.0), glowA);
            sampleScene(tB, baseUv, 0.0, 0.5, vec3(0.0), glowB);
            glow = mix(glowA, glowB, uMix);
          } else if (uTransitionMode == 5 || uTransitionMode == 6) {
            // Sinematik Push-Through / Match-Zoom gecisi (zoom_in / zoom_out)
            float p = uMix;
            float dirSign = uTransitionMode == 5 ? 1.0 : -1.0;
            float scaleA = dirSign > 0.0 ? (1.0 + p * 0.85) : max(0.35, 1.0 - p * 0.45);
            float scaleB = dirSign > 0.0 ? max(0.35, 0.55 + p * 0.45) : (1.55 - p * 0.55);
            vec2 zUvA = (baseUv - 0.5) / scaleA + 0.5;
            vec2 zUvB = (baseUv - 0.5) / scaleB + 0.5;
            float radBlur = sin(p * 3.14159265) * 0.95;
            vec3 cA = sampleScene(tA, clamp(zUvA, vec2(0.002), vec2(0.998)), uDofA, uFocusYA, vec3(0.0, 0.0, radBlur * dirSign), glowA);
            vec3 cB = sampleScene(tB, clamp(zUvB, vec2(0.002), vec2(0.998)), uDofB, uFocusYB, vec3(0.0, 0.0, radBlur * dirSign), glowB);
            col = mix(cA, cB, smoothstep(0.12, 0.88, p));
            glow = mix(glowA, glowB, p);
          } else {
            vec3 cA = sampleScene(tA, baseUv, uDofA, uFocusYA, vec3(0.0), glowA);
            vec3 cB = sampleScene(tB, baseUv, uDofB, uFocusYB, uVelBlur, glowB);
            col = mix(cA, cB, uMix);
            glow = mix(glowA, glowB, uMix);
            if (uTransitionMode == 2) {
              col += vec3(sin(uMix * 3.14159265) * 0.35);
            }
          }

          // 1. Highlight Bloom ekle
          col += glow * uBloom;

          // 2. Yumusak highlight sikistirma + canli renk doygunlugu + pozlama
          col = col / (vec3(1.0) + col * 0.10);
          float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
          col = mix(vec3(luma), col, uSaturation);
          col = clamp(col * uExposure - 0.004, 0.0, 1.0);

          // 3. Tarza gore vignette
          vec2 centered = (vUv - 0.5) * vec2(1.0, 1.18);
          float vig = 1.0 - dot(centered, centered) * uVignette * 2.1;
          col *= clamp(vig, 0.72, 1.0);

          gl_FragColor = vec4(col, 1.0);
          #include <colorspace_fragment>
        }
      `,
      depthTest: false,
      depthWrite: false,
    });

    this.postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postMat));

    // Altyazi katmani (tarz presetini + kullanici override'larini birlestir)
    this.captions = new CaptionOverlay(this.root, captions, {
      ...cCfg,
      ...captionOptions,
    });
  }

  /**
   * Opsiyonel ust HUD rozeti (orn. Roblox sayaci / durum etiketi).
   */
  setTopHud(cfg) {
    this.captions.setTopHud(cfg);
  }

  /**
   * Yeni bir sahne (shot) ekler.
   */
  addShot(shot) {
    const defFade = this.shots.length === 0 ? 0 : this.stylePreset.director.defaultFadeIn;
    const merged = {
      fadeIn: defFade,
      fadeMode: this.stylePreset.director.defaultFadeMode || 'dissolve',
      cutPunch: 0,
      dof: 0,
      focusY: 0.5,
      hud: null,
      ...shot,
    };
    if (merged.fadeMode === 'cut' || merged.fadeMode === 'cut_punch') {
      merged.fadeIn = 0;
      if (shot.fadeMode === 'cut_punch' && !shot.cutPunch) {
        merged.cutPunch = 0.036;
      }
    }
    if ((merged.fadeIn || 0) === 0 && this.shots.length > 0 && shot.cutPunch === undefined && !merged.cutPunch) {
      merged.cutPunch = this.stylePreset.director.defaultCutPunch || 0;
    }
    this.shots.push(merged);
    return this;
  }

  /**
   * 4-Katmanli Deterministik Sahne & Kadraj Oz-Iyilestirici (Stateless Self-Healer):
   * 1) Ters/dik acili belge proplarini (`rcDoc`) kameraya okunakli cevirir (turuncu masa tikanmasini onler).
   * 2) Birbirinin icine giren 2+ karakter kafasini (`StickmanRig`/`RobloxRig`/`MinecraftRig`) fiziksel yaricap
   *    kadar ayirir ve kapi kirisi arkasinda sikismamalari icin hafif on plana cikarir.
   * 3) Yalniz (solo) bir karakterin sirtindan / kafasinin arkasindan veya cok yakindan (tikanmis silindir/govde)
   *    cekilen planlari otomatik olarak 3/4 on cepheye cevirir (yuz oyunculugu + eller + masa net gorunur!).
   * 4) Karakter kafalarinin ve 3B rozetlerin kenarlarda kesilmesini, sahneyi kucultmeden ve kamera hizini
   *    dusurmeden (oncelikle pan/tilt ile, tek kisilik sahnelerde maks %14 FOV siniriyla) korur.
   */
  guardCharacterFraming(scene, camera, hasTopHud = false) {
    if (!this.enableFramingGuard || !scene || !camera || !camera.isPerspectiveCamera) return null;

    scene.updateMatrixWorld(true);
    camera.updateMatrixWorld(true);

    const objRestores = [];
    const saveObjOnce = (obj) => {
      if (!objRestores.some((r) => r.obj === obj)) {
        objRestores.push({
          obj,
          pos: obj.position.clone(),
          quat: obj.quaternion.clone(),
        });
      }
    };

    const camSaved = {
      pos: camera.position.clone(),
      quat: camera.quaternion.clone(),
      fov: camera.fov,
    };
    let mutated = false;

    const rigs = [];
    const docs = [];
    let roomBounds = null;
    scene.traverse((obj) => {
      if (!isVisibleInHierarchy(obj)) return;
      if (obj.userData?.rcRoomBounds && !roomBounds) {
        roomBounds = obj.userData.rcRoomBounds;
      }
      if (obj.userData?.rcDoc) {
        docs.push(obj);
      }
      const rig = obj.userData?.rcRig;
      if (rig && !rig.isCrowdExtra && !rig.framingIgnore && typeof rig.getFramingAnchorsWorld === 'function') {
        rigs.push(rig);
      }
    });

    // --- KATMAN 1: Ters / Kenardan Gorunen Belge Proplarini (`rcDoc`) Duzelt ---
    if (docs.length > 0) {
      const tmpPos = new THREE.Vector3();
      const tmpQuat = new THREE.Quaternion();
      for (const doc of docs) {
        doc.getWorldPosition(tmpPos);
        doc.getWorldQuaternion(tmpQuat);
        const docUp = new THREE.Vector3(0, 1, 0).applyQuaternion(tmpQuat).normalize();
        const toCam = camera.position.clone().sub(tmpPos).normalize();
        if (docUp.dot(toCam) < 0.42) {
          saveObjOnce(doc);
          doc.position.y = Math.max(doc.position.y, 0.96);
          const signZ = camera.position.z >= tmpPos.z ? 1 : -1;
          doc.rotation.set(0.54 * signZ, 0, 0);
          mutated = true;
        }
      }
      if (mutated) scene.updateMatrixWorld(true);
    }

    // --- KATMAN 2: Ic Ice Gecen Karakter Kafalarini Ayir (3B De-Penetration) ---
    if (rigs.length >= 2) {
      for (let pass = 0; pass < 2; pass++) {
        let pairMoved = false;
        for (let i = 0; i < rigs.length; i++) {
          for (let j = i + 1; j < rigs.length; j++) {
            const ri = rigs[i];
            const rj = rigs[j];
            if (ri.root.parent !== rj.root.parent) continue;
            const ai = ri.getFramingAnchorsWorld();
            const aj = rj.getFramingAnchorsWorld();
            const sci = new THREE.Vector3();
            const scj = new THREE.Vector3();
            ri.root.getWorldScale(sci);
            rj.root.getWorldScale(scj);
            const radI = Math.min(ai.sideRadius, 0.54 * Math.max(0.1, Math.abs(sci.y)));
            const radJ = Math.min(aj.sideRadius, 0.54 * Math.max(0.1, Math.abs(scj.y)));
            const minSep = radI + radJ;

            if (Math.abs(ai.headCenterPos.y - aj.headCenterPos.y) > minSep * 1.25) continue;
            const dx = aj.headCenterPos.x - ai.headCenterPos.x;
            const dz = aj.headCenterPos.z - ai.headCenterPos.z;
            const dist = Math.hypot(dx, dz);

            if (dist < minSep - 0.005) {
              saveObjOnce(ri.root);
              saveObjOnce(rj.root);
              const nx = dist > 0.001 ? dx / dist : 1;
              const nz = dist > 0.001 ? dz / dist : 0;
              const push = (minSep - dist) * 0.52;
              ri.root.position.x -= nx * push;
              ri.root.position.z -= nz * push;
              rj.root.position.x += nx * push;
              rj.root.position.z += nz * push;

              // Kapi kirisi / duvar onunde sikisan karakterlerin kulaklari kirise girmesin diye hafif kamera tarafina al
              if (pass === 0) {
                const midX = 0.5 * (ai.headCenterPos.x + aj.headCenterPos.x);
                const midZ = 0.5 * (ai.headCenterPos.z + aj.headCenterPos.z);
                const toCamX = camera.position.x - midX;
                const toCamZ = camera.position.z - midZ;
                const toCamLen = Math.hypot(toCamX, toCamZ) || 1;
                const fwdShift = 0.28;
                ri.root.position.x += (toCamX / toCamLen) * fwdShift;
                ri.root.position.z += (toCamZ / toCamLen) * fwdShift - 0.025;
                rj.root.position.x += (toCamX / toCamLen) * fwdShift;
                rj.root.position.z += (toCamZ / toCamLen) * fwdShift + 0.025;
              }
              pairMoved = true;
              mutated = true;
            }
          }
        }
        if (pairMoved) scene.updateMatrixWorld(true);
        else break;
      }
    }

    // --- KATMAN 3: Solo Karakter Sirtindan Kafa / Cok Yakin Silindir Tikanmasini 3/4 On Cepheye Cevir ---
    if (rigs.length === 1) {
      const solo = rigs[0];
      const a = solo.getFramingAnchorsWorld();
      const wQuat = new THREE.Quaternion();
      solo.root.getWorldQuaternion(wQuat);
      const faceFwd = new THREE.Vector3(0, 0, 1).applyQuaternion(wQuat);
      faceFwd.y = 0;
      if (faceFwd.lengthSq() > 0.001) {
        faceFwd.normalize();
        const toCamXZ = new THREE.Vector3(
          camera.position.x - a.headCenterPos.x,
          0,
          camera.position.z - a.headCenterPos.z
        );
        const horizDist = toCamXZ.length();
        const facingDot = horizDist > 0.001 ? faceFwd.dot(toCamXZ) / horizDist : 1;

        if (facingDot < 0.48 && (facingDot < -0.05 || horizDist < 1.65)) {
          const lookPt = camera.userData?.rcLookAt
            ? camera.userData.rcLookAt.clone()
            : a.chestPos.clone();
          const rigRight = new THREE.Vector3(-faceFwd.z, 0, faceFwd.x);
          const off = camera.position.clone().sub(lookPt);
          const uRight = off.dot(rigRight);
          const uFwd = off.dot(faceFwd);

          const newUFwd = Math.max(1.85, Math.min(2.25, Math.abs(uFwd) + 1.15));
          // Oda kosesindeki kitaplik/dolap icine girmemek icin yanal aciyi 0.85..1.18m bandinda tut!
          const sideSign = uRight >= 0 ? 1 : -1;
          const clampedAbsRight = Math.max(0.88, Math.min(1.18, Math.abs(uRight)));
          const buildCandidate = (sgn) => {
            const p = lookPt
              .clone()
              .addScaledVector(rigRight, sgn * clampedAbsRight)
              .addScaledVector(faceFwd, newUFwd);
            p.y = Math.max(camera.position.y + 0.14, a.headCenterPos.y + 0.16);
            if (roomBounds) {
              const limW = Math.max(1.1, roomBounds.halfW - 0.55);
              const limD = Math.max(1.1, roomBounds.halfD - 0.55);
              p.x = Math.max(-limW, Math.min(limW, p.x));
              p.z = Math.max(-limD, Math.min(limD, p.z));
            }
            return p;
          };

          // Kitaplik / dolap gibi buyuk oda esyalarinin icine girmeyi Box3 ile denetle; cakisma varsa karsi 3/4 aciyi sec!
          const hitsObstacle = (pt) => {
            const box = new THREE.Box3();
            for (const ch of scene.children) {
              if (!ch.visible || ch === solo.root || ch.userData?.rcRoomBounds) continue;
              box.setFromObject(ch);
              if (box.isEmpty()) continue;
              const sz = new THREE.Vector3();
              box.getSize(sz);
              if (sz.x > 5.0 || sz.z > 5.0) continue; // zemin/oda kabugu degil, mobilya!
              box.expandByScalar(0.28);
              if (box.containsPoint(pt)) return true;
            }
            return false;
          };

          let newPos = buildCandidate(sideSign);
          if (hitsObstacle(newPos)) {
            const altPos = buildCandidate(-sideSign);
            if (!hitsObstacle(altPos)) newPos = altPos;
            else newPos.x *= 0.45;
          }

          camera.position.copy(newPos);
          camera.lookAt(lookPt.x, Math.max(lookPt.y, a.chestPos.y + 0.12), lookPt.z);
          camera.updateMatrixWorld(true);
          mutated = true;
        }
      }
    }

    const camFwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    // Dik tepe / kusbakisi makro planlara (orn. 90° masa ustu harita) mudahale etme
    if (Math.abs(camFwd.y) > 0.72) {
      return mutated ? { camSaved, objRestores } : null;
    }

    if (rigs.length === 0) {
      return mutated ? { camSaved, objRestores } : null;
    }

    // --- KATMAN 3B: Omuz Ustu (Over-The-Shoulder) On Plan Sirt Karakterinin Merkez Tikanmasini Coz ---
    const otsRigs = new Set();
    if (rigs.length >= 2) {
      const preInv = camera.matrixWorldInverse;
      const preTan = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
      const preAspect = camera.aspect || this.width / this.height;
      const camRightW = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
      camRightW.y = 0;
      if (camRightW.lengthSq() > 0.001) camRightW.normalize();

      const infos = rigs.map((rig) => {
        const a = rig.getFramingAnchorsWorld();
        const vHead = a.headCenterPos.clone().applyMatrix4(preInv);
        const zHead = -vHead.z;
        const wQuat = new THREE.Quaternion();
        rig.root.getWorldQuaternion(wQuat);
        const faceFwd = new THREE.Vector3(0, 0, 1).applyQuaternion(wQuat);
        faceFwd.y = 0;
        if (faceFwd.lengthSq() > 0.001) faceFwd.normalize();
        const toCam = new THREE.Vector3(
          camera.position.x - a.headCenterPos.x,
          0,
          camera.position.z - a.headCenterPos.z
        );
        const hLen = toCam.length();
        const facingDot = hLen > 0.001 ? faceFwd.dot(toCam) / hLen : 1;
        const ndcX = zHead > 0.25 ? vHead.x / (zHead * preTan * preAspect) : 0;
        const radNdc = zHead > 0.25 ? a.sideRadius / (zHead * preTan * preAspect) : 0;
        return { rig, zHead, facingDot, ndcX, radNdc };
      });

      for (const inf of infos) {
        if (inf.facingDot < -0.25 && inf.zHead > 0.25 && inf.zHead < 2.65) {
          const hasDeeperSpeaker = infos.some(
            (o) => o !== inf && o.facingDot > 0.15 && o.zHead > inf.zHead + 1.20
          );
          if (hasDeeperSpeaker) {
            otsRigs.add(inf.rig);
            const innerEdge = Math.abs(inf.ndcX) - inf.radNdc;
            if (innerEdge < 1.35) {
              saveObjOnce(inf.rig.root);
              const outSign = inf.ndcX <= 0.05 ? -1 : 1;
              const shiftMeters = (1.42 - innerEdge) * Math.max(0.90, inf.zHead * 0.55);
              inf.rig.root.position.addScaledVector(camRightW, outSign * shiftMeters);
              inf.rig.root.position.y -= 0.42;
              mutated = true;
            }
          }
        }
      }
      if (otsRigs.size > 0 && mutated) scene.updateMatrixWorld(true);
    }

    // --- KATMAN 4: Sahneyi Kucultmeyen & Hizi Yemeyen Akilli Guvenli Kadraj ---
    const invCam = camera.matrixWorldInverse;
    const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
    const aspect = camera.aspect || this.width / this.height;
    const safeSide = 0.78;
    const safeTop = hasTopHud ? 0.78 : 0.87;
    const framedRigs = rigs.filter((r) => !otsRigs.has(r));
    const isMultiChar = framedRigs.length >= 2;

    const active = [];
    let overL = 0;
    let overR = 0;
    let overT = 0;
    let minFootNdcY = 1.0;

    for (const rig of framedRigs) {
      const a = rig.getFramingAnchorsWorld();
      const vFoot = a.footPos.clone().applyMatrix4(invCam);
      const vChest = a.chestPos.clone().applyMatrix4(invCam);
      const vHead = a.headCenterPos.clone().applyMatrix4(invCam);
      const vTop = a.topPos.clone().applyMatrix4(invCam);

      const zChest = -vChest.z;
      const zHead = -vHead.z;
      const zTop = -vTop.z;
      if (zChest < 0.55 || zChest > 16.5 || zHead < 0.45 || zTop < 0.45) continue;

      const zFoot = Math.max(0.45, -vFoot.z);
      const ndcXHead = vHead.x / (zHead * tanHalfFov * aspect);
      const ndcXChest = vChest.x / (zChest * tanHalfFov * aspect);
      const ndcYFoot = vFoot.y / (zFoot * tanHalfFov);
      const ndcYTop = vTop.y / (zTop * tanHalfFov);
      const radNdcX = a.sideRadius / (zHead * tanHalfFov * aspect);

      const coreAbsX = Math.min(Math.abs(ndcXHead), Math.abs(ndcXChest));
      const wy = fadeDown(ndcYFoot, 0.78, 1.08) * fadeUp(ndcYTop, -1.08, -0.76);
      if (wy < 0.01) continue;

      const leftEdge = ndcXHead - radNdcX;
      const rightEdge = ndcXHead + radNdcX;

      const wx = isMultiChar ? fadeDown(coreAbsX, 1.32, 1.62) : fadeDown(coreAbsX, 1.18, 1.44);
      const w = wx * wy;
      if (w < 0.01) continue;

      overL = Math.max(overL, Math.max(0, -safeSide - leftEdge) * w);
      overR = Math.max(overR, Math.max(0, rightEdge - safeSide) * w);
      overT = Math.max(overT, Math.max(0, ndcYTop - safeTop) * w);
      minFootNdcY = Math.min(minFootNdcY, ndcYFoot);

      active.push({ ...a, w });
    }

    if (active.length === 0 || (overL <= 0.001 && overR <= 0.001 && overT <= 0.001)) {
      return mutated ? { camSaved, objRestores } : null;
    }

    mutated = true;
    const elevatedBlend = fadeUp(minFootNdcY, -0.36, -0.02);
    const bothSidesOverflow = overL > 0.02 && overR > 0.02;

    // Tek tarafli tasmayi FOV sisirmek yerine %92 yatay pan ile coz ki karakterler ve tahtalar tam boyutta kalsin!
    const panShare = bothSidesOverflow ? 0.42 : 0.92;
    const pitchShare = 0.88 * (1 - elevatedBlend) + 0.48 * elevatedBlend;
    const maxPitchNdc = 0.82 * (1 - elevatedBlend) + 0.48 * elevatedBlend;
    const shiftNdcX = Math.max(-0.68, Math.min(0.68, (overR - overL) * panShare));
    const shiftNdcY = Math.max(0, Math.min(maxPitchNdc, overT * pitchShare));

    const dYaw = Math.atan(shiftNdcX * tanHalfFov * aspect);
    const dPitch = Math.atan(shiftNdcY * tanHalfFov);
    if (Math.abs(dYaw) > 0.0001) camera.rotateOnWorldAxis(new THREE.Vector3(0, 1, 0), -dYaw);
    if (Math.abs(dPitch) > 0.0001) camera.rotateX(dPitch);
    camera.updateMatrixWorld(true);

    if (active.length > 0) {
      const invRot = camera.matrixWorldInverse;
      let reqScale = 1.0;
      let minDepth = Infinity;
      let maxDepth = 0.6;

      for (const a of active) {
        const vHead = a.headCenterPos.clone().applyMatrix4(invRot);
        const vTop = a.topPos.clone().applyMatrix4(invRot);
        const zH = Math.max(0.45, -vHead.z);
        const zT = Math.max(0.45, -vTop.z);
        const ndcX = vHead.x / (zH * tanHalfFov * aspect);
        const radX = a.sideRadius / (zH * tanHalfFov * aspect);
        const ndcTop = vTop.y / (zT * tanHalfFov);

        const reqX = Math.max((-ndcX + radX) / safeSide, (ndcX + radX) / safeSide);
        const reqY = ndcTop > 0 ? ndcTop / safeTop : 1.0;
        const rigReq = 1.0 + Math.max(0, Math.max(reqX, reqY) - 1.0) * a.w;
        reqScale = Math.max(reqScale, rigReq);
        minDepth = Math.min(minDepth, zH);
        maxDepth = Math.max(maxDepth, Math.max(zH, zT));
      }

      const allowWide = isMultiChar || bothSidesOverflow || elevatedBlend > 0.25;
      const maxAllowedScale = allowWide ? 1.95 : 1.38;
      reqScale = Math.min(maxAllowedScale, reqScale);

      if (reqScale > 1.001) {
        const maxPull = allowWide ? 1.25 : 0.72;
        const pullDist = Math.min(maxPull, (Math.pow(reqScale, 0.44) - 1.0) * minDepth);
        const camBack = new THREE.Vector3(0, 0, 1).applyQuaternion(camera.quaternion);
        camera.position.addScaledVector(camBack, pullDist);
        camera.updateMatrixWorld(true);

        const minPullGain = 1.0 + pullDist / Math.max(0.5, maxDepth);
        const fovScale = Math.max(1.0, reqScale / minPullGain);
        const maxFov = allowWide ? 68 : 56;
        const newFov = Math.min(maxFov, THREE.MathUtils.radToDeg(2 * Math.atan(tanHalfFov * fovScale)));
        if (Math.abs(newFov - camera.fov) > 0.01) {
          camera.fov = newFov;
          camera.updateProjectionMatrix();
        }
      }
    }

    return { camSaved, objRestores };
  }

  _renderThreeShot(shot, target, hasTopHud) {
    const saved =
      shot.disableFramingGuard === true ? null : this.guardCharacterFraming(shot.scene, shot.camera, hasTopHud);
    this.renderer.setRenderTarget(target);
    this.renderer.render(shot.scene, shot.camera);
    if (saved) {
      const { camSaved, objRestores } = saved;
      for (let i = objRestores.length - 1; i >= 0; i--) {
        const r = objRestores[i];
        r.obj.position.copy(r.pos);
        r.obj.quaternion.copy(r.quat);
      }
      shot.camera.position.copy(camSaved.pos);
      shot.camera.quaternion.copy(camSaved.quat);
      if (Math.abs(shot.camera.fov - camSaved.fov) > 0.001) {
        shot.camera.fov = camSaved.fov;
        shot.camera.updateProjectionMatrix();
      }
      shot.scene.updateMatrixWorld(true);
      shot.camera.updateMatrixWorld(true);
    }
  }

  /**
   * Verilen t saniyesi icin sahneyi deterministik olarak post-fx ile cizer.
   */
  renderAt(t) {
    const time = Math.max(0, Number(t) || 0);
    this.captions.update(time);

    if (this.shots.length === 0) return;

    let activeIdx = this.shots.length - 1;
    for (let i = 0; i < this.shots.length; i++) {
      if (time >= this.shots[i].start && time < this.shots[i].end) {
        activeIdx = i;
        break;
      }
    }

    const curr = this.shots[activeIdx];
    const prev = activeIdx > 0 ? this.shots[activeIdx - 1] : null;
    const localT = time - curr.start;
    const fadeDur = prev ? (curr.fadeIn || 0) : 0;
    const inFade = prev && fadeDur > 0 && localT < fadeDur;

    const currHudCfg = typeof curr.hud === 'function' ? curr.hud(localT, time) : curr.hud || null;
    this.captions.setTopHud(currHudCfg);
    const hasCurrHud = Boolean(currHudCfg && currHudCfg.text);

    // Sert kesme sonrasi 0.16sn'lik tok mikro-oturma (cutPunch)
    const punchAmt =
      curr.cutPunch > 0 && localT < 0.16
        ? curr.cutPunch * Math.pow(1 - localT / 0.16, 2.2)
        : 0;

    // 2B El Cizimi Tarihi Hikaye Motoru yolu (sifir WebGL/CanvasTexture yukleme darbogazi!)
    if (this.isCanvas2D) {
      const ctx = this.ctx2d;
      const drawShotTo = (shot, targetCtx, lt) => {
        targetCtx.save();
        targetCtx.setTransform(1, 0, 0, 1, 0, 0);
        targetCtx.lineCap = 'round';
        targetCtx.lineJoin = 'round';
        if (typeof shot.draw === 'function') {
          shot.draw(targetCtx, lt, time, this.width, this.height);
        }
        targetCtx.restore();
      };

      if (inFade) {
        const alpha = Math.max(0, Math.min(1, localT / fadeDur));
        const smoothAlpha = alpha * alpha * (3 - 2 * alpha);
        drawShotTo(prev, this.ctxA, time - prev.start);
        drawShotTo(curr, this.ctxB, localT);

        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        if (curr.fadeMode === 'whip_left' || curr.fadeMode === 'whip_right') {
          const dir = curr.fadeMode === 'whip_left' ? 1 : -1;
          const shift = Math.round(whipEase(alpha) * this.width) * dir;
          ctx.drawImage(this.bufA, -shift, 0);
          ctx.drawImage(this.bufB, dir * this.width - shift, 0);
        } else {
          ctx.globalAlpha = 1;
          ctx.drawImage(this.bufA, 0, 0);
          ctx.globalAlpha = smoothAlpha;
          ctx.drawImage(this.bufB, 0, 0);
          ctx.globalAlpha = 1;
          if (curr.fadeMode === 'flash') {
            ctx.fillStyle = `rgba(255, 244, 214, ${(Math.sin(smoothAlpha * Math.PI) * 0.55).toFixed(3)})`;
            ctx.fillRect(0, 0, this.width, this.height);
          }
        }
        ctx.restore();
      } else if (punchAmt > 0.0005) {
        drawShotTo(curr, this.ctxA, localT);
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.translate(this.width * 0.5, this.height * 0.5);
        ctx.scale(1 + punchAmt, 1 + punchAmt);
        ctx.translate(-this.width * 0.5, -this.height * 0.5);
        ctx.drawImage(this.bufA, 0, 0);
        ctx.restore();
      } else {
        drawShotTo(curr, ctx, localT);
      }
      return;
    }

    const modeMap = {
      dissolve: 0,
      match_dissolve: 0,
      whip_left: 1,
      flash: 2,
      whip_right: 3,
      whip_up: 4,
      zoom_in: 5,
      zoom_out: 6,
    };
    const modeCode = modeMap[curr.fadeMode] ?? 0;
    this.postUniforms.uTransitionMode.value = modeCode;
    this.postUniforms.uCutPunch.value = punchAmt;

    if (inFade) {
      const alpha = Math.max(0, Math.min(1, localT / fadeDur));
      const isWhipOrZoom = modeCode === 1 || modeCode === 3 || modeCode === 4 || modeCode === 5 || modeCode === 6;
      const smoothAlpha = isWhipOrZoom
        ? whipEase(alpha)
        : curr.fadeMode === 'match_dissolve'
          ? alpha * alpha * alpha * (alpha * (alpha * 6 - 15) + 10)
          : alpha * alpha * (3 - 2 * alpha);

      const prevLocalT = time - prev.start;
      prev.update(prevLocalT, time);
      curr.update(localT, time);

      const prevHudCfg = typeof prev.hud === 'function' ? prev.hud(prevLocalT, time) : prev.hud || null;
      const hasPrevHud = Boolean(prevHudCfg && prevHudCfg.text);

      this.postUniforms.uDofA.value = prev.camera.userData.dof || prev.dof || 0;
      this.postUniforms.uFocusYA.value = prev.camera.userData.focusY ?? prev.focusY ?? 0.5;
      this.postUniforms.uDofB.value = curr.camera.userData.dof || curr.dof || 0;
      this.postUniforms.uFocusYB.value = curr.camera.userData.focusY ?? curr.focusY ?? 0.5;
      if (this.enableVelBlur) {
        const s = this.velBlurScale;
        this.postUniforms.uVelBlur.value.set(
          (curr.camera.userData.velBlurX || 0) * s,
          (curr.camera.userData.velBlurY || 0) * s,
          (curr.camera.userData.velBlurZ || 0) * s
        );
      } else {
        this.postUniforms.uVelBlur.value.set(0, 0, 0);
      }

      this._renderThreeShot(prev, this.rtA, hasPrevHud);
      this._renderThreeShot(curr, this.rtB, hasCurrHud);

      this.renderer.setRenderTarget(null);
      this.postUniforms.uMix.value = smoothAlpha;
      this.renderer.render(this.postScene, this.postCamera);
    } else {
      curr.update(localT, time);

      this.postUniforms.uDofA.value = curr.camera.userData.dof || curr.dof || 0;
      this.postUniforms.uFocusYA.value = curr.camera.userData.focusY ?? curr.focusY ?? 0.5;
      if (this.enableVelBlur) {
        const s = this.velBlurScale;
        this.postUniforms.uVelBlur.value.set(
          (curr.camera.userData.velBlurX || 0) * s,
          (curr.camera.userData.velBlurY || 0) * s,
          (curr.camera.userData.velBlurZ || 0) * s
        );
      } else {
        this.postUniforms.uVelBlur.value.set(0, 0, 0);
      }

      this._renderThreeShot(curr, this.rtA, hasCurrHud);

      this.renderer.setRenderTarget(null);
      this.postUniforms.uMix.value = 0;
      this.renderer.render(this.postScene, this.postCamera);
    }
  }

  /**
   * HyperFrames `hf-seek` protokolunu ve opsiyonel GSAP zaman cizelgesini baglar.
   */
  mount(compositionId = 'main') {
    const duration = Number(this.root.getAttribute('data-duration')) || 10;
    window.__rcDirector = this;

    window.addEventListener('hf-seek', (e) => {
      const t = e?.detail?.time ?? 0;
      this.renderAt(t);
    });

    if (window.gsap) {
      window.__timelines = window.__timelines || {};
      const tl = window.__timelines[compositionId] || window.gsap.timeline({ paused: true });
      const clock = { t: 0 };
      tl.to(
        clock,
        {
          t: duration,
          duration,
          ease: 'none',
          onUpdate: () => this.renderAt(clock.t),
        },
        0
      );
      window.__timelines[compositionId] = tl;
    }

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        const curT = window.__timelines?.[compositionId]?.time?.() ?? 0;
        this.captions.lastText = null;
        this.renderAt(curT);
      });
    }

    this.renderAt(0);
  }
}

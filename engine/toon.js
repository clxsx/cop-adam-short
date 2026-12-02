// engine/toon.js — Rick's Clips 3B Eevee-Tarzi Cel-Shading, Normal-Kontur, Atmosfer & Isik Motoru (v2)
import * as THREE from '../three.module.js';

const _gradCache = new Map();

/**
 * Keskin veya yumusak gecisli cel-shading DataTexture uretir.
 */
export function getToonGradient(steps = 3) {
  if (_gradCache.has(steps)) return _gradCache.get(steps);

  let stops;
  if (steps === 2) {
    stops = [162, 255];
  } else if (steps === 4) {
    stops = [118, 168, 218, 255];
  } else {
    // 3 kademeli temiz Rick's Clips cel-ramp (camurlasmayan aydinlik golge)
    stops = [138, 202, 255];
  }

  const data = new Uint8Array(stops.length * 4);
  for (let i = 0; i < stops.length; i++) {
    const v = stops[i];
    data[i * 4 + 0] = v;
    data[i * 4 + 1] = v;
    data[i * 4 + 2] = v;
    data[i * 4 + 3] = 255;
  }

  const tex = new THREE.DataTexture(data, stops.length, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;

  _gradCache.set(steps, tex);
  return tex;
}

/**
 * Cel-shaded MeshToonMaterial olusturur.
 */
export function toonMat(color, opts = {}) {
  const {
    steps = 3,
    map = null,
    emissive = 0x000000,
    emissiveIntensity = 0,
    transparent = false,
    opacity = 1,
    side = THREE.FrontSide,
    depthWrite = true,
    fog = true,
  } = opts;

  return new THREE.MeshToonMaterial({
    color: new THREE.Color(color),
    gradientMap: getToonGradient(steps),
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
 * Rick's Clips ikonik kagit-beyazi 3B kafa cel-shader materyali.
 * - Sahne isigi sari/karanlik olsa bile kafayi camurlastirmaz; sol-ustten temiz beyaz aydinlik,
 *   sag-altta yarim-ay seklinde temiz soguk-gri cel golgesi ve ince kenar (rim) parlamasi uretir.
 * - `.color` referansi dogrudan uniform'a baglidir (`setHeadColor('#9b4dca')` birebir calisir).
 */
export function characterHeadMat(baseColor = '#ffffff', opts = {}) {
  const {
    shadowTint = '#cdd7e6',
    lightDir = [-0.46, 0.62, 0.64],
  } = opts;

  const uColor = { value: new THREE.Color(baseColor) };
  const uShadowTint = { value: new THREE.Color(shadowTint) };
  const uLightDir = { value: new THREE.Vector3(...lightDir).normalize() };

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uColor,
      uShadowTint,
      uLightDir,
    },
    vertexShader: `
      varying vec3 vViewNormal;
      varying vec3 vViewDir;
      void main() {
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform vec3 uShadowTint;
      uniform vec3 uLightDir;
      varying vec3 vViewNormal;
      varying vec3 vViewDir;

      void main() {
        vec3 n = normalize(vViewNormal);
        vec3 v = normalize(vViewDir);
        float ndl = dot(n, uLightDir);

        // 2-kademeli temiz Rick's Clips kafa golgesi (yumusak ama net cel esigi)
        float lit = smoothstep(-0.14, 0.06, ndl);
        float deepShadow = smoothstep(-0.55, -0.28, ndl);

        vec3 shadowCol = uColor * uShadowTint;
        vec3 deepCol = shadowCol * 0.90;
        vec3 shaded = mix(deepCol, shadowCol, deepShadow);
        vec3 col = mix(shaded, uColor, lit);

        // Sol ust ince karikatur rim highlight
        float fresnel = 1.0 - max(0.0, dot(n, v));
        float rimMask = smoothstep(0.58, 0.82, fresnel) * smoothstep(0.05, 0.45, ndl);
        col = mix(col, vec3(1.0), rimMask * 0.28);

        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }
    `,
  });

  // StickmanRig setHeadColor() uyumlulugu icin .color alias'i
  mat.color = uColor.value;
  return mat;
}

/**
 * Koseli geometrilerde de bosluksuz dis hat cikmasi icin yumusatilmis (averaged) kose normalleri uretir.
 */
function buildSmoothOutlineGeometry(srcGeo) {
  if (srcGeo.userData._smoothOutlineGeo) return srcGeo.userData._smoothOutlineGeo;

  const geo = srcGeo.clone();
  const pos = geo.attributes.position;
  if (!pos) return geo;

  const smoothNormals = new Float32Array(pos.count * 3);
  const accum = new Map();
  const v = new THREE.Vector3();
  const n = new THREE.Vector3();
  const normAttr = geo.attributes.normal;

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const key = `${Math.round(v.x * 10000)}_${Math.round(v.y * 10000)}_${Math.round(v.z * 10000)}`;
    if (!accum.has(key)) accum.set(key, new THREE.Vector3());
    if (normAttr) {
      n.fromBufferAttribute(normAttr, i);
    } else {
      n.copy(v).normalize();
    }
    accum.get(key).add(n);
  }

  for (const vec of accum.values()) {
    if (vec.lengthSq() > 1e-8) vec.normalize();
  }

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const key = `${Math.round(v.x * 10000)}_${Math.round(v.y * 10000)}_${Math.round(v.z * 10000)}`;
    const sn = accum.get(key);
    smoothNormals[i * 3 + 0] = sn.x;
    smoothNormals[i * 3 + 1] = sn.y;
    smoothNormals[i * 3 + 2] = sn.z;
  }

  geo.setAttribute('aSmoothNormal', new THREE.BufferAttribute(smoothNormals, 3));
  srcGeo.userData._smoothOutlineGeo = geo;
  return geo;
}

/**
 * Gercek Vertex-Normal Extrusion (Blender Solidify / Inverted-Hull) siyah murekkep konturu!
 * Obje olcegi veya merkezi ne olursa olsun her kenarda esit kalinlikta keskin cizgi roman dis hatti cizer.
 */
export function addOutline(mesh, thickness = 0.028, color = 0x11131a) {
  const outlineGeo = buildSmoothOutlineGeometry(mesh.geometry);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uThickness: { value: thickness },
      uColor: { value: new THREE.Color(color) },
    },
    vertexShader: `
      attribute vec3 aSmoothNormal;
      uniform float uThickness;
      void main() {
        vec3 n = length(aSmoothNormal) > 0.001 ? normalize(aSmoothNormal) : normalize(normal);
        vec3 extruded = position + n * uThickness;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(extruded, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      void main() {
        gl_FragColor = vec4(uColor, 1.0);
        #include <colorspace_fragment>
      }
    `,
    side: THREE.BackSide,
  });

  const outline = new THREE.Mesh(outlineGeo, mat);
  outline.name = `${mesh.name || 'mesh'}_outline`;
  outline.castShadow = false;
  outline.receiveShadow = false;
  mesh.add(outline);
  return outline;
}

/**
 * Koseli mimari objelere (masa, kapi, duvar, dolap, kanat, pano) siyah murekkep ic kenar cizgisi ekler.
 */
export function addEdgeLines(mesh, thresholdAngle = 20, color = 0x11131a, opacity = 0.94) {
  const edges = new THREE.EdgesGeometry(mesh.geometry, thresholdAngle);
  const line = new THREE.LineSegments(
    edges,
    new THREE.LineBasicMaterial({
      color,
      transparent: opacity < 1,
      opacity,
    })
  );
  line.scale.setScalar(1.0025);
  mesh.add(line);
  return line;
}

/**
 * Tek satirda cel-shaded + normal-konturlu + opsiyonel ic kenar cizgili mesh olusturur.
 */
export function toonMesh(geometry, color, opts = {}) {
  const {
    outline = 0.025,
    edges = false,
    edgeThreshold = 22,
    outlineColor = 0x11131a,
    castShadow = true,
    receiveShadow = true,
    ...matOpts
  } = opts;

  const mesh = new THREE.Mesh(geometry, toonMat(color, matOpts));
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;

  if (outline > 0) addOutline(mesh, outline, outlineColor);
  if (edges) addEdgeLines(mesh, edgeThreshold, outlineColor);
  return mesh;
}

/**
 * Yuksek cozunurluklu 2B Canvas dokusu (duvar tuglasi, tabela, kiyafet, harita, ekran vb.) uretir.
 */
export function createCanvasTexture(width, height, drawFn, opts = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, width, height);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  if (opts.repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(opts.repeat[0], opts.repeat[1]);
  }
  tex.needsUpdate = true;
  return tex;
}

/**
 * Deterministik PRNG (mulberry32) — HyperFrames kontratina %100 uyumlu.
 */
export function createRng(seed = 1337) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * 3 renk gecisli yumusak gokyuzu / arka plan kubbesi (duz boya arka plan yerine sinematik derinlik!).
 */
export function createSkyDome({
  topColor = 0x1a4ca8,
  midColor = 0x4589e8,
  bottomColor = 0x9bd2ff,
  radius = 72,
} = {}) {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTop: { value: new THREE.Color(topColor) },
      uMid: { value: new THREE.Color(midColor) },
      uBottom: { value: new THREE.Color(bottomColor) },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uTop;
      uniform vec3 uMid;
      uniform vec3 uBottom;
      varying vec3 vWorldPos;
      void main() {
        float h = clamp(normalize(vWorldPos).y * 0.85 + 0.25, 0.0, 1.0);
        vec3 col = h < 0.5
          ? mix(uBottom, uMid, smoothstep(0.0, 0.5, h))
          : mix(uMid, uTop, smoothstep(0.5, 1.0, h));
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }
    `,
    side: THREE.BackSide,
    depthWrite: false,
  });

  const dome = new THREE.Mesh(new THREE.SphereGeometry(radius, 24, 18), mat);
  dome.name = 'rc_skydome';
  dome.renderOrder = -10;
  return dome;
}

/**
 * Rick's Clips duygu yonetimi icin zenginlestirilmis 3B isik, 2048px keskin golge ve atmosfer presetleri.
 * Not: Ana isik renkleri karakter beyazligini camurlastirmayacak sekilde dengelenmistir;
 * mekanin sicakligi/soguklugu duvar albedolari + fill/rim + atmosfer sisiyle verilir!
 */
export function applyLightingPreset(scene, preset = 'office_storage', opts = {}) {
  // Onceki isiklari ve skydome'u temizle
  const old = scene.children.filter((c) => c.isLight || c.name === 'rc_skydome');
  old.forEach((l) => scene.remove(l));

  const presets = {
    office_bright: {
      bg: 0xeaf0fb,
      fog: [0xdce7fa, 0.018],
      ambient: [0xe8f0ff, 0.72],
      hemi: [0xffffff, 0x5c7ec9, 0.52],
      key: [0xffffff, 1.45, [5.5, 9.5, 7.0]],
      rim: [0x99ccff, 0.48, [-6, 4.5, -5]],
    },
    office_storage: {
      bg: 0x679975,
      fog: [0x588565, 0.02],
      ambient: [0xd8ede0, 0.68],
      hemi: [0xfff8e6, 0x3b594e, 0.52],
      key: [0xfff2cf, 1.55, [5.5, 8.0, 6.5]],
      rim: [0x82b4ff, 0.48, [-5.5, 4, -5]],
    },
    office_noir: {
      bg: 0x111c3d,
      sky: [0x090f24, 0x142654, 0x223b7a],
      fog: [0x0e1836, 0.032],
      ambient: [0x4c68b8, 0.58],
      hemi: [0x6e8ee8, 0x0b1026, 0.45],
      key: [0xffe4b5, 1.72, [2.2, 6.2, 4.2]],
      rim: [0x5ca0ff, 0.85, [-5.5, 3.5, -4]],
    },
    daylight_outdoor: {
      bg: 0x3c8df0,
      sky: [0x1756c2, 0x4597f5, 0xa8dcff],
      fog: [0x84c2ff, 0.012],
      ambient: [0xe8f4ff, 0.72],
      hemi: [0xb5ddff, 0x8a6240, 0.52],
      key: [0xfff9eb, 1.65, [7.5, 11.5, 8.0]],
      rim: [0x9bd2ff, 0.5, [-7, 5, -6]],
    },
    storm_night: {
      bg: 0x142459,
      sky: [0x0a1333, 0x19316e, 0x35589c],
      fog: [0x16295e, 0.022],
      ambient: [0x5b78c7, 0.62],
      hemi: [0x7597eb, 0x0e1738, 0.48],
      key: [0xcfe2ff, 1.45, [-6, 10, 6.5]],
      rim: [0xffbe63, 0.78, [5.5, 3.5, 5]],
    },
    warm_interior: {
      bg: 0x4a2f1d,
      fog: [0x3b2416, 0.022],
      ambient: [0xf7e8d4, 0.66],
      hemi: [0xfff4e0, 0x593a24, 0.5],
      key: [0xfff0d4, 1.58, [4.5, 7.8, 6.2]],
      rim: [0x8eb8ff, 0.46, [-5.5, 4.2, -4.5]],
    },
    hangar_morning: {
      bg: 0x5c82b8,
      sky: [0x2563c9, 0x62a1f2, 0xffe4b5],
      fog: [0x4c5d78, 0.018],
      ambient: [0xe6eef8, 0.68],
      hemi: [0xfff6e5, 0x3c4859, 0.52],
      key: [0xfff3d6, 1.68, [6.5, 8.5, 6.0]],
      rim: [0x7cb8ff, 0.55, [-6, 4.5, -5]],
    },
    war_room_dramatic: {
      bg: 0x261a12,
      fog: [0x221710, 0.024],
      ambient: [0xebe2d5, 0.6],
      hemi: [0xfff2d9, 0x362419, 0.48],
      key: [0xfff1d0, 1.65, [3.2, 7.6, 5.2]],
      rim: [0x7aaeff, 0.52, [-5.5, 4.0, -4.2]],
    },
    tactical_spotlight: {
      bg: 0x0d1b2a,
      sky: [0x07101c, 0x10243d, 0x1b3a5c],
      fog: [0x0c1929, 0.026],
      ambient: [0x6e8cb8, 0.58],
      hemi: [0x99bbf0, 0x0b1524, 0.46],
      key: [0xfff4dc, 1.72, [2.5, 8.5, 4.5]],
      rim: [0x4cc9f0, 0.78, [-5.5, 3.8, -4.5]],
    },
  };

  const cfg = presets[preset] || presets.office_storage;
  scene.background = new THREE.Color(cfg.bg);

  if (cfg.fog && opts.fog !== false) {
    scene.fog = new THREE.FogExp2(cfg.fog[0], cfg.fog[1]);
  } else {
    scene.fog = null;
  }

  if (cfg.sky && opts.skyDome !== false) {
    scene.add(
      createSkyDome({
        topColor: cfg.sky[0],
        midColor: cfg.sky[1],
        bottomColor: cfg.sky[2],
      })
    );
  }

  const amb = new THREE.AmbientLight(cfg.ambient[0], cfg.ambient[1]);
  const hemi = new THREE.HemisphereLight(cfg.hemi[0], cfg.hemi[1], cfg.hemi[2]);
  const key = new THREE.DirectionalLight(cfg.key[0], cfg.key[1]);
  key.position.set(...cfg.key[2]);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 32;
  const shadowSpan = opts.shadowSpan || 8.5;
  key.shadow.camera.left = -shadowSpan;
  key.shadow.camera.right = shadowSpan;
  key.shadow.camera.top = shadowSpan;
  key.shadow.camera.bottom = -shadowSpan;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.018;

  const rim = new THREE.DirectionalLight(cfg.rim[0], cfg.rim[1]);
  rim.position.set(...cfg.rim[2]);

  scene.add(amb, hemi, key, rim);
  return { amb, hemi, key, rim };
}

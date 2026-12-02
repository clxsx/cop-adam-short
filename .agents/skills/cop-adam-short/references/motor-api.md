# 3B Toon Çöp Adam Motoru v2 API Kılavuzu (`lib/engine/`)

Her proje `new-short.mjs` ile açıldığında veya güncellendiğinde `lib/three.module.js`, `lib/three.core.js`, `lib/engine/*.js` ve `assets/fonts/NotoSans-Black.ttf` dosyaları projeye kopyalanır.

## 1. Yönetmen & Eevee Post-FX (`ShortDirector` — `lib/engine/director.js`)
4× MSAA offscreen render + highlight bloom + sinematik kontrast/doygunluk + vignette + alan derinliği (DOF) + sahne geçişlerini tek merkezden yönetir:
```js
import { ShortDirector } from './lib/engine/director.js';
import { CAPTIONS } from './captions.js';

const director = new ShortDirector({
  root: document.getElementById('root'),
  width: 1080,
  height: 1920,
  captions: CAPTIONS,
  bloomStrength: 0.24,
  vignetteStrength: 0.16,
  saturation: 1.1,
});

director.addShot({
  id: 'acilis',
  start: 0,
  end: 3.8,
  fadeIn: 0,              // İlk sahne 0; mekân/zaman geçişleri 0.28–0.32 sn
  fadeMode: 'dissolve',   // 'dissolve' | 'match_dissolve' | 'whip_left' | 'whip_right' | 'whip_up' | 'zoom_in' | 'zoom_out' | 'cut' | 'cut_punch' | 'flash'
  dof: 0.35,              // Opsiyonel optik alan derinliği (0..0.7)
  focusY: 0.55,           // Net odak yüksekliği (0=alt, 1=üst)
  scene,
  camera,
  update(localT, globalT) {
    // %100 deterministik saf zaman fonksiyonu
  },
});

director.mount('main');
```

## 2. Karakter Kuklası (`StickmanRig` v2 — `lib/engine/stickman.js`)
Kağıt-beyazı özel cel-shader kafa (`characterHeadMat`), kavisli Bezier noodle uzuvlar, 768px keskin vektör yüz ve 3B heykelsi saç/şapka içerir:
```js
import { StickmanRig } from './lib/engine/stickman.js';

const wald = new StickmanRig({
  skinColor: '#ffffff',    // Daima saf beyaz bırak!
  outfit: 'vest',          // 'suit' | 'office_shirt' | 'vest' | 'military' | 'pilot' | 'chef' | 'engineer' | 'captain' | 'casual'
  primaryColor: '#b5843c',
  secondaryColor: '#5c1d24',
  headwear: 'side_part_dark', // 'side_part_dark' | 'side_part_gray' | 'bowl_brown' | 'military_cap' | 'pilot_helmet' | 'bowler' | 'top_hat' | 'chef_hat' | 'captain_hat' | 'train_cap' | 'none'
  expression: 'deadpan',      // 'neutral' | 'deadpan' | 'skeptical' | 'eureka' | 'boss_grin' | 'happy' | 'big_smile' | 'angry' | 'shocked' | 'worried' | 'smug' | 'cool'
  glasses: true,
  mustache: false,
  shoeStyle: 'shoe',
  scale: 1.0,
});
```

### Karakter Metodları
* `char.setFace({ expression, mouthOpen, sweat, mustache, glasses, blush })` — 1-kare keskin (stepped) ifade geçişi.
* `char.setHeadColor('#9b4dca')` — Öfke morarması (normale dönmek için `null`).
* `char.setSteam(true, localT)` — Kulaklardan fışkıran 3'lü konturlu beyaz buhar bulutları + kafa titremesi.
* `char.applyIdle(t, seed)` / `char.applyWalk(t, speed, amp)` / `char.applySeated(t, { feetUp })`.
* `char.applyTalking(t, isSpeaking)` — Replik anında 3 kademeli ağız + baş vurgusu.
* `char.poseArm('left' | 'right', { sx, sz, ex, ez })` & `char.poseLeg('left' | 'right', { hx, hz, kx })` — Kavisli noodle eğrisini büker.
* `char.leftHand.add(prop)` / `char.rightHand.add(prop)` — Ele alet, çubuk, fincan, anahtarlık tutturma.

## 3. Işık, Atmosfer ve Toon Materyal (`lib/engine/toon.js`)
* `applyLightingPreset(scene, preset, opts)` — 2048px keskin gölge + `FogExp2` derinlik sisi + otomatik `SkyDome`:
  * İç mekan: `'hangar_morning'`, `'war_room_dramatic'`, `'tactical_spotlight'`, `'office_bright'`, `'office_storage'`, `'office_noir'`, `'warm_interior'`
  * Dış mekan: `'daylight_outdoor'`, `'storm_night'`
* `createSkyDome({ topColor, midColor, bottomColor })` — 3 renk geçişli gökyüzü kubbesi.
* `toonMesh(geometry, color, { outline: 0.025, edges: true })` — Vertex-normal extrusion ile her açıda eşit kalınlıkta siyah mürekkep konturu + iç kenar çizgisi.
* `createCanvasTexture(w, h, drawFn, { repeat })` & `createRng(seed)`.

## 4. Zengin 3B Ortam ve Görsel Espri Fabrikaları (`lib/engine/props.js`)
* `createRoom({ width, height, depth, wallStyle: 'wainscot'|'industrial'|'tiles'|'wood'|'clean', floorStyle: 'planks'|'concrete'|'grid', ceilingStyle: 'beams'|'trusses'|'grid', openBack })`
* **Görünür Işık Kaynakları:**
  * `createPendantLamp({ wireLen, shadeColor, glowColor, coneHeight, coneOpacity, lightIntensity })` — Sarkıt lamba + volumetrik ışık konisi + `PointLight`!
  * `createWindow({ width, height, skyColor, hasBeam })` & `createSunbeam({ width, height, color, opacity })`
* **Mobilya & Görsel Espriler:**
  * `createFilingCabinet({ color, height, topLabel })`
  * `createBookshelf({ width, height, woodColor, seed })`
  * `createMug({ color, label, textColor })` (`"#1 KOMUTAN"`)
  * `createPoster({ width, height, title, subtitle, tapeNote })` (`tapeNote` ile üstüne eğri sarı koli bantlı komik not yapıştırır!)
  * `createDesk`, `createChair`, `createDoor`, `createWallClock`, `createBreakerPanel`, `createRedButton`, `createKeychain`

## 5. Sinematik Kamera Koreografisi (`lib/engine/camera.js` v3)
Speed-ramp (`ease: 'whip'`), sönümlü yay darbesi (`impulses`), otomatik kamera hız bulanıklığı ve çok-oktavlı canlı el kamerası (`drift`) içerir:
```js
applyCameraTrack(camera, [
  { t: 0.0, pos: [-0.82, 2.08, 2.75], look: [-0.32, 1.66, -1.45], fov: 45, dof: 0.34, focusY: 0.55 },
  { t: 1.78, pos: [-0.48, 2.06, 2.85], look: [-0.18, 1.66, -1.52], fov: 44, dof: 0.28, focusY: 0.55, ease: 'outCubic' },
  { t: 2.34, pos: [-0.22, 2.10, 4.45], look: [-0.05, 1.68, -1.98], fov: 49, dof: 0.12, focusY: 0.56, ease: 'whip' },
  { t: 3.80, pos: [ 0.12, 2.02, 3.58], look: [-0.02, 1.66, -1.95], fov: 45, dof: 0.16, focusY: 0.56, ease: 'outCubic' },
], localT, {
  drift: 0.026,
  impulses: [{ t: 2.75, amp: 0.075, fovKick: -2.4, rollKick: -0.024, decay: 8.5 }],
  seed: 1,
});
```

## 6. Zorunlu Sahne Yerleşim Kuralları (Sıfır Çakışma & Sıfır Tıkanma)
1. **Karakter Yönü (`+Z` Yüz):** `StickmanRig` yüzü `rotation.y = 0` iken `+Z`'ye bakar. `createRoom` odalarında kamera `+Z` tarafındadır; karakteri masanın arkasına (`z = desk.z - 0.55`, `rotation.y = -0.35..+0.35`) koy. Kamerayla masa arasına `rotation.y = Math.PI` (sırtı dönük) karakter koyma!
2. **Minimum Kafa Mesafesi (`>= 1.08m`):** `StickmanRig` kafa çapı `1.00m`'dir. İki karakter yan yana dururken veya dar kapıda sıkışırken merkezleri en az `1.08m` ayrı (`x = -0.54` ve `x = +0.54`, kapı çerçevesinden `0.25m` kamera tarafında) olmalıdır; `0.7m` gibi değerler kafaları iç içe geçirir!
3. **Minimum Kamera Mesafesi (`>= 2.1m`):** Karakter veya masa çekimlerinde `||cam.pos - look|| >= 2.1m` tut; `1.1m` yakınlık daktilo/masa silindirini ekrana yapıştırıp görüntüyü tıkar.
4. **Canlı Segment Hareketi:** `outCubic` ile biten son keyframe'lerde en az `0.7–1.2m` kamera gezintisi ver ki plan sonları donmasın.

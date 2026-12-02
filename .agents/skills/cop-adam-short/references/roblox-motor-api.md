# Roblox Hikâye Short 3B Motor API Kılavuzu (`lib/engine/roblox.js` & `roblox-props.js`)

`--style roblox` ile açılan projelerde kontursuz parlak plastik blok avatarlar (R6/R15), canlı güneşli Roblox kasabası, kafa üstü 3B sayaç/rozetler ve zıplayan altın sarısı tek kelimelik altyazı kullanılır.

## 1. Yönetmen (`ShortDirector` — `style: 'roblox'`)
```js
import { ShortDirector } from './lib/engine/director.js';
import { CAPTIONS } from './captions.js';

const director = new ShortDirector({
  style: 'roblox',          // Sarı #FFE81A pop-in altyazı, parlak bloom, hafif vignette, sert kesme (fadeIn: 0)
  root: document.getElementById('root'),
  width: 1080,
  height: 1920,
  captions: CAPTIONS,
});

director.addShot({
  id: 'acilis',
  start: 0,
  end: 3.0,
  hud: { text: 'HEDEF: 7.000.000 PUAN', color: '#FFE81A' }, // Opsiyonel üst pill HUD
  scene,
  camera,
  update(localT, globalT) { ... },
});
```

## 2. Karakter Kuklası (`RobloxRig` — `lib/engine/roblox.js`)
Yuvarlatılmış (beveled) blok geometrili, 3B tişört kol manşetli, 3B çizgili saçlı, 768px vektörel yüzlü ve kafa üstü 3B sayaç/rozetli Roblox avatarı:
```js
import { RobloxRig } from './lib/engine/roblox.js';

const john = new RobloxRig({
  skinColor: '#f4c595',
  shirtColor: '#1782ff',
  shirtEmblem: 'star',      // 'star' | 'lightning' | 'hoodie' | 'suit' | 'mayor' | 'judge' | 'pepsi_exec' | 'stripe' | 'heart' | 'plain'
  sleeveStyle: 'short',     // 'short' | 'long'
  pantsColor: '#28457a',
  shoeColor: '#e62e36',
  hair: 'spiky_brown',      // 'spiky_brown' | 'dreads_dark' | 'curly_blonde' | 'pompadour_black' | 'mayor_gray' | 'pigtails' | 'bob' | 'judge_wig' | 'cap' | 'straw_hat' | 'bald'
  hairColor: '#5c3820',
  expression: 'happy',      // 'happy' | 'big_smile' | 'neutral' | 'shocked' | 'angry' | 'determined' | 'worried' | 'crying' | 'smug' | 'wince' | 'cool' | 'nervous'
  badge: { type: 'number', text: '0', color: '#ffffff' },
  // veya pill tarzı: { type: 'pill', text: 'ÖĞRENCİ', color: '#ffe81a' }
});
```

### Metodlar
* `char.setFace({ expression, mouthOpen, glasses, sunglasses, mustache, blush, sweat })`
* `char.setBadge({ type: 'number'|'pill', text, color, scale })` — Kafa üstü 3B rozeti veya sayacı canlı günceller!
* `char.applyIdle(t, seed)` / `char.applyWalk(t, speed, amp)` / `char.applyCelebrate(t, seed)` / `char.applyPanic(t, seed)` / `char.applySeated(t, seed)` / `char.applyTalking(t, isSpeaking)`
* `char.poseArm('left'|'right', { sx, sy, sz })` & `char.poseLeg('left'|'right', { hx, hz })`
* `char.leftHand.add(prop)` / `char.rightHand.add(prop)`

## 3. Işık & Gök Kubbe (`applyRobloxLighting`)
* Presetler: `'sunny_town'`, `'golden_plaza'`, `'bright_interior'`, `'dramatic_interior'`, `'storm_night'`
* Siyah mürekkep konturu **ASLA** eklenmez (`robloxMesh`, `createRoundedBoxGeometry`, `robloxMat` kullanılır).

## 4. Roblox Dünya & Prop Fabrikaları (`lib/engine/roblox-props.js`)
* `createCobblestoneGround(w, d)` — Krem-bej taş döşeme kaldırım
* `createGrassGround(w, d)` — Parlak Roblox çimeni
* `createRobloxShopBuilding({ wallColor, awningColor, signText })` — Çizgili tenteli, çiçek kutulu 2 katlı pastel dükkan
* `createCivicBuilding({ title, wallColor, accentColor, carpetColor })` — Sütunlu belediye/mahkeme/merkez binası + kırmızı halı!
* `createRobloxTree({ leafColor, scale, seed })`, `createBuntingFlags(p1, p2)`, `createHotAirBalloon()`, `createStreetLamp({ glowing })`
* `createRobloxRoom({ wallColor, floorColor, hasWindow, hasClock })` — Bal rengi parkeli, kare asma tavanlı, pencereli iç mekan
* `createRobloxDesk({ checkered })`, `createDocumentProp({ drawFn })`, `createCashStack(count)`, `createRobloxCrowd(count, opts)`
  * **Önemli (`createDocumentProp` Yönü):** Belge kutusu yatay XZ düzlemindedir (`+Y` yüzü yazılıdır), masa üstü yüksekliği `y = 0.92..0.98` olmalı ve `+Z` kamerasına doğru **pozitif** `doc.rotation.x = +0.48..+0.58` ile eğilmelidir (negatif `rotation.x = -1.15` arka yüzü çevirir, KULLANMA!).

## 5. Kadraj, Kamera ve Tempo Kuralları (`RobloxRig` Boyutları & Otomatik Speed-Ramp)
* `RobloxRig` ayaktan saç tepesine `~2.45m`, kafa üstü 3B rozetle birlikte `~2.85–3.05m` boyundadır (`applyCelebrate` zıplamasında `+0.18m`).
* Karakter bir aracın/uçağın/masanın üstünde duruyorsa (`root.position.y = h`), kamera `look` yüksekliğini mutlaka `h + 1.65..1.85` civarına ver ve kamera mesafesini `dz >= 3.8..4.6m` tut.
* `ShortDirector` (`style: 'roblox'`) her sert kesmede (`fadeIn: 0`) otomatik `defaultCutPunch: 0.052` (5 karelik snap-zoom oturma), hızlı kamera hareketlerinde `velBlur` ve `guardCharacterFraming` (kafa + 3B rozet + üst `#rc-top-hud` çakışma koruyucusu) çalıştırır; `applyCameraTrack` ise 2-keyframe'li planları otomatik olarak 2-beat speed-ramp + dolly vuruşuna yükseltir. Çok-vuruşlu özel koreografiler için 3+ keyframe ve `ease: 'whip'` kullanabilirsin.

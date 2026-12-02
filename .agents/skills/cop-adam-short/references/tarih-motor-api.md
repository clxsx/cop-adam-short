# Tarihi Hikâye Motoru API Kılavuzu (`--style tarih`)

`tarih` tarzı, referans tarihi hikâye Shorts kanallarındaki **el çizimi 2B cel-shaded + 2.5B paralaks kamera** görsel dilini tamamen kodla (`engine/tarih.js` + `engine/tarih-props.js`) üretir. `ShortDirector` bu tarzda doğrudan 2B `<canvas>` yolunu kullanır (sıfır WebGL yükleme gecikmesi, tüm geçişler ve `CaptionOverlay` ile %100 uyumlu).

## 1. Proje Başlatma
```bash
node .agents/skills/cop-adam-short/scripts/new-short.mjs <proje-slug> 55 --style tarih
node .agents/skills/cop-adam-short/scripts/tts.mjs --project projects/<proje-slug> --voice tr-TR-AhmetNeural --rate +11%
node .agents/skills/cop-adam-short/scripts/audio-synth.mjs --project projects/<proje-slug> --sfx pop,whoosh,door,coin,cha_ching,gavel,scroll_unroll,fuse_burn,cannon_boom,stone_crumble,hammer_anvil --bgm-duration 55 --moods "0-15:curious,15-30:ottoman,30-45:epic,45-55:noir"
```

## 2. Çekirdek API (`engine/tarih.js`)
* `createTarihShot({ start, end, fadeIn, fadeMode, hud, draw })`: `ShortDirector.addShot()` içine doğrudan eklenen 2B shot nesnesi. `draw(ctx, localT, globalT, width, height)` her karede deterministik çalışır.
* `TarihCamera2D.fromTrack(keyframes, localT, { drift, shake, shakeFreq })`: 2.5B paralaks kamera. `cam.beginLayer(ctx, parallax)` ile arka plan (`0.25–0.35`), orta plan (`0.65–0.75`), karakterler (`1.0`) ve ön plan çerçeve (`1.25`) katmanları ayrı derinlikte akar.
* `celShape(ctx, pathFn, { fill, fill2, shadow, shadowOffset, highlight, lineWidth, ink, bounds })`: Her şekle 2 ton cel-shading + kalın sıcak kahve mürekkep konturu (`#1c1411`) uygular.
* `drawTarihCharacter(ctx, cfg)`: Saf beyaz küresel cel-gölgeli kafa, 12+ ifade (`neutral`, `happy`, `smug`, `angry`, `shocked`, `sad`, `worried`, `scared`, `suspicious`, `determined`, `thinking`), dudak senkronu (`talking: true`), göz kırpma, ter damlası (`sweat: true`), sakal/bıyık (`ottoman_mustache`, `sultan_beard`, `byzantine_beard`, `craftsman_mustache`, `foundry_beard`), başlık/saç (`sultan_turban`, `byzantine_crown`, `janissary_bork`, `byzantine_helmet`, `engineer_hair`, `worker_cap`, `vizier_turban`) ve dönem kostümleri (`sultan_kaftan`, `byzantine_robe`, `janissary_coat`, `byzantine_armor`, `craftsman_tunic`, `foundry_worker`).

## 3. Ortam, Harita ve Çizgi Roman Öğeleri (`engine/tarih-props.js`)
* **Mekânlar:** `drawSkyBackdrop` (`day` / `dusk` / `night` / `sunset` / `foundry`), `drawRollingHills`, `drawPalaceInterior` (`ottoman` İznik çinili veya `byzantine` taş tuğlalı + kemerli pencere + ışık huzmesi), `drawConstantinopleWalls` (`crackLevel` 0..1 çatlama + zemin), `drawFoundryInterior` (alevli ocak + zincirli eğik eriyik potası), `drawThraceMap` (üstten el çizimi tarihi harita + şehir blokları + hareketli rota + pusula), `drawBattlementParapet`.
* **Proplar & Görsel Espriler:** `drawWoodenDesk` (3/4 perspektifli çekmeceli masa), `drawSahiCannon` (`recoil`, `firing`, `fuseBurn`), `drawOx`, `drawTreasureChest` (örümcek ağlı boş sandık + uçan güve), `drawGoldPouch` (`glow`, `crossedOut`), `drawBlueprintScroll`, `drawSpeechBubble`, `drawShieldStatusBar`, `drawCalloutTag`, `drawCartoonSmokeCloud`.

## 4. Görsel Kalite Kontrolü
* Sakal/bıyık ağız boşluğunu kapatmamalı; ağız ifadesi daima net okunmalı.
* Masalar düz yatay bant yerine `angled: true` 3/4 perspektifle kurulmalı; karakterler kadrajın %55–75'ini doldurmalı.
* **Alt Kenardan Giriş (`pop-up`) Kuralı:** Sahneye alttan yükselecek karakterin başlangıç `y` değeri **en az `2180`** olmalıdır (`y = 1880` verilirse karakter beklerken kafasının yarısı `1920` alt sınırından sırıtır!).
* **Dinamik 2.5B Kamera:** Her planda `TarihCamera2D.fromTrack` içinde en az `80–160px` yatay pan ve `0.10–0.18` zoom farkı kullan ki 2.5B katmanlar canlı aksın.
* Altyazılar (`style: 'tarih'`) otomatik olarak `Y=%68.5`, BÜYÜK HARF beyaz + 14px siyah kontur + kademeli kelime açılımı kullanır; kritik vurgu bloklarına `captions.js` içinde `"highlight": true` ekleyerek kırmızı vurgu (`#EE2D24`) verebilirsin.

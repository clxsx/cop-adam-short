---
name: cop-adam-short
description: >-
  Secilebilir tarzlarla (cop-adam / Rick's Clips, roblox, minecraft veya tarih / el cizimi tarihi hikaye) YouTube Shorts videolarini video ureten yapay zeka
  kullanmadan, tamamen kodla (HyperFrames + Three.js 3B / 2.5B El Cizimi Motoru + ucretsiz Edge TTS + prosedurel SFX/BGM)
  bastan sona uretir. Kullanici bir konu verdiginde, "cop adam short yap", "ricks clips tarzi video uret",
  "roblox tarzi short yap", "minecraft tarzi short yap", "tarihi hikaye short yap" veya "yeni short bolumu hazirla" dediginde kullan.
---

# Çok-Tarzlı Short Üretim Skilli (`cop-adam` | `roblox` | `minecraft` | `tarih`)

Kullanıcı bir konu verdiğinde bu skill ile **45–65 saniyelik (veya istenen sürede), 1080×1920 @ 30 fps** YouTube Shorts videosunu sıfır ücretli araçla, seçilen tarzın birebir görsel kalitesinde üretirsin.

## Seçilebilir Tarzlar (`--style`)

| Tarz (`--style`) | Görsel Dil & Karakter | Altyazı & Kurgu | Motor Modülü |
| :--- | :--- | :--- | :--- |
| `cop-adam` *(varsayılan)* | Rick's Clips: 3B cel-shaded, siyah mürekkep konturlu, saf beyaz kafalı + noodle kollu çöp adam (`StickmanRig`), sisli/lambalı sinematik mekânlar | Beyaz `#FFFFFF`, `76px`, `Y=%70.55`, 1–2 kelime, sıfır animasyon, tek-plan `whip` speed-ramp + `dissolve`/`whip_left`/`zoom_in`/`cut_punch` kurgu | `toon.js`, `stickman.js`, `props.js`, `camera.js`, `director.js` |
| `roblox` | Roblox Hikâye Short: Kontursuz parlak plastik yuvarlatılmış blok karakter (`RobloxRig`), güneşli mavi bulutlu gökyüzü, pastel dükkan/sütunlu meydan, kafa üstü 3B sayaç/rozetler | Altın sarısı `#FFE81A`, `84px`, `Y=%67.2`, tek kelimelik vurucu tempo, deterministik pop-in yay, hızlı sert kesmeler (`fadeIn: 0`) | `roblox.js`, `roblox-props.js` |
| `minecraft` | Minecraft Voxel Short: Sıfır bulanıklıklı 16×16 `NearestFilter` piksel blok dünyası, keskin 90° bloklar, 3B kabartmalı voksel karakterler (`MinecraftRig`, `VillagerRig`, `IronGolemRig`) ve 3B piksel eşyalar, sıcak güneşli shader-mod ışık + kare güneş | Beyaz `#FFFFFF`, `80px`, `Y=%69.0`, 1–2 vurucu kelime, deterministik pop-in yay, sert hızlı kesmeler (`fadeIn: 0`) | `minecraft.js`, `minecraft-textures.js`, `minecraft-props.js` |
| `tarih` | El Çizimi 2.5B Tarihi Hikâye: Kalın koyu kahve mürekkep konturlu (`#1c1411`), 2 ton cel-shaded saf beyaz yuvarlak kafalı tombul tarihi karakterler (`drawTarihCharacter`), dönem kostümleri/başlıkları (kavuk, börk, taç, miğfer), 3/4 açılı masalar, konuşma balonları, üstten tarihi harita, 2.5B paralaks kamera | BÜYÜK HARF beyaz `#FFFFFF` (vurgularda kırmızı `#EE2D24`), `54px`, `Y=%68.5`, kademeli kelime-kelime açılan 2–4 kelimelik satırlar (`progressive: true`) | `tarih.js`, `tarih-props.js` |

> **Kesin Kalite Kuralları (Zorunlu Kapılar):**
> 1. **Video üreten yapay zeka veya ücretli API KULLANMA.** Tüm görseller `engine/` altındaki Three.js 3B motorlarıyla kodlanır.
> 2. **Boş Kutu Oda ve Uzay Boşluğu YASAK!** `cop-adam` tarzında kirişli/lambalı/eşyalı mekanlar; `roblox` tarzında taş döşeme meydanlar, çizgili tenteli pastel binalar, flamalar, ağaçlar, kalabalık veya parkeli/pencereli parlak iç mekânlar kur.
> 3. **Tarz Tutarlılığı:** `cop-adam` tarzında saf beyaz kafa + siyah mürekkep konturu + beyaz altyazı; `roblox` tarzında **sıfır siyah kontur**, sıcak ten renkli yuvarlatılmış blok karakter + 3B saç + kafa üstü 3B rozet/sayaç + sarı pop-in tek kelimelik altyazı!
> 4. **Hızlı Kurgu & Speed-Ramp Kamera (50+ Görsel Beat/dk, Medyan Hız >= 6 %/sn):** Ortalama görsel beat aralığı **~0.95–1.25 sn**, `Kamera Medyan Hız ~6–9 %/sn`, `Kamera P95 Tepe Hız ~18–24 %/sn`, `Ölü/Statik Kare <= %3` olmalı. **Uzun `outCubic` bekleme kuyruğu YASAK:** 1.5 saniyeden uzun her keyframe aralığında kamera en az `0.7–1.4m` yer değiştirmeli. Aynı sahne içinde yavaş `dissolve` yapma (hayalet çift görüntü YASAK).
> 5. **Sıfır Tıkanma, Sıfır Kafa Çakışması & Güvenli Kadraj (Zorunlu Fiziksel Ölçüler):**
>    - **Sırttan Kafa & Aşırı Yakın Çekim YASAK:** Tüm karakterler yerel `+Z` yönüne bakar (`rotation.y = 0`). İç mekânlarda (`backWall` `-Z`’de, kamera `+Z` tarafında) karakteri **daima masanın arkasına** (`z = desk.z - 0.55`, `rotation.y = -0.35..+0.35` kameraya dönük) yerleştir; kamerayla masa arasına sırtı dönük (`rotation.y = Math.PI`) karakter KOYMA! Kamera özneye asla `2.1m`’den fazla yaklaşmasın (`||cam.pos - look|| >= 2.1m`).
>    - **İki Kafa İç İçe Geçmesi YASAK:** `StickmanRig` kafa çapı `1.00m`’dir (`RobloxRig` rozetle `1.30m`). Yan yana duran veya kapıda sıkışan iki karakterin merkezleri arasında **en az `1.08m` yatay mesafe** (`x = -0.54` ve `x = +0.54`, kapı kirişinin `0.25m` kamera önünde) bırak!
>    - **Belge & 2B Sahne Girişi:** `createDocumentProp` yatay XZ düzlemindedir (`+Y` üst yüz); `+Z` kamerasına doğru **pozitif** `rotation.x = +0.45..+0.58` ile eğ (`-1.15` gibi negatif açı arka yüzü çevirir, YASAK!). `tarih` tarzında alttan sahneye girecek karakteri `y >= 2160`’dan başlat (`y = 1880` yarım kafa bırakır!).
>    - Gömülü `NotoSans-Black.ttf` (`RCBlack` 900) zorunludur. `ShortDirector` çalışma zamanında 4-katmanlı öz-iyileştirici çalıştırır ama sahne kodunu baştan bu ölçülerle yaz!
> 6. **Stereo Foley + Ortam Yatağı + Sidechain BGM (Whoosh Spami YASAK!):** Dissolve geçişlerinin üstüne tekrarlayan kuru `whoosh` koyma! Her mekanın altına kısık stereo ortam yatağı (`amb_hangar`, `amb_storm`, `amb_warroom`) ser, her fiziksel harekete diegetic foley (`ratchet`, `pin_pop`, `desk_slam`, `glasses_tap`, `footsteps`, `chalk_write`, `plane_pass`, `armor_lock`) bağla ve BGM'i `voice.mp3` sonrasında sentezle ki otomatik spektral sidechain oyma + nefes yükselmesi + tarza özel 8.5–16kHz air shaker parlaklığı devreye girsin.

## Referanslar (İhtiyaç Anında Oku)

| Dosya | Ne Zaman Oku |
| :--- | :--- |
| [references/senaryo-formulu.md](./references/senaryo-formulu.md) | 5 perdeli 45–65 sn hikâye senaryosu, kanca, dönüş ve görsel espri planı yazarken |
| [references/motor-api.md](./references/motor-api.md) | `cop-adam` tarzında `StickmanRig`, toon ışıklar ve 3B set kodlarken |
| [references/roblox-motor-api.md](./references/roblox-motor-api.md) | `roblox` tarzında `RobloxRig`, kafa üstü sayaç/rozet, Roblox kasabası ve prop kodlarken |
| [references/minecraft-motor-api.md](./references/minecraft-motor-api.md) | `minecraft` tarzında `MinecraftRig`, `VillagerRig`, `IronGolemRig`, 16×16 `VoxelWorld` ve 3B piksel eşya kodlarken |
| [references/tarih-motor-api.md](./references/tarih-motor-api.md) | `tarih` tarzında el çizimi 2.5B cel-shaded karakterler, dönem mekânları, konuşma balonları ve üstten tarihi harita kodlarken |
| [references/ses-ve-mikser.md](./references/ses-ve-mikser.md) | Ücretsiz TTS ses seçimi, kullanıcının kendi sesini bağlama, SFX/BGM sentezleme ve -14 LUFS mastering için |

---

## Uçtan Uca Üretim Akışı (6 Adım)

### 1. Senaryo, Görsel Espri ve 14–20 Planlık Storyboard
1. Konuyu [references/senaryo-formulu.md](./references/senaryo-formulu.md) kurallarına göre **5 perdeli** akışa çevir (45–60 sn için ~125–175 Türkçe kelime).
2. Anlatıcının söylemediği ama izleyicinin yakalayacağı **en az 4–5 görsel espri** tasarla (`cop-adam` için bantlı poster/kupa/buhar; `roblox` için kafa üstü sayaç/rozet değişimleri, POV belge detayları, arka plandaki kalabalık tepkileri).
3. Yeni proje klasörünü istediğin tarzla aç:
   ```bash
   # Çöp Adam (Rick's Clips — varsayılan):
   node .agents/skills/cop-adam-short/scripts/new-short.mjs <proje-slug> 60 --style cop-adam

   # Roblox Hikâye Short:
   node .agents/skills/cop-adam-short/scripts/new-short.mjs <proje-slug> 55 --style roblox
   ```
4. Metni `projects/<proje-slug>/script.txt` dosyasına kaydet.

### 2. Seslendirme ve Tarza Uygun Altyazı
* **Otomatik ücretsiz Türkçe seslendirme (`edge-tts`):** (`style.json` otomatik algılanır; `roblox` tek kelimelik, `cop-adam` 1–2 kelimelik böler!)
  ```bash
  node .agents/skills/cop-adam-short/scripts/tts.mjs \
    --project projects/<proje-slug> \
    --voice tr-TR-AhmetNeural
  ```
* **Mevcut ses kaydını bozmadan altyazıyı 1–2 kelimelik v2 standardına bölmek için:**
  ```bash
  node .agents/skills/cop-adam-short/scripts/tts.mjs --project projects/<proje-slug> --rechunk-only
  ```
* `projects/<proje-slug>/index.html` içindeki `data-duration` ve inline `_d` değerlerini `VOICE_DURATION` (+0.2 sn nefes payı) ile birebir eşitle.

### 3. Prosedürel SFX ve Çok-Ruh-Halli BGM Üretimi
```bash
node .agents/skills/cop-adam-short/scripts/audio-synth.mjs \
  --project projects/<proje-slug> \
  --sfx all \
  --bgm-duration <sure> \
  --moods "0-20:curious,20-37:action,37-53:noir,53-60:happy"
```

### 4. Zengin 3B Set, Karakter Oyunculuğu, Kamera ve Ses Katmanlarını Kodla
[references/motor-api.md](./references/motor-api.md) kılavuzuna göre:
1. `projects/<proje-slug>/scene.js` içinde `ShortDirector` başlat, 14–18 dinamik shot ekle.
2. Her iç mekana görünür lamba (`createPendantLamp`) veya pencere/ışık huzmesi (`createWindow` / `createSunbeam`), mobilya (`createFilingCabinet`, `createBookshelf`, `createMug`) ve duvar detayı yerleştir. Dış mekanlarda 3B dalgalı okyanus, yağmur/bulut katmanları ve `createSkyDome` kullan.
3. Yakın çekim ve ön plan çerçeveli planlarda `dof: 0.35..0.55` ve `focusY` kullanarak optik alan derinliği ver.
4. `index.html` içine `voice.mp3`, `bgm.wav` ve her fiziksel harekete/geçişe senkron `<audio id="sfx-..." class="clip">` etiketlerini yerleştir (`crossorigin` koyma, her etikete benzersiz `id` ver).

### 5. Doğrulama ve Kare Kare Görsel Kalite Denetimi (Zorunlu)
```bash
cd projects/<proje-slug>
npx hyperframes check --json
npx hyperframes snapshot --at 0.8,5.5,12.0,22.0,31.0,40.0,51.0,55.0 --output /tmp/snap-check
```
* `check --json` çıktısında **0 hata** olmalı.
* Çekilen PNG karelerini ve render edilen `.mp4` videosunu `read_file` ile gözle ve kulakla denetle:
  - Hiçbir karakterin kafası veya 3B rozeti kadrajın kenarlarında kesilmiyor ve üst HUD ile çakışmıyor mu?
  - Kafalar saf beyaz ve temiz gölgeli mi?
  - Altyazı kalın 900-Black, tok boyutlu ve 1–2 kelime mi?
  - Arka planda boş duvar veya uzay boşluğu kaldı mı?
  - Ön/arka plan derinliği ve ışık atmosferi referans kalitesinde mi?

### 6. Render, -14.0 LUFS Mastering ve Nicel Teşhis (`diagnose.py`)
```bash
cd projects/<proje-slug>
npx hyperframes render --quality looks -o out-raw.mp4
cd ../..
node .agents/skills/cop-adam-short/scripts/master.mjs \
  projects/<proje-slug>/out-raw.mp4 \
  projects/<proje-slug>/final.mp4

# Referans videolarla kamera hizi, beat temposu, stereo genislik VE gorsel kusur oranlarini (%0 olmali!) karsilastir:
python3 .agents/skills/cop-adam-short/scripts/diagnose.py \
  referans/<referans-video>.mp4 \
  projects/<proje-slug>/final.mp4
```
* `diagnose.py` çıktısında **`Tıkanma / Blob / Sırt (%) = 0.0`**, **`Kenar Kafa Kesilmesi (%) = 0.0`**, **`İç İçe Geçen Kafa (%) = 0.0`**, **`Kamera Medyan Hız >= 5.5 %/sn`** ve **`Ölü/Statik Kare <= %3.0`** olduğunu doğrula! Kusur tespit edilen saniye aralığı varsa düzeltip `final-v2.mp4` olarak yeniden render et.

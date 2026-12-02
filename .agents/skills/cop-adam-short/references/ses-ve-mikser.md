# Ücretsiz Seslendirme, Özel Ses, SFX/BGM ve -14 LUFS Mastering

## 1. Ücretsiz Seslendirme (`scripts/tts.mjs`)
Resmi ücretsiz `edge-tts` (`uvx` üzerinden otomatik veya `pip install edge-tts`; API anahtarsız, Win/Mac/Linux uyumlu) hem `assets/voice.mp3` hem de milisaniye hassasiyetinde kelime-zaman damgalı (`WordBoundary`) Rick's Clips altyazılarını (`captions.json` + `captions.js`) otomatik üretir.

Önerilen sesler:
* **Türkçe Erkek (hikâye anlatıcısı — varsayılan):** `tr-TR-AhmetNeural` (`--rate +6%`)
* **Türkçe Kadın:** `tr-TR-EmelNeural` (`--rate +5%`)
* **İngilizce Erkek:** `en-US-AndrewNeural` veya `en-US-BrianNeural` (`--rate +6%`)

```bash
node .agents/skills/cop-adam-short/scripts/tts.mjs \
  --project projects/<slug> \
  --voice tr-TR-AhmetNeural \
  --rate +6%
```

## 2. Kendi Sesini Kullanma (`--custom-audio`)
Kendi mikrofonunla kaydettiğin `.wav` / `.mp3` / `.m4a` dosyasını bağlamak için:
```bash
node .agents/skills/cop-adam-short/scripts/tts.mjs \
  --project projects/<slug> \
  --custom-audio /yol/kendi-sesim.wav \
  --script projects/<slug>/script.txt
```
* Ses dosyasına otomatik `80 Hz highpass + hafif kompresör + -1.5 dB limiter` uygulanıp `assets/voice.mp3` olarak kaydedilir.
* Eğer daha hassas kelime zamanlaması istersen `captions.js` içindeki `{ start, end, text }` zamanlarını elle veya `npx hyperframes transcribe` ile ince ayarlayabilirsin.

## 3. Prosedürel SFX ve BGM (`scripts/audio-synth.mjs`)
İnternet veya telifli dosya gerektirmeden 48 kHz Stereo WAV ses efektleri ve sahne ruh haline göre değişen arka plan müziği üretir:

* **Hazır Stereo Foley, Ortam Yatağı & SFX isimleri (`--sfx all` veya virgülle):**
  * **Genel & Karikatür:** `pop`, `pin_pop`, `pin_pop_hi`, `button`, `switch`, `cha_ching`, `ding`, `clock_tick`, `steam`, `boom`, `clang`, `splash`, `door`
  * **Kamera & Fiziksel Foley (`cop-adam`):** `whip_pan`, `swish_short`, `ratchet`, `armor_lock`, `desk_slam`, `glasses_tap`, `footsteps`, `chalk_write`, `flak_burst`, `plane_pass`, `plane_dive`, `whoosh`
  * **Ortam Yatakları (Ambience Beds):** `amb_hangar`, `amb_storm`, `amb_warroom`
  * **Diğer Tarzlar:** `coin`, `level_up`, `error_buzz`, `gavel` (`roblox`); `block_place`, `block_break`, `pick_hit`, `xp_orb` (`minecraft`); `scroll_unroll`, `fuse_burn`, `cannon_boom`, `stone_crumble`, `hammer_anvil` (`tarih`)
* **Hazır BGM ruh halleri (`--moods`):**
  `curious` (meraklı hikâye), `happy` (rahat/zafer), `noir` (gerilim/karanlık), `action` (tempolu çatışma), `ottoman` / `epic` (`tarih`)
* **Otomatik Voiceover Sidechain & Spektral Oyma:** `assets/voice.mp3` üretildikten sonra `--bgm-duration` çalıştırıldığında BGM konuşma sırasında `750–3000 Hz` bandını otomatik oyar ve cümle aralarındaki nefeslerde müziği doğalca yukarı kaldırır.

```bash
node .agents/skills/cop-adam-short/scripts/audio-synth.mjs \
  --project projects/<slug> \
  --sfx pop,button,whoosh,steam,switch \
  --bgm-duration 12 \
  --moods "0-4:curious,4-8:happy,8-12:noir"
```

## 4. `index.html` İçinde Ses Yerleşimi (HyperFrames Kontratı)
```html
<audio id="voiceover" class="clip" src="assets/voice.mp3" data-start="0" data-volume="1.0" data-track-index="1"></audio>
<audio id="bgm" class="clip" src="assets/bgm.wav" data-start="0" data-duration="12" data-volume="0.22" data-fade-out="0.4" data-track-index="2"></audio>
<audio id="sfx-btn" class="clip" src="assets/sfx-button.wav" data-start="1.2" data-volume="0.6" data-track-index="3"></audio>
```
* Her `<audio>` etiketinin benzersiz bir `id`'si olmak zorunda (`id` yoksa HyperFrames mikser sesi dahil etmez!).
* `crossorigin` özelliği kesinlikle eklenmez.

## 5. -14.0 LUFS Broadcast Mastering (`scripts/master.mjs`)
HyperFrames render bittikten sonra videoya dokunmadan (kayıpsız `-c:v copy`) sesleri tam Rick's Clips standardına (`-14.0 LUFS`, `-1.8 dBFS` True Peak, sıkı LRA) getirir:
```bash
node .agents/skills/cop-adam-short/scripts/master.mjs \
  projects/<slug>/out-raw.mp4 \
  projects/<slug>/final.mp4
```

// engine/styles.js — Secilebilir Video Tarzi Kayit Defteri (cop-adam | roblox | minecraft)
// Mevcut cop-adam (Rick's Clips) ve roblox varsayilanlari %100 korunur; yeni tarzlar buradan secilir.

export const DEFAULT_STYLE = 'cop-adam';

export const STYLE_PRESETS = {
  'cop-adam': {
    id: 'cop-adam',
    label: "Çöp Adam (Rick's Clips)",
    description: '2B/3B cel-shaded, siyah mürekkep konturlu çöp adam, sinematik derinlik ve beyaz 1–2 kelimelik altyazı.',
    director: {
      bloomStrength: 0.24,
      vignetteStrength: 0.16,
      saturation: 1.1,
      exposure: 1.03,
      defaultFadeIn: 0.36,
      defaultFadeMode: 'dissolve',
      defaultCutPunch: 0.032,
      enableVelBlur: true,
      velBlurScale: 1.0,
      backgroundColor: '#11131a',
    },
    captions: {
      topPercent: 70.55,
      fontSizePx: 76,
      strokePx: 17,
      color: '#FFFFFF',
      popIn: false,
      popDuration: 0,
      popOvershoot: 1.0,
      shadow: '0 5px 0 #000000, 0 8px 14px rgba(0, 0, 0, 0.62)',
      chunkMode: 'short-phrase', // 1-2 kelime, maks 12 karakter
    },
  },

  roblox: {
    id: 'roblox',
    label: 'Roblox Hikâye Short',
    description:
      'Kontursuz parlak plastik blok karakterler (R6/R15), canlı güneşli Roblox kasabası, kafa üstü 3B sayaç/rozetler ve zıplayan sarı tek kelimelik altyazı.',
    director: {
      bloomStrength: 0.30,
      vignetteStrength: 0.045,
      saturation: 1.17,
      exposure: 1.06,
      defaultFadeIn: 0, // Roblox Shorts hizli sert kesme kullanir
      defaultFadeMode: 'dissolve',
      defaultCutPunch: 0.052, // Her sert kesmede otomatik 5-kare enerjik snap-zoom yerlesmesi!
      enableVelBlur: true,
      velBlurScale: 0.85,
      backgroundColor: '#2a8fff',
    },
    captions: {
      topPercent: 67.2,
      fontSizePx: 84,
      strokePx: 18,
      color: '#FFE81A', // Referanslardaki ikonik Roblox altin-sarisi
      popIn: true,      // Deterministik 0.09 sn yayli pop-in animasyonu
      popDuration: 0.095,
      popOvershoot: 1.08,
      shadow: '0 6px 0 #000000, 0 10px 18px rgba(0, 0, 0, 0.55)',
      chunkMode: 'single-word', // Referanslardaki gibi tek kelimelik vurucu tempo
    },
  },

  minecraft: {
    id: 'minecraft',
    label: 'Minecraft Voxel Short',
    description:
      'Keskin 16x16 pikselli NearestFilter blok dunyasi, 3B kabartmali voksel karakterler/esyalar, sicak gunesli shader-mod isigi ve tok beyaz/altin altyazi.',
    director: {
      bloomStrength: 0.22,
      vignetteStrength: 0.055,
      saturation: 1.15,
      exposure: 1.05,
      defaultFadeIn: 0, // Referans Minecraft Shorts sert ve hizli kurgu kullanir
      defaultFadeMode: 'dissolve',
      defaultCutPunch: 0.040,
      enableVelBlur: true,
      velBlurScale: 0.65,
      backgroundColor: '#76b5ff',
    },
    captions: {
      topPercent: 69.0,
      fontSizePx: 80,
      strokePx: 17,
      color: '#FFFFFF',
      popIn: true,
      popDuration: 0.085,
      popOvershoot: 1.06,
      shadow: '0 6px 0 #000000, 0 10px 16px rgba(0, 0, 0, 0.60)',
      chunkMode: 'short-phrase', // 1-2 vurucu kelime, temiz okuma
    },
  },

  tarih: {
    id: 'tarih',
    label: 'Tarihi Hikâye (El Çizimi 2B)',
    renderer: 'canvas2d',
    description:
      'Elle çizilmiş kalın mürekkep konturlu, cel-shaded beyaz yuvarlak kafalı tarihi karakterler, 2.5B paralaks hikâye mekânları, konuşma balonları ve kademeli açılan büyük harfli altyazı.',
    director: {
      bloomStrength: 0.09,
      vignetteStrength: 0.13,
      saturation: 1.04,
      exposure: 1.03,
      defaultFadeIn: 0, // Ayni mekanda hayalet dissolve olmasin; mekan gecislerinde sahne kendi fadeIn degerini verir
      defaultFadeMode: 'dissolve',
      defaultCutPunch: 0.044,
      enableVelBlur: false,
      backgroundColor: '#1b1411',
    },
    captions: {
      topPercent: 68.5,
      fontSizePx: 54,
      strokePx: 14,
      color: '#FFFFFF',
      highlightColor: '#EE2D24',
      popIn: false,
      progressive: true,
      uppercase: true,
      multiLine: true,
      popDuration: 0.075,
      popOvershoot: 1.08,
      shadow: '0 4px 0 #140e0c, 0 7px 14px rgba(0, 0, 0, 0.58)',
      chunkMode: 'tarih-phrase',
    },
  },
};

export function getStylePreset(styleName = DEFAULT_STYLE) {
  const key = String(styleName || DEFAULT_STYLE).toLowerCase().trim();
  return STYLE_PRESETS[key] || STYLE_PRESETS[DEFAULT_STYLE];
}

export function listStyles() {
  return Object.values(STYLE_PRESETS).map(({ id, label, description }) => ({
    id,
    label,
    description,
  }));
}

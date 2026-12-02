# Minecraft Voxel Short 3B Motor API Kılavuzu (`lib/engine/minecraft.js`, `minecraft-textures.js`, `minecraft-props.js`)

`--style minecraft` ile açılan projelerde sıfır bulanıklıklı 16×16 `NearestFilter` piksel blok dünyası, 3B kabartmalı voksel karakterler ve eşyalar, sıcak güneşli shader-mod ışıklandırması ve keskin kurgu kullanılır.

## 1. Yönetmen (`ShortDirector` — `style: 'minecraft'`)
```js
import { ShortDirector } from './lib/engine/director.js';
import { CAPTIONS } from './captions.js';

const director = new ShortDirector({
  style: 'minecraft',
  root: document.getElementById('root'),
  width: 1080,
  height: 1920,
  captions: CAPTIONS,
});
```

## 2. Karakter Kuklaları (`lib/engine/minecraft.js`)
* **`MinecraftRig`** — Klasik 8×8×8 kafa, 8×12×4 gövde, 4×12×4 uzuv oranlı, 3B kabartmalı kaş/saç/şapka/kravat katmanlı, `heart_eyes` ve `gold_eyes` 3B göz destekli insan karakteri:
  - `hairStyle`: `'classic' | 'swept' | 'top_hat' | 'miner_hat' | 'bandana' | 'bald'`
  - `outfit`: `'entrepreneur' | 'miner' | 'merchant' | 'sailor' | 'steve' | 'mayor'`
  - `expression`: `'neutral' | 'happy' | 'smug' | 'shocked' | 'excited' | 'angry' | 'determined' | 'worried' | 'tired' | 'heart_eyes' | 'gold_eyes'`
  - Animasyonlar: `applyIdle`, `applyWalk`, `applyMineSwing`, `applyCelebrate`, `applyPanic`, `applyTalking`, `poseArm`, `poseLeg`, `setFace`
* **`VillagerRig`** — 3B çıkıntılı blok burunlu, 3B tek kaşlı, çiftçi şapkalı veya cübbeli Minecraft köylüsü (`applyIdle`, `applyWalk`, `applyExcitedHop`, `setExpression`)
* **`IronGolemRig`** — Referans Minecraft stiliyle birebir 3B kabartmalı yeşil sarmaşıklı, sarı tomurcuklu, koyu kaşlı ve kırmızı/kalp gözlü Demir Golem!

## 3. Işık & Bloklu Gökyüzü (`applyMinecraftLighting`)
* Presetler: `'sunny_village'`, `'golden_hour'`, `'cave_torch'`, `'interior_warm'`, `'night_moon'`
* Kare Güneş/Ay + düz 3B blok beyaz bulutlar + sıcak yönlü güneş ışığı (2048px keskin gölge) + serin gökyüzü dolgu ışığı.

## 4. Voxel Dünya & 3B Piksel Eşyalar (`lib/engine/minecraft-props.js`)
* **`VoxelWorld`** — `set(x, y, z, blockType)` ve `fill(...)` ile yüzlerce bloğu tek `InstancedMesh` çağrısıyla çizer.
* **Blok Tipleri (`minecraft-textures.js`):** `grass_block`, `dirt`, `grass_path`, `cobblestone`, `mossy_cobblestone`, `stone`, `stone_bricks`, `oak_planks`, `spruce_planks`, `oak_log`, `oak_leaves`, `spruce_leaves`, `terracotta_peach`, `terracotta_cream`, `white_wool`, `red_wool`, `blue_wool`, `yellow_wool`, `gold_ore`, `gold_block`, `emerald_block`, `iron_block`, `bedrock`, `sand`, `gravel`, `water`, `bookshelf`, `crafting_table`, `furnace`, `chest`, `window_frame`, `tnt`, `barrel`, `redstone_lamp`.
* **Yapı & Prop Fabrikaları:** `createMinecraftGround`, `createVoxelBlock`, `createOakTree`, `createOakFence`, `createVillageHouse`, `createShopStall`, `createTorch`, `createChest`, `createMineCart`, `createWallSign`, `createSignPost`, `createPoppyFlower`, `createDandelionFlower`, `createMinecraftShip`, `createMinecraftCrowd`.
* **3B Kabartmalı Piksel Eşyalar (`createPixelItem`):** `'pickaxe_iron'`, `'pickaxe_gold'`, `'shovel_iron'`, `'gold_pan'`, `'gold_bottle'`, `'gold_ingot'`, `'emerald'`, `'coin'`, `'poppy'`, `'dandelion'`, `'crown'`, `'exclamation'`.

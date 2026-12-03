import { CookingRecipe, ItemDef, ItemId, NpcRole, ShopOffer, ToolType, ToolUpgrades } from './types';

// Exact 4 Permanent Tools for Every Player
export const TOOL_LIST: { id: ToolType; label: string; short: string; hint: string }[] = [
  { id: 'hoe', label: 'Cangkul', short: 'Cangkul', hint: 'Bajak, tanam, siram & panen' },
  { id: 'hammer', label: 'Palu', short: 'Palu', hint: 'Perbaiki, bangun & tebang/tambang' },
  { id: 'rod', label: 'Alat Pancing', short: 'Pancing', hint: 'Pancing ikan di sungai & danau' },
  { id: 'spear', label: 'Tombak', short: 'Tombak', hint: 'Berburu hewan liar di hutan' },
];

export const HOUSE_STAGE_REQUIREMENTS: Array<{
  stage: number;
  title: string;
  description: string;
  wood: number;
  stone: number;
  iron: number;
  coins: number;
}> = [
  {
    stage: 2,
    title: 'Tahap 2: Renovasi Dinding & Dapur',
    description: 'Memperkokoh rumah awal agar lebih hangat dan nyaman.',
    wood: 8,
    stone: 5,
    iron: 2,
    coins: 120,
  },
  {
    stage: 3,
    title: 'Tahap 3: Atap Baru & Teras Luas',
    description: 'Melindungi rumah dari hujan deras dengan teras bunga.',
    wood: 10,
    stone: 6,
    iron: 4,
    coins: 200,
  },
  {
    stage: 4,
    title: 'Tahap 4: Rumah Impian Desa',
    description: 'Rumah megah dengan cerobong asap, lampu hangat, dan taman penuh!',
    wood: 12,
    stone: 8,
    iron: 6,
    coins: 320,
  },
];

export const COOKING_RECIPES: CookingRecipe[] = [
  {
    id: 'cook_bread',
    outputId: 'food_bread',
    name: 'Roti Padi Hangat',
    description: '1 Padi Emas -> +35 Lapar, +25 Energi (Jual 24 K)',
    ingredients: { crop_wheat: 1 },
    requiresKitchen: false,
  },
  {
    id: 'cook_omelet',
    outputId: 'food_omelet',
    name: 'Telur Dadar Kebun',
    description: '1 Telur Segar + 1 Wortel -> +48 Lapar, +40 Energi (Jual 55 K)',
    ingredients: { egg: 1, crop_carrot: 1 },
    requiresKitchen: false,
  },
  {
    id: 'cook_grilled_fish',
    outputId: 'food_grilled_fish',
    name: 'Ikan Bakar Gurih',
    description: '1 Ikan Lele/Mas + 1 Kayu -> +75 Lapar, +70 Energi (Jual 85 K)',
    ingredients: { fish_catfish: 1, wood: 1 },
    requiresKitchen: false,
  },
  {
    id: 'cook_soup',
    outputId: 'food_soup',
    name: 'Sup Krim Susu & Daging',
    description: '1 Daging Kelinci + 1 Susu + 1 Wortel -> +65 Lapar, +55 Energi (Jual 115 K)',
    ingredients: { meat_rabbit: 1, milk: 1, crop_carrot: 1 },
    requiresKitchen: true,
  },
  {
    id: 'cook_steak',
    outputId: 'food_steak',
    name: 'Steak Babi Hutan Spesial',
    description: '1 Daging Babi + 1 Stroberi -> +95 Lapar, +90 Energi (Jual 175 K)',
    ingredients: { meat_boar: 1, crop_strawberry: 1 },
    requiresKitchen: true,
  },
];

export const ITEMS: Record<ItemId, ItemDef> = {
  seed_carrot: {
    id: 'seed_carrot',
    name: 'Bibit Wortel',
    category: 'seed',
    buyPrice: 12,
    sellPrice: 6,
    color: '#fb923c',
    description: 'Tumbuh cepat dalam 14 detik. Bisa juga untuk menjinakkan kelinci!',
    seedCropId: 'crop_carrot',
    growSeconds: 14,
  },
  seed_wheat: {
    id: 'seed_wheat',
    name: 'Bibit Padi Emas',
    category: 'seed',
    buyPrice: 18,
    sellPrice: 9,
    color: '#facc15',
    description: 'Padi unggulan desa untuk dimasak jadi roti.',
    seedCropId: 'crop_wheat',
    growSeconds: 18,
  },
  seed_strawberry: {
    id: 'seed_strawberry',
    name: 'Bibit Stroberi',
    category: 'seed',
    buyPrice: 32,
    sellPrice: 15,
    color: '#f43f5e',
    description: 'Buah manis kesukaan warga desa.',
    seedCropId: 'crop_strawberry',
    growSeconds: 22,
  },
  seed_pumpkin: {
    id: 'seed_pumpkin',
    name: 'Bibit Labu Raja',
    category: 'seed',
    buyPrice: 55,
    sellPrice: 25,
    color: '#ea580c',
    description: 'Tanaman langka dengan harga jual tertinggi.',
    seedCropId: 'crop_pumpkin',
    growSeconds: 28,
  },
  crop_carrot: {
    id: 'crop_carrot',
    name: 'Wortel Segar',
    category: 'crop',
    sellPrice: 28,
    color: '#f97316',
    description: 'Renyah dimakan atau untuk menjinakkan hewan.',
    restoreHunger: 16,
    restoreEnergy: 10,
  },
  crop_wheat: {
    id: 'crop_wheat',
    name: 'Padi Emas',
    category: 'crop',
    sellPrice: 42,
    color: '#eab308',
    description: 'Bahan utama membuat roti atau pakan ternak.',
  },
  crop_strawberry: {
    id: 'crop_strawberry',
    name: 'Stroberi Merah',
    category: 'crop',
    sellPrice: 75,
    color: '#e11d48',
    description: 'Manis segar, memulihkan energi.',
    restoreHunger: 22,
    restoreEnergy: 20,
  },
  crop_pumpkin: {
    id: 'crop_pumpkin',
    name: 'Labu Raja',
    category: 'crop',
    sellPrice: 135,
    color: '#c2410c',
    description: 'Labu raksasa bernilai tinggi.',
  },
  fish_catfish: {
    id: 'fish_catfish',
    name: 'Ikan Lele',
    category: 'fish',
    sellPrice: 35,
    color: '#64748b',
    description: 'Ikan sungai untuk dijual atau dibakar.',
  },
  fish_goldfish: {
    id: 'fish_goldfish',
    name: 'Ikan Mas',
    category: 'fish',
    sellPrice: 65,
    color: '#f59e0b',
    description: 'Ikan keemasan favorit Pak Tarno.',
  },
  fish_snapper: {
    id: 'fish_snapper',
    name: 'Ikan Kakap Sungai',
    category: 'fish',
    sellPrice: 95,
    color: '#ef4444',
    description: 'Ikan besar berdaging tebal.',
  },
  fish_shrimp: {
    id: 'fish_shrimp',
    name: 'Udang Kristal',
    category: 'fish',
    sellPrice: 120,
    color: '#38bdf8',
    description: 'Udang langka dari perairan jernih.',
  },
  meat_rabbit: {
    id: 'meat_rabbit',
    name: 'Daging Kelinci',
    category: 'hunt',
    sellPrice: 45,
    color: '#fca5a5',
    description: 'Hasil buruan hutan untuk dimasak atau dijual.',
  },
  meat_boar: {
    id: 'meat_boar',
    name: 'Daging Babi Hutan',
    category: 'hunt',
    sellPrice: 85,
    color: '#dc2626',
    description: 'Daging buruan premium.',
  },
  pelt_leather: {
    id: 'pelt_leather',
    name: 'Kulit Penyamak',
    category: 'hunt',
    sellPrice: 50,
    color: '#a16207',
    description: 'Dibeli mahal oleh Mas Dani si Pemburu.',
  },
  feather: {
    id: 'feather',
    name: 'Bulu Unggas',
    category: 'hunt',
    sellPrice: 25,
    color: '#e2e8f0',
    description: 'Bulu halus dari ayam hutan.',
  },
  egg: {
    id: 'egg',
    name: 'Telur Segar',
    category: 'animal_product',
    sellPrice: 40,
    color: '#fef08a',
    description: 'Dihasilkan ayam/kelinci peliharaan di kandang.',
  },
  milk: {
    id: 'milk',
    name: 'Susu Murni',
    category: 'animal_product',
    sellPrice: 68,
    color: '#f8fafc',
    description: 'Dihasilkan sapi/rusa peliharaan di kandang besar.',
  },
  wool: {
    id: 'wool',
    name: 'Wol Lembut',
    category: 'animal_product',
    sellPrice: 72,
    color: '#e2e8f0',
    description: 'Dihasilkan domba peliharaan.',
  },
  wood: {
    id: 'wood',
    name: 'Kayu Gelondong',
    category: 'material',
    buyPrice: 22,
    sellPrice: 12,
    color: '#92400e',
    description: 'Hasil tebang pohon untuk membangun kandang & rumah.',
  },
  stone: {
    id: 'stone',
    name: 'Batu Granit',
    category: 'material',
    buyPrice: 26,
    sellPrice: 14,
    color: '#94a3b8',
    description: 'Batu kokoh untuk tungku, sumur, dan bangunan.',
  },
  iron: {
    id: 'iron',
    name: 'Bijih Besi',
    category: 'material',
    buyPrice: 45,
    sellPrice: 28,
    color: '#cbd5e1',
    description: 'Logam kuat untuk atap rumah & alat.',
  },
  treasure_pearl: {
    id: 'treasure_pearl',
    name: 'Mutiara Danau',
    category: 'special',
    sellPrice: 220,
    color: '#e879f9',
    description: 'Harta langka dari dasar danau.',
  },
  food_bread: {
    id: 'food_bread',
    name: 'Roti Padi Hangat',
    category: 'food',
    buyPrice: 20,
    sellPrice: 24,
    color: '#f59e0b',
    description: 'Pulihkan +35 Lapar & +25 Energi.',
    restoreHunger: 35,
    restoreEnergy: 25,
  },
  food_omelet: {
    id: 'food_omelet',
    name: 'Telur Dadar Kebun',
    category: 'food',
    buyPrice: 40,
    sellPrice: 55,
    color: '#fde047',
    description: 'Pulihkan +48 Lapar & +40 Energi.',
    restoreHunger: 48,
    restoreEnergy: 40,
  },
  food_soup: {
    id: 'food_soup',
    name: 'Sup Krim Hangat',
    category: 'food',
    buyPrice: 50,
    sellPrice: 115,
    color: '#fb7185',
    description: 'Pulihkan +65 Lapar & +55 Energi.',
    restoreHunger: 65,
    restoreEnergy: 55,
  },
  food_grilled_fish: {
    id: 'food_grilled_fish',
    name: 'Ikan Bakar Gurih',
    category: 'food',
    buyPrice: 55,
    sellPrice: 85,
    color: '#f97316',
    description: 'Pulihkan +75 Lapar & +70 Energi.',
    restoreHunger: 75,
    restoreEnergy: 70,
  },
  food_steak: {
    id: 'food_steak',
    name: 'Steak Babi Hutan',
    category: 'food',
    buyPrice: 90,
    sellPrice: 175,
    color: '#ef4444',
    description: 'Pulihkan +95 Lapar & +90 Energi.',
    restoreHunger: 95,
    restoreEnergy: 90,
  },
};

export const SEED_ORDER: ItemId[] = [
  'seed_carrot',
  'seed_wheat',
  'seed_strawberry',
  'seed_pumpkin',
];

export const FOOD_ORDER: ItemId[] = [
  'food_bread',
  'food_omelet',
  'food_grilled_fish',
  'food_soup',
  'food_steak',
  'crop_strawberry',
  'crop_carrot',
];

export function getNpcOffers(role: NpcRole, upgrades: ToolUpgrades): ShopOffer[] {
  if (role === 'seller') {
    return [
      {
        id: 'buy_carrot',
        type: 'buy',
        title: 'Bibit Wortel',
        subtitle: 'Panen 14d · Juga untuk jinakkan kelinci',
        itemId: 'seed_carrot',
        qty: 1,
        price: 12,
      },
      {
        id: 'buy_wheat',
        type: 'buy',
        title: 'Bibit Padi Emas',
        subtitle: 'Bahan Roti & Pakan Ternak',
        itemId: 'seed_wheat',
        qty: 1,
        price: 18,
      },
      {
        id: 'buy_strawberry',
        type: 'buy',
        title: 'Bibit Stroberi',
        subtitle: 'Manis · Jual 75 Koin',
        itemId: 'seed_strawberry',
        qty: 1,
        price: 32,
      },
      {
        id: 'buy_pumpkin',
        type: 'buy',
        title: 'Bibit Labu Raja',
        subtitle: 'Premium · Jual 135 Koin',
        itemId: 'seed_pumpkin',
        qty: 1,
        price: 55,
      },
      {
        id: 'buy_bread',
        type: 'buy',
        title: 'Roti Padi Hangat',
        subtitle: 'Bekal +35 Lapar & +25 Energi',
        itemId: 'food_bread',
        qty: 1,
        price: 20,
      },
    ];
  }

  if (role === 'buyer') {
    const sellable: ItemId[] = [
      'crop_carrot',
      'crop_wheat',
      'crop_strawberry',
      'crop_pumpkin',
      'egg',
      'milk',
      'wool',
      'food_bread',
      'food_omelet',
      'food_soup',
    ];
    return sellable.map((itemId) => {
      const def = ITEMS[itemId];
      const bonusPrice = Math.round(def.sellPrice * 1.2);
      return {
        id: `sell_${itemId}`,
        type: 'sell',
        title: `Jual ${def.name}`,
        subtitle: `Harga Pasar +20%`,
        itemId,
        qty: 1,
        price: bonusPrice,
      };
    });
  }

  if (role === 'fisher') {
    const fishIds: ItemId[] = ['fish_catfish', 'fish_goldfish', 'fish_snapper', 'fish_shrimp', 'treasure_pearl'];
    return fishIds.map((itemId) => {
      const def = ITEMS[itemId];
      const bonusPrice = Math.round(def.sellPrice * 1.25);
      return {
        id: `sell_fish_${itemId}`,
        type: 'sell',
        title: `Jual ${def.name}`,
        subtitle: `Nelayan Senior +25%`,
        itemId,
        qty: 1,
        price: bonusPrice,
      };
    });
  }

  if (role === 'hunter') {
    const huntIds: ItemId[] = ['meat_rabbit', 'meat_boar', 'pelt_leather', 'feather'];
    return huntIds.map((itemId) => {
      const def = ITEMS[itemId];
      const bonusPrice = Math.round(def.sellPrice * 1.25);
      return {
        id: `sell_hunt_${itemId}`,
        type: 'sell',
        title: `Jual ${def.name}`,
        subtitle: `Pedagang Hutan +25%`,
        itemId,
        qty: 1,
        price: bonusPrice,
      };
    });
  }

  if (role === 'rancher') {
    const ranchIds: ItemId[] = ['egg', 'milk', 'wool'];
    return [
      {
        id: 'buy_carrot_feed',
        type: 'buy',
        title: 'Beli Wortel (Pakan Jinak)',
        subtitle: 'Untuk menjinakkan hewan liar di alam',
        itemId: 'crop_carrot',
        qty: 1,
        price: 22,
      },
      ...ranchIds.map((itemId) => {
        const def = ITEMS[itemId];
        return {
          id: `sell_ranch_${itemId}`,
          type: 'sell' as const,
          title: `Jual ${def.name}`,
          subtitle: `Koperasi Ternak +25%`,
          itemId,
          qty: 1,
          price: Math.round(def.sellPrice * 1.25),
        };
      }),
    ];
  }

  if (role === 'smith') {
    const offers: ShopOffer[] = [];
    if (upgrades.hoeLevel < 3) {
      offers.push({
        id: 'upg_hoe',
        type: 'upgrade',
        title: `Cangkul Baja Lv.${upgrades.hoeLevel + 1}`,
        subtitle: 'Tanaman tumbuh +25% lebih cepat',
        upgradeKey: 'hoeLevel',
        price: upgrades.hoeLevel === 1 ? 150 : 340,
      });
    }
    if (upgrades.rodLevel < 3) {
      offers.push({
        id: 'upg_rod',
        type: 'upgrade',
        title: `Pancingan Pro Lv.${upgrades.rodLevel + 1}`,
        subtitle: 'Ikan menyambar cepat & peluang langka naik',
        upgradeKey: 'rodLevel',
        price: upgrades.rodLevel === 1 ? 160 : 360,
      });
    }
    if (upgrades.spearLevel < 3) {
      offers.push({
        id: 'upg_spear',
        type: 'upgrade',
        title: `Tombak Baja Lv.${upgrades.spearLevel + 1}`,
        subtitle: 'Serangan tombak lebih kuat & jangkauan luas',
        upgradeKey: 'spearLevel',
        price: upgrades.spearLevel === 1 ? 170 : 380,
      });
    }
    if (upgrades.hammerLevel < 3) {
      offers.push({
        id: 'upg_hammer',
        type: 'upgrade',
        title: `Palu Master Lv.${upgrades.hammerLevel + 1}`,
        subtitle: 'Bangun kandang, perbaikan & tambang 2x lebih cepat',
        upgradeKey: 'hammerLevel',
        price: upgrades.hammerLevel === 1 ? 140 : 320,
      });
    }
    offers.push(
      {
        id: 'buy_wood',
        type: 'buy',
        title: 'Beli Kayu Gelondong',
        subtitle: 'Bahan bangun kandang, dapur & rumah',
        itemId: 'wood',
        qty: 1,
        price: 22,
      },
      {
        id: 'buy_stone',
        type: 'buy',
        title: 'Beli Batu Granit',
        subtitle: 'Bahan fondasi & sumur',
        itemId: 'stone',
        qty: 1,
        price: 26,
      },
      {
        id: 'buy_iron',
        type: 'buy',
        title: 'Beli Bijih Besi',
        subtitle: 'Logam atap rumah & warung',
        itemId: 'iron',
        qty: 1,
        price: 45,
      },
      {
        id: 'sell_iron',
        type: 'sell',
        title: 'Jual Bijih Besi',
        subtitle: 'Penukaran logam bengkel',
        itemId: 'iron',
        qty: 1,
        price: 32,
      }
    );
    return offers;
  }

  if (role === 'chef') {
    return [
      {
        id: 'buy_bread_chef',
        type: 'buy',
        title: 'Beli Roti Padi Hangat',
        subtitle: '+35 Lapar · +25 Energi',
        itemId: 'food_bread',
        qty: 1,
        price: 20,
      },
      {
        id: 'buy_soup_chef',
        type: 'buy',
        title: 'Beli Sup Krim Hangat',
        subtitle: '+65 Lapar · +55 Energi',
        itemId: 'food_soup',
        qty: 1,
        price: 50,
      },
      {
        id: 'buy_fish_chef',
        type: 'buy',
        title: 'Beli Ikan Bakar Gurih',
        subtitle: '+75 Lapar · +70 Energi',
        itemId: 'food_grilled_fish',
        qty: 1,
        price: 55,
      },
      {
        id: 'bundle_sup',
        type: 'bundle',
        title: 'Pesanan Sup Hangat',
        subtitle: 'Setor: 1 Wortel + 1 Daging Kelinci',
        bundleItems: { crop_carrot: 1, meat_rabbit: 1 },
        price: 130,
      },
      {
        id: 'bundle_bakar',
        type: 'bundle',
        title: 'Pesanan Ikan Bakar',
        subtitle: 'Setor: 1 Ikan Mas + 1 Padi Emas',
        bundleItems: { fish_goldfish: 1, crop_wheat: 1 },
        price: 185,
      },
      {
        id: 'bundle_pesta',
        type: 'bundle',
        title: 'Pesanan Jamuan Spesial',
        subtitle: 'Setor: 1 Daging Babi + 1 Kakap + 1 Stroberi',
        bundleItems: { meat_boar: 1, fish_snapper: 1, crop_strawberry: 1 },
        price: 420,
      },
    ];
  }

  return [];
}

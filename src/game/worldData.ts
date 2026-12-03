import {
  Animal,
  BuildPlot,
  CropPlot,
  NPC,
  QuestObjective,
  RepairSite,
  ResourceNode,
  SharedHouse,
  Signpost,
  TileType,
} from './types';

export const MAP_COLS = 112;
export const MAP_ROWS = 84;
export const TILE_SIZE = 32;

export function getZoneName(tx: number, ty: number): string {
  if (ty <= 16) return 'Hutan Pinus Utara';
  if (tx >= 68 && ty <= 38) return 'Sabana & Cagar Alam Timur';
  if (tx >= 70 && ty > 38) return 'Hutan Belantara Tenggara';
  if (tx >= 45 && ty >= 44) return 'Danau Jernih Selatan';
  if (tx <= 27 && ty <= 29) return 'Tambang Bukit Barat';
  if (tx >= 10 && tx <= 30 && ty >= 31 && ty <= 52) return 'Kebun Pertanian Subur';
  if (tx >= 32 && tx <= 50 && ty >= 32 && ty <= 45) return 'Halaman Rumah & Kandang';
  if (tx >= 28 && tx <= 53 && ty >= 17 && ty <= 31) return 'Pasar & Alun-Alun Desa';
  return 'Padang Rumput Desa';
}

export function buildWorldMap(): {
  tiles: TileType[][];
  solidMap: boolean[][];
  cropPlots: CropPlot[];
  resources: ResourceNode[];
  repairSites: RepairSite[];
  buildPlots: BuildPlot[];
  sharedHouse: SharedHouse;
  signposts: Signpost[];
  fences: { tx: number; ty: number }[];
  lamps: { tx: number; ty: number }[];
  npcs: NPC[];
  animals: Animal[];
  quests: QuestObjective[];
  houses: { tx: number; ty: number; w: number; h: number; label: string; roofColor: string }[];
} {
  const tiles: TileType[][] = Array.from({ length: MAP_ROWS }, () =>
    Array.from({ length: MAP_COLS }, () => 'grass' as TileType)
  );
  const solidMap: boolean[][] = Array.from({ length: MAP_ROWS }, () =>
    Array.from({ length: MAP_COLS }, () => false)
  );

  const setTile = (tx: number, ty: number, type: TileType) => {
    if (tx >= 0 && tx < MAP_COLS && ty >= 0 && ty < MAP_ROWS) {
      tiles[ty][tx] = type;
    }
  };

  const fillRect = (x0: number, y0: number, w: number, h: number, type: TileType) => {
    for (let y = y0; y < y0 + h; y++) {
      for (let x = x0; x < x0 + w; x++) {
        setTile(x, y, type);
      }
    }
  };

  // 1. Distinct Biomes across 112x84 map
  fillRect(2, 2, 108, 14, 'forest_grass');       // Hutan Pinus Utara
  fillRect(68, 16, 42, 24, 'savanna_grass');     // Sabana & Cagar Alam Timur Laut
  fillRect(70, 40, 40, 42, 'forest_grass');      // Hutan Belantara Tenggara

  // 2. River & Grand Southern Lake
  for (let y = 0; y < MAP_ROWS; y++) {
    const wave = Math.round(Math.sin(y * 0.18) * 1.5);
    for (let dx = 0; dx < 4; dx++) {
      setTile(59 + wave + dx, y, dx === 1 || dx === 2 ? 'deep_water' : 'water');
    }
  }
  for (let y = 46; y <= 74; y++) {
    for (let x = 44; x <= 74; x++) {
      const cx = 59;
      const cy = 60;
      const dist = Math.hypot((x - cx) / 14.5, (y - cy) / 13.0);
      if (dist < 0.72) setTile(x, y, 'deep_water');
      else if (dist < 0.96) setTile(x, y, 'water');
      else if (dist < 1.13 && tiles[y][x] !== 'deep_water') setTile(x, y, 'sand');
    }
  }

  // Stone ford in north forest (y=12)
  fillRect(57, 12, 7, 2, 'cobble');

  // 3. Central Market & Village Plaza (x=31..51, y=19..30)
  fillRect(31, 19, 21, 12, 'cobble');

  // 4. Homestead Yard right below the plaza! (x=33..48, y=33..44)
  fillRect(33, 33, 16, 12, 'grass');
  fillRect(37, 34, 6, 4, 'cobble'); // Starter house yard cobble

  // 5. Neat Roads connecting every zone clearly
  fillRect(12, 29, 48, 2, 'dirt_path'); // Main West-East Road up to river
  fillRect(63, 29, 36, 2, 'dirt_path'); // East Savanna Road
  fillRect(39, 12, 2, 42, 'dirt_path'); // Central North-South Avenue
  fillRect(39, 52, 8, 2, 'dirt_path');  // Road to Lake Pier
  fillRect(14, 19, 18, 2, 'dirt_path'); // Road to Quarry
  fillRect(26, 34, 13, 2, 'dirt_path'); // Farm to Homestead path
  fillRect(76, 16, 2, 54, 'dirt_path'); // Deep East Trail

  // Broken East Bridge across river (x=58..63, y=29..30)
  fillRect(58, 29, 6, 2, 'bridge_broken');

  // Wooden Lake Fishing Pier (x=45..50, y=52..53)
  fillRect(45, 52, 6, 2, 'wood_floor');

  // 6. Fertile Farm Meadow (x=11..29, y=32..50)
  fillRect(11, 32, 19, 19, 'farm_zone');

  // 7. North-West Stone Quarry (x=8..25, y=16..27)
  fillRect(8, 16, 18, 11, 'stone_floor');

  // Scatter flowers densely on meadow grass
  for (let y = 3; y < MAP_ROWS - 3; y++) {
    for (let x = 3; x < MAP_COLS - 3; x++) {
      if (tiles[y][x] === 'grass' && (x * 29 + y * 13) % 11 === 0) {
        tiles[y][x] = 'grass_flower';
      }
    }
  }

  // World borders & water solidity
  for (let y = 0; y < MAP_ROWS; y++) {
    for (let x = 0; x < MAP_COLS; x++) {
      if (x <= 1 || y <= 1 || x >= MAP_COLS - 2 || y >= MAP_ROWS - 2) {
        solidMap[y][x] = true;
      }
      const t = tiles[y][x];
      if (t === 'water' || t === 'deep_water' || t === 'bridge_broken') {
        solidMap[y][x] = true;
      }
    }
  }

  // 8. Market & Village Shops (dense lively plaza!)
  const houses = [
    { tx: 30, ty: 17, w: 4, h: 3, label: 'Toko Bibit Bu Sari', roofColor: '#dc2626' },
    { tx: 46, ty: 17, w: 4, h: 3, label: 'Pasar Pak Budi', roofColor: '#2563eb' },
    { tx: 25, ty: 22, w: 4, h: 3, label: 'Bengkel Mang Ujang', roofColor: '#b45309' },
    { tx: 49, ty: 24, w: 4, h: 3, label: 'Kedai Mbak Rina', roofColor: '#e11d48' },
    { tx: 33, ty: 49, w: 4, h: 3, label: 'Pos Nelayan Pak Tarno', roofColor: '#0284c7' },
  ];

  houses.forEach((h) => {
    for (let y = h.ty; y < h.ty + h.h; y++) {
      for (let x = h.tx; x < h.tx + h.w; x++) {
        solidMap[y][x] = true;
      }
    }
  });

  // 9. Starter Home (Kondisi rumah apa adanya — Stage 1 dari awal!)
  const sharedHouse: SharedHouse = {
    tx: 38,
    ty: 34,
    widthTiles: 4,
    heightTiles: 3,
    stage: 1, // Starts modest & habitable from day 1!
    contribWood: 0,
    contribStone: 0,
    contribIron: 0,
    contribCoins: 0,
  };
  for (let y = sharedHouse.ty; y < sharedHouse.ty + sharedHouse.heightTiles; y++) {
    for (let x = sharedHouse.tx; x < sharedHouse.tx + sharedHouse.widthTiles; x++) {
      solidMap[y][x] = true;
    }
  }

  // 10. Buildable Plots (Bisa membangun tempat dari hasil tebang kayu!)
  const buildPlots: BuildPlot[] = [
    {
      id: 'build_kitchen',
      kind: 'kitchen',
      name: 'Dapur & Tungku Terbuka',
      description: 'Untuk memasak hidangan spesial seperti Sup Krim & Steak.',
      tx: 43,
      ty: 35,
      widthTiles: 2,
      heightTiles: 2,
      built: false,
      progress: 0,
      cost: { wood: 4, stone: 3 },
      benefit: 'Membuka seluruh resep masakan lezat!',
    },
    {
      id: 'build_coop',
      kind: 'coop',
      name: 'Kandang Ayam & Kelinci',
      description: 'Menampung ayam & kelinci jinak yang menghasilkan Telur Segar.',
      tx: 33,
      ty: 38,
      widthTiles: 4,
      heightTiles: 3,
      built: false,
      progress: 0,
      cost: { wood: 6, stone: 2 },
      benefit: 'Hewan kecil jinak menghasilkan Telur setiap hari!',
    },
    {
      id: 'build_barn',
      kind: 'barn',
      name: 'Kandang Ternak Besar',
      description: 'Menampung sapi, domba & rusa jinak penghasil Susu dan Wol.',
      tx: 44,
      ty: 39,
      widthTiles: 4,
      heightTiles: 3,
      built: false,
      progress: 0,
      cost: { wood: 10, stone: 4 },
      benefit: 'Menghasilkan Susu Murni & Wol bernilai tinggi!',
    },
    {
      id: 'build_stall',
      kind: 'stall',
      name: 'Lapak Jualan Sendiri',
      description: 'Lapak pribadi di pinggir jalan desa untuk penghasilan pasif harian.',
      tx: 35,
      ty: 42,
      widthTiles: 3,
      heightTiles: 2,
      built: false,
      progress: 0,
      cost: { wood: 8, iron: 2 },
      benefit: 'Memberikan penghasilan tambahan tiap pagi!',
    },
    {
      id: 'build_gazebo',
      kind: 'gazebo',
      name: 'Gazebo Tepi Danau',
      description: 'Tempat santai memancing di pinggir danau selatan.',
      tx: 43,
      ty: 54,
      widthTiles: 3,
      heightTiles: 2,
      built: false,
      progress: 0,
      cost: { wood: 7, stone: 2 },
      benefit: 'Memulihkan energi lebih cepat saat memancing!',
    },
  ];

  // 11. Wooden Fences & Village Lamps & Signposts (eliminates map confusion!)
  const fences: { tx: number; ty: number }[] = [];
  for (let x = 11; x <= 29; x++) {
    if (x !== 20 && x !== 21) fences.push({ tx: x, ty: 31 });
    fences.push({ tx: x, ty: 51 });
  }
  for (let y = 32; y <= 50; y++) {
    fences.push({ tx: 10, ty: y });
    if (y !== 34 && y !== 35) fences.push({ tx: 30, ty: y });
  }
  fences.forEach((f) => {
    solidMap[f.ty][f.tx] = true;
  });

  const lamps = [
    { tx: 36, ty: 34 },
    { tx: 42, ty: 34 },
    { tx: 31, ty: 28 },
    { tx: 51, ty: 28 },
    { tx: 38, ty: 24 },
    { tx: 42, ty: 24 },
    { tx: 45, ty: 51 },
  ];

  const signposts: Signpost[] = [
    { tx: 37, ty: 31, label: '↑ Pasar  ← Kebun  ↓ Danau  → Jembatan & Sabana' },
    { tx: 29, ty: 28, label: '← Tambang & Kebun   ↑ Hutan Pinus' },
    { tx: 55, ty: 28, label: '→ Jembatan ke Sabana & Hutan Timur' },
    { tx: 41, ty: 49, label: '→ Dermaga Pancing Danau Selatan' },
  ];

  // 12. 40 Farm Crop Plots
  const cropPlots: CropPlot[] = [];
  let plotIdx = 0;
  for (let py = 34; py <= 48; py += 2) {
    for (let px = 13; px <= 27; px += 2) {
      const isStarter = plotIdx < 4;
      const isRipe = plotIdx === 0 || plotIdx === 1;
      cropPlots.push({
        id: `plot_${px}_${py}`,
        tx: px,
        ty: py,
        tilled: isStarter,
        watered: isStarter && !isRipe,
        seedId: isRipe ? 'seed_carrot' : plotIdx === 2 ? 'seed_wheat' : null,
        progress: isRipe ? 100 : plotIdx === 2 ? 50 : 0,
        stage: isRipe ? 3 : plotIdx === 2 ? 2 : 0,
      });
      plotIdx++;
    }
  }

  // 13. Repairable Village Landmarks
  const repairSites: RepairSite[] = [
    {
      id: 'repair_bridge',
      name: 'Jembatan Sungai Timur',
      description: 'Menghubungkan desa langsung ke Sabana & Hutan Timur.',
      tx: 58,
      ty: 28,
      widthTiles: 6,
      heightTiles: 3,
      repaired: false,
      progress: 0,
      cost: { wood: 5, stone: 2 },
      coinReward: 180,
      bonusEffect: 'Jalan pintas ke Sabana & Hutan Timur terbuka!',
      kind: 'bridge',
    },
    {
      id: 'repair_well',
      name: 'Sumur Tua Kebun',
      description: 'Memudahkan penyiraman lahan pertanian.',
      tx: 31,
      ty: 38,
      widthTiles: 2,
      heightTiles: 2,
      repaired: false,
      progress: 0,
      cost: { stone: 4, wood: 2 },
      coinReward: 140,
      bonusEffect: 'Air melimpah untuk seluruh kebun!',
      kind: 'well',
    },
    {
      id: 'repair_windmill',
      name: 'Kincir Angin Pertanian',
      description: 'Mempercepat pertumbuhan seluruh tanaman kebun.',
      tx: 18,
      ty: 28,
      widthTiles: 3,
      heightTiles: 3,
      repaired: false,
      progress: 0,
      cost: { wood: 6, iron: 3 },
      coinReward: 280,
      bonusEffect: 'Kecepatan tumbuh tanaman naik +35%!',
      kind: 'windmill',
    },
    {
      id: 'repair_pier',
      name: 'Mercusuar Danau',
      description: 'Menarik ikan kakap, udang kristal & mutiara.',
      tx: 49,
      ty: 49,
      widthTiles: 2,
      heightTiles: 2,
      repaired: false,
      progress: 0,
      cost: { wood: 5, iron: 2 },
      coinReward: 240,
      bonusEffect: 'Peluang ikan langka meningkat!',
      kind: 'pier',
    },
    {
      id: 'repair_belltower',
      name: 'Menara Lonceng Pasar',
      description: 'Ikon kemakmuran Alun-Alun Desa.',
      tx: 40,
      ty: 18,
      widthTiles: 2,
      heightTiles: 3,
      repaired: false,
      progress: 0,
      cost: { stone: 6, iron: 4 },
      coinReward: 350,
      bonusEffect: 'Menandai kejayaan Desa Harmoni!',
      kind: 'belltower',
    },
  ];

  repairSites.forEach((site) => {
    if (site.kind !== 'bridge') {
      for (let y = site.ty; y < site.ty + site.heightTiles; y++) {
        for (let x = site.tx; x < site.tx + site.widthTiles; x++) {
          solidMap[y][x] = true;
        }
      }
    }
  });

  // 14. Dense Forests, Bushes, Rocks & Chests
  const resources: ResourceNode[] = [];
  const addRes = (kind: ResourceNode['kind'], tx: number, ty: number, hp: number) => {
    if (tx <= 2 || ty <= 2 || tx >= MAP_COLS - 3 || ty >= MAP_ROWS - 3) return;
    if (solidMap[ty][tx]) return;
    const t = tiles[ty][tx];
    if (kind === 'rock' || kind === 'iron_ore') {
      if (t !== 'stone_floor' && t !== 'forest_grass' && t !== 'savanna_grass') return;
    } else if (kind === 'tree' || kind === 'pine_tree' || kind === 'bush') {
      if (t !== 'grass' && t !== 'forest_grass' && t !== 'savanna_grass') return;
    }
    resources.push({
      id: `res_${kind}_${tx}_${ty}`,
      kind,
      tx,
      ty,
      hp,
      maxHp: hp,
      respawnTimer: 0,
      hitFlash: 0,
    });
    solidMap[ty][tx] = true;
  };

  // Very dense Northern Pine Forest
  for (let y = 3; y <= 14; y += 2) {
    for (let x = 4; x <= 106; x += 3) {
      if (x >= 36 && x <= 44) continue; // North avenue & giraffe view
      if (x >= 55 && x <= 66) continue; // River & stone ford
      if ((x + y) % 5 === 0) {
        addRes('bush', x, y, 2);
      } else {
        addRes(y <= 10 ? 'pine_tree' : 'tree', x + (y % 2), y, 3);
      }
    }
  }

  // Savanna scattered Acacia/Oak trees & shrubs
  for (let y = 18; y <= 37; y += 4) {
    for (let x = 70; x <= 106; x += 5) {
      if (x >= 74 && x <= 79) continue;
      if (y >= 27 && y <= 32) continue;
      addRes((x + y) % 3 === 0 ? 'bush' : 'tree', x, y + (x % 2), 3);
    }
  }

  // Dense South-East Deep Forest
  for (let y = 42; y <= 79; y += 3) {
    for (let x = 74; x <= 107; x += 3) {
      if (x >= 75 && x <= 79 && y <= 70) continue;
      if ((x * y) % 4 === 0) addRes('bush', x, y, 2);
      else addRes('pine_tree', x + (y % 2), y, 3);
    }
  }

  // Lush West & South Meadow groves
  for (let y = 55; y <= 78; y += 4) {
    for (let x = 5; x <= 41; x += 5) {
      addRes((x + y) % 2 === 0 ? 'tree' : 'bush', x + (y % 2), y, 3);
    }
  }

  // Quarry Rocks & Iron Ore
  for (let y = 17; y <= 25; y += 2) {
    for (let x = 9; x <= 23; x += 3) {
      if (y === 19 || y === 20) continue; // Quarry road
      addRes((x + y) % 3 === 0 ? 'iron_ore' : 'rock', x, y, 3);
    }
  }
  // Wild ores in forests
  [
    [72, 6], [85, 9], [97, 5], [92, 46], [100, 62], [82, 72],
  ].forEach(([x, y]) => addRes('iron_ore', x, y, 4));

  // Treasure chests in remote scenic spots
  [
    [6, 76], [104, 6], [104, 77], [48, 5], [89, 22], [10, 6],
  ].forEach(([x, y]) => {
    resources.push({
      id: `res_chest_${x}_${y}`,
      kind: 'coin_chest',
      tx: x,
      ty: y,
      hp: 1,
      maxHp: 1,
      respawnTimer: 0,
      hitFlash: 0,
    });
  });

  // 15. 8 Lively NPCs!
  const npcs: NPC[] = [
    {
      id: 'npc_sari',
      name: 'Bu Sari',
      roleTitle: 'Penjual Bibit & Roti',
      role: 'seller',
      tx: 32,
      ty: 21,
      homeTx: 32,
      homeTy: 21,
      x: 32 * TILE_SIZE,
      y: 21 * TILE_SIZE,
      dir: 'down',
      greeting: 'Butuh bibit wortel, padi, labu, atau roti hangat? Silakan pilih!',
      colorShirt: '#16a34a',
      colorHat: '#facc15',
    },
    {
      id: 'npc_budi',
      name: 'Pak Budi',
      roleTitle: 'Pembeli Hasil Kebun & Ternak (+20%)',
      role: 'buyer',
      tx: 47,
      ty: 21,
      homeTx: 47,
      homeTy: 21,
      x: 47 * TILE_SIZE,
      y: 21 * TILE_SIZE,
      dir: 'down',
      greeting: 'Bawa hasil panen, telur, susu, atau masakan ke sini untuk bayaran tunai!',
      colorShirt: '#2563eb',
      colorHat: '#1e3a8a',
    },
    {
      id: 'npc_ujang',
      name: 'Mang Ujang',
      roleTitle: 'Pandai Besi & Bahan Bangunan',
      role: 'smith',
      tx: 27,
      ty: 26,
      homeTx: 27,
      homeTy: 26,
      x: 27 * TILE_SIZE,
      y: 26 * TILE_SIZE,
      dir: 'down',
      greeting: 'Mau upgrade cangkul, palu, pancing, tombak, atau beli bahan kandang?',
      colorShirt: '#9a3412',
      colorHat: '#7c2d12',
    },
    {
      id: 'npc_pakrt',
      name: 'Pak RT Darma',
      roleTitle: 'Kepala Desa · Misi Sampingan',
      role: 'mayor',
      tx: 39,
      ty: 25,
      homeTx: 39,
      homeTy: 25,
      x: 39 * TILE_SIZE,
      y: 25 * TILE_SIZE,
      dir: 'down',
      greeting: 'Nikmati hidup di desa! Kalau mau tantangan tambahan, lihat papan misi sampingan.',
      colorShirt: '#7c3aed',
      colorHat: '#1e1b4b',
    },
    {
      id: 'npc_rina',
      name: 'Mbak Rina',
      roleTitle: 'Koki Kedai & Pesanan Masakan',
      role: 'chef',
      tx: 50,
      ty: 28,
      homeTx: 50,
      homeTy: 28,
      x: 50 * TILE_SIZE,
      y: 28 * TILE_SIZE,
      dir: 'left',
      greeting: 'Lapar setelah bekerja? Beli makanan hangat atau setor pesanan masakan!',
      colorShirt: '#e11d48',
      colorHat: '#ffffff',
    },
    {
      id: 'npc_tarno',
      name: 'Pak Tarno',
      roleTitle: 'Nelayan Senior · Beli Ikan (+25%)',
      role: 'fisher',
      tx: 38,
      ty: 51,
      homeTx: 38,
      homeTy: 51,
      x: 38 * TILE_SIZE,
      y: 51 * TILE_SIZE,
      dir: 'right',
      greeting: 'Dapat ikan mas, kakap, atau mutiara dari danau? Saya beli paling mahal!',
      colorShirt: '#0284c7',
      colorHat: '#0c4a6e',
    },
    {
      id: 'npc_lilis',
      name: 'Teh Lilis',
      roleTitle: 'Pengurus Ternak · Beli Telur/Susu (+25%)',
      role: 'rancher',
      tx: 34,
      ty: 29,
      homeTx: 34,
      homeTy: 29,
      x: 34 * TILE_SIZE,
      y: 29 * TILE_SIZE,
      dir: 'down',
      greeting: 'Jinakkan kelinci, ayam, domba, atau sapi pakai Wortel dan pelihara di kandang!',
      colorShirt: '#ca8a04',
      colorHat: '#fef08a',
    },
    {
      id: 'npc_dani',
      name: 'Mas Dani',
      roleTitle: 'Pemburu · Beli Daging & Kulit (+25%)',
      role: 'hunter',
      tx: 53,
      ty: 27,
      homeTx: 53,
      homeTy: 27,
      x: 53 * TILE_SIZE,
      y: 27 * TILE_SIZE,
      dir: 'left',
      greeting: 'Hasil buruan dari Hutan Utara & Sabana Timur saya bayar tinggi!',
      colorShirt: '#3f6212',
      colorHat: '#1a2e05',
    },
  ];

  // 16. Habitat-Accurate Wildlife!
  const animals: Animal[] = [
    // MEADOW HABITAT: Rabbits & Wild Chickens around southern & western meadows
    ...[
      [16, 56], [23, 60], [31, 58], [28, 66], [12, 63], [35, 67],
    ].map(([tx, ty], i) => ({
      id: `ani_rabbit_${i}`,
      kind: 'rabbit' as const,
      habitat: 'meadow' as const,
      x: tx * TILE_SIZE,
      y: ty * TILE_SIZE,
      vx: 0,
      vy: 0,
      dir: 'down' as const,
      hp: 2,
      maxHp: 2,
      state: 'idle' as const,
      stateTimer: 1 + (i % 3),
      animFrame: 0,
      hitFlash: 0,
      homeX: tx * TILE_SIZE,
      homeY: ty * TILE_SIZE,
    })),
    ...[
      [20, 54], [32, 48], [15, 69], [29, 72], [41, 61],
    ].map(([tx, ty], i) => ({
      id: `ani_chicken_${i}`,
      kind: 'chicken' as const,
      habitat: 'meadow' as const,
      x: tx * TILE_SIZE,
      y: ty * TILE_SIZE,
      vx: 0,
      vy: 0,
      dir: 'left' as const,
      hp: 2,
      maxHp: 2,
      state: 'idle' as const,
      stateTimer: 1.5,
      animFrame: 0,
      hitFlash: 0,
      homeX: tx * TILE_SIZE,
      homeY: ty * TILE_SIZE,
    })),
    // NORTHERN PINE FOREST HABITAT: Deer & Forest Rabbits
    ...[
      [22, 8], [30, 6], [48, 7], [68, 9], [84, 7], [96, 10],
    ].map(([tx, ty], i) => ({
      id: `ani_deer_${i}`,
      kind: 'deer' as const,
      habitat: 'forest' as const,
      x: tx * TILE_SIZE,
      y: ty * TILE_SIZE,
      vx: 0,
      vy: 0,
      dir: 'right' as const,
      hp: 4,
      maxHp: 4,
      state: 'idle' as const,
      stateTimer: 2,
      animFrame: 0,
      hitFlash: 0,
      homeX: tx * TILE_SIZE,
      homeY: ty * TILE_SIZE,
    })),
    // SAVANNA HABITAT: Sheep, Cows & Friendly Giraffes
    ...[
      [72, 22], [80, 24], [88, 20], [95, 26], [83, 34],
    ].map(([tx, ty], i) => ({
      id: `ani_sheep_${i}`,
      kind: 'sheep' as const,
      habitat: 'savanna' as const,
      x: tx * TILE_SIZE,
      y: ty * TILE_SIZE,
      vx: 0,
      vy: 0,
      dir: 'left' as const,
      hp: 3,
      maxHp: 3,
      state: 'idle' as const,
      stateTimer: 1.8,
      animFrame: 0,
      hitFlash: 0,
      homeX: tx * TILE_SIZE,
      homeY: ty * TILE_SIZE,
    })),
    ...[
      [74, 33], [86, 32], [98, 22], [92, 35],
    ].map(([tx, ty], i) => ({
      id: `ani_cow_${i}`,
      kind: 'cow' as const,
      habitat: 'savanna' as const,
      x: tx * TILE_SIZE,
      y: ty * TILE_SIZE,
      vx: 0,
      vy: 0,
      dir: 'right' as const,
      hp: 5,
      maxHp: 5,
      state: 'idle' as const,
      stateTimer: 2.2,
      animFrame: 0,
      hitFlash: 0,
      homeX: tx * TILE_SIZE,
      homeY: ty * TILE_SIZE,
    })),
    // DEEP SOUTH-EAST FOREST HABITAT: Wild Boars
    ...[
      [81, 46], [90, 52], [97, 60], [84, 67], [95, 73], [73, 74],
    ].map(([tx, ty], i) => ({
      id: `ani_boar_${i}`,
      kind: 'boar' as const,
      habitat: 'deep_forest' as const,
      x: tx * TILE_SIZE,
      y: ty * TILE_SIZE,
      vx: 0,
      vy: 0,
      dir: 'left' as const,
      hp: 5,
      maxHp: 5,
      state: 'idle' as const,
      stateTimer: 1.5,
      animFrame: 0,
      hitFlash: 0,
      homeX: tx * TILE_SIZE,
      homeY: ty * TILE_SIZE,
    })),
    // Friendly Giraffes in Savanna Reserve
    {
      id: 'ani_giraffe_1',
      kind: 'giraffe',
      habitat: 'savanna',
      x: 91 * TILE_SIZE,
      y: 25 * TILE_SIZE,
      vx: 0,
      vy: 0,
      dir: 'down',
      hp: 999,
      maxHp: 999,
      state: 'idle',
      stateTimer: 3,
      animFrame: 0,
      hitFlash: 0,
      homeX: 91 * TILE_SIZE,
      homeY: 25 * TILE_SIZE,
      friendly: true,
    },
    {
      id: 'ani_giraffe_2',
      kind: 'giraffe',
      habitat: 'savanna',
      x: 95 * TILE_SIZE,
      y: 27 * TILE_SIZE,
      vx: 0,
      vy: 0,
      dir: 'left',
      hp: 999,
      maxHp: 999,
      state: 'idle',
      stateTimer: 4,
      animFrame: 0,
      hitFlash: 0,
      homeX: 95 * TILE_SIZE,
      homeY: 27 * TILE_SIZE,
      friendly: true,
    },
  ];

  // 17. Side Quests (Misi Sampingan)
  const quests: QuestObjective[] = [
    {
      id: 'q_farm_1',
      title: 'Panen Kebun Sendiri',
      category: 'bertani',
      description: 'Panen 5 hasil kebun menggunakan Cangkul untuk dijual atau dimasak.',
      target: 5,
      current: 0,
      rewardCoins: 100,
      completed: false,
      claimed: false,
    },
    {
      id: 'q_fish_1',
      title: 'Tangkapan Danau',
      category: 'memancing',
      description: 'Pancing 4 ikan di sungai atau dermaga danau selatan.',
      target: 4,
      current: 0,
      rewardCoins: 120,
      completed: false,
      claimed: false,
    },
    {
      id: 'q_hunt_1',
      title: 'Berburu dengan Tombak',
      category: 'berburu',
      description: 'Berburu 4 hewan liar di habitat Hutan Utara atau Sabana.',
      target: 4,
      current: 0,
      rewardCoins: 140,
      completed: false,
      claimed: false,
    },
    {
      id: 'q_tame_1',
      title: 'Peternak Baru',
      category: 'ternak',
      description: 'Bangun kandang dari kayu dan jinakkan 2 hewan liar dengan Wortel.',
      target: 2,
      current: 0,
      rewardCoins: 180,
      completed: false,
      claimed: false,
    },
    {
      id: 'q_house_1',
      title: 'Renovasi Rumah Nyaman',
      category: 'rumah',
      description: 'Renovasi rumah awal hingga mencapai Tahap 4.',
      target: 4,
      current: 1,
      rewardCoins: 350,
      completed: false,
      claimed: false,
    },
    {
      id: 'q_money_1',
      title: 'Tabungan Harian',
      category: 'uang',
      description: 'Kumpulkan penghasilan gabungan hingga 1.500 Koin.',
      target: 1500,
      current: 300,
      rewardCoins: 300,
      completed: false,
      claimed: false,
    },
  ];

  return {
    tiles,
    solidMap,
    cropPlots,
    resources,
    repairSites,
    buildPlots,
    sharedHouse,
    signposts,
    fences,
    lamps,
    npcs,
    animals,
    quests,
    houses,
  };
}

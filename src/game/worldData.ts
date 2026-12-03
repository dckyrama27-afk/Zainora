import {
  Animal,
  BuildPlot,
  CropPlot,
  NPC,
  RepairSite,
  ResourceNode,
  SharedHouse,
  Signpost,
  TileType,
} from './types';

export const MAP_COLS = 112;
export const MAP_ROWS = 84;
export const CHUNK_SIZE = 16;
export const TILE_SIZE = 32;

export function isInBaseMap(tx: number, ty: number): boolean {
  return tx >= 0 && tx < MAP_COLS && ty >= 0 && ty < MAP_ROWS;
}

function hash2D(x: number, y: number, seed = 1337): number {
  let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = h ^ (h >>> 16);
  return (h >>> 0) / 4294967295;
}

function smoothNoise(x: number, y: number, scale: number, seed = 1337): number {
  const sx = x / scale;
  const sy = y / scale;
  const ix = Math.floor(sx);
  const iy = Math.floor(sy);
  const fx = sx - ix;
  const fy = sy - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);

  const a = hash2D(ix, iy, seed);
  const b = hash2D(ix + 1, iy, seed);
  const c = hash2D(ix, iy + 1, seed);
  const d = hash2D(ix + 1, iy + 1, seed);

  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x: number, y: number, seed = 1337): number {
  return (
    smoothNoise(x, y, 28, seed) * 0.55 +
    smoothNoise(x, y, 12, seed + 71) * 0.3 +
    smoothNoise(x, y, 5, seed + 193) * 0.15
  );
}

export function getProceduralTile(tx: number, ty: number): TileType {
  // Seamless road extensions exiting the base village infinitely
  const northSouthWiggle = Math.round(Math.sin(ty * 0.08) * 3);
  if (
    (tx === 39 + northSouthWiggle || tx === 40 + northSouthWiggle) &&
    (ty < 0 || ty >= MAP_ROWS)
  ) {
    return 'dirt_path';
  }
  const eastWestWiggle = Math.round(Math.sin(tx * 0.07) * 3);
  if (
    (ty === 29 + eastWestWiggle || ty === 30 + eastWestWiggle) &&
    (tx < 0 || tx >= MAP_COLS)
  ) {
    return 'dirt_path';
  }

  // Continuation of main river vertically
  const riverWave = Math.round(Math.sin(ty * 0.14) * 2.5);
  if (tx >= 58 + riverWave && tx <= 62 + riverWave) {
    return tx === 60 + riverWave || tx === 61 + riverWave ? 'deep_water' : 'water';
  }

  // Procedural meandering wilderness rivers & lakes
  const riverRidge = Math.abs(fbm(tx, ty, 4099) - 0.5);
  if (riverRidge < 0.024) return 'deep_water';
  if (riverRidge < 0.048) return 'water';
  if (riverRidge < 0.068) return 'sand';

  const moisture = fbm(tx + 431, ty - 289, 7919);
  const elevation = fbm(tx - 197, ty + 613, 9103);

  // Rocky mineral highlands
  if (elevation > 0.72) return 'stone_floor';

  // Forest & Savanna biomes based on moisture & quadrant bias
  const eastSavannaBias = tx > 60 && ty < 48 ? -0.14 : 0;
  const northForestBias = ty < 12 ? 0.12 : 0;
  const m = moisture + eastSavannaBias + northForestBias;

  if (m > 0.56) return 'forest_grass';
  if (m < 0.39) return 'savanna_grass';

  return hash2D(tx, ty, 515) > 0.88 ? 'grass_flower' : 'grass';
}

export function generateProceduralChunk(
  cx: number,
  cy: number
): {
  tiles: TileType[];
  resources: ResourceNode[];
  animals: Animal[];
} {
  const tiles: TileType[] = new Array(CHUNK_SIZE * CHUNK_SIZE);
  const resources: ResourceNode[] = [];
  const animals: Animal[] = [];

  let forestVotes = 0;
  let savannaVotes = 0;
  let stoneVotes = 0;

  for (let ly = 0; ly < CHUNK_SIZE; ly++) {
    const ty = cy * CHUNK_SIZE + ly;
    for (let lx = 0; lx < CHUNK_SIZE; lx++) {
      const tx = cx * CHUNK_SIZE + lx;
      const idx = ly * CHUNK_SIZE + lx;

      if (isInBaseMap(tx, ty)) {
        tiles[idx] = 'grass';
        continue;
      }

      const t = getProceduralTile(tx, ty);
      tiles[idx] = t;

      if (t === 'forest_grass') forestVotes++;
      else if (t === 'savanna_grass') savannaVotes++;
      else if (t === 'stone_floor') stoneVotes++;

      // Deterministic resources (never overwrite dirt paths or water)
      if (t === 'water' || t === 'deep_water' || t === 'dirt_path' || t === 'sand') continue;

      const r = hash2D(tx, ty, 8821);
      if (t === 'stone_floor') {
        if (r > 0.965) {
          resources.push({
            id: `proc_iron_${tx}_${ty}`,
            kind: 'iron_ore',
            tx,
            ty,
            hp: 4,
            maxHp: 4,
            respawnTimer: 0,
            hitFlash: 0,
          });
        } else if (r > 0.88) {
          resources.push({
            id: `proc_rock_${tx}_${ty}`,
            kind: 'rock',
            tx,
            ty,
            hp: 3,
            maxHp: 3,
            respawnTimer: 0,
            hitFlash: 0,
          });
        }
      } else if (t === 'forest_grass') {
        if (r > 0.9965) {
          resources.push({
            id: `proc_chest_${tx}_${ty}`,
            kind: 'coin_chest',
            tx,
            ty,
            hp: 1,
            maxHp: 1,
            respawnTimer: 0,
            hitFlash: 0,
          });
        } else if (r > 0.97) {
          resources.push({
            id: `proc_iron_${tx}_${ty}`,
            kind: 'iron_ore',
            tx,
            ty,
            hp: 4,
            maxHp: 4,
            respawnTimer: 0,
            hitFlash: 0,
          });
        } else if (r > 0.86) {
          resources.push({
            id: `proc_pine_${tx}_${ty}`,
            kind: (tx + ty) % 3 === 0 ? 'tree' : 'pine_tree',
            tx,
            ty,
            hp: 3,
            maxHp: 3,
            respawnTimer: 0,
            hitFlash: 0,
          });
        } else if (r > 0.82 && r <= 0.84) {
          resources.push({
            id: `proc_bush_${tx}_${ty}`,
            kind: 'bush',
            tx,
            ty,
            hp: 2,
            maxHp: 2,
            respawnTimer: 0,
            hitFlash: 0,
          });
        }
      } else if (t === 'savanna_grass') {
        if (r > 0.996) {
          resources.push({
            id: `proc_chest_${tx}_${ty}`,
            kind: 'coin_chest',
            tx,
            ty,
            hp: 1,
            maxHp: 1,
            respawnTimer: 0,
            hitFlash: 0,
          });
        } else if (r > 0.945) {
          resources.push({
            id: `proc_tree_${tx}_${ty}`,
            kind: 'tree',
            tx,
            ty,
            hp: 3,
            maxHp: 3,
            respawnTimer: 0,
            hitFlash: 0,
          });
        } else if (r > 0.92 && r <= 0.935) {
          resources.push({
            id: `proc_bush_${tx}_${ty}`,
            kind: 'bush',
            tx,
            ty,
            hp: 2,
            maxHp: 2,
            respawnTimer: 0,
            hitFlash: 0,
          });
        }
      } else {
        // Grass / flower meadow
        if (r > 0.997) {
          resources.push({
            id: `proc_chest_${tx}_${ty}`,
            kind: 'coin_chest',
            tx,
            ty,
            hp: 1,
            maxHp: 1,
            respawnTimer: 0,
            hitFlash: 0,
          });
        } else if (r > 0.945) {
          resources.push({
            id: `proc_tree_${tx}_${ty}`,
            kind: 'tree',
            tx,
            ty,
            hp: 3,
            maxHp: 3,
            respawnTimer: 0,
            hitFlash: 0,
          });
        } else if (r > 0.925 && r <= 0.935) {
          resources.push({
            id: `proc_bush_${tx}_${ty}`,
            kind: 'bush',
            tx,
            ty,
            hp: 2,
            maxHp: 2,
            respawnTimer: 0,
            hitFlash: 0,
          });
        }
      }
    }
  }

  // Spawn up to 2 habitat wildlife in outer chunks
  const centerLx = Math.floor(CHUNK_SIZE / 2);
  const centerLy = Math.floor(CHUNK_SIZE / 2);
  const spawnTx = cx * CHUNK_SIZE + centerLx;
  const spawnTy = cy * CHUNK_SIZE + centerLy;

  if (!isInBaseMap(spawnTx, spawnTy)) {
    const centerTile = tiles[centerLy * CHUNK_SIZE + centerLx];
    if (
      centerTile !== 'water' &&
      centerTile !== 'deep_water' &&
      !resources.some((r) => r.tx === spawnTx && r.ty === spawnTy)
    ) {
      const roll = hash2D(cx, cy, 4242);
      if (roll > 0.35) {
        let kind: Animal['kind'] = 'rabbit';
        let habitat: Animal['habitat'] = 'meadow';
        let hp = 2;
        let friendly = false;

        if (forestVotes > 70) {
          kind = roll > 0.68 ? 'boar' : 'deer';
          habitat = roll > 0.68 ? 'deep_forest' : 'forest';
          hp = kind === 'boar' ? 5 : 4;
        } else if (savannaVotes > 65) {
          if (roll > 0.88) {
            kind = 'giraffe';
            habitat = 'savanna';
            hp = 999;
            friendly = true;
          } else if (roll > 0.6) {
            kind = 'cow';
            habitat = 'savanna';
            hp = 5;
          } else {
            kind = 'sheep';
            habitat = 'savanna';
            hp = 3;
          }
        } else if (stoneVotes < 90) {
          kind = roll > 0.65 ? 'chicken' : 'rabbit';
          habitat = 'meadow';
          hp = 2;
        }

        animals.push({
          id: `proc_ani_${cx}_${cy}`,
          kind,
          habitat,
          x: spawnTx * TILE_SIZE,
          y: spawnTy * TILE_SIZE,
          vx: 0,
          vy: 0,
          dir: roll > 0.5 ? 'left' : 'right',
          hp,
          maxHp: hp,
          state: 'idle',
          stateTimer: 1.5,
          animFrame: 0,
          hitFlash: 0,
          homeX: spawnTx * TILE_SIZE,
          homeY: spawnTy * TILE_SIZE,
          friendly,
        });
      }
    }
  }

  return { tiles, resources, animals };
}

export function getZoneName(tx: number, ty: number): string {
  if (isInBaseMap(tx, ty)) {
    if (ty <= 16) return 'Hutan Pinus Utara';
    if (tx >= 68 && ty <= 38) return 'Sabana & Cagar Alam Timur';
    if (tx >= 70 && ty > 38) return 'Hutan Belantara Tenggara';
    if (tx >= 45 && ty >= 44) return 'Danau Jernih Selatan';
    if (tx <= 27 && ty <= 29) return 'Tambang Bukit Barat';
    if (tx >= 10 && tx <= 30 && ty >= 31 && ty <= 52) return 'Kebun Pertanian Subur';
    if (tx >= 32 && tx <= 50 && ty >= 32 && ty <= 45) return 'Halaman Rumah Helio & Lune';
    if (tx >= 28 && tx <= 53 && ty >= 17 && ty <= 31) return 'Pasar & Alun-Alun Desa';
    return 'Padang Rumput Desa';
  }

  const t = getProceduralTile(tx, ty);
  const dist = Math.round(Math.hypot(tx - 40, ty - 36));
  if (t === 'forest_grass') return `Rimba Tak Terbatas (${dist}m)`;
  if (t === 'savanna_grass') return `Sabana Luas (${dist}m)`;
  if (t === 'stone_floor') return `Pegunungan Batu (${dist}m)`;
  if (t === 'water' || t === 'deep_water' || t === 'sand') return `Sungai Belantara (${dist}m)`;
  return `Padang Petualangan (${dist}m)`;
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

  // 1. Distinct Biomes across Base Map (112x84) with open edges into Unlimited World
  fillRect(0, 0, MAP_COLS, 16, 'forest_grass');       // Hutan Pinus Utara
  fillRect(68, 16, MAP_COLS - 68, 24, 'savanna_grass'); // Sabana & Cagar Alam Timur
  fillRect(70, 40, MAP_COLS - 70, MAP_ROWS - 40, 'forest_grass'); // Hutan Belantara Tenggara

  // 2. River & Grand Southern Lake
  for (let y = 0; y < MAP_ROWS; y++) {
    const wave = Math.round(Math.sin(y * 0.14) * 2.5);
    for (let dx = 0; dx < 5; dx++) {
      setTile(58 + wave + dx, y, dx === 2 || dx === 3 ? 'deep_water' : 'water');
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
  fillRect(57, 12, 8, 2, 'cobble');

  // 3. Central Market & Village Plaza (x=31..51, y=19..30)
  fillRect(31, 19, 21, 12, 'cobble');

  // 4. Homestead Yard right below the plaza (x=33..48, y=33..44)
  fillRect(33, 33, 16, 12, 'grass');
  fillRect(37, 34, 6, 4, 'cobble');

  // 5. Neat Roads connecting every zone AND extending to all 4 outer map edges!
  fillRect(0, 29, 60, 2, 'dirt_path');               // West Infinite Trail -> Plaza -> River
  fillRect(63, 29, MAP_COLS - 63, 2, 'dirt_path');   // River -> Savanna -> East Infinite Trail
  fillRect(39, 0, 2, MAP_ROWS, 'dirt_path');         // Central North-South Infinite Avenue
  fillRect(39, 52, 8, 2, 'dirt_path');               // Road to Lake Pier
  fillRect(14, 19, 18, 2, 'dirt_path');              // Road to Quarry
  fillRect(26, 34, 13, 2, 'dirt_path');              // Farm to Homestead path
  fillRect(76, 16, 2, 54, 'dirt_path');              // Deep East Trail

  // Broken East Bridge across river (x=58..63, y=29..30)
  fillRect(58, 29, 6, 2, 'bridge_broken');

  // Wooden Lake Fishing Pier (x=45..50, y=52..53)
  fillRect(45, 52, 6, 2, 'wood_floor');

  // 6. Fertile Farm Meadow (x=11..29, y=32..50)
  fillRect(11, 32, 19, 19, 'farm_zone');

  // 7. North-West Stone Quarry (x=8..25, y=16..27)
  fillRect(8, 16, 18, 11, 'stone_floor');

  // Scatter flowers on meadow grass
  for (let y = 0; y < MAP_ROWS; y++) {
    for (let x = 0; x < MAP_COLS; x++) {
      if (tiles[y][x] === 'grass' && (x * 29 + y * 13) % 11 === 0) {
        tiles[y][x] = 'grass_flower';
      }
    }
  }

  // Water solidity ONLY (no outer wall barriers so players can explore unlimitedly!)
  for (let y = 0; y < MAP_ROWS; y++) {
    for (let x = 0; x < MAP_COLS; x++) {
      const t = tiles[y][x];
      if (t === 'water' || t === 'deep_water' || t === 'bridge_broken') {
        solidMap[y][x] = true;
      }
    }
  }

  // 8. Market & Village Shops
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

  // 9. Starter Home (Helio & Lune's Modest Home - Stage 1)
  const sharedHouse: SharedHouse = {
    tx: 38,
    ty: 34,
    widthTiles: 4,
    heightTiles: 3,
    stage: 1,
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

  // 10. Buildable Plots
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

  // 11. Wooden Fences, Lamps & Signposts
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
    { tx: 37, ty: 31, label: '↑ Pasar  ← Kebun  ↓ Danau  → Jembatan & Rimba Tak Terbatas' },
    { tx: 29, ty: 28, label: '← Tambang & Dunia Barat   ↑ Hutan Pinus Tanpa Batas' },
    { tx: 55, ty: 28, label: '→ Jembatan ke Sabana & Dunia Timur' },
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

  // 14. Base Forests, Bushes, Rocks & Chests
  const resources: ResourceNode[] = [];
  const addRes = (kind: ResourceNode['kind'], tx: number, ty: number, hp: number) => {
    if (tx <= 1 || ty <= 1 || tx >= MAP_COLS - 2 || ty >= MAP_ROWS - 2) return;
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

  for (let y = 3; y <= 14; y += 2) {
    for (let x = 4; x <= 106; x += 3) {
      if (x >= 36 && x <= 44) continue;
      if (x >= 55 && x <= 66) continue;
      if ((x + y) % 5 === 0) addRes('bush', x, y, 2);
      else addRes(y <= 10 ? 'pine_tree' : 'tree', x + (y % 2), y, 3);
    }
  }

  for (let y = 18; y <= 37; y += 4) {
    for (let x = 70; x <= 106; x += 5) {
      if (x >= 74 && x <= 79) continue;
      if (y >= 27 && y <= 32) continue;
      addRes((x + y) % 3 === 0 ? 'bush' : 'tree', x, y + (x % 2), 3);
    }
  }

  for (let y = 42; y <= 79; y += 3) {
    for (let x = 74; x <= 107; x += 3) {
      if (x >= 75 && x <= 79 && y <= 70) continue;
      if ((x * y) % 4 === 0) addRes('bush', x, y, 2);
      else addRes('pine_tree', x + (y % 2), y, 3);
    }
  }

  for (let y = 55; y <= 78; y += 4) {
    for (let x = 5; x <= 41; x += 5) {
      if (x >= 37 && x <= 42) continue; // Keep South Avenue open
      addRes((x + y) % 2 === 0 ? 'tree' : 'bush', x + (y % 2), y, 3);
    }
  }

  for (let y = 17; y <= 25; y += 2) {
    for (let x = 9; x <= 23; x += 3) {
      if (y === 19 || y === 20) continue;
      addRes((x + y) % 3 === 0 ? 'iron_ore' : 'rock', x, y, 3);
    }
  }
  [
    [72, 6], [85, 9], [97, 5], [92, 46], [100, 62], [82, 72],
  ].forEach(([x, y]) => addRes('iron_ore', x, y, 4));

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

  // 15. 8 Lively NPCs (No Missions — Village Life & Trading!)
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
      roleTitle: 'Kepala Desa · Pemandu Petualangan',
      role: 'mayor',
      tx: 39,
      ty: 25,
      homeTx: 39,
      homeTy: 25,
      x: 39 * TILE_SIZE,
      y: 25 * TILE_SIZE,
      dir: 'down',
      greeting: 'Selamat berpetualang Helio & Lune! Jelajahi rimba & sabana tanpa batas di luar desa!',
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
      greeting: 'Lapar setelah menjelajah? Beli makanan hangat atau setor pesanan masakan!',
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

  // 16. Habitat-Accurate Wildlife in Base Map
  const animals: Animal[] = [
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
    houses,
  };
}

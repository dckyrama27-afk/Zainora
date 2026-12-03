import { AnimalKind, Direction, ItemId, ResourceKind, TileType } from './types';

const cache = new Map<string, HTMLCanvasElement>();

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

function px(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, w = 1, h = 1) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

export function getTileSprite(tile: TileType, variant = 0, waterFrame = 0): HTMLCanvasElement {
  const key = `tile_${tile}_${variant}_${tile === 'water' || tile === 'deep_water' ? waterFrame : 0}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const [c, ctx] = makeCanvas(16, 16);

  if (
    tile === 'grass' ||
    tile === 'grass_flower' ||
    tile === 'farm_zone' ||
    tile === 'forest_grass' ||
    tile === 'savanna_grass'
  ) {
    const base =
      tile === 'forest_grass'
        ? '#3f7635'
        : tile === 'savanna_grass'
        ? '#9aa342'
        : tile === 'farm_zone'
        ? '#67a347'
        : '#5aa048';
    const dark =
      tile === 'forest_grass'
        ? '#32612a'
        : tile === 'savanna_grass'
        ? '#828b33'
        : tile === 'farm_zone'
        ? '#588c3b'
        : '#4b8a3b';
    const light =
      tile === 'forest_grass'
        ? '#4e8c42'
        : tile === 'savanna_grass'
        ? '#b5be56'
        : tile === 'farm_zone'
        ? '#77b555'
        : '#6db558';

    px(ctx, 0, 0, base, 16, 16);
    px(ctx, 2, 3, dark, 2, 1);
    px(ctx, 10, 11, dark, 2, 1);
    px(ctx, 6, 7, light, 1, 2);
    px(ctx, 13, 4, light, 1, 1);
    if (variant % 3 === 1) {
      px(ctx, 4, 12, light, 2, 1);
      px(ctx, 11, 2, dark, 1, 2);
    } else if (variant % 3 === 2) {
      px(ctx, 1, 8, light, 1, 2);
      px(ctx, 8, 14, dark, 2, 1);
    }

    if (tile === 'grass_flower') {
      const petal = variant % 2 === 0 ? '#fde047' : '#fb7185';
      px(ctx, 4, 5, '#2e6123', 1, 2);
      px(ctx, 3, 4, petal, 3, 1);
      px(ctx, 4, 3, petal, 1, 3);
      px(ctx, 4, 4, '#fef9c3', 1, 1);

      px(ctx, 11, 11, '#2e6123', 1, 2);
      px(ctx, 10, 10, '#f8fafc', 3, 1);
      px(ctx, 11, 9, '#f8fafc', 1, 3);
      px(ctx, 11, 10, '#facc15', 1, 1);
    }
  } else if (tile === 'dirt_path') {
    px(ctx, 0, 0, '#bc8e5c', 16, 16);
    px(ctx, 0, 0, '#a87b4b', 16, 1);
    px(ctx, 2, 3, '#a37647', 2, 2);
    px(ctx, 11, 6, '#cfa16f', 2, 1);
    px(ctx, 5, 11, '#996d42', 3, 1);
    px(ctx, 12, 13, '#a37647', 2, 2);
  } else if (tile === 'cobble' || tile === 'stone_floor') {
    const bg = tile === 'stone_floor' ? '#646e7d' : '#7b8494';
    px(ctx, 0, 0, bg, 16, 16);
    px(ctx, 1, 1, '#949eab', 6, 6);
    px(ctx, 8, 1, '#8892a0', 7, 5);
    px(ctx, 1, 8, '#8892a0', 5, 7);
    px(ctx, 7, 7, '#9aa4b2', 8, 8);
    px(ctx, 2, 2, '#abb5c2', 3, 2);
    px(ctx, 9, 8, '#aeb8c6', 4, 2);
  } else if (tile === 'sand') {
    px(ctx, 0, 0, '#e8cd8e', 16, 16);
    px(ctx, 3, 5, '#d4b572', 2, 1);
    px(ctx, 11, 10, '#f2dcA7', 2, 1);
    px(ctx, 7, 13, '#d4b572', 1, 1);
  } else if (tile === 'water' || tile === 'deep_water') {
    const base = tile === 'deep_water' ? '#225999' : '#3282c7';
    const hi = tile === 'deep_water' ? '#3a7bc2' : '#60b0f0';
    const lo = tile === 'deep_water' ? '#1a477a' : '#266ca8';
    px(ctx, 0, 0, base, 16, 16);
    const shift = waterFrame === 0 ? 0 : 4;
    px(ctx, (2 + shift) % 14, 4, hi, 4, 1);
    px(ctx, (9 - shift + 14) % 12, 11, hi, 4, 1);
    px(ctx, (5 + shift) % 13, 8, lo, 3, 1);
  } else if (tile === 'wood_floor' || tile === 'bridge_ok') {
    px(ctx, 0, 0, '#8f5c34', 16, 16);
    for (let y = 0; y < 16; y += 4) {
      px(ctx, 0, y, '#693d1d', 16, 1);
      px(ctx, 0, y + 1, '#a67044', 16, 1);
    }
    px(ctx, 2, 1, '#543117', 1, 1);
    px(ctx, 13, 9, '#543117', 1, 1);
  } else if (tile === 'bridge_broken') {
    px(ctx, 0, 0, '#3282c7', 16, 16);
    px(ctx, 0, 1, '#6e4221', 5, 3);
    px(ctx, 11, 2, '#8c5a32', 5, 3);
    px(ctx, 0, 11, '#8c5a32', 4, 3);
    px(ctx, 10, 10, '#6e4221', 6, 3);
    px(ctx, 6, 7, '#60b0f0', 4, 1);
  }

  cache.set(key, c);
  return c;
}

export function getCropPlotSprite(
  tilled: boolean,
  watered: boolean,
  seedId: ItemId | null,
  stage: 0 | 1 | 2 | 3
): HTMLCanvasElement {
  const key = `crop_${tilled}_${watered}_${seedId || 'none'}_${stage}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const [c, ctx] = makeCanvas(16, 16);

  if (tilled) {
    const soil = watered ? '#4a2b16' : '#7a4b2a';
    const ridge = watered ? '#361e0e' : '#61391e';
    px(ctx, 1, 1, soil, 14, 14);
    px(ctx, 2, 3, ridge, 12, 1);
    px(ctx, 2, 7, ridge, 12, 1);
    px(ctx, 2, 11, ridge, 12, 1);
    if (watered) {
      px(ctx, 4, 5, '#6a4227', 2, 1);
      px(ctx, 10, 9, '#6a4227', 2, 1);
    }
  }

  if (seedId && stage > 0) {
    if (stage === 1) {
      px(ctx, 7, 10, '#4ade80', 2, 3);
      px(ctx, 6, 9, '#22c55e', 1, 2);
      px(ctx, 9, 9, '#22c55e', 1, 2);
    } else if (stage === 2) {
      px(ctx, 7, 7, '#16a34a', 2, 6);
      px(ctx, 4, 7, '#22c55e', 3, 2);
      px(ctx, 9, 6, '#22c55e', 3, 2);
      px(ctx, 5, 10, '#4ade80', 2, 2);
      px(ctx, 9, 10, '#4ade80', 2, 2);
    } else if (stage === 3) {
      if (seedId === 'seed_carrot') {
        px(ctx, 6, 4, '#22c55e', 4, 3);
        px(ctx, 5, 3, '#4ade80', 2, 2);
        px(ctx, 9, 3, '#4ade80', 2, 2);
        px(ctx, 6, 7, '#f97316', 4, 5);
        px(ctx, 7, 12, '#ea580c', 2, 2);
        px(ctx, 7, 8, '#fdba74', 1, 2);
      } else if (seedId === 'seed_wheat') {
        for (const ox of [4, 7, 10]) {
          px(ctx, ox, 5, '#ca8a04', 2, 8);
          px(ctx, ox, 3, '#facc15', 2, 4);
          px(ctx, ox - 1, 4, '#fef08a', 1, 2);
        }
      } else if (seedId === 'seed_strawberry') {
        px(ctx, 4, 5, '#16a34a', 8, 6);
        px(ctx, 5, 4, '#22c55e', 6, 2);
        px(ctx, 4, 8, '#e11d48', 3, 3);
        px(ctx, 9, 7, '#e11d48', 3, 3);
        px(ctx, 7, 10, '#f43f5e', 3, 3);
        px(ctx, 5, 9, '#fecdd3', 1, 1);
        px(ctx, 10, 8, '#fecdd3', 1, 1);
      } else {
        px(ctx, 7, 3, '#15803d', 2, 3);
        px(ctx, 3, 6, '#ea580c', 10, 7);
        px(ctx, 4, 5, '#f97316', 8, 8);
        px(ctx, 6, 6, '#fb923c', 4, 6);
        px(ctx, 5, 7, '#c2410c', 1, 5);
        px(ctx, 10, 7, '#c2410c', 1, 5);
      }
    }
  }

  cache.set(key, c);
  return c;
}

export function getCharacterSprite(
  kind: 'p1' | 'p2' | 'npc',
  dir: Direction,
  walkFrame: number,
  npcColors?: { shirt: string; hat: string; role: string }
): HTMLCanvasElement {
  const key = `char_${kind}_${dir}_${walkFrame}_${npcColors ? npcColors.shirt + npcColors.hat + npcColors.role : ''}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const [c, ctx] = makeCanvas(16, 20);
  const bob = walkFrame % 2 === 1 ? -1 : 0;

  px(ctx, 4, 18, 'rgba(0,0,0,0.28)', 8, 2);

  const leftLegY = walkFrame === 1 ? 14 : 15;
  const rightLegY = walkFrame === 2 ? 14 : 15;
  const pantsColor = kind === 'p1' ? '#283140' : kind === 'p2' ? '#5c4b43' : '#334155';
  px(ctx, 5, leftLegY, pantsColor, 2, 3);
  px(ctx, 9, rightLegY, pantsColor, 2, 3);
  px(ctx, 5, leftLegY + 2, '#1e1b18', 2, 1);
  px(ctx, 9, rightLegY + 2, '#1e1b18', 2, 1);

  const shirt =
    kind === 'p1'
      ? '#5c3d2e'
      : kind === 'p2'
      ? '#f5ede4'
      : npcColors?.shirt || '#3b82f6';

  px(ctx, 4, 9 + bob, shirt, 8, 6);

  if (kind === 'p1') {
    px(ctx, 5, 9 + bob, '#1f2937', 1, 5);
    px(ctx, 10, 9 + bob, '#1f2937', 1, 5);
  } else if (kind === 'p2') {
    px(ctx, 4, 11 + bob, '#b88f76', 1, 1);
    px(ctx, 11, 12 + bob, '#b88f76', 1, 1);
    px(ctx, 5, 13 + bob, '#d6b29a', 1, 1);
    px(ctx, 5, 9 + bob, '#c99b8e', 6, 3);
    px(ctx, 6, 12 + bob, '#b88678', 4, 1);
  } else if (npcColors?.role === 'seller') {
    px(ctx, 5, 10 + bob, '#16a34a', 6, 5);
  } else if (npcColors?.role === 'smith') {
    px(ctx, 5, 10 + bob, '#451a03', 6, 5);
  } else if (npcColors?.role === 'chef') {
    px(ctx, 5, 10 + bob, '#f43f5e', 6, 5);
  } else if (npcColors?.role === 'fisher') {
    px(ctx, 5, 10 + bob, '#0284c7', 6, 5);
  } else if (npcColors?.role === 'rancher') {
    px(ctx, 5, 10 + bob, '#ca8a04', 6, 5);
  } else if (npcColors?.role === 'hunter') {
    px(ctx, 5, 10 + bob, '#3f6212', 6, 5);
  }

  const armSwing = walkFrame === 1 ? 1 : walkFrame === 2 ? -1 : 0;
  const skin = kind === 'p2' ? '#f3cbb1' : '#e6b896';
  if (dir === 'left' || dir === 'right') {
    px(ctx, dir === 'left' ? 6 : 8, 10 + bob + armSwing, shirt, 2, 2);
    px(ctx, dir === 'left' ? 6 : 8, 12 + bob + armSwing, skin, 2, 2);
  } else {
    px(ctx, 3, 10 + bob + armSwing, shirt, 1, 2);
    px(ctx, 3, 12 + bob + armSwing, skin, 1, 2);
    px(ctx, 12, 10 + bob - armSwing, shirt, 1, 2);
    px(ctx, 12, 12 + bob - armSwing, skin, 1, 2);
  }

  px(ctx, 4, 2 + bob, skin, 8, 7);

  if (kind === 'p1') {
    px(ctx, 4, 6 + bob, '#1c1917', 1, 2);
    px(ctx, 11, 6 + bob, '#1c1917', 1, 2);
    if (dir === 'up') px(ctx, 4, 3 + bob, '#1c1917', 8, 5);
    px(ctx, 3, 2 + bob, '#7f1d1d', 10, 2);
    px(ctx, 5, 1 + bob, '#f8fafc', 6, 2);
    px(ctx, 7, 1 + bob, '#1d4ed8', 2, 1);
    if (dir === 'down') px(ctx, 4, 3 + bob, '#991b1b', 8, 1);
  } else if (kind === 'p2') {
    px(ctx, 3, 1 + bob, '#c99b8e', 10, 8);
    px(ctx, 4, 1 + bob, '#d6ab9e', 8, 2);
    if (dir === 'up') {
      px(ctx, 3, 2 + bob, '#b88678', 10, 8);
    } else if (dir === 'left') {
      px(ctx, 4, 3 + bob, skin, 4, 5);
      px(ctx, 8, 2 + bob, '#b88678', 5, 7);
    } else if (dir === 'right') {
      px(ctx, 8, 3 + bob, skin, 4, 5);
      px(ctx, 3, 2 + bob, '#b88678', 5, 7);
    } else {
      px(ctx, 5, 3 + bob, skin, 6, 5);
      px(ctx, 4, 8 + bob, '#b88678', 8, 1);
    }
  } else {
    px(ctx, 4, 1 + bob, '#292524', 8, 3);
    if (dir === 'up') px(ctx, 4, 2 + bob, '#292524', 8, 6);
    const hat = npcColors?.hat || '#facc15';
    if (npcColors?.role === 'seller' || npcColors?.role === 'rancher') {
      px(ctx, 2, 2 + bob, '#eab308', 12, 2);
      px(ctx, 4, 0 + bob, '#facc15', 8, 2);
    } else if (npcColors?.role === 'chef') {
      px(ctx, 4, 0 + bob, '#f8fafc', 8, 3);
    } else {
      px(ctx, 4, 1 + bob, hat, 8, 2);
    }
  }

  if (dir === 'down') {
    px(ctx, 5, 5 + bob, '#1e1b18', 1, 2);
    px(ctx, 10, 5 + bob, '#1e1b18', 1, 2);
    if (kind === 'p2') {
      px(ctx, 5, 6 + bob, '#f4a29e', 1, 1);
      px(ctx, 10, 6 + bob, '#f4a29e', 1, 1);
    }
  } else if (dir === 'left') {
    px(ctx, 5, 5 + bob, '#1e1b18', 1, 2);
  } else if (dir === 'right') {
    px(ctx, 10, 5 + bob, '#1e1b18', 1, 2);
  }

  cache.set(key, c);
  return c;
}

export function getAnimalSprite(kind: AnimalKind, dir: Direction, frame: number): HTMLCanvasElement {
  const key = `animal_${kind}_${dir}_${frame % 2}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const w = kind === 'giraffe' ? 20 : 16;
  const h = kind === 'giraffe' ? 26 : 16;
  const [c, ctx] = makeCanvas(w, h);
  const flip = dir === 'right';

  const drawPx = (x: number, y: number, color: string, pw = 1, ph = 1) => {
    const rx = flip ? w - x - pw : x;
    px(ctx, rx, y, color, pw, ph);
  };

  const step = frame % 2;

  if (kind === 'rabbit') {
    px(ctx, 4, 13, 'rgba(0,0,0,0.2)', 8, 2);
    drawPx(5, 8, '#f8fafc', 6, 5);
    drawPx(4, 6, '#f1f5f9', 4, 4);
    drawPx(5, 2, '#f8fafc', 1, 4);
    drawPx(7, 2, '#fda4af', 1, 4);
    drawPx(4, 7, '#1e293b', 1, 1);
    drawPx(11, 10, '#ffffff', 2, 2);
    drawPx(5 + step, 12, '#cbd5e1', 2, 2);
    drawPx(9 - step, 12, '#cbd5e1', 2, 2);
  } else if (kind === 'chicken') {
    px(ctx, 4, 13, 'rgba(0,0,0,0.2)', 8, 2);
    drawPx(5, 8, '#b45309', 7, 5);
    drawPx(4, 5, '#d97706', 4, 4);
    drawPx(5, 3, '#ef4444', 2, 2);
    drawPx(3, 7, '#facc15', 1, 1);
    drawPx(4, 6, '#1e293b', 1, 1);
    drawPx(6 + step, 13, '#f59e0b', 1, 2);
    drawPx(9 - step, 13, '#f59e0b', 1, 2);
  } else if (kind === 'sheep') {
    px(ctx, 3, 13, 'rgba(0,0,0,0.22)', 10, 2);
    drawPx(4, 6, '#f8fafc', 9, 7);
    drawPx(5, 5, '#e2e8f0', 7, 2);
    drawPx(2, 7, '#334155', 3, 4);
    drawPx(3, 8, '#ffffff', 1, 1);
    drawPx(5 + step, 13, '#1e293b', 2, 2);
    drawPx(10 - step, 13, '#1e293b', 2, 2);
  } else if (kind === 'cow') {
    px(ctx, 2, 13, 'rgba(0,0,0,0.24)', 12, 2);
    drawPx(4, 6, '#f8fafc', 10, 7);
    drawPx(6, 7, '#1e293b', 3, 3);
    drawPx(10, 8, '#1e293b', 3, 2);
    drawPx(1, 6, '#e2e8f0', 4, 5);
    drawPx(1, 9, '#fda4af', 2, 2);
    drawPx(2, 5, '#d4d4d8', 1, 1);
    drawPx(3, 7, '#1e293b', 1, 1);
    drawPx(4 + step, 13, '#334155', 2, 2);
    drawPx(11 - step, 13, '#334155', 2, 2);
  } else if (kind === 'deer') {
    px(ctx, 3, 14, 'rgba(0,0,0,0.2)', 10, 2);
    drawPx(4, 8, '#b47440', 8, 4);
    drawPx(3, 4, '#c48652', 4, 5);
    drawPx(2, 5, '#1e293b', 1, 1);
    drawPx(4, 5, '#1e293b', 1, 1);
    drawPx(4, 1, '#fef3c7', 1, 3);
    drawPx(5, 2, '#fef3c7', 2, 1);
    drawPx(7, 9, '#fef3c7', 1, 1);
    drawPx(9, 10, '#fef3c7', 1, 1);
    drawPx(4 + step, 12, '#92592c', 1, 3);
    drawPx(10 - step, 12, '#92592c', 1, 3);
  } else if (kind === 'boar') {
    px(ctx, 2, 13, 'rgba(0,0,0,0.25)', 12, 2);
    drawPx(3, 7, '#44352f', 10, 6);
    drawPx(2, 8, '#57433b', 4, 4);
    drawPx(1, 10, '#fca5a5', 2, 2);
    drawPx(2, 11, '#f8fafc', 1, 1);
    drawPx(3, 8, '#ef4444', 1, 1);
    drawPx(4 + step, 13, '#29201c', 2, 2);
    drawPx(10 - step, 13, '#29201c', 2, 2);
  } else if (kind === 'giraffe') {
    px(ctx, 4, 24, 'rgba(0,0,0,0.25)', 12, 2);
    drawPx(5, 13, '#f6c453', 10, 6);
    drawPx(5, 4, '#f6c453', 3, 10);
    drawPx(3, 3, '#f6c453', 5, 3);
    drawPx(6, 1, '#92400e', 1, 2);
    drawPx(7, 15, '#92400e', 2, 2);
    drawPx(11, 14, '#92400e', 2, 2);
    drawPx(6, 7, '#92400e', 1, 2);
    drawPx(6, 11, '#92400e', 1, 2);
    drawPx(4, 4, '#1e293b', 1, 1);
    drawPx(6 + step, 19, '#eab308', 2, 6);
    drawPx(12 - step, 19, '#eab308', 2, 6);
  }

  cache.set(key, c);
  return c;
}

export function getResourceSprite(kind: ResourceKind): HTMLCanvasElement {
  const key = `res_${kind}`;
  const hit = cache.get(key);
  if (hit) return hit;

  if (kind === 'tree') {
    const [c, ctx] = makeCanvas(24, 28);
    px(ctx, 6, 24, 'rgba(0,0,0,0.25)', 12, 3);
    px(ctx, 9, 16, '#713f12', 6, 10);
    px(ctx, 10, 17, '#854d0e', 2, 8);
    px(ctx, 4, 8, '#166534', 16, 11);
    px(ctx, 2, 10, '#15803d', 20, 7);
    px(ctx, 6, 3, '#22c55e', 12, 10);
    px(ctx, 8, 5, '#4ade80', 6, 4);
    cache.set(key, c);
    return c;
  }

  if (kind === 'pine_tree') {
    const [c, ctx] = makeCanvas(24, 28);
    px(ctx, 7, 24, 'rgba(0,0,0,0.25)', 10, 3);
    px(ctx, 10, 19, '#5c3317', 4, 7);
    px(ctx, 3, 15, '#14532d', 18, 5);
    px(ctx, 5, 10, '#166534', 14, 6);
    px(ctx, 7, 6, '#15803d', 10, 5);
    px(ctx, 9, 2, '#22c55e', 6, 5);
    px(ctx, 11, 1, '#4ade80', 2, 2);
    cache.set(key, c);
    return c;
  }

  const [c, ctx] = makeCanvas(16, 16);
  if (kind === 'bush') {
    px(ctx, 2, 12, 'rgba(0,0,0,0.2)', 12, 2);
    px(ctx, 2, 5, '#15803d', 12, 8);
    px(ctx, 4, 3, '#22c55e', 8, 6);
    px(ctx, 5, 6, '#fb7185', 2, 2);
    px(ctx, 10, 7, '#fb7185', 2, 2);
    px(ctx, 7, 4, '#86efac', 2, 1);
  } else if (kind === 'rock' || kind === 'iron_ore') {
    px(ctx, 2, 13, 'rgba(0,0,0,0.22)', 12, 2);
    px(ctx, 2, 5, '#64748b', 12, 9);
    px(ctx, 4, 3, '#94a3b8', 8, 8);
    px(ctx, 5, 4, '#cbd5e1', 4, 3);
    if (kind === 'iron_ore') {
      px(ctx, 5, 7, '#38bdf8', 2, 2);
      px(ctx, 10, 6, '#e2e8f0', 2, 2);
      px(ctx, 8, 10, '#7dd3fc', 2, 2);
    }
  } else {
    px(ctx, 2, 13, 'rgba(0,0,0,0.25)', 12, 2);
    px(ctx, 2, 5, '#92400e', 12, 9);
    px(ctx, 2, 5, '#b45309', 12, 4);
    px(ctx, 2, 8, '#facc15', 12, 1);
    px(ctx, 7, 7, '#fef08a', 2, 3);
  }

  cache.set(key, c);
  return c;
}

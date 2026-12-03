import { AnimalKind, Direction, ItemId, ResourceKind, TileType } from './types';

const cache = new Map<string, HTMLCanvasElement>();

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  return [c, ctx];
}

function px(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, w = 1, h = 1) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function oval(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  color: string
) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function blade(ctx: CanvasRenderingContext2D, x: number, y: number, h: number, tilt: number, color: string) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + tilt * 0.5, y - h * 0.55, x + tilt, y - h);
  ctx.stroke();
}

export function getTileSprite(tile: TileType, variant = 0, waterFrame = 0): HTMLCanvasElement {
  const key = `hd_tile_${tile}_${variant}_${tile === 'water' || tile === 'deep_water' ? waterFrame : 0}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const [c, ctx] = makeCanvas(32, 32);

  if (
    tile === 'grass' ||
    tile === 'grass_flower' ||
    tile === 'farm_zone' ||
    tile === 'forest_grass' ||
    tile === 'savanna_grass'
  ) {
    const palettes: Record<string, { c1: string; c2: string; dark: string; light: string; tip: string }> = {
      grass: { c1: '#5b9e47', c2: '#4d8d3b', dark: '#3b732c', light: '#73b85b', tip: '#8dcf70' },
      grass_flower: { c1: '#5c9f48', c2: '#4d8e3c', dark: '#3b732c', light: '#75ba5d', tip: '#8fd172' },
      farm_zone: { c1: '#6aa446', c2: '#5c933a', dark: '#48792b', light: '#7eba57', tip: '#94cf6c' },
      forest_grass: { c1: '#3d7335', c2: '#31602a', dark: '#244b1f', light: '#4f8c45', tip: '#64a359' },
      savanna_grass: { c1: '#a6a442', c2: '#928f34', dark: '#757126', light: '#c0bc57', tip: '#d6d272' },
    };
    const p = palettes[tile];

    const grad = ctx.createLinearGradient(0, 0, 32, 32);
    grad.addColorStop(0, p.c1);
    grad.addColorStop(1, p.c2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 32, 32);

    // Subtle organic soil/moss mottling
    for (let i = 0; i < 6; i++) {
      const mx = ((variant * 13 + i * 19) % 26) + 3;
      const my = ((variant * 17 + i * 11) % 26) + 3;
      oval(ctx, mx, my, 3.2, 2.1, i % 2 === 0 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.05)');
    }

    // Fine semi-realistic grass blade tufts
    const tuftCount = tile === 'savanna_grass' ? 6 : 4;
    for (let i = 0; i < tuftCount; i++) {
      const tx = 4 + ((variant * 7 + i * 11) % 24);
      const ty = 8 + ((variant * 5 + i * 9) % 21);
      const bh = tile === 'savanna_grass' ? 5 : 4;
      blade(ctx, tx, ty, bh, -1.5, p.dark);
      blade(ctx, tx + 2, ty + 0.5, bh + 1, 0.5, p.light);
      blade(ctx, tx + 3.5, ty, bh - 0.5, 2, p.tip);
    }

    if (tile === 'grass_flower') {
      const flowers = [
        { x: 9, y: 11, col: variant % 2 === 0 ? '#fde047' : '#fb7185' },
        { x: 22, y: 23, col: variant % 3 === 0 ? '#f8fafc' : '#f472b6' },
      ];
      for (const fl of flowers) {
        oval(ctx, fl.x, fl.y + 2, 3.5, 2, '#2d5c23');
        blade(ctx, fl.x, fl.y + 2, 4, 0.5, '#3b7a2e');
        oval(ctx, fl.x - 1.6, fl.y - 1.5, 1.6, 1.4, fl.col);
        oval(ctx, fl.x + 1.6, fl.y - 1.5, 1.6, 1.4, fl.col);
        oval(ctx, fl.x, fl.y - 3, 1.5, 1.5, fl.col);
        oval(ctx, fl.x, fl.y, 1.5, 1.4, fl.col);
        oval(ctx, fl.x, fl.y - 1.5, 1.1, 1.1, '#fef08a');
      }
    }
  } else if (tile === 'dirt_path') {
    const grad = ctx.createLinearGradient(0, 0, 0, 32);
    grad.addColorStop(0, '#b38354');
    grad.addColorStop(0.5, '#c29263');
    grad.addColorStop(1, '#a9794c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 32, 32);

    // Soft wheel ruts & pebble texture
    px(ctx, 0, 0, 'rgba(72,44,20,0.22)', 32, 2);
    px(ctx, 0, 30, 'rgba(255,235,205,0.16)', 32, 2);
    for (let i = 0; i < 8; i++) {
      const rx = ((variant * 11 + i * 7) % 26) + 3;
      const ry = ((variant * 13 + i * 9) % 24) + 4;
      oval(ctx, rx, ry, 2.2, 1.3, i % 2 === 0 ? 'rgba(92,58,28,0.28)' : 'rgba(236,204,162,0.28)');
    }
    oval(ctx, 8 + (variant % 8), 14, 1.8, 1.2, '#8b6340');
    oval(ctx, 22 - (variant % 6), 21, 1.5, 1.1, '#d6b087');
  } else if (tile === 'cobble' || tile === 'stone_floor') {
    const mortar = tile === 'stone_floor' ? '#4d5563' : '#5e6675';
    ctx.fillStyle = mortar;
    ctx.fillRect(0, 0, 32, 32);

    const stones = [
      { x: 1, y: 1, w: 14, h: 13 },
      { x: 16, y: 1, w: 15, h: 11 },
      { x: 1, y: 15, w: 11, h: 16 },
      { x: 13, y: 13, w: 18, h: 10 },
      { x: 13, y: 24, w: 18, h: 7 },
    ];
    stones.forEach((s, idx) => {
      const shade = tile === 'stone_floor' ? 96 + (idx % 3) * 8 : 122 + (idx % 3) * 9;
      ctx.fillStyle = `rgb(${shade}, ${shade + 7}, ${shade + 18})`;
      ctx.beginPath();
      ctx.roundRect(s.x, s.y, s.w, s.h, 3);
      ctx.fill();
      // Top bevel highlight & bottom shadow
      px(ctx, s.x + 2, s.y + 1, 'rgba(255,255,255,0.25)', s.w - 4, 1.5);
      px(ctx, s.x + 2, s.y + s.h - 2, 'rgba(15,23,42,0.25)', s.w - 4, 1.5);
    });
  } else if (tile === 'sand') {
    const grad = ctx.createLinearGradient(0, 0, 32, 32);
    grad.addColorStop(0, '#edd598');
    grad.addColorStop(1, '#dfc07b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 32, 32);

    ctx.strokeStyle = 'rgba(181,143,72,0.28)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(2, 10);
    ctx.quadraticCurveTo(16, 7, 30, 11);
    ctx.moveTo(3, 23);
    ctx.quadraticCurveTo(17, 26, 29, 22);
    ctx.stroke();
    oval(ctx, 11 + (variant % 5), 16, 1.2, 0.9, '#b89452');
    oval(ctx, 23, 8 + (variant % 4), 1.4, 1, '#faf0d2');
  } else if (tile === 'water' || tile === 'deep_water') {
    const grad = ctx.createLinearGradient(0, 0, 0, 32);
    if (tile === 'deep_water') {
      grad.addColorStop(0, '#1d4f8a');
      grad.addColorStop(1, '#163f70');
    } else {
      grad.addColorStop(0, '#3383c9');
      grad.addColorStop(1, '#266ca8');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 32, 32);

    // Caustic depth bands & specular glints
    const off = waterFrame === 0 ? 0 : 6;
    ctx.strokeStyle = tile === 'deep_water' ? 'rgba(96,176,240,0.32)' : 'rgba(186,230,253,0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo((2 + off) % 24, 9);
    ctx.quadraticCurveTo((8 + off) % 26, 7, (15 + off) % 28 + 2, 9);
    ctx.moveTo((14 - off + 24) % 24, 22);
    ctx.quadraticCurveTo((20 - off + 24) % 26, 24, (27 - off + 24) % 28 + 2, 22);
    ctx.stroke();

    px(ctx, (6 + off * 2) % 26, 15, 'rgba(255,255,255,0.4)', 3, 1);
    px(ctx, (20 - off + 24) % 26, 5, 'rgba(255,255,255,0.35)', 2, 1);
  } else if (tile === 'wood_floor' || tile === 'bridge_ok') {
    ctx.fillStyle = '#5c361a';
    ctx.fillRect(0, 0, 32, 32);
    for (let y = 0; y < 32; y += 8) {
      const g = ctx.createLinearGradient(0, y, 0, y + 7);
      g.addColorStop(0, '#a67044');
      g.addColorStop(0.5, '#8f5c34');
      g.addColorStop(1, '#6e4221');
      ctx.fillStyle = g;
      ctx.fillRect(0, y, 32, 7);
      px(ctx, 3, y + 2, '#472811', 2, 1.5);
      px(ctx, 27, y + 2, '#472811', 2, 1.5);
      px(ctx, 8, y + 4, 'rgba(71,40,17,0.28)', 14, 1);
    }
  } else if (tile === 'bridge_broken') {
    const wg = ctx.createLinearGradient(0, 0, 0, 32);
    wg.addColorStop(0, '#3383c9');
    wg.addColorStop(1, '#225999');
    ctx.fillStyle = wg;
    ctx.fillRect(0, 0, 32, 32);
    // Splintered broken planks
    px(ctx, 0, 3, '#7a4925', 10, 6);
    px(ctx, 0, 3, '#a67044', 9, 2);
    px(ctx, 21, 5, '#6e4221', 11, 6);
    px(ctx, 0, 21, '#8c5a32', 8, 6);
    px(ctx, 20, 20, '#7a4925', 12, 6);
    px(ctx, 21, 20, '#a67044', 10, 2);
    px(ctx, 11, 14, 'rgba(224,242,254,0.6)', 8, 2);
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
  const key = `hd_crop_${tilled}_${watered}_${seedId || 'none'}_${stage}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const [c, ctx] = makeCanvas(32, 32);

  if (tilled) {
    const soilTop = watered ? '#54321a' : '#8a5631';
    const soilBot = watered ? '#361e0e' : '#663c1e';
    const g = ctx.createLinearGradient(0, 2, 0, 30);
    g.addColorStop(0, soilTop);
    g.addColorStop(1, soilBot);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(2, 2, 28, 28, 4);
    ctx.fill();

    // Realistic 3D soil furrows
    for (const fy of [7, 14, 21]) {
      px(ctx, 4, fy, watered ? '#2a160a' : '#522f17', 24, 2);
      px(ctx, 4, fy + 2, watered ? '#694022' : '#9c663d', 24, 1.5);
    }
  }

  if (seedId && stage > 0) {
    if (stage === 1) {
      oval(ctx, 16, 22, 4, 2, 'rgba(0,0,0,0.2)');
      blade(ctx, 16, 22, 7, -3, '#22c55e');
      blade(ctx, 16, 22, 7, 3, '#4ade80');
      oval(ctx, 13, 15, 2.2, 1.3, '#4ade80');
      oval(ctx, 19, 15, 2.2, 1.3, '#22c55e');
    } else if (stage === 2) {
      oval(ctx, 16, 24, 6, 2.5, 'rgba(0,0,0,0.22)');
      blade(ctx, 16, 24, 11, -5, '#16a34a');
      blade(ctx, 16, 24, 12, 0, '#22c55e');
      blade(ctx, 16, 24, 11, 5, '#4ade80');
      oval(ctx, 11, 15, 3.2, 2, '#22c55e');
      oval(ctx, 21, 14, 3.2, 2, '#4ade80');
      oval(ctx, 16, 12, 3, 2, '#16a34a');
    } else if (stage === 3) {
      oval(ctx, 16, 25, 8, 3, 'rgba(0,0,0,0.26)');
      if (seedId === 'seed_carrot') {
        blade(ctx, 16, 15, 9, -5, '#15803d');
        blade(ctx, 16, 15, 10, 0, '#22c55e');
        blade(ctx, 16, 15, 9, 5, '#4ade80');
        // Shaded 3D carrot body peeking out
        const cg = ctx.createLinearGradient(12, 14, 20, 26);
        cg.addColorStop(0, '#fb923c');
        cg.addColorStop(1, '#c2410c');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.moveTo(11, 14);
        ctx.lineTo(21, 14);
        ctx.lineTo(17, 26);
        ctx.lineTo(15, 26);
        ctx.closePath();
        ctx.fill();
        px(ctx, 13, 16, '#fdba74', 2, 4);
      } else if (seedId === 'seed_wheat') {
        for (const ox of [9, 16, 23]) {
          blade(ctx, ox, 25, 16, ox === 9 ? -2 : ox === 23 ? 2 : 0, '#a16207');
          oval(ctx, ox, 10, 2.8, 5.5, '#eab308');
          oval(ctx, ox - 0.8, 9, 1.4, 3.5, '#fef08a');
        }
      } else if (seedId === 'seed_strawberry') {
        oval(ctx, 16, 16, 10, 7, '#166534');
        oval(ctx, 14, 14, 7, 5, '#22c55e');
        for (const [bx, by] of [
          [11, 18],
          [20, 17],
          [16, 21],
        ]) {
          oval(ctx, bx, by, 3.4, 3.8, '#dc2626');
          oval(ctx, bx - 1, by - 1, 1.3, 1.5, '#fda4af');
          px(ctx, bx, by + 1, '#fef08a', 1, 1);
        }
      } else {
        // Giant ribbed pumpkin
        const pg = ctx.createRadialGradient(14, 15, 2, 16, 18, 12);
        pg.addColorStop(0, '#fb923c');
        pg.addColorStop(0.7, '#ea580c');
        pg.addColorStop(1, '#9a3412');
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.ellipse(16, 19, 10.5, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(124,45,18,0.45)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(16, 19, 5, 7.8, 0, 0, Math.PI * 2);
        ctx.stroke();
        px(ctx, 14.5, 8, '#15803d', 3, 5);
        oval(ctx, 13, 16, 2, 1.5, 'rgba(255,255,255,0.28)');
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
  const key = `hd_char_${kind}_${dir}_${walkFrame}_${npcColors ? npcColors.shirt + npcColors.hat + npcColors.role : ''}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const [c, ctx] = makeCanvas(32, 40);
  const bob = walkFrame % 2 === 1 ? -1.5 : 0;

  // Soft ground contact shadow
  oval(ctx, 16, 37, 8.5, 3, 'rgba(0,0,0,0.32)');

  // Legs with natural stride + boots
  const leftLegY = walkFrame === 1 ? 27 : 29;
  const rightLegY = walkFrame === 2 ? 27 : 29;
  const pantsColor = kind === 'p1' ? '#243042' : kind === 'p2' ? '#5e4b43' : '#334155';
  const pantsShade = kind === 'p1' ? '#17202e' : kind === 'p2' ? '#44352f' : '#1e293b';

  px(ctx, 10, leftLegY, pantsColor, 5, 6);
  px(ctx, 13, leftLegY, pantsShade, 2, 6);
  px(ctx, 17, rightLegY, pantsColor, 5, 6);
  px(ctx, 20, rightLegY, pantsShade, 2, 6);

  // Shaded leather boots
  ctx.fillStyle = '#291d16';
  ctx.beginPath();
  ctx.roundRect(9.5, leftLegY + 4.5, 6, 3.5, 1.5);
  ctx.roundRect(16.5, rightLegY + 4.5, 6, 3.5, 1.5);
  ctx.fill();
  px(ctx, 10.5, leftLegY + 5, '#473428', 3, 1);
  px(ctx, 17.5, rightLegY + 5, '#473428', 3, 1);

  // Torso with rounded shoulder contour and fabric folds
  const shirt =
    kind === 'p1'
      ? '#5c3d2e'
      : kind === 'p2'
      ? '#f5ede4'
      : npcColors?.shirt || '#3b82f6';

  ctx.fillStyle = shirt;
  ctx.beginPath();
  ctx.roundRect(8, 18 + bob, 16, 12, 3);
  ctx.fill();
  // Soft shading on side/hem
  px(ctx, 8, 28 + bob, 'rgba(0,0,0,0.14)', 16, 2);

  if (kind === 'p1') {
    // Helio's dark backpack straps + chest shading
    px(ctx, 10, 18 + bob, '#1f2937', 2.5, 10);
    px(ctx, 19.5, 18 + bob, '#1f2937', 2.5, 10);
    px(ctx, 14, 21 + bob, 'rgba(255,255,255,0.08)', 4, 5);
  } else if (kind === 'p2') {
    // Lune's cream floral blouse + draped dusty-rose hijab chest fold
    oval(ctx, 10, 23 + bob, 1.4, 1.4, '#c49b80');
    oval(ctx, 21, 25 + bob, 1.4, 1.4, '#c49b80');
    oval(ctx, 12, 27 + bob, 1.2, 1.2, '#d8b49b');
    const hGrad = ctx.createLinearGradient(9, 17 + bob, 23, 25 + bob);
    hGrad.addColorStop(0, '#d8aca0');
    hGrad.addColorStop(1, '#b68476');
    ctx.fillStyle = hGrad;
    ctx.beginPath();
    ctx.moveTo(9, 17 + bob);
    ctx.lineTo(23, 17 + bob);
    ctx.quadraticCurveTo(16, 26 + bob, 9, 17 + bob);
    ctx.fill();
  } else if (npcColors?.role) {
    // NPC Apron / Vest details
    const apronCol =
      npcColors.role === 'seller'
        ? '#15803d'
        : npcColors.role === 'smith'
        ? '#451a03'
        : npcColors.role === 'chef'
        ? '#f8fafc'
        : npcColors.role === 'fisher'
        ? '#0369a1'
        : npcColors.role === 'rancher'
        ? '#a16207'
        : npcColors.role === 'hunter'
        ? '#365314'
        : '#4c1d95';
    ctx.fillStyle = apronCol;
    ctx.beginPath();
    ctx.roundRect(10.5, 20 + bob, 11, 9, 2);
    ctx.fill();
  }

  // Arms with natural swing
  const armSwing = walkFrame === 1 ? 2 : walkFrame === 2 ? -2 : 0;
  const skin = kind === 'p2' ? '#f4ceb4' : '#e5b694';
  const skinShade = kind === 'p2' ? '#ddb194' : '#cc9976';

  if (dir === 'left' || dir === 'right') {
    const ax = dir === 'left' ? 12 : 16;
    ctx.fillStyle = shirt;
    ctx.beginPath();
    ctx.roundRect(ax, 19 + bob + armSwing * 0.6, 4.5, 5.5, 2);
    ctx.fill();
    oval(ctx, ax + 2.2, 26 + bob + armSwing * 0.6, 2.2, 2.2, skin);
  } else {
    ctx.fillStyle = shirt;
    ctx.beginPath();
    ctx.roundRect(5.5, 19 + bob + armSwing * 0.6, 3.5, 5, 1.5);
    ctx.roundRect(23, 19 + bob - armSwing * 0.6, 3.5, 5, 1.5);
    ctx.fill();
    oval(ctx, 7.2, 25.5 + bob + armSwing * 0.6, 1.8, 1.9, skin);
    oval(ctx, 24.8, 25.5 + bob - armSwing * 0.6, 1.8, 1.9, skin);
  }

  // Sculpted Semi-Real Head & Neck
  px(ctx, 14, 16 + bob, skinShade, 4, 3);
  const headG = ctx.createRadialGradient(15, 9 + bob, 2, 16, 11 + bob, 9);
  headG.addColorStop(0, skin);
  headG.addColorStop(1, skinShade);
  ctx.fillStyle = headG;
  ctx.beginPath();
  ctx.roundRect(8.5, 4 + bob, 15, 13.5, 6);
  ctx.fill();

  if (kind === 'p1') {
    // Dark sideburns & back hair
    px(ctx, 8.5, 11 + bob, '#1c1917', 2, 4);
    px(ctx, 21.5, 11 + bob, '#1c1917', 2, 4);
    if (dir === 'up') {
      ctx.fillStyle = '#1c1917';
      ctx.beginPath();
      ctx.roundRect(8.5, 6 + bob, 15, 11, 5);
      ctx.fill();
    }
    // Red-and-white baseball cap with blue front logo
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.roundRect(8, 2 + bob, 16, 6, 4);
    ctx.fill();
    px(ctx, 13.5, 2.8 + bob, '#1d4ed8', 5, 2);
    // Maroon cap brim
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.roundRect(6.5, 6 + bob, 19, 3, 1.5);
    ctx.fill();
    if (dir === 'down') {
      px(ctx, 8.5, 8 + bob, 'rgba(69,10,10,0.45)', 15, 1.5);
    }
  } else if (kind === 'p2') {
    // Graceful draped dusty-rose hijab around face
    const hjG = ctx.createLinearGradient(7, 2 + bob, 25, 18 + bob);
    hjG.addColorStop(0, '#dfb5a8');
    hjG.addColorStop(1, '#b58476');
    ctx.fillStyle = hjG;
    ctx.beginPath();
    ctx.roundRect(6.5, 2.5 + bob, 19, 16, 7);
    ctx.fill();

    if (dir !== 'up') {
      ctx.fillStyle = headG;
      if (dir === 'left') {
        ctx.beginPath();
        ctx.roundRect(8, 5.5 + bob, 9.5, 10.5, 4.5);
        ctx.fill();
      } else if (dir === 'right') {
        ctx.beginPath();
        ctx.roundRect(14.5, 5.5 + bob, 9.5, 10.5, 4.5);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.roundRect(10, 5.5 + bob, 12, 10.5, 5);
        ctx.fill();
      }
    }
  } else {
    // NPC Hair & Hat
    ctx.fillStyle = '#292524';
    ctx.beginPath();
    ctx.roundRect(8.5, 3.5 + bob, 15, 6, 4);
    ctx.fill();
    if (dir === 'up') px(ctx, 8.5, 5 + bob, '#292524', 15, 11);

    const hat = npcColors?.hat || '#facc15';
    if (npcColors?.role === 'seller' || npcColors?.role === 'rancher') {
      oval(ctx, 16, 5.5 + bob, 12, 3, '#d97706');
      oval(ctx, 16, 3.5 + bob, 7.5, 3, '#facc15');
    } else if (npcColors?.role === 'chef') {
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.roundRect(9, 0.5 + bob, 14, 6, 3);
      ctx.fill();
      px(ctx, 9, 5 + bob, '#cbd5e1', 14, 1.5);
    } else {
      ctx.fillStyle = hat;
      ctx.beginPath();
      ctx.roundRect(8, 2.5 + bob, 16, 4.5, 2.5);
      ctx.fill();
    }
  }

  // Expressive Eyes with catchlight & soft cheek blush
  const drawEye = (ex: number, ey: number) => {
    px(ctx, ex, ey, '#1c1917', 2.2, 3);
    px(ctx, ex + 0.3, ey + 0.4, '#ffffff', 0.9, 0.9);
  };
  if (dir === 'down') {
    drawEye(11.5, 10.5 + bob);
    drawEye(18.3, 10.5 + bob);
    oval(ctx, 11, 13.5 + bob, 1.5, 0.9, kind === 'p2' ? 'rgba(244,114,182,0.45)' : 'rgba(225,112,85,0.22)');
    oval(ctx, 21, 13.5 + bob, 1.5, 0.9, kind === 'p2' ? 'rgba(244,114,182,0.45)' : 'rgba(225,112,85,0.22)');
    px(ctx, 15, 14.5 + bob, 'rgba(136,74,57,0.5)', 2, 1);
  } else if (dir === 'left') {
    drawEye(10.5, 10.5 + bob);
  } else if (dir === 'right') {
    drawEye(19.3, 10.5 + bob);
  }

  cache.set(key, c);
  return c;
}

export function getAnimalSprite(kind: AnimalKind, dir: Direction, frame: number): HTMLCanvasElement {
  const key = `hd_animal_${kind}_${dir}_${frame % 2}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const w = kind === 'giraffe' ? 40 : 32;
  const h = kind === 'giraffe' ? 52 : 32;
  const [c, ctx] = makeCanvas(w, h);
  const flip = dir === 'right';
  const step = frame % 2 === 0 ? 1 : -1;

  const rx = (x: number, pw = 0) => (flip ? w - x - pw : x);
  const fOval = (x: number, y: number, radX: number, radY: number, col: string) => {
    oval(ctx, flip ? w - x : x, y, radX, radY, col);
  };
  const fRect = (x: number, y: number, col: string, rw: number, rh: number) => {
    px(ctx, rx(x, rw), y, col, rw, rh);
  };

  if (kind === 'rabbit') {
    oval(ctx, 16, 27, 8, 2.8, 'rgba(0,0,0,0.24)');
    fRect(11 + step, 23, '#cbd5e1', 3, 4);
    fRect(18 - step, 23, '#cbd5e1', 3, 4);
    fOval(17, 20, 7, 5, '#f8fafc');
    fOval(17, 22, 6, 2.5, '#e2e8f0');
    fOval(10, 15, 4.8, 4.2, '#f1f5f9');
    fOval(24, 20, 2.4, 2.4, '#ffffff');
    // Long shaded ears
    fOval(11, 8, 1.5, 4.5, '#f8fafc');
    fOval(13.5, 8, 1.2, 4, '#fda4af');
    fOval(8.5, 14.5, 1.2, 1.2, '#1e293b');
    fOval(6, 16, 1, 0.8, '#fb7185');
  } else if (kind === 'chicken') {
    oval(ctx, 16, 27, 7, 2.5, 'rgba(0,0,0,0.24)');
    fRect(13 + step, 23, '#d97706', 2, 4);
    fRect(18 - step, 23, '#d97706', 2, 4);
    fOval(17, 19, 6.5, 5, '#b45309');
    fOval(17, 17.5, 5, 3.2, '#d97706');
    fOval(10.5, 13, 4, 3.8, '#f59e0b');
    fOval(11, 8, 2, 1.6, '#ef4444');
    fRect(5.5, 13, '#facc15', 2.5, 1.8);
    fOval(9.5, 12.5, 1, 1, '#1e293b');
  } else if (kind === 'sheep') {
    oval(ctx, 16, 27.5, 10, 3, 'rgba(0,0,0,0.26)');
    fRect(10 + step, 22, '#1e293b', 3, 5.5);
    fRect(20 - step, 22, '#1e293b', 3, 5.5);
    // Fluffy layered wool tufts
    fOval(17, 17, 9, 7, '#e2e8f0');
    fOval(14, 14, 5, 4.5, '#f8fafc');
    fOval(20, 14, 5, 4.5, '#f8fafc');
    fOval(17, 18, 6, 4.5, '#ffffff');
    // Dark face & ears
    fOval(7.5, 16, 4, 4.2, '#334155');
    fOval(9, 13.5, 2.2, 1.2, '#1e293b');
    fOval(6.2, 15.2, 1, 1, '#ffffff');
  } else if (kind === 'cow') {
    oval(ctx, 16, 28, 11.5, 3, 'rgba(0,0,0,0.28)');
    fRect(9 + step, 22, '#334155', 3, 6);
    fRect(21 - step, 22, '#334155', 3, 6);
    fOval(17.5, 17.5, 9.5, 6.5, '#f8fafc');
    fOval(17.5, 21.5, 8.5, 2.5, '#cbd5e1');
    // Spots
    fOval(14, 15.5, 3.2, 2.5, '#1e293b');
    fOval(21, 18, 2.8, 2.2, '#1e293b');
    // Head + pink snout + horns
    fOval(7.5, 15, 4.6, 4.8, '#e2e8f0');
    fOval(5.8, 17.5, 3, 2, '#fda4af');
    fRect(6, 9, '#d4d4d8', 2, 2.5);
    fRect(9.5, 9, '#d4d4d8', 2, 2.5);
    fOval(6.8, 14, 1.1, 1.1, '#1e293b');
  } else if (kind === 'deer') {
    oval(ctx, 16, 28, 9, 2.8, 'rgba(0,0,0,0.24)');
    fRect(10 + step, 20, '#854d27', 2.5, 8);
    fRect(20 - step, 20, '#854d27', 2.5, 8);
    fOval(17, 17.5, 8, 4.5, '#b47440');
    fOval(15, 16, 1.2, 1.1, '#fef3c7');
    fOval(19, 17, 1.2, 1.1, '#fef3c7');
    fRect(8.5, 10, '#c48652', 4, 8);
    fOval(8.5, 10, 4, 3.2, '#c48652');
    // Antlers
    fRect(8.5, 3, '#fef3c7', 1.8, 5.5);
    fRect(10, 5, '#fef3c7', 3.5, 1.5);
    fOval(6.5, 9.5, 1, 1, '#1e293b');
  } else if (kind === 'boar') {
    oval(ctx, 16, 28, 11, 3, 'rgba(0,0,0,0.28)');
    fRect(9 + step, 22, '#29201c', 3, 6);
    fRect(20 - step, 22, '#29201c', 3, 6);
    fOval(17.5, 18, 9.5, 6.2, '#44352f');
    fOval(17, 13.5, 7, 2.2, '#29201c');
    fOval(7.5, 17.5, 4.5, 4.2, '#57433b');
    fOval(4.2, 19, 2.4, 2, '#fca5a5');
    fRect(5, 18, '#f8fafc', 1.8, 3);
    fOval(6.8, 16, 1.1, 1.1, '#ef4444');
  } else if (kind === 'giraffe') {
    oval(ctx, 20, 48, 12, 3.5, 'rgba(0,0,0,0.28)');
    fRect(12 + step, 34, '#d97706', 3.5, 14);
    fRect(24 - step, 34, '#d97706', 3.5, 14);
    fOval(21, 30, 10, 6.5, '#f6c453');
    // Long graceful neck
    fRect(10, 9, '#f6c453', 5.5, 22);
    fOval(10.5, 9, 5.2, 3.6, '#f6c453');
    // Ossicones
    fRect(11.5, 3.5, '#78350f', 1.8, 3.5);
    fRect(14, 4, '#78350f', 1.8, 3);
    // Reticulated giraffe patches
    for (const [pxX, pxY] of [
      [11, 14],
      [12.5, 21],
      [17, 28],
      [23, 29],
      [20, 32],
    ]) {
      fOval(pxX, pxY, 2, 1.7, '#92400e');
    }
    fOval(8, 8.5, 1.2, 1.2, '#1e293b');
  }

  cache.set(key, c);
  return c;
}

export function getResourceSprite(kind: ResourceKind): HTMLCanvasElement {
  const key = `hd_res_${kind}`;
  const hit = cache.get(key);
  if (hit) return hit;

  if (kind === 'tree') {
    const [c, ctx] = makeCanvas(48, 56);
    oval(ctx, 24, 51, 15, 4.5, 'rgba(0,0,0,0.28)');
    // Textured trunk with root flare
    const tg = ctx.createLinearGradient(18, 30, 30, 50);
    tg.addColorStop(0, '#854d0e');
    tg.addColorStop(1, '#522c09');
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.moveTo(19, 28);
    ctx.lineTo(29, 28);
    ctx.lineTo(31, 51);
    ctx.lineTo(17, 51);
    ctx.closePath();
    ctx.fill();
    px(ctx, 21, 34, '#a16207', 2, 14);

    // Volumetric multi-lobed canopy with sunlit highlight
    const blobs = [
      { x: 24, y: 27, rx: 17, ry: 12, col: '#14532d' },
      { x: 16, y: 22, rx: 11, ry: 9, col: '#166534' },
      { x: 32, y: 22, rx: 11, ry: 9, col: '#15803d' },
      { x: 24, y: 15, rx: 14, ry: 10, col: '#16a34a' },
      { x: 20, y: 11, rx: 9, ry: 6, col: '#22c55e' },
      { x: 18, y: 9, rx: 5, ry: 3.5, col: '#4ade80' },
    ];
    for (const b of blobs) oval(ctx, b.x, b.y, b.rx, b.ry, b.col);
    cache.set(key, c);
    return c;
  }

  if (kind === 'pine_tree') {
    const [c, ctx] = makeCanvas(48, 56);
    oval(ctx, 24, 51, 13, 4, 'rgba(0,0,0,0.28)');
    px(ctx, 20, 36, '#4a2810', 8, 15);
    px(ctx, 22, 36, '#713f12', 3, 15);

    const tiers = [
      { y: 38, w: 20, h: 15, col: '#14532d', hi: '#166534' },
      { y: 29, w: 17, h: 14, col: '#166534', hi: '#15803d' },
      { y: 20, w: 13, h: 13, col: '#15803d', hi: '#22c55e' },
      { y: 11, w: 9, h: 11, col: '#22c55e', hi: '#4ade80' },
    ];
    for (const t of tiers) {
      ctx.fillStyle = t.col;
      ctx.beginPath();
      ctx.moveTo(24, t.y - t.h);
      ctx.lineTo(24 + t.w, t.y);
      ctx.lineTo(24 - t.w, t.y);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = t.hi;
      ctx.beginPath();
      ctx.moveTo(24, t.y - t.h);
      ctx.lineTo(24, t.y);
      ctx.lineTo(24 - t.w + 2, t.y);
      ctx.closePath();
      ctx.fill();
    }
    cache.set(key, c);
    return c;
  }

  const [c, ctx] = makeCanvas(32, 32);
  if (kind === 'bush') {
    oval(ctx, 16, 26, 11, 3.2, 'rgba(0,0,0,0.24)');
    oval(ctx, 16, 18, 11, 8, '#14532d');
    oval(ctx, 12, 15, 7, 6, '#166534');
    oval(ctx, 20, 16, 7, 5.5, '#15803d');
    oval(ctx, 15, 12, 6.5, 4.5, '#22c55e');
    for (const [bx, by] of [
      [10, 17],
      [21, 15],
      [15, 19],
      [18, 12],
    ]) {
      oval(ctx, bx, by, 1.8, 1.8, '#e11d48');
      oval(ctx, bx - 0.5, by - 0.5, 0.7, 0.7, '#fecdd3');
    }
  } else if (kind === 'rock' || kind === 'iron_ore') {
    oval(ctx, 16, 27, 11, 3.2, 'rgba(0,0,0,0.26)');
    const rg = ctx.createLinearGradient(6, 8, 26, 26);
    rg.addColorStop(0, '#94a3b8');
    rg.addColorStop(0.6, '#64748b');
    rg.addColorStop(1, '#475569');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(6, 25);
    ctx.lineTo(5, 16);
    ctx.lineTo(12, 8);
    ctx.lineTo(22, 9);
    ctx.lineTo(27, 18);
    ctx.lineTo(25, 25);
    ctx.closePath();
    ctx.fill();

    // Faceted highlights
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.moveTo(12, 8);
    ctx.lineTo(20, 10);
    ctx.lineTo(14, 15);
    ctx.lineTo(7, 15);
    ctx.closePath();
    ctx.fill();

    if (kind === 'iron_ore') {
      for (const [ox, oy] of [
        [10, 18],
        [20, 14],
        [16, 21],
      ]) {
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.moveTo(ox, oy - 3);
        ctx.lineTo(ox + 3, oy);
        ctx.lineTo(ox, oy + 3);
        ctx.lineTo(ox - 3, oy);
        ctx.closePath();
        ctx.fill();
        px(ctx, ox - 1, oy - 1, '#e0f2fe', 1.5, 1.5);
      }
    }
  } else {
    // Shaded Treasure Chest
    oval(ctx, 16, 27, 11, 3, 'rgba(0,0,0,0.28)');
    ctx.fillStyle = '#78350f';
    ctx.beginPath();
    ctx.roundRect(5, 10, 22, 16, 3);
    ctx.fill();
    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.roundRect(5, 10, 22, 7, 3);
    ctx.fill();
    px(ctx, 5, 16, '#facc15', 22, 2);
    px(ctx, 14, 14, '#fef08a', 4, 6);
  }

  cache.set(key, c);
  return c;
}

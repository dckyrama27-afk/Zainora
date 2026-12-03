import React, { useEffect, useRef } from 'react';
import { sound } from '../game/audio';
import { ITEMS, SEED_ORDER, TOOL_LIST } from '../game/items';
import {
  getAnimalSprite,
  getCharacterSprite,
  getCropPlotSprite,
  getResourceSprite,
  getTileSprite,
} from '../game/sprites';
import {
  Animal,
  AnimalKind,
  BuildPlot,
  CameraMode,
  CameraZoomMode,
  CropPlot,
  FloatingText,
  GameScreenState,
  ItemId,
  LivePlayerSync,
  NPC,
  Particle,
  Player,
  Projectile,
  QuestObjective,
  RepairSite,
  ResourceNode,
  SharedHouse,
  Signpost,
  TileType,
  ToolType,
  ToolUpgrades,
  WeatherType,
} from '../game/types';
import { getZoneName, MAP_COLS, MAP_ROWS, TILE_SIZE } from '../game/worldData';

export interface WorldRefState {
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
  p1: Player;
  p2: Player;
  projectiles: Projectile[];
  particles: Particle[];
  floatingTexts: FloatingText[];
  timeOfDay: number; // 0..1
  dayCount: number;
  weather: WeatherType;
  weatherTimer: number;
}

export interface HudSnapshot {
  p1Tool: ToolType;
  p2Tool: ToolType;
  p1Seed: ItemId;
  p2Seed: ItemId;
  p1Water: number;
  p2Water: number;
  p1Energy: number;
  p2Energy: number;
  p1Hunger: number;
  p2Hunger: number;
  p1Hint: string;
  p2Hint: string;
  p1Fishing: string | null;
  p2Fishing: string | null;
  p1Pos: { tx: number; ty: number };
  p2Pos: { tx: number; ty: number };
  zoneNameP1: string;
  zoneNameP2: string;
  tamedCount: number;
  builtIds: string[];
  repairedIds: string[];
  houseStage: number;
  dayCount: number;
  timeOfDay: number;
  weather: WeatherType;
  isSplitActive: boolean;
}

export interface VirtualInputState {
  dx: number;
  dy: number;
}

interface GameCanvasProps {
  worldRef: React.MutableRefObject<WorldRefState>;
  screenState: GameScreenState;
  cameraMode: CameraMode;
  cameraZoom: CameraZoomMode;
  p2AutoBot: boolean;
  localControlSlot: 1 | 2;
  hasRemotePartner: boolean;
  remotePartnerRef: React.MutableRefObject<LivePlayerSync | null>;
  virtualMoveRef: React.MutableRefObject<VirtualInputState>;
  canvasActionsRef: React.MutableRefObject<{
    triggerAction: (slot: 1 | 2, interactOnly?: boolean) => void;
    cycleTool: (slot: 1 | 2) => void;
  } | null>;
  p1Inventory: Partial<Record<ItemId, number>>;
  p2Inventory: Partial<Record<ItemId, number>>;
  p1Upgrades: ToolUpgrades;
  p2Upgrades: ToolUpgrades;
  onAddItem: (playerId: 1 | 2, id: ItemId, qty: number) => void;
  onConsumeItem: (playerId: 1 | 2, id: ItemId, qty: number) => boolean;
  onEarnCoins: (playerId: 1 | 2, amount: number, sourceLabel?: string) => void;
  onUpdateQuestProgress: (category: QuestObjective['category'], amount: number, absoluteValue?: number) => void;
  onOpenNpc: (playerId: 1 | 2, npc: NPC) => void;
  onOpenHouseModal: (playerId: 1 | 2) => void;
  onOpenCookingModal: (playerId: 1 | 2) => void;
  onHudSync: (snap: HudSnapshot) => void;
  onNotify: (text: string, tone?: 'gold' | 'green' | 'rose' | 'sky') => void;
  onPushLocalState: (slot: 1 | 2) => void;
}

const ANIMAL_LABELS: Record<AnimalKind, string> = {
  rabbit: 'Kelinci',
  chicken: 'Ayam',
  deer: 'Rusa',
  boar: 'Babi Hutan',
  sheep: 'Domba',
  cow: 'Sapi',
  giraffe: 'Jerapah',
};

const TAMEABLE_KINDS = new Set<AnimalKind>(['rabbit', 'chicken', 'deer', 'sheep', 'cow']);

export const GameCanvas: React.FC<GameCanvasProps> = ({
  worldRef,
  screenState,
  cameraMode,
  cameraZoom,
  p2AutoBot,
  localControlSlot,
  hasRemotePartner,
  remotePartnerRef,
  virtualMoveRef,
  canvasActionsRef,
  p1Inventory,
  p2Inventory,
  p1Upgrades,
  p2Upgrades,
  onAddItem,
  onConsumeItem,
  onEarnCoins,
  onUpdateQuestProgress,
  onOpenNpc,
  onOpenHouseModal,
  onOpenCookingModal,
  onHudSync,
  onNotify,
  onPushLocalState,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const keysRef = useRef<Set<string>>(new Set());

  const propsRef = useRef({
    screenState,
    cameraMode,
    cameraZoom,
    p2AutoBot,
    localControlSlot,
    hasRemotePartner,
    p1Inventory,
    p2Inventory,
    p1Upgrades,
    p2Upgrades,
    onAddItem,
    onConsumeItem,
    onEarnCoins,
    onUpdateQuestProgress,
    onOpenNpc,
    onOpenHouseModal,
    onOpenCookingModal,
    onHudSync,
    onNotify,
    onPushLocalState,
  });

  propsRef.current = {
    screenState,
    cameraMode,
    cameraZoom,
    p2AutoBot,
    localControlSlot,
    hasRemotePartner,
    p1Inventory,
    p2Inventory,
    p1Upgrades,
    p2Upgrades,
    onAddItem,
    onConsumeItem,
    onEarnCoins,
    onUpdateQuestProgress,
    onOpenNpc,
    onOpenHouseModal,
    onOpenCookingModal,
    onHudSync,
    onNotify,
    onPushLocalState,
  };

  function addFloatText(x: number, y: number, text: string, color = '#fef08a') {
    worldRef.current.floatingTexts.push({
      id: `${Date.now()}_${Math.random()}`,
      x,
      y,
      text,
      color,
      life: 1.35,
      maxLife: 1.35,
    });
  }

  function spawnParticles(x: number, y: number, color: string, count = 8, speed = 75) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.3 + Math.random() * 0.7) * speed;
      worldRef.current.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 16,
        color,
        size: 3 + Math.floor(Math.random() * 3),
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
      });
    }
  }

  function cycleTool(p: Player) {
    if (p.fishing.active) return;
    const idx = TOOL_LIST.findIndex((t) => t.id === p.tool);
    const next = TOOL_LIST[(idx + 1) % TOOL_LIST.length];
    p.tool = next.id;
    addFloatText(p.x + TILE_SIZE * 0.5, p.y - 10, next.label, '#e2e8f0');
  }

  function cycleSeed(p: Player) {
    const idx = SEED_ORDER.indexOf(p.selectedSeed);
    const next = SEED_ORDER[(idx + 1) % SEED_ORDER.length];
    p.selectedSeed = next;
    addFloatText(p.x + TILE_SIZE * 0.5, p.y - 10, ITEMS[next].name, '#fde047');
  }

  function getFacingTile(p: Player, distTiles = 1): { tx: number; ty: number } {
    const cx = p.x + TILE_SIZE * 0.5;
    const cy = p.y + TILE_SIZE * 0.55;
    let dx = 0;
    let dy = 0;
    if (p.dir === 'left') dx = -1;
    if (p.dir === 'right') dx = 1;
    if (p.dir === 'up') dy = -1;
    if (p.dir === 'down') dy = 1;
    return {
      tx: Math.floor((cx + dx * TILE_SIZE * distTiles) / TILE_SIZE),
      ty: Math.floor((cy + dy * TILE_SIZE * distTiles) / TILE_SIZE),
    };
  }

  function findNearbyNpc(p: Player): NPC | null {
    const px = p.x + TILE_SIZE * 0.5;
    const py = p.y + TILE_SIZE * 0.5;
    let best: NPC | null = null;
    let bestD = TILE_SIZE * 2.1;
    for (const npc of worldRef.current.npcs) {
      const d = Math.hypot(npc.x + TILE_SIZE * 0.5 - px, npc.y + TILE_SIZE * 0.5 - py);
      if (d < bestD) {
        bestD = d;
        best = npc;
      }
    }
    return best;
  }

  function isNearSharedHouse(p: Player): boolean {
    const h = worldRef.current.sharedHouse;
    const px = (p.x + TILE_SIZE * 0.5) / TILE_SIZE;
    const py = (p.y + TILE_SIZE * 0.5) / TILE_SIZE;
    const cx = Math.max(h.tx, Math.min(px, h.tx + h.widthTiles));
    const cy = Math.max(h.ty, Math.min(py, h.ty + h.heightTiles));
    return Math.hypot(px - cx, py - cy) <= 1.75;
  }

  function findNearbyBuildPlot(p: Player): BuildPlot | null {
    const px = (p.x + TILE_SIZE * 0.5) / TILE_SIZE;
    const py = (p.y + TILE_SIZE * 0.5) / TILE_SIZE;
    for (const bp of worldRef.current.buildPlots) {
      const cx = Math.max(bp.tx, Math.min(px, bp.tx + bp.widthTiles));
      const cy = Math.max(bp.ty, Math.min(py, bp.ty + bp.heightTiles));
      if (Math.hypot(px - cx, py - cy) <= 1.65) {
        return bp;
      }
    }
    return null;
  }

  function findNearbyRepairSite(p: Player): RepairSite | null {
    const px = (p.x + TILE_SIZE * 0.5) / TILE_SIZE;
    const py = (p.y + TILE_SIZE * 0.5) / TILE_SIZE;
    for (const site of worldRef.current.repairSites) {
      if (site.repaired) continue;
      const closestX = Math.max(site.tx, Math.min(px, site.tx + site.widthTiles));
      const closestY = Math.max(site.ty, Math.min(py, site.ty + site.heightTiles));
      if (Math.hypot(px - closestX, py - closestY) <= 1.7) {
        return site;
      }
    }
    return null;
  }

  function findNearbyWildTameable(p: Player): Animal | null {
    const px = p.x + TILE_SIZE * 0.5;
    const py = p.y + TILE_SIZE * 0.5;
    let best: Animal | null = null;
    let bestD = TILE_SIZE * 1.65;
    for (const a of worldRef.current.animals) {
      if (a.tamed || a.friendly || !TAMEABLE_KINDS.has(a.kind)) continue;
      const d = Math.hypot(a.x + 16 - px, a.y + 16 - py);
      if (d < bestD) {
        bestD = d;
        best = a;
      }
    }
    return best;
  }

  function awardHuntingLoot(owner: Player, a: Animal) {
    const pr = propsRef.current;
    owner.stats.animalsHunted += 1;
    pr.onUpdateQuestProgress('berburu', 1);

    if (a.kind === 'rabbit') {
      pr.onAddItem(owner.id, 'meat_rabbit', 1);
      addFloatText(a.x + 16, a.y, '+1 Daging Kelinci', '#fca5a5');
    } else if (a.kind === 'chicken') {
      pr.onAddItem(owner.id, 'feather', 2);
      pr.onAddItem(owner.id, 'meat_rabbit', 1);
      addFloatText(a.x + 16, a.y, '+2 Bulu, +1 Daging', '#fde68a');
    } else if (a.kind === 'deer') {
      pr.onAddItem(owner.id, 'pelt_leather', 2);
      pr.onAddItem(owner.id, 'meat_rabbit', 1);
      addFloatText(a.x + 16, a.y, '+2 Kulit, +1 Daging', '#fdba74');
    } else if (a.kind === 'sheep') {
      pr.onAddItem(owner.id, 'wool', 2);
      pr.onAddItem(owner.id, 'meat_rabbit', 1);
      addFloatText(a.x + 16, a.y, '+2 Wol, +1 Daging', '#f1f5f9');
    } else if (a.kind === 'cow') {
      pr.onAddItem(owner.id, 'pelt_leather', 2);
      pr.onAddItem(owner.id, 'meat_boar', 1);
      addFloatText(a.x + 16, a.y, '+2 Kulit, +1 Daging', '#fca5a5');
    } else if (a.kind === 'boar') {
      pr.onAddItem(owner.id, 'meat_boar', 2);
      pr.onAddItem(owner.id, 'pelt_leather', 1);
      addFloatText(a.x + 16, a.y, '+2 Daging Babi, +1 Kulit', '#f87171');
    }

    sound.playCoin();
    a.hp = a.maxHp;
    a.x = a.homeX + (Math.random() - 0.5) * 80;
    a.y = a.homeY + (Math.random() - 0.5) * 80;
    a.state = 'idle';
    a.stateTimer = 2.5;
  }

  function performPlayerAction(p: Player, preferInteract: boolean) {
    const w = worldRef.current;
    const pr = propsRef.current;
    const inv = p.id === 1 ? pr.p1Inventory : pr.p2Inventory;
    const upg = p.id === 1 ? pr.p1Upgrades : pr.p2Upgrades;

    if (p.actionCooldown > 0) return;

    // 1. Fishing reel-in or cancel
    if (p.fishing.active) {
      if (p.fishing.phase === 'biting') {
        p.fishing.active = false;
        sound.playFishCatch();
        const pierBonus = w.repairSites.find((s) => s.id === 'repair_pier')?.repaired ? 0.15 : 0;
        const rainBonus = w.weather === 'hujan' ? 0.1 : 0;
        const rodBonus = (upg.rodLevel - 1) * 0.12;
        const roll = Math.random() + pierBonus + rainBonus + rodBonus;
        let caught: ItemId = 'fish_catfish';
        if (roll > 1.08) caught = 'treasure_pearl';
        else if (roll > 0.88) caught = 'fish_shrimp';
        else if (roll > 0.68) caught = 'fish_snapper';
        else if (roll > 0.38) caught = 'fish_goldfish';

        pr.onAddItem(p.id, caught, 1);
        p.stats.fishCaught += 1;
        const gazeboBuilt = w.buildPlots.some((bp) => bp.id === 'build_gazebo' && bp.built);
        p.energy = gazeboBuilt
          ? Math.min(100, p.energy + 4)
          : Math.max(0, p.energy - 2);
        pr.onUpdateQuestProgress('memancing', 1);
        spawnParticles(p.fishing.bobberX, p.fishing.bobberY, '#38bdf8', 12, 90);
        addFloatText(p.x + 16, p.y - 10, `+1 ${ITEMS[caught].name}!`, '#38bdf8');
      } else {
        p.fishing.active = false;
        addFloatText(p.x + 16, p.y - 10, 'Kail ditarik', '#94a3b8');
      }
      p.actionCooldown = 0.25;
      return;
    }

    // 2. NPC interaction
    const nearbyNpc = findNearbyNpc(p);
    if (nearbyNpc && preferInteract) {
      pr.onOpenNpc(p.id, nearbyNpc);
      p.actionCooldown = 0.25;
      return;
    }

    // 3. Built Kitchen interaction -> Cooking & Eating modal
    const nearPlot = findNearbyBuildPlot(p);
    if (nearPlot && nearPlot.built && nearPlot.kind === 'kitchen' && preferInteract) {
      pr.onOpenCookingModal(p.id);
      p.actionCooldown = 0.25;
      return;
    }

    // 4. Shared Home interaction (renovate or rest!)
    if (isNearSharedHouse(p) && (preferInteract || p.tool === 'hammer')) {
      pr.onOpenHouseModal(p.id);
      p.actionCooldown = 0.28;
      return;
    }

    // 5. Wild Animal Taming (Interact with Carrot / Seed Carrot!)
    const tameTarget = findNearbyWildTameable(p);
    if (tameTarget && preferInteract) {
      const hasCarrot = (inv.crop_carrot || 0) >= 1;
      const hasSeedCarrot =
        (tameTarget.kind === 'rabbit' || tameTarget.kind === 'chicken') &&
        (inv.seed_carrot || 0) >= 1;

      if (hasCarrot || hasSeedCarrot) {
        pr.onConsumeItem(p.id, hasCarrot ? 'crop_carrot' : 'seed_carrot', 1);
        tameTarget.tamed = true;
        tameTarget.friendly = true;
        tameTarget.habitat = 'village_pen';
        tameTarget.state = 'idle';
        tameTarget.produceTimer = 14 + Math.random() * 8;

        const isSmall = tameTarget.kind === 'rabbit' || tameTarget.kind === 'chicken';
        const coopPlot = w.buildPlots.find((bp) => bp.id === 'build_coop');
        const barnPlot = w.buildPlots.find((bp) => bp.id === 'build_barn');
        const targetPen = isSmall ? coopPlot : barnPlot;
        const penX = targetPen
          ? (targetPen.tx + targetPen.widthTiles / 2) * TILE_SIZE
          : (isSmall ? 35 : 46) * TILE_SIZE;
        const penY = targetPen
          ? (targetPen.ty + targetPen.heightTiles + 0.3) * TILE_SIZE
          : 40 * TILE_SIZE;

        spawnParticles(tameTarget.x + 16, tameTarget.y + 16, '#fb7185', 14, 90);
        tameTarget.homeX = penX;
        tameTarget.homeY = penY;
        tameTarget.x = penX + (Math.random() - 0.5) * 28;
        tameTarget.y = penY + (Math.random() - 0.5) * 20;
        spawnParticles(tameTarget.x + 16, tameTarget.y + 16, '#fde047', 12, 80);

        sound.playQuestClaim();
        pr.onUpdateQuestProgress('ternak', 1);
        const label = ANIMAL_LABELS[tameTarget.kind];
        pr.onNotify(`${p.name} menjinakkan ${label} ke kandang desa!`, 'green');
        addFloatText(p.x + 16, p.y - 16, `${label} Dijinakkan!`, '#f472b6');
      } else {
        addFloatText(p.x + 16, p.y - 14, 'Butuh Wortel untuk menjinakkan!', '#fde047');
      }
      p.actionCooldown = 0.32;
      return;
    }

    // 6. Open Coin Chest
    const chest = w.resources.find(
      (r) =>
        r.kind === 'coin_chest' &&
        r.respawnTimer <= 0 &&
        Math.hypot(r.tx * TILE_SIZE - p.x, r.ty * TILE_SIZE - p.y) < TILE_SIZE * 1.6
    );
    if (chest) {
      chest.respawnTimer = 99999;
      sound.playQuestClaim();
      pr.onEarnCoins(p.id, 95, `Peti Harta (${p.name})`);
      spawnParticles(chest.tx * TILE_SIZE + 16, chest.ty * TILE_SIZE + 16, '#facc15', 16, 110);
      addFloatText(chest.tx * TILE_SIZE + 16, chest.ty * TILE_SIZE, '+95 Koin!', '#facc15');
      p.actionCooldown = 0.3;
      return;
    }

    // 7. Build Plots (Kandang Ayam, Kandang Ternak, Dapur, Lapak, Gazebo)
    if (nearPlot && !nearPlot.built && (p.tool === 'hammer' || preferInteract)) {
      const missing: string[] = [];
      for (const [itemKey, req] of Object.entries(nearPlot.cost)) {
        const id = itemKey as ItemId;
        const have = inv[id] || 0;
        if (have < (req || 0)) {
          missing.push(`${(req || 0) - have} ${ITEMS[id].name}`);
        }
      }
      if (missing.length > 0) {
        addFloatText(p.x + 16, p.y - 14, `Kurang: ${missing.join(', ')}`, '#fca5a5');
        p.actionCooldown = 0.35;
        return;
      }

      p.swingTimer = 0.22;
      p.energy = Math.max(0, p.energy - 3);
      sound.playHammer();
      const stepPower = 35 + (upg.hammerLevel - 1) * 32;
      nearPlot.progress = Math.min(100, nearPlot.progress + stepPower);
      spawnParticles(
        (nearPlot.tx + nearPlot.widthTiles / 2) * TILE_SIZE,
        (nearPlot.ty + nearPlot.heightTiles / 2) * TILE_SIZE,
        '#38bdf8',
        10,
        90
      );

      if (nearPlot.progress >= 100) {
        for (const [itemKey, req] of Object.entries(nearPlot.cost)) {
          pr.onConsumeItem(p.id, itemKey as ItemId, req || 0);
        }
        nearPlot.built = true;
        // Make back rows solid so front edge remains interactive
        for (let y = nearPlot.ty; y < nearPlot.ty + nearPlot.heightTiles - 1; y++) {
          for (let x = nearPlot.tx; x < nearPlot.tx + nearPlot.widthTiles; x++) {
            w.solidMap[y][x] = true;
          }
        }
        p.stats.structuresRepaired += 1;
        sound.playRepairComplete();
        pr.onNotify(`${nearPlot.name} selesai dibangun! ${nearPlot.benefit}`, 'green');
        addFloatText(p.x + 16, p.y - 18, `${nearPlot.name} Jadi!`, '#4ade80');
      } else {
        addFloatText(p.x + 16, p.y - 12, `Membangun ${Math.round(nearPlot.progress)}%`, '#7dd3fc');
      }
      p.actionCooldown = 0.22;
      return;
    }

    // 8. Repairable Landmarks
    const repairSite = findNearbyRepairSite(p);
    if (repairSite && (p.tool === 'hammer' || preferInteract)) {
      const missing: string[] = [];
      for (const [itemKey, req] of Object.entries(repairSite.cost)) {
        const id = itemKey as ItemId;
        const have = inv[id] || 0;
        if (have < (req || 0)) {
          missing.push(`${(req || 0) - have} ${ITEMS[id].name}`);
        }
      }
      if (missing.length > 0) {
        addFloatText(p.x + 16, p.y - 14, `Kurang: ${missing.join(', ')}`, '#fca5a5');
        p.actionCooldown = 0.35;
        return;
      }

      p.swingTimer = 0.22;
      p.energy = Math.max(0, p.energy - 3);
      sound.playHammer();
      const stepPower = 35 + (upg.hammerLevel - 1) * 32;
      repairSite.progress = Math.min(100, repairSite.progress + stepPower);
      spawnParticles(
        (repairSite.tx + repairSite.widthTiles / 2) * TILE_SIZE,
        (repairSite.ty + repairSite.heightTiles / 2) * TILE_SIZE,
        '#fbbf24',
        10,
        95
      );

      if (repairSite.progress >= 100) {
        for (const [itemKey, req] of Object.entries(repairSite.cost)) {
          pr.onConsumeItem(p.id, itemKey as ItemId, req || 0);
        }
        repairSite.repaired = true;
        if (repairSite.kind === 'bridge') {
          for (let y = 29; y <= 30; y++) {
            for (let x = 58; x <= 63; x++) {
              w.tiles[y][x] = 'bridge_ok';
              w.solidMap[y][x] = false;
            }
          }
        }
        p.stats.structuresRepaired += 1;
        sound.playRepairComplete();
        pr.onEarnCoins(p.id, repairSite.coinReward, `Perbaikan ${repairSite.name}`);
        pr.onUpdateQuestProgress('memperbaiki', 1);
        pr.onNotify(`${repairSite.name} selesai diperbaiki oleh ${p.name}!`, 'gold');
        addFloatText(p.x + 16, p.y - 18, `Selesai! +${repairSite.coinReward} Koin`, '#4ade80');
      } else {
        addFloatText(p.x + 16, p.y - 12, `Perbaikan ${Math.round(repairSite.progress)}%`, '#fbbf24');
      }
      p.actionCooldown = 0.22;
      return;
    }

    // 9. Facing Crop Plot (quick harvest on Interact or Hoe)
    const { tx, ty } = getFacingTile(p, 0.9);
    const selfTx = Math.floor((p.x + TILE_SIZE * 0.5) / TILE_SIZE);
    const selfTy = Math.floor((p.y + TILE_SIZE * 0.6) / TILE_SIZE);
    const plot =
      w.cropPlots.find((c) => c.tx === tx && c.ty === ty) ||
      w.cropPlots.find((c) => c.tx === selfTx && c.ty === selfTy);

    if (plot && plot.stage === 3 && plot.seedId) {
      const cropId = ITEMS[plot.seedId].seedCropId || 'crop_carrot';
      const yieldQty = upg.hoeLevel >= 3 ? 2 : 1;
      pr.onAddItem(p.id, cropId, yieldQty);
      p.stats.cropsHarvested += yieldQty;
      p.energy = Math.max(0, p.energy - 2);
      pr.onUpdateQuestProgress('bertani', yieldQty);
      sound.playCoin();
      spawnParticles(plot.tx * TILE_SIZE + 16, plot.ty * TILE_SIZE + 16, ITEMS[cropId].color, 10, 80);
      addFloatText(plot.tx * TILE_SIZE + 16, plot.ty * TILE_SIZE, `+${yieldQty} ${ITEMS[cropId].name}`, '#4ade80');
      plot.seedId = null;
      plot.progress = 0;
      plot.stage = 0;
      plot.watered = false;
      p.swingTimer = 0.2;
      p.actionCooldown = 0.2;
      return;
    }

    if (nearbyNpc && !preferInteract && p.tool !== 'spear') {
      const d = Math.hypot(nearbyNpc.x - p.x, nearbyNpc.y - p.y);
      if (d < TILE_SIZE * 1.4 && !plot) {
        pr.onOpenNpc(p.id, nearbyNpc);
        p.actionCooldown = 0.25;
        return;
      }
    }

    p.swingTimer = 0.22;

    // TOOL 1: CANGKUL (All-in-one: Till -> Plant Selected Seed -> Water -> Harvest)
    if (p.tool === 'hoe') {
      const fTile = getFacingTile(p, 1.0);
      const tileType = w.tiles[fTile.ty]?.[fTile.tx];
      const wellRepaired = w.repairSites.find((s) => s.id === 'repair_well');
      const nearWell =
        wellRepaired &&
        Math.hypot(p.x / TILE_SIZE - wellRepaired.tx, p.y / TILE_SIZE - wellRepaired.ty) < 2.8;

      if (!plot && (tileType === 'water' || tileType === 'deep_water' || nearWell)) {
        p.waterLevel = 10;
        sound.playWater();
        spawnParticles(p.x + 16, p.y + 16, '#38bdf8', 8, 60);
        addFloatText(p.x + 16, p.y - 12, 'Air Siram Penuh (10/10)', '#38bdf8');
        p.actionCooldown = 0.22;
        return;
      }

      if (plot) {
        if (!plot.tilled) {
          plot.tilled = true;
          p.energy = Math.max(0, p.energy - 2);
          sound.playHoe();
          spawnParticles(plot.tx * TILE_SIZE + 16, plot.ty * TILE_SIZE + 16, '#92400e', 7, 55);
          addFloatText(plot.tx * TILE_SIZE + 16, plot.ty * TILE_SIZE, 'Tanah dibajak', '#d6d3d1');
        } else if (!plot.seedId) {
          let seedToUse: ItemId | null = null;
          if ((inv[p.selectedSeed] || 0) > 0) {
            seedToUse = p.selectedSeed;
          } else {
            seedToUse = SEED_ORDER.find((sid) => (inv[sid] || 0) > 0) || null;
            if (seedToUse) p.selectedSeed = seedToUse;
          }

          if (!seedToUse) {
            addFloatText(p.x + 16, p.y - 12, 'Bibit habis! Beli di Bu Sari', '#fca5a5');
          } else {
            pr.onConsumeItem(p.id, seedToUse, 1);
            plot.seedId = seedToUse;
            plot.progress = 0;
            plot.stage = 1;
            if (w.weather === 'hujan') plot.watered = true;
            sound.playSeed();
            spawnParticles(plot.tx * TILE_SIZE + 16, plot.ty * TILE_SIZE + 16, '#86efac', 6, 45);
            addFloatText(plot.tx * TILE_SIZE + 16, plot.ty * TILE_SIZE, `Tanam ${ITEMS[seedToUse].name}`, '#86efac');
          }
        } else if (!plot.watered) {
          if (p.waterLevel <= 0) {
            addFloatText(p.x + 16, p.y - 12, 'Air habis! Isi di sungai/sumur', '#fca5a5');
          } else {
            p.waterLevel -= 1;
            plot.watered = true;
            p.energy = Math.max(0, p.energy - 1);
            sound.playWater();
            spawnParticles(plot.tx * TILE_SIZE + 16, plot.ty * TILE_SIZE + 16, '#60a5fa', 8, 60);
            addFloatText(plot.tx * TILE_SIZE + 16, plot.ty * TILE_SIZE, 'Disiram!', '#7dd3fc');
          }
        } else {
          addFloatText(plot.tx * TILE_SIZE + 16, plot.ty * TILE_SIZE, 'Menunggu panen...', '#cbd5e1');
        }
      } else {
        sound.playHoe();
      }
      p.actionCooldown = 0.22;
      return;
    }

    // TOOL 2: ALAT PANCING
    if (p.tool === 'rod') {
      const f1 = getFacingTile(p, 1.1);
      const f2 = getFacingTile(p, 1.7);
      const t1 = w.tiles[f1.ty]?.[f1.tx];
      const t2 = w.tiles[f2.ty]?.[f2.tx];
      const targetTile =
        t1 === 'water' || t1 === 'deep_water'
          ? f1
          : t2 === 'water' || t2 === 'deep_water'
          ? f2
          : null;

      if (!targetTile) {
        addFloatText(p.x + 16, p.y - 12, 'Menghadap ke air untuk memancing!', '#93c5fd');
        p.actionCooldown = 0.25;
        return;
      }

      const rainBoost = w.weather === 'hujan' ? 0.5 : 0;
      const waitBase = Math.max(0.9, 2.4 - (upg.rodLevel - 1) * 0.6 - rainBoost);
      p.fishing = {
        active: true,
        phase: 'waiting',
        bobberX: targetTile.tx * TILE_SIZE + TILE_SIZE * 0.5,
        bobberY: targetTile.ty * TILE_SIZE + TILE_SIZE * 0.5,
        timer: waitBase + Math.random() * 1.1,
        biteWindow: 2.1,
        catchHint: 'Menunggu ikan menyambar...',
      };
      sound.playFishCast();
      spawnParticles(p.fishing.bobberX, p.fishing.bobberY, '#bae6fd', 6, 40);
      p.actionCooldown = 0.3;
      return;
    }

    // TOOL 3: TOMBAK (Hunting thrust + throw)
    if (p.tool === 'spear') {
      let vx = 0;
      let vy = 0;
      const spd = 430 + (upg.spearLevel - 1) * 70;
      if (p.dir === 'left') vx = -spd;
      if (p.dir === 'right') vx = spd;
      if (p.dir === 'up') vy = -spd;
      if (p.dir === 'down') vy = spd;

      p.energy = Math.max(0, p.energy - 2);
      sound.playBow();

      // Immediate close-range spear thrust check
      const f = getFacingTile(p, 1.0);
      const fx = f.tx * TILE_SIZE + 16;
      const fy = f.ty * TILE_SIZE + 16;
      let hitMelee = false;
      for (const a of w.animals) {
        if (Math.hypot(a.x + 16 - fx, a.y + 16 - fy) < 28) {
          hitMelee = true;
          if (a.friendly || a.tamed) {
            addFloatText(
              a.x + 16,
              a.y - 10,
              a.tamed ? 'Hewan peliharaan dilindungi ❤️' : 'Jerapah dilindungi ❤️',
              '#fde047'
            );
          } else {
            a.hp -= upg.spearLevel * 2;
            a.hitFlash = 0.2;
            a.state = 'flee';
            a.stateTimer = 2.2;
            const len = Math.max(1, Math.hypot(a.x - p.x, a.y - p.y));
            a.vx = ((a.x - p.x) / len) * 140;
            a.vy = ((a.y - p.y) / len) * 140;
            sound.playHit();
            spawnParticles(a.x + 16, a.y + 16, '#fca5a5', 8, 80);
            if (a.hp <= 0) {
              awardHuntingLoot(p, a);
            }
          }
          break;
        }
      }

      if (!hitMelee) {
        w.projectiles.push({
          id: `spear_${Date.now()}_${Math.random()}`,
          ownerId: p.id,
          x: p.x + TILE_SIZE * 0.5,
          y: p.y + TILE_SIZE * 0.5,
          vx,
          vy,
          life: 0.42,
          damage: upg.spearLevel * 2,
        });
      }
      p.actionCooldown = 0.25;
      return;
    }

    // TOOL 4: PALU (Tebang Kayu/Semak, Tambang Batu/Besi)
    if (p.tool === 'hammer') {
      const f = getFacingTile(p, 1.0);
      const res = w.resources.find(
        (r) => r.respawnTimer <= 0 && r.tx === f.tx && r.ty === f.ty && r.kind !== 'coin_chest'
      );
      if (res) {
        res.hp -= upg.hammerLevel;
        res.hitFlash = 0.16;
        p.energy = Math.max(0, p.energy - 3);
        sound.playHammer();
        const pColor =
          res.kind === 'tree' || res.kind === 'pine_tree' || res.kind === 'bush'
            ? '#854d0e'
            : res.kind === 'iron_ore'
            ? '#38bdf8'
            : '#94a3b8';
        spawnParticles(res.tx * TILE_SIZE + 16, res.ty * TILE_SIZE + 16, pColor, 8, 80);

        if (res.hp <= 0) {
          res.respawnTimer = 26;
          w.solidMap[res.ty][res.tx] = false;
          if (res.kind === 'tree' || res.kind === 'pine_tree') {
            pr.onAddItem(p.id, 'wood', 2);
            addFloatText(res.tx * TILE_SIZE + 16, res.ty * TILE_SIZE, '+2 Kayu', '#fcd34d');
          } else if (res.kind === 'bush') {
            pr.onAddItem(p.id, 'wood', 1);
            if (Math.random() < 0.55) {
              pr.onAddItem(p.id, 'crop_strawberry', 1);
              addFloatText(res.tx * TILE_SIZE + 16, res.ty * TILE_SIZE, '+1 Kayu, +1 Stroberi', '#fb7185');
            } else {
              addFloatText(res.tx * TILE_SIZE + 16, res.ty * TILE_SIZE, '+1 Kayu', '#fcd34d');
            }
          } else if (res.kind === 'rock') {
            pr.onAddItem(p.id, 'stone', 2);
            addFloatText(res.tx * TILE_SIZE + 16, res.ty * TILE_SIZE, '+2 Batu', '#cbd5e1');
          } else if (res.kind === 'iron_ore') {
            pr.onAddItem(p.id, 'iron', 2);
            pr.onAddItem(p.id, 'stone', 1);
            addFloatText(res.tx * TILE_SIZE + 16, res.ty * TILE_SIZE, '+2 Besi, +1 Batu', '#7dd3fc');
          }
        }
      } else {
        sound.playHammer();
      }
      p.actionCooldown = 0.24;
    }
  }

  // Expose action triggers for mobile buttons & HUD clicks
  useEffect(() => {
    canvasActionsRef.current = {
      triggerAction: (slot, interactOnly = false) => {
        const w = worldRef.current;
        performPlayerAction(slot === 1 ? w.p1 : w.p2, interactOnly);
      },
      cycleTool: (slot) => {
        const w = worldRef.current;
        cycleTool(slot === 1 ? w.p1 : w.p2);
      },
    };
  });

  // Keyboard bindings
  useEffect(() => {
    const handleActionKey = (code: string) => {
      const w = worldRef.current;
      const { screenState: st, localControlSlot: mySlot, hasRemotePartner: remoteOn } = propsRef.current;
      if (st !== 'PLAYING') return;

      const myPlayer = mySlot === 1 ? w.p1 : w.p2;

      if (remoteOn) {
        if (code === 'KeyQ' || code === 'Period' || code === 'ShiftRight') {
          cycleTool(myPlayer);
          return;
        }
        if (code === 'Space' || code === 'KeyE' || code === 'Enter') {
          performPlayerAction(myPlayer, code === 'KeyE' || code === 'Enter');
          return;
        }
        if (code === 'KeyR' || code === 'Comma') {
          cycleSeed(myPlayer);
          return;
        }
        return;
      }

      if (code === 'KeyQ') {
        cycleTool(w.p1);
        return;
      }
      if (code === 'Space' || code === 'KeyE' || code === 'KeyF') {
        performPlayerAction(w.p1, code === 'KeyE');
        return;
      }
      if (code === 'KeyR') {
        cycleSeed(w.p1);
        return;
      }
      if (code === 'Period' || code === 'ShiftRight' || code === 'Numpad2') {
        cycleTool(w.p2);
        return;
      }
      if (code === 'Enter' || code === 'Slash' || code === 'Numpad1') {
        performPlayerAction(w.p2, code === 'Enter');
        return;
      }
      if (code === 'Comma') {
        cycleSeed(w.p2);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag !== 'INPUT' && tag !== 'TEXTAREA') {
          e.preventDefault();
        }
      }
      if (!keysRef.current.has(e.code)) {
        keysRef.current.add(e.code);
        handleActionKey(e.code);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };

    const onBlur = () => {
      keysRef.current.clear();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [worldRef]);

  // 60 FPS Loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let hudSyncAccum = 0;
    let livePushAccum = 0;
    let waterAnimAccum = 0;
    let waterFrame = 0;

    const raindrops = Array.from({ length: 140 }, () => ({
      x: Math.random() * 1600,
      y: Math.random() * 1000,
      speed: 380 + Math.random() * 180,
      len: 10 + Math.random() * 8,
    }));

    const camUnified = { x: 39 * TILE_SIZE, y: 36 * TILE_SIZE };
    const camP1 = { x: 39 * TILE_SIZE, y: 36 * TILE_SIZE };
    const camP2 = { x: 40 * TILE_SIZE, y: 36 * TILE_SIZE };

    const canWalkTo = (nx: number, ny: number): boolean => {
      const w = worldRef.current;
      const box = {
        left: nx + 6,
        right: nx + TILE_SIZE - 6,
        top: ny + 12,
        bottom: ny + TILE_SIZE - 2,
      };
      const corners = [
        [box.left, box.top],
        [box.right, box.top],
        [box.left, box.bottom],
        [box.right, box.bottom],
      ];
      for (const [cx, cy] of corners) {
        const tx = Math.floor(cx / TILE_SIZE);
        const ty = Math.floor(cy / TILE_SIZE);
        if (tx < 0 || ty < 0 || tx >= MAP_COLS || ty >= MAP_ROWS) return false;
        if (w.solidMap[ty][tx]) return false;
      }
      return true;
    };

    const movePlayer = (p: Player, ix: number, iy: number, dt: number) => {
      if (p.fishing.active) {
        if (Math.hypot(ix, iy) > 0.25) {
          p.fishing.active = false;
          addFloatText(p.x + 16, p.y - 10, 'Memancing batal', '#94a3b8');
        }
        return;
      }

      const fatigueMult = p.energy <= 5 ? 0.72 : 1.0;
      const speed = 158 * fatigueMult;
      let vx = ix;
      let vy = iy;
      const mag = Math.hypot(vx, vy);
      if (mag > 1) {
        vx /= mag;
        vy /= mag;
      }

      if (Math.abs(vx) > 0.05 || Math.abs(vy) > 0.05) {
        if (Math.abs(vx) >= Math.abs(vy)) {
          p.dir = vx < 0 ? 'left' : 'right';
        } else {
          p.dir = vy < 0 ? 'up' : 'down';
        }
        p.animTimer += dt * 7;
        p.walkFrame = (Math.floor(p.animTimer) % 2) + 1;
      } else {
        p.walkFrame = 0;
      }

      const nextX = p.x + vx * speed * dt;
      if (canWalkTo(nextX, p.y)) p.x = nextX;
      const nextY = p.y + vy * speed * dt;
      if (canWalkTo(p.x, nextY)) p.y = nextY;
    };

    const updateFishing = (p: Player, dt: number) => {
      if (!p.fishing.active) return;
      if (p.fishing.phase === 'waiting') {
        p.fishing.timer -= dt;
        if (p.fishing.timer <= 0) {
          p.fishing.phase = 'biting';
          p.fishing.biteWindow = 2.1;
          p.fishing.catchHint = 'IKAN MENYAMBAR! Tarik sekarang!';
          sound.playFishBite();
          spawnParticles(p.fishing.bobberX, p.fishing.bobberY, '#ffffff', 6, 50);
        }
      } else if (p.fishing.phase === 'biting') {
        p.fishing.biteWindow -= dt;
        if (p.fishing.biteWindow <= 0) {
          p.fishing.active = false;
          addFloatText(p.x + 16, p.y - 12, 'Ikan lepas!', '#fca5a5');
        }
      }
    };

    const computeContextHint = (p: Player): string => {
      const w = worldRef.current;
      const actKey = p.id === 1 ? 'E' : 'Enter';
      const npc = findNearbyNpc(p);
      if (npc) return `[${actKey}] Bicara ke ${npc.name}`;

      const bp = findNearbyBuildPlot(p);
      if (bp) {
        if (bp.built && bp.kind === 'kitchen') return `[${actKey}] Buka Dapur (Masak & Makan)`;
        if (!bp.built) {
          const reqStr = Object.entries(bp.cost)
            .map(([k, v]) => `${v} ${ITEMS[k as ItemId].name.split(' ')[0]}`)
            .join(', ');
          return `[Palu/${actKey}] Bangun ${bp.name} (${reqStr})`;
        }
      }

      if (isNearSharedHouse(p)) {
        return w.sharedHouse.stage < 4
          ? `[${actKey}] Masuk / Renovasi Rumah (${w.sharedHouse.stage}/4)`
          : `[${actKey}] Masuk / Istirahat di Rumah`;
      }

      const tame = findNearbyWildTameable(p);
      if (tame) {
        return `[${actKey}] Jinakkan ${ANIMAL_LABELS[tame.kind]} pakai Wortel`;
      }

      const site = findNearbyRepairSite(p);
      if (site) {
        const reqStr = Object.entries(site.cost)
          .map(([k, v]) => `${v} ${ITEMS[k as ItemId].name.split(' ')[0]}`)
          .join(', ');
        return `[Palu/${actKey}] Perbaiki ${site.name} (${reqStr})`;
      }

      const f = getFacingTile(p, 0.9);
      const plot = w.cropPlots.find((c) => c.tx === f.tx && c.ty === f.ty);
      if (plot && plot.stage === 3 && plot.seedId) return `Panen ${ITEMS[plot.seedId].name}`;
      if (plot && !plot.tilled && p.tool === 'hoe') return `Cangkul: Bajak tanah`;
      if (plot && plot.tilled && !plot.seedId && p.tool === 'hoe') return `Cangkul: Tanam ${ITEMS[p.selectedSeed].name}`;
      if (plot && plot.seedId && !plot.watered && p.tool === 'hoe') return `Cangkul: Siram tanaman (Air ${p.waterLevel}/10)`;

      if (p.fishing.active) {
        return p.fishing.phase === 'biting'
          ? 'TARIK SEKARANG!'
          : 'Tunggu pelampung bergetar...';
      }

      const toolDef = TOOL_LIST.find((t) => t.id === p.tool)!;
      return `${toolDef.label}: ${toolDef.hint}`;
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const canvas = canvasRef.current;
      if (!canvas) {
        rafId = requestAnimationFrame(tick);
        return;
      }

      const parent = canvas.parentElement;
      if (parent) {
        const pw = parent.clientWidth;
        const ph = parent.clientHeight;
        if (canvas.width !== pw || canvas.height !== ph) {
          canvas.width = pw;
          canvas.height = ph;
        }
      }

      const ctx = canvas.getContext('2d')!;
      ctx.imageSmoothingEnabled = false;

      const w = worldRef.current;
      const pr = propsRef.current;

      if (pr.screenState === 'PLAYING') {
        waterAnimAccum += dt;
        if (waterAnimAccum > 0.45) {
          waterAnimAccum = 0;
          waterFrame = (waterFrame + 1) % 2;
        }

        const prevTime = w.timeOfDay;
        w.timeOfDay = (w.timeOfDay + dt / 150) % 1;
        if (w.timeOfDay < prevTime) {
          w.dayCount += 1;
          const stallBuilt = w.buildPlots.some((bp) => bp.id === 'build_stall' && bp.built);
          if (stallBuilt) {
            pr.onEarnCoins(1, 65, 'Hasil Lapak Pagi');
            pr.onEarnCoins(2, 65, 'Hasil Lapak Pagi');
          }
          pr.onNotify(`Memasuki Hari ke-${w.dayCount}`, 'sky');
        }

        w.weatherTimer -= dt;
        if (w.weatherTimer <= 0) {
          w.weather = w.weather === 'cerah' ? 'hujan' : 'cerah';
          w.weatherTimer = w.weather === 'hujan' ? 28 + Math.random() * 18 : 45 + Math.random() * 25;
          pr.onNotify(
            w.weather === 'hujan'
              ? 'Cuaca berubah: Turun Hujan (Tanaman tersiram otomatis!)'
              : 'Cuaca kembali Cerah',
            'sky'
          );
        }

        if (w.weather === 'hujan') {
          for (const plot of w.cropPlots) {
            if (plot.tilled && !plot.watered && Math.random() < dt * 0.4) {
              plot.watered = true;
            }
          }
          for (const d of raindrops) {
            d.y += d.speed * dt;
            d.x -= d.speed * 0.22 * dt;
            if (d.y > canvas.height + 20) {
              d.y = -20;
              d.x = Math.random() * (canvas.width + 200);
            }
            if (d.x < -20) d.x = canvas.width + 20;
          }
        }

        const keys = keysRef.current;
        const joy = virtualMoveRef.current;

        if (pr.hasRemotePartner) {
          const localP = pr.localControlSlot === 1 ? w.p1 : w.p2;
          const remoteP = pr.localControlSlot === 1 ? w.p2 : w.p1;

          const kx =
            (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) -
            (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
          const ky =
            (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) -
            (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0);

          const ix = Math.abs(joy.dx) > 0.08 ? joy.dx : kx;
          const iy = Math.abs(joy.dy) > 0.08 ? joy.dy : ky;
          movePlayer(localP, ix, iy, dt);

          const rp = remotePartnerRef.current;
          if (rp) {
            remoteP.x += (rp.x - remoteP.x) * Math.min(1, dt * 12);
            remoteP.y += (rp.y - remoteP.y) * Math.min(1, dt * 12);
            remoteP.dir = rp.dir;
            remoteP.walkFrame = rp.walkFrame;
            remoteP.tool = rp.tool;
            remoteP.energy = rp.energy;
            remoteP.hunger = rp.hunger;
          }
        } else {
          const k1x = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0);
          const k1y = (keys.has('KeyS') ? 1 : 0) - (keys.has('KeyW') ? 1 : 0);
          const p1ix = Math.abs(joy.dx) > 0.08 ? joy.dx : k1x;
          const p1iy = Math.abs(joy.dy) > 0.08 ? joy.dy : k1y;
          movePlayer(w.p1, p1ix, p1iy, dt);

          let p2x = (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0);
          let p2y = (keys.has('ArrowDown') ? 1 : 0) - (keys.has('ArrowUp') ? 1 : 0);
          if (pr.p2AutoBot && p2x === 0 && p2y === 0 && !w.p2.fishing.active) {
            const dx = w.p1.x - w.p2.x;
            const dy = w.p1.y - w.p2.y;
            const dist = Math.hypot(dx, dy);
            if (dist > TILE_SIZE * 2.3) {
              p2x = Math.abs(dx) > 10 ? Math.sign(dx) : 0;
              p2y = Math.abs(dy) > 10 ? Math.sign(dy) : 0;
            }
          }
          movePlayer(w.p2, p2x, p2y, dt);
        }

        for (const p of [w.p1, w.p2]) {
          if (p.actionCooldown > 0) p.actionCooldown = Math.max(0, p.actionCooldown - dt);
          if (p.swingTimer > 0) p.swingTimer = Math.max(0, p.swingTimer - dt);
          p.hunger = Math.max(0, p.hunger - dt * 0.25);
          if (p.hunger > 45 && p.walkFrame === 0) {
            p.energy = Math.min(100, p.energy + dt * 0.85);
          }
          updateFishing(p, dt);
        }

        const windmillBonus = w.repairSites.find((s) => s.id === 'repair_windmill')?.repaired ? 1.35 : 1;
        const hoeBonus = 1 + (Math.max(pr.p1Upgrades.hoeLevel, pr.p2Upgrades.hoeLevel) - 1) * 0.25;
        for (const plot of w.cropPlots) {
          if (plot.seedId && plot.stage < 3) {
            const growSec = ITEMS[plot.seedId].growSeconds || 16;
            const waterMult = plot.watered ? 2.0 : 0.7;
            plot.progress = Math.min(100, plot.progress + (100 / growSec) * waterMult * windmillBonus * hoeBonus * dt);
            if (plot.progress >= 100) plot.stage = 3;
            else if (plot.progress >= 45) plot.stage = 2;
            else plot.stage = 1;
          }
        }

        for (const res of w.resources) {
          if (res.hitFlash > 0) res.hitFlash = Math.max(0, res.hitFlash - dt);
          if (res.respawnTimer > 0 && res.kind !== 'coin_chest') {
            res.respawnTimer -= dt;
            if (res.respawnTimer <= 0) {
              res.respawnTimer = 0;
              res.hp = res.maxHp;
              w.solidMap[res.ty][res.tx] = true;
            }
          }
        }

        // Spear Projectiles
        for (let i = w.projectiles.length - 1; i >= 0; i--) {
          const proj = w.projectiles[i];
          proj.x += proj.vx * dt;
          proj.y += proj.vy * dt;
          proj.life -= dt;

          const tx = Math.floor(proj.x / TILE_SIZE);
          const ty = Math.floor(proj.y / TILE_SIZE);
          const hitWall =
            tx < 0 || ty < 0 || tx >= MAP_COLS || ty >= MAP_ROWS ||
            (w.solidMap[ty][tx] && w.tiles[ty][tx] !== 'water' && w.tiles[ty][tx] !== 'deep_water');

          let hitAnimal = false;
          for (let aIdx = w.animals.length - 1; aIdx >= 0; aIdx--) {
            const a = w.animals[aIdx];
            if (Math.hypot(a.x + 16 - proj.x, a.y + 16 - proj.y) < 22) {
              hitAnimal = true;
              if (a.friendly || a.tamed) {
                addFloatText(
                  a.x + 16,
                  a.y - 10,
                  a.tamed ? 'Hewan peliharaan dilindungi ❤️' : 'Jerapah dilindungi ❤️',
                  '#fde047'
                );
                break;
              }
              a.hp -= proj.damage;
              a.hitFlash = 0.2;
              a.state = 'flee';
              a.stateTimer = 2.5;
              const fdx = a.x - proj.x;
              const fdy = a.y - proj.y;
              const len = Math.max(1, Math.hypot(fdx, fdy));
              a.vx = (fdx / len) * 130;
              a.vy = (fdy / len) * 130;
              sound.playHit();
              spawnParticles(a.x + 16, a.y + 16, '#fca5a5', 8, 80);

              if (a.hp <= 0) {
                const owner = proj.ownerId === 1 ? w.p1 : w.p2;
                awardHuntingLoot(owner, a);
              }
              break;
            }
          }

          if (proj.life <= 0 || hitWall || hitAnimal) {
            w.projectiles.splice(i, 1);
          }
        }

        // Animal Wander + Tamed Pen Production
        const coopBuilt = w.buildPlots.some((bp) => bp.id === 'build_coop' && bp.built);
        const barnBuilt = w.buildPlots.some((bp) => bp.id === 'build_barn' && bp.built);

        for (const a of w.animals) {
          if (a.hitFlash > 0) a.hitFlash = Math.max(0, a.hitFlash - dt);

          if (a.tamed) {
            a.produceTimer = (a.produceTimer ?? 20) - dt;
            if (a.produceTimer <= 0) {
              const isSmall = a.kind === 'rabbit' || a.kind === 'chicken';
              const hasPen = isSmall ? coopBuilt : barnBuilt;
              a.produceTimer = hasPen ? 20 + Math.random() * 8 : 42;
              const product: ItemId = isSmall ? 'egg' : a.kind === 'sheep' ? 'wool' : 'milk';
              const recipientId: 1 | 2 = pr.hasRemotePartner
                ? pr.localControlSlot
                : Math.hypot(w.p1.x - a.x, w.p1.y - a.y) <= Math.hypot(w.p2.x - a.x, w.p2.y - a.y)
                ? 1
                : 2;
              pr.onAddItem(recipientId, product, 1);
              spawnParticles(a.x + 16, a.y + 12, '#fde047', 6, 45);
              addFloatText(a.x + 16, a.y - 6, `+1 ${ITEMS[product].name}`, '#fde047');
            }
          }

          a.stateTimer -= dt;
          if (a.stateTimer <= 0) {
            if (a.state === 'idle' || a.state === 'flee') {
              a.state = 'wander';
              a.stateTimer = 1.5 + Math.random() * 2;
              const ang = Math.random() * Math.PI * 2;
              const spd = a.tamed ? 24 : a.friendly ? 20 : 42;
              a.vx = Math.cos(ang) * spd;
              a.vy = Math.sin(ang) * spd;
              const leash = a.tamed ? TILE_SIZE * 2.2 : TILE_SIZE * 5;
              if (Math.hypot(a.x - a.homeX, a.y - a.homeY) > leash) {
                const hAng = Math.atan2(a.homeY - a.y, a.homeX - a.x);
                a.vx = Math.cos(hAng) * spd;
                a.vy = Math.sin(hAng) * spd;
              }
            } else {
              a.state = 'idle';
              a.stateTimer = 1.2 + Math.random() * 2.5;
              a.vx = 0;
              a.vy = 0;
            }
          }
          if (Math.abs(a.vx) > 1 || Math.abs(a.vy) > 1) {
            a.dir = a.vx < 0 ? 'left' : 'right';
            a.animFrame += dt * 5;
            const nx = a.x + a.vx * dt;
            const ny = a.y + a.vy * dt;
            if (canWalkTo(nx, a.y)) a.x = nx;
            if (canWalkTo(a.x, ny)) a.y = ny;
          }
        }

        // NPC facing
        for (const npc of w.npcs) {
          const d1 = Math.hypot(w.p1.x - npc.x, w.p1.y - npc.y);
          const d2 = Math.hypot(w.p2.x - npc.x, w.p2.y - npc.y);
          const nearest = d1 < d2 ? w.p1 : w.p2;
          if (Math.min(d1, d2) < TILE_SIZE * 2.5) {
            const dx = nearest.x - npc.x;
            const dy = nearest.y - npc.y;
            if (Math.abs(dx) > Math.abs(dy)) npc.dir = dx < 0 ? 'left' : 'right';
            else npc.dir = dy < 0 ? 'up' : 'down';
          } else {
            npc.dir = 'down';
          }
        }

        // Particles & Floating Texts
        for (let i = w.particles.length - 1; i >= 0; i--) {
          const pt = w.particles[i];
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
          pt.vy += 110 * dt;
          pt.life -= dt;
          if (pt.life <= 0) w.particles.splice(i, 1);
        }
        for (let i = w.floatingTexts.length - 1; i >= 0; i--) {
          const ft = w.floatingTexts[i];
          ft.y -= 24 * dt;
          ft.life -= dt;
          if (ft.life <= 0) w.floatingTexts.splice(i, 1);
        }

        livePushAccum += dt;
        if (livePushAccum >= 0.16) {
          livePushAccum = 0;
          pr.onPushLocalState(pr.localControlSlot);
        }
      }

      // --- RENDER PIPELINE ---
      const cw = canvas.width;
      const ch = canvas.height;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, cw, ch);

      const zoomScale = pr.cameraZoom === 'luas' ? 0.92 : 1.22;
      const worldPxW = MAP_COLS * TILE_SIZE;
      const worldPxH = MAP_ROWS * TILE_SIZE;

      const distPlayers = Math.hypot(w.p1.x - w.p2.x, w.p1.y - w.p2.y);
      const splitThreshold = Math.min((cw / zoomScale) * 0.45, 380);
      const isSplit = !pr.hasRemotePartner && (pr.cameraMode === 'always_split' || distPlayers > splitThreshold);

      const clampCam = (cx: number, cy: number, vwWorld: number, vhWorld: number) => ({
        x: Math.max(0, Math.min(Math.max(0, worldPxW - vwWorld), cx - vwWorld / 2)),
        y: Math.max(0, Math.min(Math.max(0, worldPxH - vhWorld), cy - vhWorld / 2)),
      });

      const isEveningOrNight = w.timeOfDay > 0.56 || w.timeOfDay < 0.08;
      let darknessAlpha = 0;
      let tintColor = '15, 23, 42';
      if (w.timeOfDay >= 0.56 && w.timeOfDay < 0.72) {
        const t = (w.timeOfDay - 0.56) / 0.16;
        darknessAlpha = t * 0.22;
        tintColor = '120, 53, 15';
      } else if (w.timeOfDay >= 0.72 && w.timeOfDay < 0.94) {
        const t = Math.min(1, (w.timeOfDay - 0.72) / 0.08);
        darknessAlpha = 0.22 + t * 0.28;
        tintColor = '10, 18, 42';
      } else if (w.timeOfDay >= 0.94 || w.timeOfDay < 0.08) {
        const progress = w.timeOfDay >= 0.94 ? (w.timeOfDay - 0.94) / 0.14 : (w.timeOfDay + 0.06) / 0.14;
        darknessAlpha = Math.max(0, 0.48 * (1 - progress));
        tintColor = '25, 35, 68';
      }
      if (w.weather === 'hujan') {
        darknessAlpha = Math.min(0.55, darknessAlpha + 0.12);
      }

      const isWater = (t?: TileType) => t === 'water' || t === 'deep_water';

      const renderViewport = (
        vx: number,
        vy: number,
        vw: number,
        vh: number,
        camX: number,
        camY: number
      ) => {
        const vwWorld = vw / zoomScale;
        const vhWorld = vh / zoomScale;

        ctx.save();
        ctx.beginPath();
        ctx.rect(vx, vy, vw, vh);
        ctx.clip();

        ctx.translate(vx, vy);
        ctx.scale(zoomScale, zoomScale);
        ctx.translate(Math.round(-camX), Math.round(-camY));

        const startCol = Math.max(0, Math.floor(camX / TILE_SIZE) - 1);
        const endCol = Math.min(MAP_COLS - 1, Math.ceil((camX + vwWorld) / TILE_SIZE) + 1);
        const startRow = Math.max(0, Math.floor(camY / TILE_SIZE) - 1);
        const endRow = Math.min(MAP_ROWS - 1, Math.ceil((camY + vhWorld) / TILE_SIZE) + 1);

        // 1. Tiles & Crisp Water Shorelines
        for (let ty = startRow; ty <= endRow; ty++) {
          for (let tx = startCol; tx <= endCol; tx++) {
            const tile = w.tiles[ty][tx];
            const sprite = getTileSprite(tile, (tx * 7 + ty * 13) % 5, waterFrame);
            const pxX = tx * TILE_SIZE;
            const pxY = ty * TILE_SIZE;
            ctx.drawImage(sprite, pxX, pxY, TILE_SIZE, TILE_SIZE);

            if (isWater(tile)) {
              ctx.fillStyle = waterFrame === 0 ? 'rgba(224,242,254,0.55)' : 'rgba(253,230,138,0.45)';
              if (ty > 0 && !isWater(w.tiles[ty - 1][tx])) ctx.fillRect(pxX, pxY, TILE_SIZE, 3);
              if (ty < MAP_ROWS - 1 && !isWater(w.tiles[ty + 1][tx])) ctx.fillRect(pxX, pxY + TILE_SIZE - 3, TILE_SIZE, 3);
              if (tx > 0 && !isWater(w.tiles[ty][tx - 1])) ctx.fillRect(pxX, pxY, 3, TILE_SIZE);
              if (tx < MAP_COLS - 1 && !isWater(w.tiles[ty][tx + 1])) ctx.fillRect(pxX + TILE_SIZE - 3, pxY, 3, TILE_SIZE);
            }
          }
        }

        // 2. Crop Plots
        for (const plot of w.cropPlots) {
          if (plot.tx < startCol || plot.tx > endCol || plot.ty < startRow || plot.ty > endRow) continue;
          if (!plot.tilled && !plot.seedId) {
            ctx.fillStyle = 'rgba(255,255,255,0.22)';
            ctx.fillRect(plot.tx * TILE_SIZE + 3, plot.ty * TILE_SIZE + 3, 3, 3);
            ctx.fillRect(plot.tx * TILE_SIZE + TILE_SIZE - 6, plot.ty * TILE_SIZE + TILE_SIZE - 6, 3, 3);
          } else {
            const cs = getCropPlotSprite(plot.tilled, plot.watered, plot.seedId, plot.stage);
            ctx.drawImage(cs, plot.tx * TILE_SIZE, plot.ty * TILE_SIZE, TILE_SIZE, TILE_SIZE);
            if (plot.stage === 3 && Math.sin(now * 0.007 + plot.tx) > 0.3) {
              ctx.fillStyle = '#fef08a';
              ctx.fillRect(plot.tx * TILE_SIZE + TILE_SIZE - 8, plot.ty * TILE_SIZE + 4, 4, 4);
            }
          }
        }

        // 3. Wooden Fences
        for (const f of w.fences) {
          if (f.tx < startCol || f.tx > endCol || f.ty < startRow || f.ty > endRow) continue;
          const fx = f.tx * TILE_SIZE;
          const fy = f.ty * TILE_SIZE;
          ctx.fillStyle = '#5c3317';
          ctx.fillRect(fx + 12, fy + 6, 8, 22);
          ctx.fillStyle = '#8f5c34';
          ctx.fillRect(fx + 13, fy + 6, 5, 18);
          ctx.fillStyle = '#a67044';
          ctx.fillRect(fx, fy + 11, TILE_SIZE, 4);
          ctx.fillRect(fx, fy + 20, TILE_SIZE, 4);
        }

        // 4. Buildable Homestead Plots (Kandang, Dapur, Lapak, Gazebo)
        for (const bp of w.buildPlots) {
          const bx = bp.tx * TILE_SIZE;
          const by = bp.ty * TILE_SIZE;
          const bw = bp.widthTiles * TILE_SIZE;
          const bh = bp.heightTiles * TILE_SIZE;
          if (bp.tx + bp.widthTiles < startCol || bp.tx > endCol || bp.ty + bp.heightTiles < startRow || bp.ty > endRow) continue;

          if (!bp.built) {
            ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
            ctx.fillRect(bx + 2, by + 2, bw - 4, bh - 4);
            ctx.strokeStyle = '#7dd3fc';
            ctx.lineWidth = 2;
            ctx.setLineDash([5, 4]);
            ctx.strokeRect(bx + 3, by + 3, bw - 6, bh - 6);
            ctx.setLineDash([]);
            // Corner wooden stakes
            ctx.fillStyle = '#92400e';
            ctx.fillRect(bx + 2, by + 2, 5, 8);
            ctx.fillRect(bx + bw - 7, by + 2, 5, 8);
            ctx.fillRect(bx + 2, by + bh - 10, 5, 8);
            ctx.fillRect(bx + bw - 7, by + bh - 10, 5, 8);

            ctx.font = 'bold 9px "Plus Jakarta Sans", sans-serif';
            ctx.textAlign = 'center';
            const tag = `Lahan ${bp.name}`;
            const tw = ctx.measureText(tag).width + 8;
            ctx.fillStyle = 'rgba(15,23,42,0.82)';
            ctx.fillRect(bx + bw / 2 - tw / 2, by - 15, tw, 14);
            ctx.fillStyle = '#bae6fd';
            ctx.fillText(tag, bx + bw / 2, by - 5);
          } else {
            ctx.fillStyle = 'rgba(0,0,0,0.22)';
            ctx.fillRect(bx + 3, by + bh - 2, bw - 4, 5);
            if (bp.kind === 'kitchen') {
              ctx.fillStyle = '#92400e';
              ctx.fillRect(bx + 4, by + 18, bw - 8, bh - 20);
              ctx.fillStyle = '#64748b';
              ctx.fillRect(bx + 8, by + 20, bw - 16, bh - 24);
              ctx.fillStyle = '#f97316';
              ctx.fillRect(bx + 18, by + 32, 12, 10);
              ctx.fillStyle = '#fbbf24';
              ctx.fillRect(bx + 21, by + 35, 6, 5);
              ctx.fillStyle = '#b45309';
              ctx.fillRect(bx + 2, by + 4, bw - 4, 16);
            } else if (bp.kind === 'coop') {
              ctx.fillStyle = '#fef3c7';
              ctx.fillRect(bx + 6, by + 26, bw - 12, bh - 30);
              ctx.fillStyle = '#d97706';
              ctx.fillRect(bx + 2, by + 6, bw - 4, 24);
              ctx.fillStyle = '#78350f';
              ctx.fillRect(bx + bw / 2 - 8, by + bh - 22, 16, 18);
              ctx.fillStyle = '#a67044';
              ctx.fillRect(bx, by + bh - 8, bw, 4);
            } else if (bp.kind === 'barn') {
              ctx.fillStyle = '#991b1b';
              ctx.fillRect(bx + 6, by + 28, bw - 12, bh - 30);
              ctx.fillStyle = '#dc2626';
              ctx.fillRect(bx + 2, by + 4, bw - 4, 28);
              ctx.fillStyle = '#f8fafc';
              ctx.fillRect(bx + bw / 2 - 14, by + bh - 28, 28, 24);
              ctx.fillStyle = '#7f1d1d';
              ctx.fillRect(bx + bw / 2 - 11, by + bh - 25, 22, 21);
              ctx.fillStyle = '#facc15';
              ctx.fillRect(bx + bw / 2 - 6, by + 12, 12, 10);
            } else if (bp.kind === 'stall') {
              ctx.fillStyle = '#78350f';
              ctx.fillRect(bx + 6, by + 22, bw - 12, bh - 24);
              ctx.fillStyle = '#f59e0b';
              ctx.fillRect(bx + 2, by + 4, bw - 4, 16);
              ctx.fillStyle = '#f8fafc';
              for (let sx = 6; sx < bw - 8; sx += 14) {
                ctx.fillRect(bx + sx, by + 4, 7, 16);
              }
              ctx.fillStyle = '#4ade80';
              ctx.fillRect(bx + 14, by + 26, 12, 8);
              ctx.fillStyle = '#fb7185';
              ctx.fillRect(bx + 34, by + 26, 12, 8);
            } else {
              // Gazebo
              ctx.fillStyle = '#8f5c34';
              ctx.fillRect(bx + 6, by + 24, bw - 12, bh - 26);
              ctx.fillStyle = '#0284c7';
              ctx.fillRect(bx + 2, by + 4, bw - 4, 18);
              ctx.fillStyle = '#f8fafc';
              ctx.fillRect(bx + 10, by + 8, bw - 20, 4);
            }
            ctx.font = 'bold 9px "Plus Jakarta Sans", sans-serif';
            ctx.textAlign = 'center';
            const tw = ctx.measureText(bp.name).width + 8;
            ctx.fillStyle = 'rgba(15,23,42,0.8)';
            ctx.fillRect(bx + bw / 2 - tw / 2, by - 14, tw, 13);
            ctx.fillStyle = '#86efac';
            ctx.fillText(bp.name, bx + bw / 2, by - 4);
          }
        }

        // 5. Shared Home (Stage 1 = Cozy Modest Starter Cabin -> Stage 4 = Dream Home)
        const sh = w.sharedHouse;
        const shX = sh.tx * TILE_SIZE;
        const shY = sh.ty * TILE_SIZE;
        const shW = sh.widthTiles * TILE_SIZE;
        const shH = sh.heightTiles * TILE_SIZE;

        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        ctx.fillRect(shX + 4, shY + shH - 2, shW - 4, 6);

        if (sh.stage <= 1) {
          // Modest starter cabin ("kondisi rumah apa adanya")
          ctx.fillStyle = '#92400e';
          ctx.fillRect(shX + 8, shY + 26, shW - 16, shH - 28);
          ctx.fillStyle = '#78350f';
          ctx.fillRect(shX + 12, shY + 30, shW - 24, shH - 34);
          // Simple patched wooden roof
          ctx.fillStyle = '#a16207';
          ctx.fillRect(shX + 4, shY + 10, shW - 8, 20);
          ctx.fillStyle = '#854d0e';
          ctx.fillRect(shX + 20, shY + 14, 18, 6);
          // Small door & single tiny window
          ctx.fillStyle = '#451a03';
          ctx.fillRect(shX + shW / 2 - 9, shY + shH - 24, 18, 24);
          ctx.fillStyle = isEveningOrNight ? '#fde047' : '#cbd5e1';
          ctx.fillRect(shX + 18, shY + shH - 34, 12, 10);
        } else {
          // Stage >= 2 Walls & Cozy Door
          ctx.fillStyle = '#78350f';
          ctx.fillRect(shX + 4, shY + shH - 16, shW - 8, 16);
          ctx.fillStyle = '#fef3c7';
          ctx.fillRect(shX + 10, shY + 26, shW - 20, shH - 30);
          ctx.fillStyle = '#451a03';
          ctx.fillRect(shX + shW / 2 - 10, shY + shH - 26, 20, 26);
          ctx.fillStyle = isEveningOrNight ? '#fde047' : '#bae6fd';
          ctx.fillRect(shX + 20, shY + shH - 36, 16, 14);
          ctx.fillRect(shX + shW - 36, shY + shH - 36, 16, 14);

          if (sh.stage >= 3) {
            ctx.fillStyle = '#b91c1c';
            ctx.fillRect(shX, shY + 4, shW, 28);
            ctx.fillStyle = '#991b1b';
            ctx.fillRect(shX, shY + 26, shW, 6);
          } else {
            ctx.fillStyle = '#92400e';
            ctx.fillRect(shX + 4, shY + 8, shW - 8, 20);
          }
          if (sh.stage >= 4) {
            ctx.fillStyle = '#64748b';
            ctx.fillRect(shX + shW - 28, shY - 6, 12, 14);
            ctx.fillStyle = '#16a34a';
            ctx.fillRect(shX + 18, shY + shH - 18, 20, 6);
            ctx.fillRect(shX + shW - 38, shY + shH - 18, 20, 6);
            ctx.fillStyle = '#fb7185';
            ctx.fillRect(shX + 21, shY + shH - 20, 4, 4);
            ctx.fillRect(shX + shW - 32, shY + shH - 20, 4, 4);
          }
        }

        ctx.fillStyle = 'rgba(15,23,42,0.85)';
        ctx.fillRect(shX + 6, shY - 16, shW - 12, 15);
        ctx.font = 'bold 10px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#a7f3d0';
        ctx.fillText(
          sh.stage === 1 ? 'Rumah Awal (1/4)' : `Rumah Bersama (${sh.stage}/4)`,
          shX + shW / 2,
          shY - 5
        );

        // 6. Village Houses
        for (const h of w.houses) {
          const hx = h.tx * TILE_SIZE;
          const hy = h.ty * TILE_SIZE;
          const hw = h.w * TILE_SIZE;
          const hh = h.h * TILE_SIZE;
          ctx.fillStyle = 'rgba(0,0,0,0.22)';
          ctx.fillRect(hx + 4, hy + hh - 3, hw, 8);
          ctx.fillStyle = '#f5e6d3';
          ctx.fillRect(hx + 3, hy + hh * 0.42, hw - 6, hh * 0.58);
          ctx.fillStyle = '#78350f';
          ctx.fillRect(hx + 3, hy + hh * 0.42, 6, hh * 0.58);
          ctx.fillRect(hx + hw - 9, hy + hh * 0.42, 6, hh * 0.58);
          ctx.fillStyle = h.roofColor;
          ctx.fillRect(hx - 2, hy, hw + 4, hh * 0.48);
          ctx.fillStyle = 'rgba(0,0,0,0.18)';
          ctx.fillRect(hx - 2, hy + hh * 0.42, hw + 4, 5);
          ctx.fillStyle = '#451a03';
          ctx.fillRect(hx + hw * 0.5 - 9, hy + hh - 24, 18, 24);
          ctx.fillStyle = isEveningOrNight ? '#fde047' : '#fde68a';
          ctx.fillRect(hx + 14, hy + hh * 0.58, 12, 12);
          ctx.fillRect(hx + hw - 26, hy + hh * 0.58, 12, 12);

          ctx.font = 'bold 10px "Plus Jakarta Sans", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = 'rgba(15,23,42,0.82)';
          const tw = ctx.measureText(h.label).width + 10;
          ctx.fillRect(hx + hw / 2 - tw / 2, hy - 16, tw, 15);
          ctx.fillStyle = '#f8fafc';
          ctx.fillText(h.label, hx + hw / 2, hy - 5);
        }

        // 7. Repairable Landmarks
        for (const site of w.repairSites) {
          const sx = site.tx * TILE_SIZE;
          const sy = site.ty * TILE_SIZE;
          const sw = site.widthTiles * TILE_SIZE;
          const sh2 = site.heightTiles * TILE_SIZE;

          if (site.kind === 'well') {
            ctx.fillStyle = '#64748b';
            ctx.fillRect(sx + 6, sy + 12, sw - 12, sh2 - 14);
            ctx.fillStyle = site.repaired ? '#38bdf8' : '#334155';
            ctx.fillRect(sx + 12, sy + 18, sw - 24, sh2 - 28);
            ctx.fillStyle = site.repaired ? '#b45309' : '#57534e';
            ctx.fillRect(sx + 4, sy, sw - 8, 10);
          } else if (site.kind === 'windmill') {
            ctx.fillStyle = '#e7e5e4';
            ctx.fillRect(sx + 18, sy + 20, sw - 36, sh2 - 20);
            ctx.fillStyle = site.repaired ? '#b45309' : '#57534e';
            ctx.fillRect(sx + 14, sy + 6, sw - 28, 16);
            ctx.save();
            ctx.translate(sx + sw / 2, sy + 30);
            ctx.rotate(site.repaired ? now * 0.0022 : 0.4);
            ctx.fillStyle = site.repaired ? '#fef3c7' : '#78716c';
            ctx.fillRect(-3, -28, 6, 56);
            ctx.fillRect(-28, -3, 56, 6);
            ctx.restore();
          } else if (site.kind === 'pier') {
            ctx.fillStyle = '#78350f';
            ctx.fillRect(sx + 6, sy + 16, sw - 12, sh2 - 16);
            ctx.fillStyle = site.repaired ? '#f8fafc' : '#64748b';
            ctx.fillRect(sx + 12, sy + 4, sw - 24, sh2 - 18);
            ctx.fillStyle = site.repaired ? '#facc15' : '#475569';
            ctx.fillRect(sx + 14, sy + 8, sw - 28, 10);
          } else if (site.kind === 'belltower') {
            ctx.fillStyle = '#94a3b8';
            ctx.fillRect(sx + 10, sy + 16, sw - 20, sh2 - 16);
            ctx.fillStyle = site.repaired ? '#dc2626' : '#475569';
            ctx.fillRect(sx + 6, sy + 3, sw - 12, 18);
            ctx.fillStyle = site.repaired ? '#facc15' : '#334155';
            ctx.fillRect(sx + sw / 2 - 6, sy + 28, 12, 14);
          }

          if (!site.repaired) {
            const bobY = Math.sin(now * 0.005) * 2;
            ctx.font = 'bold 10px "Plus Jakarta Sans", sans-serif';
            ctx.textAlign = 'center';
            const tag = `Rusak: ${site.name}`;
            const tw = ctx.measureText(tag).width + 10;
            ctx.fillStyle = 'rgba(180, 83, 9, 0.92)';
            ctx.fillRect(sx + sw / 2 - tw / 2, sy - 18 + bobY, tw, 15);
            ctx.fillStyle = '#fef3c7';
            ctx.fillText(tag, sx + sw / 2, sy - 7 + bobY);
          }
        }

        // 8. Street Lamps & Wooden Signposts
        for (const lp of w.lamps) {
          if (lp.tx < startCol || lp.tx > endCol || lp.ty < startRow || lp.ty > endRow) continue;
          const lx = lp.tx * TILE_SIZE;
          const ly = lp.ty * TILE_SIZE;
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(lx + 14, ly + 4, 4, 24);
          ctx.fillStyle = isEveningOrNight ? '#fde047' : '#94a3b8';
          ctx.fillRect(lx + 11, ly, 10, 8);
        }

        for (const sp of w.signposts) {
          if (sp.tx < startCol - 2 || sp.tx > endCol + 2 || sp.ty < startRow - 2 || sp.ty > endRow + 2) continue;
          const sx = sp.tx * TILE_SIZE;
          const sy = sp.ty * TILE_SIZE;
          ctx.fillStyle = '#5c3317';
          ctx.fillRect(sx + 14, sy + 12, 4, 16);
          ctx.fillStyle = '#b45309';
          ctx.fillRect(sx + 6, sy + 6, 20, 10);
          ctx.fillStyle = '#fde68a';
          ctx.fillRect(sx + 9, sy + 9, 14, 2);

          const nearP1 = Math.hypot(w.p1.x - sx, w.p1.y - sy) < TILE_SIZE * 2.8;
          const nearP2 = Math.hypot(w.p2.x - sx, w.p2.y - sy) < TILE_SIZE * 2.8;
          if (nearP1 || nearP2) {
            ctx.font = 'bold 10px "Plus Jakarta Sans", sans-serif';
            ctx.textAlign = 'center';
            const tw = ctx.measureText(sp.label).width + 14;
            ctx.fillStyle = 'rgba(69, 26, 3, 0.94)';
            ctx.fillRect(sx + 16 - tw / 2, sy - 18, tw, 18);
            ctx.strokeStyle = '#f59e0b';
            ctx.lineWidth = 1;
            ctx.strokeRect(sx + 16 - tw / 2, sy - 18, tw, 18);
            ctx.fillStyle = '#fef3c7';
            ctx.fillText(sp.label, sx + 16, sy - 5);
          }
        }

        // 9. Target Tile Highlight Cursor in front of players
        for (const p of [w.p1, w.p2]) {
          const ft = getFacingTile(p, 0.95);
          if (ft.tx >= startCol && ft.tx <= endCol && ft.ty >= startRow && ft.ty <= endRow) {
            ctx.strokeStyle = p.id === 1 ? 'rgba(52, 211, 153, 0.72)' : 'rgba(251, 113, 133, 0.72)';
            ctx.lineWidth = 2;
            ctx.strokeRect(ft.tx * TILE_SIZE + 2, ft.ty * TILE_SIZE + 2, TILE_SIZE - 4, TILE_SIZE - 4);
          }
        }

        // 10. Resources (Trees, Pines, Bushes, Rocks, Iron, Chests)
        for (const res of w.resources) {
          if (res.respawnTimer > 0) continue;
          if (res.tx < startCol - 1 || res.tx > endCol + 1 || res.ty < startRow - 1 || res.ty > endRow + 1) continue;
          const sp = getResourceSprite(res.kind);
          if (res.kind === 'tree' || res.kind === 'pine_tree') {
            ctx.drawImage(sp, res.tx * TILE_SIZE - 8, res.ty * TILE_SIZE - 24, 48, 56);
          } else {
            ctx.drawImage(sp, res.tx * TILE_SIZE, res.ty * TILE_SIZE, TILE_SIZE, TILE_SIZE);
          }
          if (res.hitFlash > 0) {
            ctx.fillStyle = 'rgba(255,255,255,0.45)';
            ctx.fillRect(res.tx * TILE_SIZE + 3, res.ty * TILE_SIZE + 3, TILE_SIZE - 6, TILE_SIZE - 6);
          }
        }

        // 11. Entities Y-Sorted
        type Drawable = { sortY: number; draw: () => void };
        const entities: Drawable[] = [];

        for (const a of w.animals) {
          entities.push({
            sortY: a.y,
            draw: () => {
              const sp = getAnimalSprite(a.kind, a.dir, Math.floor(a.animFrame));
              const dw = a.kind === 'giraffe' ? 40 : TILE_SIZE;
              const dh = a.kind === 'giraffe' ? 52 : TILE_SIZE;
              const dyOffset = a.kind === 'giraffe' ? -20 : 0;
              ctx.drawImage(sp, a.x, a.y + dyOffset, dw, dh);
              if (a.tamed) {
                ctx.fillStyle = '#fb7185';
                ctx.fillRect(a.x + 14, a.y - 6, 4, 4);
              } else if (a.hp < a.maxHp && !a.friendly) {
                ctx.fillStyle = 'rgba(0,0,0,0.6)';
                ctx.fillRect(a.x + 4, a.y - 5, 24, 4);
                ctx.fillStyle = '#ef4444';
                ctx.fillRect(a.x + 4, a.y - 5, Math.round(24 * (a.hp / a.maxHp)), 4);
              }
            },
          });
        }

        for (const npc of w.npcs) {
          entities.push({
            sortY: npc.y,
            draw: () => {
              const sp = getCharacterSprite('npc', npc.dir, 0, {
                shirt: npc.colorShirt,
                hat: npc.colorHat,
                role: npc.role,
              });
              ctx.drawImage(sp, npc.x, npc.y - 8, TILE_SIZE, 40);
              ctx.font = 'bold 10px "Plus Jakarta Sans", sans-serif';
              ctx.textAlign = 'center';
              const tw = ctx.measureText(npc.name).width + 8;
              ctx.fillStyle = 'rgba(15,23,42,0.82)';
              ctx.fillRect(npc.x + TILE_SIZE / 2 - tw / 2, npc.y - 20, tw, 13);
              ctx.fillStyle = '#fde68a';
              ctx.fillText(npc.name, npc.x + TILE_SIZE / 2, npc.y - 10);
            },
          });
        }

        for (const p of [w.p1, w.p2]) {
          entities.push({
            sortY: p.y,
            draw: () => {
              const sp = getCharacterSprite(p.id === 1 ? 'p1' : 'p2', p.dir, p.walkFrame);
              ctx.drawImage(sp, p.x, p.y - 8, TILE_SIZE, 40);

              if (p.swingTimer > 0) {
                if (p.tool === 'spear') {
                  ctx.fillStyle = '#e2e8f0';
                  if (p.dir === 'left') ctx.fillRect(p.x - 16, p.y + 14, 20, 3);
                  else if (p.dir === 'right') ctx.fillRect(p.x + TILE_SIZE - 4, p.y + 14, 20, 3);
                  else if (p.dir === 'up') ctx.fillRect(p.x + 14, p.y - 14, 3, 20);
                  else ctx.fillRect(p.x + 14, p.y + TILE_SIZE - 4, 3, 20);
                } else {
                  ctx.fillStyle = p.tool === 'hoe' ? '#a7f3d0' : '#fef08a';
                  const fx =
                    p.dir === 'left' ? p.x - 8 : p.dir === 'right' ? p.x + TILE_SIZE : p.x + 12;
                  const fy =
                    p.dir === 'up' ? p.y - 6 : p.dir === 'down' ? p.y + TILE_SIZE - 2 : p.y + 12;
                  ctx.fillRect(fx, fy, 8, 8);
                }
              }

              if (p.fishing.active) {
                ctx.strokeStyle = '#e2e8f0';
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.moveTo(p.x + 16, p.y + 10);
                ctx.lineTo(p.fishing.bobberX, p.fishing.bobberY);
                ctx.stroke();

                const r = 4 + ((now * 0.02) % 8);
                ctx.strokeStyle = 'rgba(255,255,255,0.55)';
                ctx.beginPath();
                ctx.arc(p.fishing.bobberX, p.fishing.bobberY, r, 0, Math.PI * 2);
                ctx.stroke();

                ctx.fillStyle = p.fishing.phase === 'biting' ? '#ef4444' : '#f97316';
                ctx.fillRect(p.fishing.bobberX - 3, p.fishing.bobberY - 3, 6, 6);

                if (p.fishing.phase === 'biting') {
                  ctx.fillStyle = '#ef4444';
                  ctx.fillRect(p.fishing.bobberX - 8, p.fishing.bobberY - 26, 16, 18);
                  ctx.fillStyle = '#ffffff';
                  ctx.font = 'bold 13px sans-serif';
                  ctx.textAlign = 'center';
                  ctx.fillText('!', p.fishing.bobberX, p.fishing.bobberY - 12);
                }
              }

              ctx.font = 'bold 9px "Plus Jakarta Sans", sans-serif';
              ctx.textAlign = 'center';
              const tag = p.name.slice(0, 10);
              const tw = ctx.measureText(tag).width + 8;
              ctx.fillStyle = p.id === 1 ? 'rgba(16, 185, 129, 0.92)' : 'rgba(244, 63, 94, 0.92)';
              ctx.fillRect(p.x + 16 - tw / 2, p.y - 20, tw, 12);
              ctx.fillStyle = '#ffffff';
              ctx.fillText(tag, p.x + 16, p.y - 11);
            },
          });
        }

        entities.sort((a, b) => a.sortY - b.sortY);
        for (const e of entities) e.draw();

        // 12. Spear Projectiles & Particles
        for (const proj of w.projectiles) {
          ctx.fillStyle = '#cbd5e1';
          ctx.fillRect(proj.x - 4, proj.y - 2, 8, 4);
          ctx.fillStyle = '#92400e';
          ctx.fillRect(proj.x - 2, proj.y - 1, 4, 2);
        }
        for (const pt of w.particles) {
          ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
          ctx.fillStyle = pt.color;
          ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
        }
        ctx.globalAlpha = 1;

        // 13. Floating Text
        ctx.font = 'bold 11px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        for (const ft of w.floatingTexts) {
          ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
          ctx.fillStyle = 'rgba(0,0,0,0.68)';
          ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
          ctx.fillStyle = ft.color;
          ctx.fillText(ft.text, ft.x, ft.y);
        }
        ctx.globalAlpha = 1;

        // 14. Day-Night & Lamp Glow
        if (darknessAlpha > 0.01) {
          ctx.fillStyle = `rgba(${tintColor}, ${darknessAlpha.toFixed(3)})`;
          ctx.fillRect(camX, camY, vwWorld, vhWorld);

          if (isEveningOrNight) {
            const lanternPoints = [
              ...w.lamps.map((l) => ({ x: l.tx * TILE_SIZE + 16, y: l.ty * TILE_SIZE + 8 })),
              { x: (sh.tx + sh.widthTiles / 2) * TILE_SIZE, y: (sh.ty + sh.heightTiles) * TILE_SIZE },
              { x: w.p1.x + 16, y: w.p1.y + 16 },
              { x: w.p2.x + 16, y: w.p2.y + 16 },
            ];
            for (const lp of lanternPoints) {
              const grad = ctx.createRadialGradient(lp.x, lp.y, 4, lp.x, lp.y, 75);
              grad.addColorStop(0, 'rgba(253, 224, 71, 0.28)');
              grad.addColorStop(1, 'rgba(253, 224, 71, 0)');
              ctx.fillStyle = grad;
              ctx.beginPath();
              ctx.arc(lp.x, lp.y, 75, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }

        ctx.restore();
      };

      if (!isSplit) {
        let targetX = 0;
        let targetY = 0;
        if (pr.hasRemotePartner) {
          const focusP = pr.localControlSlot === 1 ? w.p1 : w.p2;
          targetX = focusP.x + TILE_SIZE * 0.5;
          targetY = focusP.y + TILE_SIZE * 0.5;
        } else {
          targetX = (w.p1.x + w.p2.x) / 2 + TILE_SIZE * 0.5;
          targetY = (w.p1.y + w.p2.y) / 2 + TILE_SIZE * 0.5;
        }
        camUnified.x += (targetX - camUnified.x) * 0.16;
        camUnified.y += (targetY - camUnified.y) * 0.16;
        const c = clampCam(camUnified.x, camUnified.y, cw / zoomScale, ch / zoomScale);
        renderViewport(0, 0, cw, ch, c.x, c.y);
      } else {
        const halfW = Math.floor(cw / 2);
        camP1.x += (w.p1.x + 16 - camP1.x) * 0.16;
        camP1.y += (w.p1.y + 16 - camP1.y) * 0.16;
        camP2.x += (w.p2.x + 16 - camP2.x) * 0.16;
        camP2.y += (w.p2.y + 16 - camP2.y) * 0.16;

        const c1 = clampCam(camP1.x, camP1.y, halfW / zoomScale, ch / zoomScale);
        const c2 = clampCam(camP2.x, camP2.y, (cw - halfW) / zoomScale, ch / zoomScale);

        renderViewport(0, 0, halfW, ch, c1.x, c1.y);
        renderViewport(halfW, 0, cw - halfW, ch, c2.x, c2.y);

        ctx.fillStyle = '#0f172a';
        ctx.fillRect(halfW - 2, 0, 4, ch);
        ctx.fillStyle = '#334155';
        ctx.fillRect(halfW - 1, 0, 2, ch);
      }

      // Rain overlay
      if (w.weather === 'hujan') {
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.45)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (const d of raindrops) {
          ctx.moveTo(d.x, d.y);
          ctx.lineTo(d.x - d.len * 0.25, d.y + d.len);
        }
        ctx.stroke();
      }

      // Corner Mini-Radar (always keeps players oriented!)
      if (pr.screenState === 'PLAYING' && cw >= 420 && ch >= 280) {
        const radarScale = cw >= 800 ? 1.25 : 1.0;
        const rw = Math.round(MAP_COLS * radarScale);
        const rh = Math.round(MAP_ROWS * radarScale);
        const rx = cw - rw - 12;
        const ry = 10;

        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.fillRect(rx - 3, ry - 3, rw + 6, rh + 6);
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
        ctx.lineWidth = 1;
        ctx.strokeRect(rx - 3, ry - 3, rw + 6, rh + 6);

        // Coarse 4x4 sampled biomes on radar
        for (let ty = 0; ty < MAP_ROWS; ty += 3) {
          for (let tx = 0; tx < MAP_COLS; tx += 3) {
            const t = w.tiles[ty][tx];
            let col = '#4d8c3c';
            if (t === 'forest_grass') col = '#265322';
            else if (t === 'savanna_grass') col = '#9aa342';
            else if (t === 'water' || t === 'deep_water') col = '#2563eb';
            else if (t === 'dirt_path') col = '#b5895a';
            else if (t === 'cobble' || t === 'stone_floor') col = '#94a3b8';
            else if (t === 'farm_zone') col = '#65a30d';
            else if (t === 'bridge_broken') col = '#ef4444';
            ctx.fillStyle = col;
            ctx.fillRect(rx + tx * radarScale, ry + ty * radarScale, 3.2 * radarScale, 3.2 * radarScale);
          }
        }

        // Zone labels inside radar
        ctx.font = 'bold 7px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(255,255,255,0.8)';
        ctx.fillText('HUTAN', rx + 30 * radarScale, ry + 10 * radarScale);
        ctx.fillText('PASAR', rx + 41 * radarScale, ry + 26 * radarScale);
        ctx.fillText('KEBUN', rx + 20 * radarScale, ry + 43 * radarScale);
        ctx.fillText('DANAU', rx + 59 * radarScale, ry + 63 * radarScale);
        ctx.fillText('SABANA', rx + 88 * radarScale, ry + 27 * radarScale);

        // Home marker
        ctx.fillStyle = '#fde047';
        ctx.fillRect(rx + w.sharedHouse.tx * radarScale, ry + w.sharedHouse.ty * radarScale, 5, 4);

        // Players
        ctx.fillStyle = '#34d399';
        ctx.fillRect(rx + (w.p1.x / TILE_SIZE) * radarScale - 2, ry + (w.p1.y / TILE_SIZE) * radarScale - 2, 5, 5);
        ctx.fillStyle = '#fb7185';
        ctx.fillRect(rx + (w.p2.x / TILE_SIZE) * radarScale - 2, ry + (w.p2.y / TILE_SIZE) * radarScale - 2, 5, 5);
      }

      // Throttled HUD sync
      hudSyncAccum += dt;
      if (hudSyncAccum >= 0.1) {
        hudSyncAccum = 0;
        const p1tx = Math.floor((w.p1.x + 16) / TILE_SIZE);
        const p1ty = Math.floor((w.p1.y + 16) / TILE_SIZE);
        const p2tx = Math.floor((w.p2.x + 16) / TILE_SIZE);
        const p2ty = Math.floor((w.p2.y + 16) / TILE_SIZE);
        pr.onHudSync({
          p1Tool: w.p1.tool,
          p2Tool: w.p2.tool,
          p1Seed: w.p1.selectedSeed,
          p2Seed: w.p2.selectedSeed,
          p1Water: w.p1.waterLevel,
          p2Water: w.p2.waterLevel,
          p1Energy: Math.round(w.p1.energy),
          p2Energy: Math.round(w.p2.energy),
          p1Hunger: Math.round(w.p1.hunger),
          p2Hunger: Math.round(w.p2.hunger),
          p1Hint: computeContextHint(w.p1),
          p2Hint: computeContextHint(w.p2),
          p1Fishing: w.p1.fishing.active ? w.p1.fishing.catchHint : null,
          p2Fishing: w.p2.fishing.active ? w.p2.fishing.catchHint : null,
          p1Pos: { tx: p1tx, ty: p1ty },
          p2Pos: { tx: p2tx, ty: p2ty },
          zoneNameP1: getZoneName(p1tx, p1ty),
          zoneNameP2: getZoneName(p2tx, p2ty),
          tamedCount: w.animals.filter((a) => a.tamed).length,
          builtIds: w.buildPlots.filter((b) => b.built).map((b) => b.id),
          repairedIds: w.repairSites.filter((s) => s.repaired).map((s) => s.id),
          houseStage: w.sharedHouse.stage,
          dayCount: w.dayCount,
          timeOfDay: w.timeOfDay,
          weather: w.weather,
          isSplitActive: isSplit,
        });
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [worldRef, remotePartnerRef, virtualMoveRef, canvasActionsRef]);

  return (
    <canvas
      ref={canvasRef}
      className="pixel-canvas block w-full h-full select-none"
    />
  );
};

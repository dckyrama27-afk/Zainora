import { useCallback, useEffect, useRef, useState } from 'react';
import { CloudRain, Compass, Play, Sun, Wifi } from 'lucide-react';
import { AuthAndLobby, GAME_ICON_SRC } from './components/AuthAndLobby';
import { CookingEatModal } from './components/CookingEatModal';
import { GameCanvas, HudSnapshot, VirtualInputState, WorldRefState } from './components/GameCanvas';
import { InviteModal } from './components/InviteModal';
import { MissionDrawer } from './components/MissionDrawer';
import { MobileControls } from './components/MobileControls';
import { NpcShopDrawer, PlayerBar } from './components/PlayerHUD';
import { SharedHouseModal } from './components/SharedHouseModal';
import { sound } from './game/audio';
import { HOUSE_STAGE_REQUIREMENTS, ITEMS } from './game/items';
import {
  CameraMode,
  CameraZoomMode,
  CookingRecipe,
  GameNotification,
  GameScreenState,
  ItemId,
  LivePlayerSync,
  NPC,
  Player,
  ShopOffer,
  ToolType,
  ToolUpgrades,
  WorldMode,
  WorldSyncSnapshot,
} from './game/types';
import { buildWorldMap, TILE_SIZE } from './game/worldData';
import {
  createGuestSession,
  createHostSession,
  generateRoomCode,
  OnlineRoomSession,
  RoomEventPayload,
} from './services/worldService';

const DEFAULT_INVENTORY: Partial<Record<ItemId, number>> = {
  seed_carrot: 5,
  seed_wheat: 3,
  crop_carrot: 2,
  wood: 4,
  stone: 2,
  food_bread: 2,
};

function createInitialPlayer(id: 1 | 2, name?: string): Player {
  return {
    id,
    name: name || (id === 1 ? 'Helio' : 'Lune'),
    x: (id === 1 ? 39 : 41) * TILE_SIZE,
    y: 37 * TILE_SIZE,
    vx: 0,
    vy: 0,
    dir: 'down',
    animTimer: 0,
    walkFrame: 0,
    tool: id === 1 ? 'hoe' : 'hammer',
    selectedSeed: 'seed_carrot',
    actionCooldown: 0,
    swingTimer: 0,
    waterLevel: 10,
    energy: 100,
    hunger: 100,
    fishing: {
      active: false,
      phase: 'waiting',
      bobberX: 0,
      bobberY: 0,
      timer: 0,
      biteWindow: 0,
      catchHint: '',
    },
    stats: {
      cropsHarvested: 0,
      animalsHunted: 0,
      fishCaught: 0,
      structuresRepaired: 0,
      coinsEarned: 0,
    },
  };
}

function createInitialWorld(p1Name = 'Helio', p2Name = 'Lune'): WorldRefState {
  const map = buildWorldMap();
  return {
    tiles: map.tiles,
    solidMap: map.solidMap,
    loadedChunks: new Set<string>(),
    chunkTiles: new Map(),
    solidOverrides: new Map<string, boolean>(),
    cropPlots: map.cropPlots,
    resources: map.resources,
    repairSites: map.repairSites,
    buildPlots: map.buildPlots,
    sharedHouse: map.sharedHouse,
    signposts: map.signposts,
    fences: map.fences,
    lamps: map.lamps,
    npcs: map.npcs,
    animals: map.animals,
    houses: map.houses,
    p1: createInitialPlayer(1, p1Name),
    p2: createInitialPlayer(2, p2Name),
    projectiles: [],
    particles: [],
    floatingTexts: [],
    timeOfDay: 0.16,
    dayCount: 1,
    weather: 'cerah',
    weatherTimer: 50,
  };
}

function formatTimePhase(tod: number): string {
  if (tod < 0.25) return 'Pagi';
  if (tod < 0.56) return 'Siang';
  if (tod < 0.74) return 'Sore';
  return 'Malam';
}

export default function App() {
  const worldRef = useRef<WorldRefState>(createInitialWorld());
  const remotePartnerRef = useRef<LivePlayerSync | null>(null);
  const roomSessionRef = useRef<OnlineRoomSession | null>(null);
  const virtualMoveRef = useRef<VirtualInputState>({ dx: 0, dy: 0 });
  const canvasActionsRef = useRef<{
    triggerAction: (slot: 1 | 2, interactOnly?: boolean) => void;
    cycleTool: (slot: 1 | 2) => void;
  } | null>(null);

  // Screen & Online Room state (zero save data, zero missions)
  const [screenState, setScreenState] = useState<GameScreenState>('LOBBY');
  const [roomMode, setRoomMode] = useState<WorldMode>('solo');
  const [roomCode, setRoomCode] = useState('');
  const [localSlot, setLocalSlot] = useState<1 | 2>(1);
  const [hasRemotePartner, setHasRemotePartner] = useState(false);
  const [connectingOnline, setConnectingOnline] = useState(false);
  const [lobbyError, setLobbyError] = useState<string | null>(null);
  const [showInviteModal, setShowInviteModal] = useState(false);

  const [cameraMode, setCameraMode] = useState<CameraMode>('auto_split');
  const [cameraZoom, setCameraZoom] = useState<CameraZoomMode>('luas');
  const [p2AutoBot, setP2AutoBot] = useState(false);
  const [muted, setMuted] = useState(false);

  // Mobile Auto-Horizontal & Joystick detection
  const [viewport, setViewport] = useState({ w: window.innerWidth, h: window.innerHeight });
  const [isTouchDevice, setIsTouchDevice] = useState(false);

  // Individual Economy & Inventories (P1 & P2 punya dompet dan tas masing-masing)
  const [p1Coins, setP1Coins] = useState(150);
  const [p2Coins, setP2Coins] = useState(150);
  const [p1Inventory, setP1Inventory] = useState<Partial<Record<ItemId, number>>>({ ...DEFAULT_INVENTORY });
  const [p2Inventory, setP2Inventory] = useState<Partial<Record<ItemId, number>>>({ ...DEFAULT_INVENTORY });
  const [p1Upgrades, setP1Upgrades] = useState<ToolUpgrades>({
    hoeLevel: 1,
    rodLevel: 1,
    spearLevel: 1,
    hammerLevel: 1,
  });
  const [p2Upgrades, setP2Upgrades] = useState<ToolUpgrades>({
    hoeLevel: 1,
    rodLevel: 1,
    spearLevel: 1,
    hammerLevel: 1,
  });

  // UI Modals & Drawers
  const [activeNpcP1, setActiveNpcP1] = useState<NPC | null>(null);
  const [activeNpcP2, setActiveNpcP2] = useState<NPC | null>(null);
  const [houseModalPlayer, setHouseModalPlayer] = useState<1 | 2 | null>(null);
  const [cookingModalPlayer, setCookingModalPlayer] = useState<1 | 2 | null>(null);
  const [drawerTab, setDrawerTab] = useState<'map' | 'bag' | null>(null);
  const [notifications, setNotifications] = useState<GameNotification[]>([]);

  const [hudSnap, setHudSnap] = useState<HudSnapshot>({
    p1Tool: 'hoe',
    p2Tool: 'hammer',
    p1Seed: 'seed_carrot',
    p2Seed: 'seed_carrot',
    p1Water: 10,
    p2Water: 10,
    p1Energy: 100,
    p2Energy: 100,
    p1Hunger: 100,
    p2Hunger: 100,
    p1Hint: 'Cangkul: Bajak, tanam, siram & panen',
    p2Hint: 'Palu: Perbaiki, bangun & tebang/tambang',
    p1Fishing: null,
    p2Fishing: null,
    p1Pos: { tx: 39, ty: 37 },
    p2Pos: { tx: 41, ty: 37 },
    zoneNameP1: 'Halaman Rumah Helio & Lune',
    zoneNameP2: 'Halaman Rumah Helio & Lune',
    tamedCount: 0,
    builtIds: [],
    repairedIds: [],
    houseStage: 1,
    dayCount: 1,
    timeOfDay: 0.16,
    weather: 'cerah',
    isSplitActive: false,
  });

  // URL ?join=CODE detection
  const [initialJoinCode] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return (params.get('join') || '').toUpperCase();
  });

  useEffect(() => {
    const checkTouch = () => {
      const coarse = window.matchMedia('(pointer: coarse)').matches;
      setIsTouchDevice(coarse || 'ontouchstart' in window || navigator.maxTouchPoints > 0);
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    };
    checkTouch();
    window.addEventListener('resize', checkTouch);
    return () => window.removeEventListener('resize', checkTouch);
  }, []);

  useEffect(() => {
    return () => {
      roomSessionRef.current?.close();
    };
  }, []);

  const isMobile = isTouchDevice || Math.min(viewport.w, viewport.h) < 768;
  const isRotatedLandscape = isMobile && screenState === 'PLAYING' && viewport.h > viewport.w;

  const tryLockHorizontal = useCallback(async () => {
    if (!isMobile) return;
    try {
      const orient = screen.orientation as ScreenOrientation & {
        lock?: (o: string) => Promise<void>;
      };
      if (orient && typeof orient.lock === 'function') {
        await orient.lock('landscape');
      }
    } catch {
      // Fallback CSS auto-horizontal rotation handles portrait mobile browsers smoothly
    }
  }, [isMobile]);

  const notify = useCallback(
    (text: string, tone: 'gold' | 'green' | 'rose' | 'sky' = 'gold') => {
      const id = `${Date.now()}_${Math.random()}`;
      setNotifications((prev) => [...prev.slice(-2), { id, text, tone, timestamp: Date.now() }]);
      setTimeout(() => {
        setNotifications((prev) => prev.filter((n) => n.id !== id));
      }, 3600);
    },
    []
  );

  const resetSessionEconomy = useCallback((p1Name: string, p2Name: string) => {
    worldRef.current = createInitialWorld(p1Name, p2Name);
    remotePartnerRef.current = null;
    setP1Coins(150);
    setP2Coins(150);
    setP1Inventory({ ...DEFAULT_INVENTORY });
    setP2Inventory({ ...DEFAULT_INVENTORY });
    setP1Upgrades({ hoeLevel: 1, rodLevel: 1, spearLevel: 1, hammerLevel: 1 });
    setP2Upgrades({ hoeLevel: 1, rodLevel: 1, spearLevel: 1, hammerLevel: 1 });
    setActiveNpcP1(null);
    setActiveNpcP2(null);
    setHouseModalPlayer(null);
    setCookingModalPlayer(null);
    setDrawerTab(null);
  }, []);

  const buildWorldSnapshot = useCallback((): WorldSyncSnapshot => {
    const w = worldRef.current;
    return {
      p1Name: w.p1.name,
      p2Name: w.p2.name,
      dayCount: w.dayCount,
      timeOfDay: w.timeOfDay,
      weather: w.weather,
      house: { ...w.sharedHouse },
      repairedIds: w.repairSites.filter((s) => s.repaired).map((s) => s.id),
      builtPlotIds: w.buildPlots.filter((b) => b.built).map((b) => b.id),
      crops: w.cropPlots.map((c) => ({
        id: c.id,
        tx: c.tx,
        ty: c.ty,
        tilled: c.tilled,
        watered: c.watered,
        seedId: c.seedId,
        progress: Math.round(c.progress),
        stage: c.stage,
      })),
    };
  }, []);

  const applyWorldSnapshot = useCallback((snap: WorldSyncSnapshot) => {
    const w = worldRef.current;
    if (snap.p1Name) w.p1.name = snap.p1Name;
    if (snap.p2Name) w.p2.name = snap.p2Name;
    w.dayCount = snap.dayCount || 1;
    w.timeOfDay = snap.timeOfDay ?? 0.16;
    w.weather = snap.weather || 'cerah';
    w.sharedHouse = { ...snap.house };

    for (const site of w.repairSites) {
      if (snap.repairedIds.includes(site.id)) {
        site.repaired = true;
        site.progress = 100;
        if (site.kind === 'bridge') {
          for (let y = 29; y <= 30; y++) {
            for (let x = 58; x <= 63; x++) {
              w.tiles[y][x] = 'bridge_ok';
              w.solidMap[y][x] = false;
            }
          }
        }
      }
    }

    for (const bp of w.buildPlots) {
      if (snap.builtPlotIds.includes(bp.id)) {
        bp.built = true;
        bp.progress = 100;
        for (let y = bp.ty; y < bp.ty + bp.heightTiles - 1; y++) {
          for (let x = bp.tx; x < bp.tx + bp.widthTiles; x++) {
            w.solidMap[y][x] = true;
          }
        }
      }
    }

    const byId = new Map(w.cropPlots.map((p) => [p.id, p]));
    for (const c of snap.crops) {
      const existing = byId.get(c.id);
      if (existing) {
        existing.tilled = c.tilled;
        existing.watered = c.watered;
        existing.seedId = c.seedId;
        existing.progress = c.progress;
        existing.stage = c.stage;
      } else {
        w.cropPlots.push({ ...c });
      }
    }
  }, []);

  const handleIncomingRoomEvent = useCallback(
    (evt: RoomEventPayload) => {
      const w = worldRef.current;
      if (evt.type === 'guest_hello') {
        if (evt.p2Name) {
          w.p2.name = evt.p2Name.slice(0, 24);
          notify(`${w.p2.name} bergabung ke petualangan!`, 'green');
        }
      } else if (evt.type === 'house_update') {
        w.sharedHouse = { ...evt.house };
      } else if (evt.type === 'repair_done') {
        const site = w.repairSites.find((s) => s.id === evt.siteId);
        if (site && !site.repaired) {
          site.repaired = true;
          site.progress = 100;
          if (site.kind === 'bridge') {
            for (let y = 29; y <= 30; y++) {
              for (let x = 58; x <= 63; x++) {
                w.tiles[y][x] = 'bridge_ok';
                w.solidMap[y][x] = false;
              }
            }
          }
          notify(`${site.name} telah diperbaiki!`, 'gold');
        }
      } else if (evt.type === 'build_done') {
        const bp = w.buildPlots.find((b) => b.id === evt.plotId);
        if (bp && !bp.built) {
          bp.built = true;
          bp.progress = 100;
          for (let y = bp.ty; y < bp.ty + bp.heightTiles - 1; y++) {
            for (let x = bp.tx; x < bp.tx + bp.widthTiles; x++) {
              w.solidMap[y][x] = true;
            }
          }
          notify(`${bp.name} selesai dibangun!`, 'green');
        }
      } else if (evt.type === 'rest_day') {
        w.dayCount = evt.dayCount;
        w.timeOfDay = evt.timeOfDay;
        w.weather = evt.weather;
        w.p1.energy = 100;
        w.p2.energy = 100;
        w.p1.hunger = Math.max(60, w.p1.hunger);
        w.p2.hunger = Math.max(60, w.p2.hunger);
        notify(`Memasuki Hari ke-${w.dayCount}!`, 'sky');
      } else if (evt.type === 'gift_coins') {
        if (evt.fromId === 1) {
          setP1Coins((c) => Math.max(0, c - evt.amount));
          setP2Coins((c) => c + evt.amount);
        } else {
          setP2Coins((c) => Math.max(0, c - evt.amount));
          setP1Coins((c) => c + evt.amount);
        }
      } else if (evt.type === 'crop_update') {
        const existing = w.cropPlots.find((p) => p.id === evt.crop.id);
        if (existing) {
          existing.tilled = evt.crop.tilled;
          existing.watered = evt.crop.watered;
          existing.seedId = evt.crop.seedId as ItemId | null;
          existing.progress = evt.crop.progress;
          existing.stage = evt.crop.stage;
        } else {
          w.cropPlots.push({
            ...evt.crop,
            seedId: evt.crop.seedId as ItemId | null,
          });
        }
      }
    },
    [notify]
  );

  const handleStartAdventure = (mode: WorldMode, rawP1: string, rawP2: string) => {
    setLobbyError(null);
    roomSessionRef.current?.close();
    roomSessionRef.current = null;

    const p1Name = rawP1.trim().slice(0, 24) || 'Helio';
    const p2Name = rawP2.trim().slice(0, 24) || 'Lune';
    resetSessionEconomy(p1Name, p2Name);

    setRoomMode(mode);
    setLocalSlot(1);
    setHasRemotePartner(false);

    if (mode === 'coop') {
      const code = generateRoomCode();
      setRoomCode(code);
      const session = createHostSession(code, {
        onPartnerJoined: () => {
          setHasRemotePartner(true);
          session.sendSnapshot(buildWorldSnapshot());
          notify('Partner online terhubung ke room!', 'green');
        },
        onPartnerDisconnected: () => {
          setHasRemotePartner(false);
          remotePartnerRef.current = null;
          notify('Partner online terputus.', 'rose');
        },
        onPartnerPlayer: (p) => {
          remotePartnerRef.current = p;
        },
        onEvent: handleIncomingRoomEvent,
        onError: (msg) => {
          notify(msg, 'rose');
        },
      });
      roomSessionRef.current = session;
      setShowInviteModal(true);
    } else {
      setRoomCode('');
      setShowInviteModal(false);
    }

    setScreenState('PLAYING');
    tryLockHorizontal();
  };

  const handleJoinOnline = (rawCode: string, rawP2Name: string) => {
    const cleanCode = rawCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!cleanCode) {
      setLobbyError('Masukkan kode undangan terlebih dahulu.');
      return;
    }

    setLobbyError(null);
    setConnectingOnline(true);
    roomSessionRef.current?.close();
    roomSessionRef.current = null;

    const p2Name = rawP2Name.trim().slice(0, 24) || 'Lune';
    resetSessionEconomy('Helio', p2Name);

    const session = createGuestSession(cleanCode, {
      onConnected: () => {
        setConnectingOnline(false);
        setRoomMode('coop');
        setRoomCode(cleanCode);
        setLocalSlot(2);
        setHasRemotePartner(true);
        setShowInviteModal(false);
        session.sendEvent({ type: 'guest_hello', p2Name });
        setScreenState('PLAYING');
        tryLockHorizontal();
        notify(`Terhubung ke room ${cleanCode} sebagai ${p2Name}!`, 'green');
      },
      onDisconnected: () => {
        setHasRemotePartner(false);
        remotePartnerRef.current = null;
        notify('Koneksi ke Host terputus.', 'rose');
      },
      onSnapshot: (snap) => {
        applyWorldSnapshot(snap);
        worldRef.current.p2.name = p2Name;
      },
      onPartnerPlayer: (p) => {
        remotePartnerRef.current = p;
      },
      onEvent: handleIncomingRoomEvent,
      onError: (msg) => {
        setConnectingOnline(false);
        setLobbyError(msg);
      },
    });
    roomSessionRef.current = session;
  };

  const handlePushLocalState = useCallback(
    (slot: 1 | 2) => {
      if (!roomSessionRef.current || !hasRemotePartner) return;
      const p = slot === 1 ? worldRef.current.p1 : worldRef.current.p2;
      roomSessionRef.current.sendPlayer({
        slot,
        name: p.name,
        x: p.x,
        y: p.y,
        dir: p.dir,
        walkFrame: p.walkFrame,
        tool: p.tool,
        selectedSeed: p.selectedSeed,
        energy: p.energy,
        hunger: p.hunger,
        waterLevel: p.waterLevel,
        swingTimer: p.swingTimer,
        fishing: { ...p.fishing },
      });
    },
    [hasRemotePartner]
  );

  const handleRoomEvent = useCallback((evt: RoomEventPayload) => {
    roomSessionRef.current?.sendEvent(evt);
  }, []);

  const addItem = useCallback((playerId: 1 | 2, id: ItemId, qty: number) => {
    const setter = playerId === 1 ? setP1Inventory : setP2Inventory;
    setter((prev) => ({ ...prev, [id]: (prev[id] || 0) + qty }));
  }, []);

  const consumeItem = useCallback((playerId: 1 | 2, id: ItemId, qty: number): boolean => {
    let ok = false;
    const setter = playerId === 1 ? setP1Inventory : setP2Inventory;
    setter((prev) => {
      const cur = prev[id] || 0;
      if (cur < qty) return prev;
      ok = true;
      return { ...prev, [id]: cur - qty };
    });
    return ok;
  }, []);

  const earnCoins = useCallback(
    (playerId: 1 | 2, amount: number, sourceLabel?: string) => {
      if (playerId === 1) {
        setP1Coins((c) => c + amount);
      } else {
        setP2Coins((c) => c + amount);
      }
      if (sourceLabel) {
        notify(`P${playerId} +${amount} Koin (${sourceLabel})`, 'gold');
      }
    },
    [notify]
  );

  const handleEatFood = (playerId: 1 | 2, itemId: ItemId) => {
    const inv = playerId === 1 ? p1Inventory : p2Inventory;
    if ((inv[itemId] || 0) <= 0) return;
    consumeItem(playerId, itemId, 1);
    const def = ITEMS[itemId];
    const targetP = playerId === 1 ? worldRef.current.p1 : worldRef.current.p2;
    targetP.hunger = Math.min(100, targetP.hunger + (def.restoreHunger || 20));
    targetP.energy = Math.min(100, targetP.energy + (def.restoreEnergy || 15));
    sound.playSeed();
    notify(`P${playerId} memakan ${def.name} (+Energi & Lapar)`, 'green');
  };

  const handleCookRecipe = (playerId: 1 | 2, recipe: CookingRecipe) => {
    const inv = playerId === 1 ? p1Inventory : p2Inventory;
    const kitchenBuilt = worldRef.current.buildPlots.some((b) => b.id === 'build_kitchen' && b.built);
    if (recipe.requiresKitchen && !kitchenBuilt) return;

    const hasAll = Object.entries(recipe.ingredients).every(
      ([id, req]) => (inv[id as ItemId] || 0) >= (req || 0)
    );
    if (!hasAll) return;

    const setInv = playerId === 1 ? setP1Inventory : setP2Inventory;
    setInv((prev) => {
      const next = { ...prev };
      for (const [id, req] of Object.entries(recipe.ingredients)) {
        next[id as ItemId] = (next[id as ItemId] || 0) - (req || 0);
      }
      next[recipe.outputId] = (next[recipe.outputId] || 0) + 1;
      return next;
    });
    sound.playQuestClaim();
    notify(`P${playerId} memasak ${recipe.name}!`, 'gold');
  };

  const handleNpcTrade = (playerId: 1 | 2, offer: ShopOffer) => {
    const coins = playerId === 1 ? p1Coins : p2Coins;
    const setCoins = playerId === 1 ? setP1Coins : setP2Coins;
    const inv = playerId === 1 ? p1Inventory : p2Inventory;
    const setInv = playerId === 1 ? setP1Inventory : setP2Inventory;
    const setUpg = playerId === 1 ? setP1Upgrades : setP2Upgrades;

    if (offer.type === 'buy' && offer.itemId) {
      if (coins < offer.price) return;
      setCoins((c) => c - offer.price);
      addItem(playerId, offer.itemId, offer.qty || 1);
      sound.playCoin();
      notify(`P${playerId} membeli ${offer.title}`, 'sky');
    } else if (offer.type === 'upgrade' && offer.upgradeKey) {
      if (coins < offer.price) return;
      setCoins((c) => c - offer.price);
      setUpg((prev) => ({
        ...prev,
        [offer.upgradeKey!]: Math.min(3, prev[offer.upgradeKey!] + 1),
      }));
      sound.playRepairComplete();
      notify(`P${playerId} upgrade: ${offer.title}`, 'gold');
    } else if (offer.type === 'sell' && offer.itemId) {
      const qty = offer.qty || 1;
      if ((inv[offer.itemId] || 0) < qty) return;
      setInv((prev) => ({
        ...prev,
        [offer.itemId!]: (prev[offer.itemId!] || 0) - qty,
      }));
      sound.playCoin();
      earnCoins(playerId, offer.price);
    } else if (offer.type === 'bundle' && offer.bundleItems) {
      const hasAll = Object.entries(offer.bundleItems).every(
        ([k, req]) => (inv[k as ItemId] || 0) >= (req || 0)
      );
      if (!hasAll) return;
      setInv((prev) => {
        const copy = { ...prev };
        for (const [k, req] of Object.entries(offer.bundleItems!)) {
          copy[k as ItemId] = (copy[k as ItemId] || 0) - (req || 0);
        }
        return copy;
      });
      sound.playQuestClaim();
      earnCoins(playerId, offer.price, offer.title);
    }
  };

  const handleSellAllForPlayer = (playerId: 1 | 2) => {
    const sellCats = new Set(['crop', 'fish', 'hunt', 'special', 'animal_product']);
    const inv = playerId === 1 ? p1Inventory : p2Inventory;
    const setInv = playerId === 1 ? setP1Inventory : setP2Inventory;
    let payout = 0;
    const nextInv = { ...inv };
    for (const key of Object.keys(nextInv) as ItemId[]) {
      const count = nextInv[key] || 0;
      if (count > 0 && sellCats.has(ITEMS[key].category)) {
        payout += count * Math.round(ITEMS[key].sellPrice * 1.2);
        nextInv[key] = 0;
      }
    }
    if (payout <= 0) {
      notify(`Tas P${playerId} belum punya hasil untuk dijual.`, 'rose');
      return;
    }
    setInv(nextInv);
    sound.playQuestClaim();
    earnCoins(playerId, payout, `Jual Hasil P${playerId}`);
  };

  const handleContributeHouse = (
    playerId: 1 | 2,
    kind: 'wood' | 'stone' | 'iron' | 'coins'
  ) => {
    const h = worldRef.current.sharedHouse;
    const nextReq = HOUSE_STAGE_REQUIREMENTS.find((r) => r.stage === h.stage + 1);
    if (!nextReq) return;

    if (kind === 'coins') {
      const coins = playerId === 1 ? p1Coins : p2Coins;
      if (coins < 20 || h.contribCoins >= nextReq.coins) return;
      if (playerId === 1) setP1Coins((c) => c - 20);
      else setP2Coins((c) => c - 20);
      h.contribCoins = Math.min(nextReq.coins, h.contribCoins + 20);
    } else {
      const inv = playerId === 1 ? p1Inventory : p2Inventory;
      if ((inv[kind] || 0) < 1) return;
      consumeItem(playerId, kind, 1);
      if (kind === 'wood') h.contribWood = Math.min(nextReq.wood, h.contribWood + 1);
      if (kind === 'stone') h.contribStone = Math.min(nextReq.stone, h.contribStone + 1);
      if (kind === 'iron') h.contribIron = Math.min(nextReq.iron, h.contribIron + 1);
    }
    sound.playHammer();

    if (
      h.contribWood >= nextReq.wood &&
      h.contribStone >= nextReq.stone &&
      h.contribIron >= nextReq.iron &&
      h.contribCoins >= nextReq.coins
    ) {
      h.stage += 1;
      h.contribWood = 0;
      h.contribStone = 0;
      h.contribIron = 0;
      h.contribCoins = 0;
      sound.playRepairComplete();
      notify(`Rumah Bersama naik ke Tahap ${h.stage}/4!`, 'gold');
    }

    handleRoomEvent({ type: 'house_update', house: { ...h } });
  };

  const handleRestAtHome = () => {
    const w = worldRef.current;
    w.p1.energy = 100;
    w.p2.energy = 100;
    w.p1.hunger = Math.max(60, w.p1.hunger);
    w.p2.hunger = Math.max(60, w.p2.hunger);
    w.dayCount += 1;
    w.timeOfDay = 0.12;
    w.weather = Math.random() < 0.35 ? 'hujan' : 'cerah';

    const stallBuilt = w.buildPlots.some((bp) => bp.id === 'build_stall' && bp.built);
    if (stallBuilt) {
      earnCoins(1, 65, 'Lapak Jualan Pagi');
      earnCoins(2, 65, 'Lapak Jualan Pagi');
    }

    handleRoomEvent({
      type: 'rest_day',
      dayCount: w.dayCount,
      timeOfDay: w.timeOfDay,
      weather: w.weather,
    });

    sound.playQuestClaim();
    setHouseModalPlayer(null);
    notify(`Selamat pagi! Memasuki Hari ke-${w.dayCount} dengan energi penuh.`, 'green');
  };

  const handleGiftCoins = (fromId: 1 | 2, amount: number) => {
    const p1Label = worldRef.current.p1.name;
    const p2Label = worldRef.current.p2.name;
    if (fromId === 1 && p1Coins >= amount) {
      setP1Coins((c) => c - amount);
      setP2Coins((c) => c + amount);
      handleRoomEvent({ type: 'gift_coins', fromId, amount });
      sound.playCoin();
      notify(`${p1Label} mengirim ${amount} Koin ke ${p2Label}`, 'gold');
    } else if (fromId === 2 && p2Coins >= amount) {
      setP2Coins((c) => c - amount);
      setP1Coins((c) => c + amount);
      handleRoomEvent({ type: 'gift_coins', fromId, amount });
      sound.playCoin();
      notify(`${p2Label} mengirim ${amount} Koin ke ${p1Label}`, 'gold');
    }
  };

  const handleOpenNpc = useCallback((playerId: 1 | 2, npc: NPC) => {
    if (playerId === 1) setActiveNpcP1(npc);
    else setActiveNpcP2(npc);
  }, []);

  const toggleMute = () => {
    sound.muted = !muted;
    setMuted(!muted);
  };

  const handleExitToLobby = () => {
    roomSessionRef.current?.close();
    roomSessionRef.current = null;
    setHasRemotePartner(false);
    setShowInviteModal(false);
    setScreenState('LOBBY');
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        if (showInviteModal) setShowInviteModal(false);
        else if (cookingModalPlayer) setCookingModalPlayer(null);
        else if (houseModalPlayer) setHouseModalPlayer(null);
        else if (drawerTab) setDrawerTab(null);
        else if (activeNpcP1 || activeNpcP2) {
          setActiveNpcP1(null);
          setActiveNpcP2(null);
        } else if (screenState === 'PLAYING') {
          setScreenState('PAUSED');
        } else if (screenState === 'PAUSED') {
          setScreenState('PLAYING');
        }
      } else if (e.code === 'KeyC' && screenState === 'PLAYING') {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag !== 'INPUT' && tag !== 'TEXTAREA') {
          setCookingModalPlayer((prev) => (prev ? null : localSlot));
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showInviteModal, cookingModalPlayer, houseModalPlayer, drawerTab, activeNpcP1, activeNpcP2, screenState, localSlot]);

  const shellStyle: React.CSSProperties = isRotatedLandscape
    ? {
        width: `${viewport.h}px`,
        height: `${viewport.w}px`,
        transform: 'rotate(90deg) translateY(-100%)',
        transformOrigin: 'top left',
      }
    : {
        width: '100vw',
        height: '100vh',
      };

  const kitchenBuilt = hudSnap.builtIds.includes('build_kitchen');

  return (
    <div
      style={shellStyle}
      className="relative overflow-hidden bg-slate-950 flex flex-col select-none"
    >
      {/* Top Bar */}
      <header className="h-12 shrink-0 px-4 bg-slate-900/95 border-b border-slate-800 flex items-center justify-between gap-4 z-30">
        <div className="flex items-center gap-2.5 min-w-0 shrink-0">
          <img
            src={GAME_ICON_SRC}
            alt="Ikon Desa Harmoni"
            className="h-9 w-auto object-contain rounded border border-amber-400/50 shrink-0 bg-slate-950"
          />
          <span className="font-display text-base font-bold tracking-tight text-white whitespace-nowrap truncate max-w-[160px] sm:max-w-none">
            Desa Harmoni
          </span>
        </div>

        <nav className="flex items-center gap-4 text-xs sm:text-sm font-medium text-slate-300 overflow-x-auto">
          <button
            type="button"
            onClick={() => setDrawerTab('map')}
            className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Peta
          </button>
          <button
            type="button"
            onClick={() => setDrawerTab('bag')}
            className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Tas
          </button>
          {roomMode === 'coop' && roomCode && (
            <button
              type="button"
              onClick={() => setShowInviteModal(true)}
              className="text-amber-300 hover:text-amber-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Undang ({roomCode})
            </button>
          )}
          <button
            type="button"
            onClick={() => setCameraZoom((z) => (z === 'luas' ? 'normal' : 'luas'))}
            className="hidden sm:inline-block hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Kamera: {cameraZoom === 'luas' ? 'Luas' : 'Dekat'}
          </button>
          <button
            type="button"
            onClick={() =>
              setCameraMode((m) => (m === 'auto_split' ? 'always_split' : 'auto_split'))
            }
            className="hidden md:inline-block hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {cameraMode === 'auto_split' ? 'Dinamis' : 'Belah'}
          </button>
          <button
            type="button"
            onClick={toggleMute}
            className="hidden md:inline-block hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {muted ? 'Hening' : 'Suara'}
          </button>
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExitToLobby}
            className="px-3 py-1.5 text-xs font-semibold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Lobi
          </button>
        </div>
      </header>

      {/* Main World Canvas */}
      <main className="relative flex-1 min-h-0 overflow-hidden">
        <GameCanvas
          worldRef={worldRef}
          screenState={screenState}
          cameraMode={cameraMode}
          cameraZoom={cameraZoom}
          p2AutoBot={p2AutoBot}
          localControlSlot={localSlot}
          hasRemotePartner={hasRemotePartner}
          remotePartnerRef={remotePartnerRef}
          virtualMoveRef={virtualMoveRef}
          canvasActionsRef={canvasActionsRef}
          p1Inventory={p1Inventory}
          p2Inventory={p2Inventory}
          p1Upgrades={p1Upgrades}
          p2Upgrades={p2Upgrades}
          onAddItem={addItem}
          onConsumeItem={consumeItem}
          onEarnCoins={earnCoins}
          onOpenNpc={handleOpenNpc}
          onOpenHouseModal={(pid) => setHouseModalPlayer(pid)}
          onOpenCookingModal={(pid) => setCookingModalPlayer(pid)}
          onHudSync={setHudSnap}
          onNotify={notify}
          onPushLocalState={handlePushLocalState}
          onRoomEvent={handleRoomEvent}
        />

        {/* Zone, Day-Night & Weather Indicator (Top Left) */}
        {screenState === 'PLAYING' && (
          <div className="absolute top-2.5 left-3 z-20 flex flex-wrap items-center gap-2 px-3 py-1.5 rounded-md bg-slate-900/88 border border-slate-700/80 text-xs text-slate-200 pointer-events-none max-w-[calc(100%-190px)]">
            <span className="flex items-center gap-1 text-amber-300 font-semibold">
              <Compass className="w-3.5 h-3.5" />
              <span>{localSlot === 1 ? hudSnap.zoneNameP1 : hudSnap.zoneNameP2}</span>
            </span>
            <span className="text-slate-500">·</span>
            {hudSnap.weather === 'hujan' ? (
              <CloudRain className="w-3.5 h-3.5 text-sky-400" />
            ) : (
              <Sun className="w-3.5 h-3.5 text-amber-400" />
            )}
            <span className="font-mono-num">
              Hari {hudSnap.dayCount} · {formatTimePhase(hudSnap.timeOfDay)} ·{' '}
              {hudSnap.weather === 'hujan' ? 'Hujan' : 'Cerah'}
            </span>
            <span className="text-slate-500">·</span>
            <span className="text-emerald-300">Rumah {hudSnap.houseStage}/4</span>
            {hudSnap.tamedCount > 0 && (
              <>
                <span className="text-slate-500">·</span>
                <span className="text-rose-300">Ternak {hudSnap.tamedCount}</span>
              </>
            )}
            {hasRemotePartner && (
              <>
                <span className="text-slate-500">·</span>
                <span className="text-sky-300 flex items-center gap-1">
                  <Wifi className="w-3 h-3" /> 2P Online
                </span>
              </>
            )}
          </div>
        )}

        {/* Toast Notifications */}
        {notifications.length > 0 && (
          <div className="absolute top-12 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1 pointer-events-none">
            {notifications.map((n) => (
              <div
                key={n.id}
                className="px-3 py-1 rounded-md bg-slate-900/92 border border-slate-700 text-xs font-medium text-amber-200 shadow-lg whitespace-nowrap"
              >
                {n.text}
              </div>
            ))}
          </div>
        )}

        {/* NPC Shop Drawers */}
        {activeNpcP1 && (
          <NpcShopDrawer
            playerId={1}
            playerName={worldRef.current.p1.name}
            npc={activeNpcP1}
            coins={p1Coins}
            inventory={p1Inventory}
            upgrades={p1Upgrades}
            onTrade={(offer) => handleNpcTrade(1, offer)}
            onSellAllCropsAndFish={() => handleSellAllForPlayer(1)}
            onOpenMap={() => setDrawerTab('map')}
            onClose={() => setActiveNpcP1(null)}
          />
        )}
        {activeNpcP2 && (
          <NpcShopDrawer
            playerId={2}
            playerName={worldRef.current.p2.name}
            npc={activeNpcP2}
            coins={p2Coins}
            inventory={p2Inventory}
            upgrades={p2Upgrades}
            onTrade={(offer) => handleNpcTrade(2, offer)}
            onSellAllCropsAndFish={() => handleSellAllForPlayer(2)}
            onOpenMap={() => setDrawerTab('map')}
            onClose={() => setActiveNpcP2(null)}
          />
        )}

        {/* Mobile Virtual Joystick & Action Buttons */}
        {isMobile && screenState === 'PLAYING' && (
          <MobileControls
            isRotatedLandscape={isRotatedLandscape}
            virtualMoveRef={virtualMoveRef}
            onAction={() => canvasActionsRef.current?.triggerAction(localSlot, false)}
            onInteract={() => canvasActionsRef.current?.triggerAction(localSlot, true)}
            onCycleTool={() => canvasActionsRef.current?.cycleTool(localSlot)}
          />
        )}

        {/* Bottom HUD Bars (4 Permanent Tools + Cooking/Eating) */}
        {screenState === 'PLAYING' && (
          <div className="absolute bottom-2 inset-x-2 z-20 flex items-end justify-between gap-2 pointer-events-none">
            {(!isMobile || localSlot === 1) && (
              <PlayerBar
                playerId={1}
                playerName={worldRef.current.p1.name}
                coins={p1Coins}
                energy={hudSnap.p1Energy}
                hunger={hudSnap.p1Hunger}
                activeTool={hudSnap.p1Tool}
                selectedSeed={hudSnap.p1Seed}
                waterLevel={hudSnap.p1Water}
                hint={hudSnap.p1Hint}
                fishingHint={hudSnap.p1Fishing}
                inventory={p1Inventory}
                compact={isMobile}
                onSelectTool={(tool: ToolType) => {
                  worldRef.current.p1.tool = tool;
                }}
                onSelectSeed={(seed: ItemId) => {
                  worldRef.current.p1.selectedSeed = seed;
                }}
                onOpenCooking={() => setCookingModalPlayer(1)}
              />
            )}

            {(!isMobile || localSlot === 2) && (
              <PlayerBar
                playerId={2}
                playerName={worldRef.current.p2.name}
                coins={p2Coins}
                energy={hudSnap.p2Energy}
                hunger={hudSnap.p2Hunger}
                activeTool={hudSnap.p2Tool}
                selectedSeed={hudSnap.p2Seed}
                waterLevel={hudSnap.p2Water}
                hint={hudSnap.p2Hint}
                fishingHint={hudSnap.p2Fishing}
                inventory={p2Inventory}
                compact={isMobile}
                onSelectTool={(tool: ToolType) => {
                  worldRef.current.p2.tool = tool;
                }}
                onSelectSeed={(seed: ItemId) => {
                  worldRef.current.p2.selectedSeed = seed;
                }}
                onOpenCooking={() => setCookingModalPlayer(2)}
              />
            )}
          </div>
        )}
      </main>

      {/* Modals */}
      {houseModalPlayer && (
        <SharedHouseModal
          playerId={houseModalPlayer}
          playerName={houseModalPlayer === 1 ? worldRef.current.p1.name : worldRef.current.p2.name}
          partnerName={houseModalPlayer === 1 ? worldRef.current.p2.name : worldRef.current.p1.name}
          house={worldRef.current.sharedHouse}
          playerCoins={houseModalPlayer === 1 ? p1Coins : p2Coins}
          playerInventory={houseModalPlayer === 1 ? p1Inventory : p2Inventory}
          onContribute={handleContributeHouse}
          onRestAtHome={handleRestAtHome}
          onOpenCooking={() => setCookingModalPlayer(houseModalPlayer)}
          onGiftCoins={handleGiftCoins}
          onClose={() => setHouseModalPlayer(null)}
        />
      )}

      {cookingModalPlayer && (
        <CookingEatModal
          playerId={cookingModalPlayer}
          playerName={cookingModalPlayer === 1 ? worldRef.current.p1.name : worldRef.current.p2.name}
          energy={cookingModalPlayer === 1 ? hudSnap.p1Energy : hudSnap.p2Energy}
          hunger={cookingModalPlayer === 1 ? hudSnap.p1Hunger : hudSnap.p2Hunger}
          kitchenBuilt={kitchenBuilt}
          inventory={cookingModalPlayer === 1 ? p1Inventory : p2Inventory}
          onEat={handleEatFood}
          onCook={handleCookRecipe}
          onClose={() => setCookingModalPlayer(null)}
        />
      )}

      {showInviteModal && roomCode && (
        <InviteModal
          worldName={`Petualangan ${worldRef.current.p1.name} & ${worldRef.current.p2.name}`}
          inviteCode={roomCode}
          hasPartnerJoined={hasRemotePartner}
          onClose={() => setShowInviteModal(false)}
        />
      )}

      {drawerTab && (
        <MissionDrawer
          initialTab={drawerTab}
          p1Name={worldRef.current.p1.name}
          p2Name={worldRef.current.p2.name}
          p1Coins={p1Coins}
          p2Coins={p2Coins}
          p1Inventory={p1Inventory}
          p2Inventory={p2Inventory}
          tiles={worldRef.current.tiles}
          npcs={worldRef.current.npcs}
          repairSites={worldRef.current.repairSites}
          buildPlots={worldRef.current.buildPlots}
          sharedHouse={worldRef.current.sharedHouse}
          p1Pos={hudSnap.p1Pos}
          p2Pos={hudSnap.p2Pos}
          focusSlot={localSlot}
          onClose={() => setDrawerTab(null)}
        />
      )}

      {/* Pause Overlay */}
      {screenState === 'PAUSED' && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-xl shadow-2xl max-w-xs w-full p-5 space-y-3 text-center">
            <h3 className="text-base font-bold text-white">Permainan Dijeda</h3>
            <p className="text-xs text-slate-400">
              {worldRef.current.p1.name} & {worldRef.current.p2.name} · Hari ke-{hudSnap.dayCount}
            </p>
            <button
              type="button"
              onClick={() => setScreenState('PLAYING')}
              className="w-full py-2.5 px-4 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4" />
              <span>Lanjutkan Petualangan</span>
            </button>
            <button
              type="button"
              onClick={handleExitToLobby}
              className="w-full py-2 px-4 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs cursor-pointer"
            >
              Kembali ke Lobi
            </button>
          </div>
        </div>
      )}

      {/* Lobby Overlay */}
      {screenState === 'LOBBY' && (
        <AuthAndLobby
          initialJoinCode={initialJoinCode}
          p2AutoBot={p2AutoBot}
          onToggleBot={setP2AutoBot}
          onStartAdventure={handleStartAdventure}
          onJoinOnline={handleJoinOnline}
          connectingOnline={connectingOnline}
          errorMessage={lobbyError}
        />
      )}
    </div>
  );
}

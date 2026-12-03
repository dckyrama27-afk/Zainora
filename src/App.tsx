import { useCallback, useEffect, useRef, useState } from 'react';
import { CloudRain, Compass, HardDrive, Sun } from 'lucide-react';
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
  LocalUserProfile,
  NPC,
  Player,
  QuestObjective,
  SavedWorldRecord,
  ShopOffer,
  ToolType,
  ToolUpgrades,
  WorldMode,
  WorldSavedPayload,
} from './game/types';
import { buildWorldMap, TILE_SIZE } from './game/worldData';
import {
  clearUserProfile,
  createLocalWorld,
  deleteLocalWorld,
  exportWorldToJson,
  getStoredProfile,
  importWorldFromJson,
  joinWorldByInviteCode,
  listMyWorlds,
  pushLivePlayerState,
  renameWorldCharacters,
  saveUserProfile,
  saveWorldToLocal,
  subscribeWorldUpdates,
} from './services/worldService';

function createInitialPlayer(id: 1 | 2, name?: string): Player {
  return {
    id,
    name: name || (id === 1 ? 'Raka' : 'Nadia'),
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

function createInitialWorld(): { world: WorldRefState; quests: QuestObjective[] } {
  const map = buildWorldMap();
  return {
    world: {
      tiles: map.tiles,
      solidMap: map.solidMap,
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
      p1: createInitialPlayer(1),
      p2: createInitialPlayer(2),
      projectiles: [],
      particles: [],
      floatingTexts: [],
      timeOfDay: 0.16,
      dayCount: 1,
      weather: 'cerah',
      weatherTimer: 50,
    },
    quests: map.quests,
  };
}

function formatTimePhase(tod: number): string {
  if (tod < 0.25) return 'Pagi';
  if (tod < 0.56) return 'Siang';
  if (tod < 0.74) return 'Sore';
  return 'Malam';
}

export default function App() {
  const initDataRef = useRef(createInitialWorld());
  const worldRef = useRef<WorldRefState>(initDataRef.current.world);
  const remotePartnerRef = useRef<LivePlayerSync | null>(null);
  const virtualMoveRef = useRef<VirtualInputState>({ dx: 0, dy: 0 });
  const canvasActionsRef = useRef<{
    triggerAction: (slot: 1 | 2, interactOnly?: boolean) => void;
    cycleTool: (slot: 1 | 2) => void;
  } | null>(null);

  // Local Profile & Saved World Lobby state
  const [user, setUser] = useState<LocalUserProfile | null>(() => getStoredProfile());
  const [authError, setAuthError] = useState<string | null>(null);
  const [savedWorlds, setSavedWorlds] = useState<SavedWorldRecord[]>(() => listMyWorlds());
  const [currentWorld, setCurrentWorld] = useState<SavedWorldRecord | null>(null);
  const [savingWorld, setSavingWorld] = useState(false);
  const [showInviteModal, setShowInviteModal] = useState(false);

  // Screen & Layout Mode
  const [screenState, setScreenState] = useState<GameScreenState>('AUTH_LOBBY');
  const [cameraMode, setCameraMode] = useState<CameraMode>('auto_split');
  const [cameraZoom, setCameraZoom] = useState<CameraZoomMode>('luas');
  const [p2AutoBot, setP2AutoBot] = useState(false);
  const [muted, setMuted] = useState(false);

  // Mobile Auto-Horizontal & Joystick detection
  const [viewport, setViewport] = useState({ w: window.innerWidth, h: window.innerHeight });
  const [isTouchDevice, setIsTouchDevice] = useState(false);

  // Individual Economy & Inventories (P1 & P2 punya penghasilan masing-masing!)
  const [p1Coins, setP1Coins] = useState(150);
  const [p2Coins, setP2Coins] = useState(150);
  const [p1Earned, setP1Earned] = useState(150);
  const [p2Earned, setP2Earned] = useState(150);
  const [p1Inventory, setP1Inventory] = useState<Partial<Record<ItemId, number>>>({
    seed_carrot: 5,
    seed_wheat: 3,
    crop_carrot: 2,
    wood: 4,
    stone: 2,
    food_bread: 2,
  });
  const [p2Inventory, setP2Inventory] = useState<Partial<Record<ItemId, number>>>({
    seed_carrot: 5,
    seed_wheat: 3,
    crop_carrot: 2,
    wood: 4,
    stone: 2,
    food_bread: 2,
  });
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
  const [quests, setQuests] = useState<QuestObjective[]>(initDataRef.current.quests);

  // UI Modals & Drawers
  const [activeNpcP1, setActiveNpcP1] = useState<NPC | null>(null);
  const [activeNpcP2, setActiveNpcP2] = useState<NPC | null>(null);
  const [houseModalPlayer, setHouseModalPlayer] = useState<1 | 2 | null>(null);
  const [cookingModalPlayer, setCookingModalPlayer] = useState<1 | 2 | null>(null);
  const [drawerTab, setDrawerTab] = useState<'missions' | 'map' | 'bag' | null>(null);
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
    zoneNameP1: 'Halaman Rumah & Kandang',
    zoneNameP2: 'Halaman Rumah & Kandang',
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

  const isMobile = isTouchDevice || Math.min(viewport.w, viewport.h) < 768;
  const isRotatedLandscape = isMobile && screenState === 'PLAYING' && viewport.h > viewport.w;

  const tryLockHorizontal = async () => {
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
  };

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

  // Sync saved world list whenever profile changes
  useEffect(() => {
    if (user) {
      setSavedWorlds(listMyWorlds());
    } else {
      setCurrentWorld(null);
      setScreenState('AUTH_LOBBY');
    }
  }, [user]);

  const handleLocalLogin = (displayName: string, email?: string) => {
    setAuthError(null);
    tryLockHorizontal();
    const profile = saveUserProfile(displayName, email);
    setUser(profile);
    setSavedWorlds(listMyWorlds());
  };

  const handleSignOut = () => {
    clearUserProfile();
    setUser(null);
    setCurrentWorld(null);
    setScreenState('AUTH_LOBBY');
  };

  const buildSavedPayload = useCallback((): WorldSavedPayload => {
    const w = worldRef.current;
    return {
      p1Name: w.p1.name,
      p2Name: w.p2.name,
      crops: w.cropPlots.map((c) => ({
        id: c.id,
        tilled: c.tilled,
        watered: c.watered,
        seedId: c.seedId,
        progress: Math.round(c.progress),
        stage: c.stage,
      })),
      repairedIds: w.repairSites.filter((s) => s.repaired).map((s) => s.id),
      builtPlotIds: w.buildPlots.filter((b) => b.built).map((b) => b.id),
      tamedAnimalIds: w.animals.filter((a) => a.tamed).map((a) => a.id),
      house: {
        stage: w.sharedHouse.stage,
        contribWood: w.sharedHouse.contribWood,
        contribStone: w.sharedHouse.contribStone,
        contribIron: w.sharedHouse.contribIron,
        contribCoins: w.sharedHouse.contribCoins,
      },
      p1Coins,
      p2Coins,
      p1Earned,
      p2Earned,
      p1Inventory: p1Inventory as Record<string, number>,
      p2Inventory: p2Inventory as Record<string, number>,
      p1Upgrades,
      p2Upgrades,
      quests: quests.map((q) => ({
        id: q.id,
        current: q.current,
        completed: q.completed,
        claimed: q.claimed,
      })),
      lastSavedBy: user?.displayName || 'Pemain',
    };
  }, [p1Coins, p2Coins, p1Earned, p2Earned, p1Inventory, p2Inventory, p1Upgrades, p2Upgrades, quests, user]);

  const applySavedWorld = useCallback((record: SavedWorldRecord) => {
    const fresh = createInitialWorld();
    const w = fresh.world;
    const s = record.savedState;

    w.dayCount = record.dayCount || 1;
    w.timeOfDay = record.timeOfDay ?? 0.16;
    w.weather = record.weather || 'cerah';

    if (s) {
      if (s.p1Name) w.p1.name = s.p1Name;
      if (s.p2Name) w.p2.name = s.p2Name;
      if (Array.isArray(s.crops)) {
        const cropMap = new Map(s.crops.map((c) => [c.id, c]));
        for (const plot of w.cropPlots) {
          const savedPlot = cropMap.get(plot.id);
          if (savedPlot) {
            plot.tilled = savedPlot.tilled;
            plot.watered = savedPlot.watered;
            plot.seedId = savedPlot.seedId as ItemId | null;
            plot.progress = savedPlot.progress;
            plot.stage = savedPlot.stage as 0 | 1 | 2 | 3;
          }
        }
      }

      if (Array.isArray(s.repairedIds)) {
        for (const site of w.repairSites) {
          if (s.repairedIds.includes(site.id)) {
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
      }

      if (Array.isArray(s.builtPlotIds)) {
        for (const bp of w.buildPlots) {
          if (s.builtPlotIds.includes(bp.id)) {
            bp.built = true;
            bp.progress = 100;
            for (let y = bp.ty; y < bp.ty + bp.heightTiles - 1; y++) {
              for (let x = bp.tx; x < bp.tx + bp.widthTiles; x++) {
                w.solidMap[y][x] = true;
              }
            }
          }
        }
      }

      if (Array.isArray(s.tamedAnimalIds)) {
        const coopPlot = w.buildPlots.find((bp) => bp.id === 'build_coop');
        const barnPlot = w.buildPlots.find((bp) => bp.id === 'build_barn');
        for (const a of w.animals) {
          if (s.tamedAnimalIds.includes(a.id)) {
            a.tamed = true;
            a.friendly = true;
            a.habitat = 'village_pen';
            a.produceTimer = 16;
            const isSmall = a.kind === 'rabbit' || a.kind === 'chicken';
            const pen = isSmall ? coopPlot : barnPlot;
            const penX = pen ? (pen.tx + pen.widthTiles / 2) * TILE_SIZE : (isSmall ? 35 : 46) * TILE_SIZE;
            const penY = pen ? (pen.ty + pen.heightTiles + 0.3) * TILE_SIZE : 40 * TILE_SIZE;
            a.homeX = penX;
            a.homeY = penY;
            a.x = penX + (Math.random() - 0.5) * 24;
            a.y = penY + (Math.random() - 0.5) * 18;
          }
        }
      }

      if (s.house) {
        w.sharedHouse.stage = Math.max(1, s.house.stage || 1);
        w.sharedHouse.contribWood = s.house.contribWood || 0;
        w.sharedHouse.contribStone = s.house.contribStone || 0;
        w.sharedHouse.contribIron = s.house.contribIron || 0;
        w.sharedHouse.contribCoins = s.house.contribCoins || 0;
      }

      setP1Coins(s.p1Coins ?? 150);
      setP2Coins(s.p2Coins ?? 150);
      setP1Earned(s.p1Earned ?? 150);
      setP2Earned(s.p2Earned ?? 150);
      setP1Inventory((s.p1Inventory || {}) as Partial<Record<ItemId, number>>);
      setP2Inventory((s.p2Inventory || {}) as Partial<Record<ItemId, number>>);

      const fixUpg = (raw?: Partial<ToolUpgrades> & { bowLevel?: number }): ToolUpgrades => ({
        hoeLevel: raw?.hoeLevel ?? 1,
        rodLevel: raw?.rodLevel ?? 1,
        spearLevel: raw?.spearLevel ?? raw?.bowLevel ?? 1,
        hammerLevel: raw?.hammerLevel ?? 1,
      });
      setP1Upgrades(fixUpg(s.p1Upgrades));
      setP2Upgrades(fixUpg(s.p2Upgrades));

      if (Array.isArray(s.quests)) {
        const qMap = new Map(s.quests.map((q) => [q.id, q]));
        setQuests(
          fresh.quests.map((q) => {
            const sq = qMap.get(q.id);
            return sq ? { ...q, ...sq } : q;
          })
        );
      } else {
        setQuests(fresh.quests);
      }
    }

    worldRef.current = w;
    setCurrentWorld(record);
    setActiveNpcP1(null);
    setActiveNpcP2(null);
    setHouseModalPlayer(null);
    setCookingModalPlayer(null);
    setDrawerTab(null);
    setScreenState('PLAYING');
    tryLockHorizontal();
  }, []);

  const handleCreateWorld = (
    name: string,
    mode: WorldMode,
    p1Name: string,
    p2Name: string
  ) => {
    if (!user) return;
    setAuthError(null);
    try {
      const fresh = createInitialWorld();
      fresh.world.p1.name = p1Name.trim().slice(0, 24) || 'Pemain 1';
      fresh.world.p2.name = p2Name.trim().slice(0, 24) || 'Pemain 2';
      worldRef.current = fresh.world;
      const initialState: WorldSavedPayload = {
        p1Name: fresh.world.p1.name,
        p2Name: fresh.world.p2.name,
        crops: fresh.world.cropPlots.map((c) => ({
          id: c.id,
          tilled: c.tilled,
          watered: c.watered,
          seedId: c.seedId,
          progress: Math.round(c.progress),
          stage: c.stage,
        })),
        repairedIds: [],
        builtPlotIds: [],
        tamedAnimalIds: [],
        house: { stage: 1, contribWood: 0, contribStone: 0, contribIron: 0, contribCoins: 0 },
        p1Coins: 150,
        p2Coins: 150,
        p1Earned: 150,
        p2Earned: 150,
        p1Inventory: { seed_carrot: 5, seed_wheat: 3, crop_carrot: 2, wood: 4, stone: 2, food_bread: 2 },
        p2Inventory: { seed_carrot: 5, seed_wheat: 3, crop_carrot: 2, wood: 4, stone: 2, food_bread: 2 },
        p1Upgrades: { hoeLevel: 1, rodLevel: 1, spearLevel: 1, hammerLevel: 1 },
        p2Upgrades: { hoeLevel: 1, rodLevel: 1, spearLevel: 1, hammerLevel: 1 },
        quests: fresh.quests.map((q) => ({
          id: q.id,
          current: q.current,
          completed: q.completed,
          claimed: q.claimed,
        })),
        lastSavedBy: user.displayName || 'Pemain',
      };
      const created = createLocalWorld(user, name, mode, initialState);
      setSavedWorlds(listMyWorlds());
      applySavedWorld(created);
      if (mode === 'coop') {
        setShowInviteModal(true);
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Gagal membuat dunia.');
    }
  };

  const handleJoinWorld = (code: string) => {
    if (!user) return;
    setAuthError(null);
    try {
      const joined = joinWorldByInviteCode(user, code);
      setSavedWorlds(listMyWorlds());
      applySavedWorld(joined);
      notify(`Berhasil bergabung ke ${joined.name}!`, 'green');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Gagal bergabung ke dunia.');
    }
  };

  const handleRenameCharacters = (worldId: string, p1Name: string, p2Name: string) => {
    const updated = renameWorldCharacters(worldId, p1Name, p2Name);
    if (!updated) return;
    setSavedWorlds(listMyWorlds());
    if (currentWorld?.id === worldId) {
      setCurrentWorld(updated);
      worldRef.current.p1.name = updated.savedState.p1Name || worldRef.current.p1.name;
      worldRef.current.p2.name = updated.savedState.p2Name || worldRef.current.p2.name;
    }
    notify('Nama karakter diperbarui!', 'green');
  };

  const handleDeleteWorld = (w: SavedWorldRecord) => {
    deleteLocalWorld(w.id);
    setSavedWorlds(listMyWorlds());
    if (currentWorld?.id === w.id) {
      setCurrentWorld(null);
    }
  };

  const handleExportWorld = (record: SavedWorldRecord) => {
    const json = exportWorldToJson(record);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const safeName = record.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    link.download = `desa-harmoni-${safeName || 'save'}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    notify('File save (.json) berhasil diunduh!', 'green');
  };

  const handleImportWorld = async (file: File) => {
    if (!user) return;
    setAuthError(null);
    try {
      const text = await file.text();
      const imported = importWorldFromJson(text, user);
      setSavedWorlds(listMyWorlds());
      notify(`Dunia "${imported.name}" berhasil dimuat dari file!`, 'green');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Gagal memuat file save.');
    }
  };

  const handleSaveWorldNow = useCallback(
    (silent = false) => {
      if (!currentWorld) return;
      if (!silent) setSavingWorld(true);
      try {
        const w = worldRef.current;
        const saved = saveWorldToLocal(currentWorld.id, {
          name: currentWorld.name,
          dayCount: w.dayCount,
          timeOfDay: w.timeOfDay,
          weather: w.weather,
          houseStage: w.sharedHouse.stage,
          savedState: buildSavedPayload(),
        });
        if (saved) {
          setCurrentWorld(saved);
          setSavedWorlds(listMyWorlds());
        }
        if (!silent) {
          sound.playCoin();
          notify('Progres dunia tersimpan di perangkat!', 'green');
        }
      } catch (err) {
        if (!silent) {
          notify(err instanceof Error ? err.message : 'Gagal menyimpan dunia.', 'rose');
        }
      } finally {
        if (!silent) setSavingWorld(false);
      }
    },
    [currentWorld, buildSavedPayload, notify]
  );

  // Auto-save every 20s while playing
  useEffect(() => {
    if (screenState !== 'PLAYING' || !currentWorld) return;
    const id = setInterval(() => {
      handleSaveWorldNow(true);
    }, 20000);
    return () => clearInterval(id);
  }, [screenState, currentWorld, handleSaveWorldNow]);

  // Real-time BroadcastChannel sync for 2-Tab Browser Co-op
  const localSlot: 1 | 2 =
    currentWorld && user && currentWorld.ownerId !== user.uid ? 2 : 1;
  const hasRemotePartner = Boolean(
    currentWorld && currentWorld.mode === 'coop' && currentWorld.guestId !== ''
  );

  useEffect(() => {
    if (!currentWorld || screenState !== 'PLAYING') return;
    const unsub = subscribeWorldUpdates(
      currentWorld.id,
      (updatedWorld) => {
        setCurrentWorld((prev) => (prev ? { ...prev, ...updatedWorld } : updatedWorld));
        const sh = updatedWorld.savedState?.house;
        if (sh && sh.stage >= worldRef.current.sharedHouse.stage) {
          worldRef.current.sharedHouse.stage = Math.max(1, sh.stage);
          worldRef.current.sharedHouse.contribWood = sh.contribWood;
          worldRef.current.sharedHouse.contribStone = sh.contribStone;
          worldRef.current.sharedHouse.contribIron = sh.contribIron;
          worldRef.current.sharedHouse.contribCoins = sh.contribCoins;
        }
      },
      (players) => {
        const partnerSlot = localSlot === 1 ? players.p2 : players.p1;
        if (partnerSlot) {
          remotePartnerRef.current = partnerSlot;
        }
      }
    );
    return () => unsub();
  }, [currentWorld?.id, screenState, localSlot]);

  const handlePushLocalState = useCallback(
    (slot: 1 | 2) => {
      if (!currentWorld || !user || currentWorld.mode !== 'coop') return;
      const p = slot === 1 ? worldRef.current.p1 : worldRef.current.p2;
      pushLivePlayerState(currentWorld.id, slot === 1 ? 'p1' : 'p2', {
        uid: user.uid,
        slot,
        name: p.name,
        x: p.x,
        y: p.y,
        dir: p.dir,
        walkFrame: p.walkFrame,
        tool: p.tool,
        coins: slot === 1 ? p1Coins : p2Coins,
        energy: p.energy,
        hunger: p.hunger,
      });
    },
    [currentWorld, user, p1Coins, p2Coins]
  );

  const updateQuestProgress = useCallback(
    (category: QuestObjective['category'], amount: number, absoluteValue?: number) => {
      setQuests((prev) =>
        prev.map((q) => {
          if (q.category !== category || q.claimed) return q;
          const nextVal =
            absoluteValue !== undefined ? Math.max(q.current, absoluteValue) : q.current + amount;
          const completed = nextVal >= q.target;
          if (completed && !q.completed) {
            notify(`Misi sampingan selesai: ${q.title}!`, 'green');
          }
          return { ...q, current: nextVal, completed };
        })
      );
    },
    [notify]
  );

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
        setP1Earned((e) => {
          const nextE = e + amount;
          updateQuestProgress('uang', amount, nextE + p2Earned);
          return nextE;
        });
      } else {
        setP2Coins((c) => c + amount);
        setP2Earned((e) => {
          const nextE = e + amount;
          updateQuestProgress('uang', amount, p1Earned + nextE);
          return nextE;
        });
      }
      if (sourceLabel) {
        notify(`P${playerId} +${amount} Koin (${sourceLabel})`, 'gold');
      }
    },
    [notify, updateQuestProgress, p1Earned, p2Earned]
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
      updateQuestProgress('rumah', 1, h.stage);
      notify(`Rumah Bersama naik ke Tahap ${h.stage}/4!`, 'gold');
      handleSaveWorldNow(true);
    }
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

    sound.playQuestClaim();
    setHouseModalPlayer(null);
    notify(`Selamat pagi! Memasuki Hari ke-${w.dayCount} dengan energi penuh.`, 'green');
    handleSaveWorldNow(true);
  };

  const handleGiftCoins = (fromId: 1 | 2, amount: number) => {
    const p1Label = worldRef.current.p1.name;
    const p2Label = worldRef.current.p2.name;
    if (fromId === 1 && p1Coins >= amount) {
      setP1Coins((c) => c - amount);
      setP2Coins((c) => c + amount);
      sound.playCoin();
      notify(`${p1Label} mengirim ${amount} Koin ke ${p2Label}`, 'gold');
    } else if (fromId === 2 && p2Coins >= amount) {
      setP2Coins((c) => c - amount);
      setP1Coins((c) => c + amount);
      sound.playCoin();
      notify(`${p2Label} mengirim ${amount} Koin ke ${p1Label}`, 'gold');
    }
  };

  const handleClaimQuest = (questId: string) => {
    const target = quests.find((q) => q.id === questId);
    if (!target || !target.completed || target.claimed) return;
    setQuests((prev) =>
      prev.map((q) => (q.id === questId ? { ...q, claimed: true } : q))
    );
    sound.playQuestClaim();
    earnCoins(1, target.rewardCoins, `Bonus ${target.title}`);
    earnCoins(2, target.rewardCoins);
  };

  const handleOpenNpc = useCallback((playerId: 1 | 2, npc: NPC) => {
    if (playerId === 1) setActiveNpcP1(npc);
    else setActiveNpcP2(npc);
  }, []);

  const toggleMute = () => {
    sound.muted = !muted;
    setMuted(!muted);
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
  }, [showInviteModal, cookingModalPlayer, houseModalPlayer, drawerTab, activeNpcP1, activeNpcP2, screenState]);

  const claimableCount = quests.filter((q) => q.completed && !q.claimed).length;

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
            className="w-7 h-7 rounded-md object-cover object-top border border-amber-400/50 shrink-0"
          />
          <span className="font-display text-base font-bold tracking-tight text-white whitespace-nowrap truncate max-w-[160px] sm:max-w-none">
            {currentWorld ? currentWorld.name : 'Desa Harmoni'}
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
          <button
            type="button"
            onClick={() => setDrawerTab('missions')}
            className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {claimableCount > 0 ? `Misi Sampingan (${claimableCount})` : 'Misi Sampingan'}
          </button>
          {currentWorld?.mode === 'coop' && (
            <button
              type="button"
              onClick={() => setShowInviteModal(true)}
              className="text-amber-300 hover:text-amber-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Undang ({currentWorld.inviteCode})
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
          {currentWorld && (
            <button
              type="button"
              disabled={savingWorld}
              onClick={() => handleSaveWorldNow(false)}
              className="px-3 py-1.5 text-xs font-semibold text-emerald-950 bg-emerald-400 hover:bg-emerald-300 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {savingWorld ? 'Menyimpan...' : 'Simpan'}
            </button>
          )}
          <button
            type="button"
            onClick={() => setScreenState('WORLD_CREATOR')}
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
          onUpdateQuestProgress={updateQuestProgress}
          onOpenNpc={handleOpenNpc}
          onOpenHouseModal={(pid) => setHouseModalPlayer(pid)}
          onOpenCookingModal={(pid) => setCookingModalPlayer(pid)}
          onHudSync={setHudSnap}
          onNotify={notify}
          onPushLocalState={handlePushLocalState}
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
                  <HardDrive className="w-3 h-3" /> 2 Tab Aktif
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
            onOpenMissions={() => setDrawerTab('missions')}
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
            onOpenMissions={() => setDrawerTab('missions')}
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

      {showInviteModal && currentWorld && (
        <InviteModal
          worldName={currentWorld.name}
          inviteCode={currentWorld.inviteCode}
          hasPartnerJoined={currentWorld.guestId !== ''}
          onClose={() => setShowInviteModal(false)}
        />
      )}

      {drawerTab && (
        <MissionDrawer
          initialTab={drawerTab}
          quests={quests}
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
          onClaimQuest={handleClaimQuest}
          onClose={() => setDrawerTab(null)}
        />
      )}

      {/* Local Profile / World Creator Lobby Overlay */}
      {(!user || screenState === 'AUTH_LOBBY' || screenState === 'WORLD_CREATOR' || screenState === 'PAUSED') && (
        <AuthAndLobby
          user={user}
          worlds={savedWorlds}
          initialJoinCode={initialJoinCode}
          p2AutoBot={p2AutoBot}
          onToggleBot={setP2AutoBot}
          onLocalLogin={handleLocalLogin}
          onSignOut={handleSignOut}
          onCreateWorld={handleCreateWorld}
          onJoinWorld={handleJoinWorld}
          onSelectWorld={applySavedWorld}
          onRenameCharacters={handleRenameCharacters}
          onDeleteWorld={handleDeleteWorld}
          onExportWorld={handleExportWorld}
          onImportWorld={handleImportWorld}
          errorMessage={authError}
        />
      )}
    </div>
  );
}

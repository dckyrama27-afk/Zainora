export type Direction = 'down' | 'up' | 'left' | 'right';

// Exact 4 permanent tools per player
export type ToolType = 'hoe' | 'hammer' | 'rod' | 'spear';

export type ItemCategory =
  | 'seed'
  | 'crop'
  | 'fish'
  | 'hunt'
  | 'material'
  | 'special'
  | 'food'
  | 'animal_product';

export type ItemId =
  | 'seed_carrot'
  | 'seed_wheat'
  | 'seed_strawberry'
  | 'seed_pumpkin'
  | 'crop_carrot'
  | 'crop_wheat'
  | 'crop_strawberry'
  | 'crop_pumpkin'
  | 'fish_catfish'
  | 'fish_goldfish'
  | 'fish_snapper'
  | 'fish_shrimp'
  | 'meat_rabbit'
  | 'meat_boar'
  | 'pelt_leather'
  | 'feather'
  | 'egg'
  | 'milk'
  | 'wool'
  | 'wood'
  | 'stone'
  | 'iron'
  | 'treasure_pearl'
  | 'food_bread'
  | 'food_soup'
  | 'food_grilled_fish'
  | 'food_omelet'
  | 'food_steak';

export interface ItemDef {
  id: ItemId;
  name: string;
  category: ItemCategory;
  buyPrice?: number;
  sellPrice: number;
  color: string;
  description: string;
  seedCropId?: ItemId;
  growSeconds?: number;
  restoreHunger?: number;
  restoreEnergy?: number;
}

export interface CookingRecipe {
  id: string;
  outputId: ItemId;
  name: string;
  description: string;
  ingredients: Partial<Record<ItemId, number>>;
  requiresKitchen: boolean; // false = bisa dimasak di tungku rumah awal, true = butuh Dapur Terbuka
}

export type TileType =
  | 'grass'
  | 'grass_flower'
  | 'forest_grass'
  | 'savanna_grass'
  | 'dirt_path'
  | 'cobble'
  | 'water'
  | 'deep_water'
  | 'sand'
  | 'wood_floor'
  | 'bridge_ok'
  | 'bridge_broken'
  | 'farm_zone'
  | 'stone_floor';

export type WeatherType = 'cerah' | 'hujan';
export type WorldMode = 'solo' | 'coop';

export interface CropPlot {
  id: string;
  tx: number;
  ty: number;
  tilled: boolean;
  watered: boolean;
  seedId: ItemId | null;
  progress: number;
  stage: 0 | 1 | 2 | 3;
}

export type AnimalKind = 'rabbit' | 'chicken' | 'deer' | 'boar' | 'sheep' | 'cow' | 'giraffe';
export type HabitatType = 'meadow' | 'forest' | 'savanna' | 'deep_forest' | 'village_pen';

export interface Animal {
  id: string;
  kind: AnimalKind;
  habitat: HabitatType;
  x: number;
  y: number;
  vx: number;
  vy: number;
  dir: Direction;
  hp: number;
  maxHp: number;
  state: 'idle' | 'wander' | 'flee';
  stateTimer: number;
  animFrame: number;
  hitFlash: number;
  homeX: number;
  homeY: number;
  friendly?: boolean;
  tamed?: boolean;
  produceTimer?: number;
}

export type ResourceKind = 'tree' | 'pine_tree' | 'bush' | 'rock' | 'iron_ore' | 'coin_chest';

export interface ResourceNode {
  id: string;
  kind: ResourceKind;
  tx: number;
  ty: number;
  hp: number;
  maxHp: number;
  respawnTimer: number;
  hitFlash: number;
}

export interface RepairSite {
  id: string;
  name: string;
  description: string;
  tx: number;
  ty: number;
  widthTiles: number;
  heightTiles: number;
  repaired: boolean;
  progress: number;
  cost: Partial<Record<ItemId, number>>;
  coinReward: number;
  bonusEffect: string;
  kind: 'bridge' | 'windmill' | 'well' | 'pier' | 'belltower';
}

export type BuildableKind = 'coop' | 'barn' | 'kitchen' | 'stall' | 'gazebo';

export interface BuildPlot {
  id: string;
  kind: BuildableKind;
  name: string;
  description: string;
  tx: number;
  ty: number;
  widthTiles: number;
  heightTiles: number;
  built: boolean;
  progress: number;
  cost: Partial<Record<ItemId, number>>;
  benefit: string;
}

export interface SharedHouse {
  tx: number;
  ty: number;
  widthTiles: number;
  heightTiles: number;
  stage: number; // Starts at 1 (modest starter house), upgradable up to 4
  contribWood: number;
  contribStone: number;
  contribIron: number;
  contribCoins: number;
}

export interface Signpost {
  tx: number;
  ty: number;
  label: string;
}

export type NpcRole = 'seller' | 'buyer' | 'smith' | 'mayor' | 'chef' | 'fisher' | 'rancher' | 'hunter';

export interface ShopOffer {
  id: string;
  type: 'buy' | 'sell' | 'upgrade' | 'bundle';
  title: string;
  subtitle: string;
  itemId?: ItemId;
  qty?: number;
  bundleItems?: Partial<Record<ItemId, number>>;
  upgradeKey?: keyof ToolUpgrades;
  price: number;
}

export interface NPC {
  id: string;
  name: string;
  roleTitle: string;
  role: NpcRole;
  tx: number;
  ty: number;
  homeTx: number;
  homeTy: number;
  x: number;
  y: number;
  dir: Direction;
  greeting: string;
  colorShirt: string;
  colorHat: string;
}

export interface FishingState {
  active: boolean;
  phase: 'casting' | 'waiting' | 'biting';
  bobberX: number;
  bobberY: number;
  timer: number;
  biteWindow: number;
  catchHint: string;
}

export interface Player {
  id: 1 | 2;
  name: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  dir: Direction;
  animTimer: number;
  walkFrame: number;
  tool: ToolType;
  selectedSeed: ItemId;
  actionCooldown: number;
  swingTimer: number;
  waterLevel: number;
  energy: number;
  hunger: number;
  fishing: FishingState;
  stats: {
    cropsHarvested: number;
    animalsHunted: number;
    fishCaught: number;
    structuresRepaired: number;
    coinsEarned: number;
  };
}

export interface Projectile {
  id: string;
  ownerId: 1 | 2;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  damage: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
  maxLife: number;
}

export interface FloatingText {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface ToolUpgrades {
  hoeLevel: number;
  rodLevel: number;
  spearLevel: number;
  hammerLevel: number;
}

export interface QuestObjective {
  id: string;
  title: string;
  category: 'bertani' | 'berburu' | 'memancing' | 'memperbaiki' | 'uang' | 'rumah' | 'ternak';
  description: string;
  target: number;
  current: number;
  rewardCoins: number;
  completed: boolean;
  claimed: boolean;
}

export type GameScreenState = 'AUTH_LOBBY' | 'WORLD_CREATOR' | 'PLAYING' | 'PAUSED';
export type CameraMode = 'auto_split' | 'always_split';
export type CameraZoomMode = 'luas' | 'normal';

export interface GameNotification {
  id: string;
  text: string;
  tone: 'gold' | 'green' | 'rose' | 'sky';
  timestamp: number;
}

export interface LocalUserProfile {
  uid: string;
  displayName: string;
  email?: string;
}

export interface WorldSavedPayload {
  p1Name?: string;
  p2Name?: string;
  crops: Array<{
    id: string;
    tilled: boolean;
    watered: boolean;
    seedId: string | null;
    progress: number;
    stage: number;
  }>;
  repairedIds: string[];
  builtPlotIds: string[];
  tamedAnimalIds: string[];
  house: {
    stage: number;
    contribWood: number;
    contribStone: number;
    contribIron: number;
    contribCoins: number;
  };
  p1Coins: number;
  p2Coins: number;
  p1Earned: number;
  p2Earned: number;
  p1Inventory: Record<string, number>;
  p2Inventory: Record<string, number>;
  p1Upgrades: ToolUpgrades;
  p2Upgrades: ToolUpgrades;
  quests: Array<{ id: string; current: number; completed: boolean; claimed: boolean }>;
  lastSavedBy: string;
}

export interface SavedWorldRecord {
  id: string;
  name: string;
  mode: WorldMode;
  ownerId: string;
  guestId: string;
  memberIds: string[];
  inviteCode: string;
  dayCount: number;
  timeOfDay: number;
  weather: WeatherType;
  houseStage: number;
  savedState: WorldSavedPayload;
  updatedAtMs?: number;
}

export interface LivePlayerSync {
  uid: string;
  slot: 1 | 2;
  name: string;
  x: number;
  y: number;
  dir: Direction;
  walkFrame: number;
  tool: ToolType;
  coins: number;
  energy: number;
  hunger: number;
}

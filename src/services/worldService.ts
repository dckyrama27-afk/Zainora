import {
  LivePlayerSync,
  LocalUserProfile,
  SavedWorldRecord,
  WeatherType,
  WorldMode,
  WorldSavedPayload,
} from '../game/types';

const PROFILE_KEY = 'desa_harmoni_profile_v1';
const WORLDS_KEY = 'desa_harmoni_worlds_v1';

function generateInviteCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function generateWorldId(): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `world_${Date.now()}_${rand}`;
}

function readAllWorlds(): SavedWorldRecord[] {
  try {
    const raw = localStorage.getItem(WORLDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeAllWorlds(worlds: SavedWorldRecord[]): void {
  localStorage.setItem(WORLDS_KEY, JSON.stringify(worlds));
}

export function getStoredProfile(): LocalUserProfile | null {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LocalUserProfile;
    if (!parsed || !parsed.uid || !parsed.displayName) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveUserProfile(displayName: string, email?: string): LocalUserProfile {
  const existing = getStoredProfile();
  const profile: LocalUserProfile = {
    uid: existing?.uid || `player_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    displayName: displayName.trim().slice(0, 40) || 'Petualang',
    email: email?.trim().slice(0, 100) || undefined,
  };
  localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  return profile;
}

export function clearUserProfile(): void {
  localStorage.removeItem(PROFILE_KEY);
}

export function listMyWorlds(): SavedWorldRecord[] {
  return readAllWorlds().sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0));
}

export function createLocalWorld(
  user: LocalUserProfile,
  name: string,
  mode: WorldMode,
  initialSavedState: WorldSavedPayload
): SavedWorldRecord {
  const worldId = generateWorldId();
  const inviteCode = generateInviteCode();
  const cleanName = name.trim().slice(0, 60) || 'Desa Harmoni Baru';

  const record: SavedWorldRecord = {
    id: worldId,
    name: cleanName,
    mode,
    ownerId: user.uid,
    guestId: '',
    memberIds: [user.uid],
    inviteCode,
    dayCount: 1,
    timeOfDay: 0.16,
    weather: 'cerah',
    houseStage: initialSavedState.house?.stage ?? 1,
    savedState: initialSavedState,
    updatedAtMs: Date.now(),
  };

  const all = readAllWorlds();
  writeAllWorlds([record, ...all]);
  return record;
}

export function joinWorldByInviteCode(
  user: LocalUserProfile,
  rawCode: string
): SavedWorldRecord {
  const code = rawCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (code.length < 6 || code.length > 10) {
    throw new Error('Kode undangan harus 6–10 huruf/angka.');
  }

  const all = readAllWorlds();
  const idx = all.findIndex((w) => w.inviteCode === code);
  if (idx === -1) {
    throw new Error(
      'Kode undangan tidak ditemukan di penyimpanan browser ini. Untuk pindah perangkat, gunakan Impor File Save (.json).'
    );
  }

  const target = all[idx];
  const updated: SavedWorldRecord = {
    ...target,
    guestId: target.ownerId !== user.uid ? user.uid : target.guestId || `tab2_${Date.now()}`,
    memberIds: Array.from(new Set([...target.memberIds, user.uid])),
    updatedAtMs: Date.now(),
  };
  all[idx] = updated;
  writeAllWorlds(all);
  broadcastWorldUpdate(updated);
  return updated;
}

export function saveWorldToLocal(
  worldId: string,
  payload: {
    name: string;
    dayCount: number;
    timeOfDay: number;
    weather: WeatherType;
    houseStage: number;
    savedState: WorldSavedPayload;
  }
): SavedWorldRecord | null {
  const all = readAllWorlds();
  const idx = all.findIndex((w) => w.id === worldId);
  if (idx === -1) return null;

  const updated: SavedWorldRecord = {
    ...all[idx],
    name: payload.name.slice(0, 60),
    dayCount: Math.max(1, Math.floor(payload.dayCount)),
    timeOfDay: Math.max(0, Math.min(1, payload.timeOfDay)),
    weather: payload.weather,
    houseStage: Math.max(1, Math.min(4, Math.floor(payload.houseStage))),
    savedState: payload.savedState,
    updatedAtMs: Date.now(),
  };
  all[idx] = updated;
  writeAllWorlds(all);
  broadcastWorldUpdate(updated);
  return updated;
}

export function renameWorldCharacters(
  worldId: string,
  p1Name: string,
  p2Name: string
): SavedWorldRecord | null {
  const all = readAllWorlds();
  const idx = all.findIndex((w) => w.id === worldId);
  if (idx === -1) return null;
  const cleanP1 = p1Name.trim().slice(0, 24) || 'Pemain 1';
  const cleanP2 = p2Name.trim().slice(0, 24) || 'Pemain 2';
  const updated: SavedWorldRecord = {
    ...all[idx],
    savedState: {
      ...all[idx].savedState,
      p1Name: cleanP1,
      p2Name: cleanP2,
    },
    updatedAtMs: Date.now(),
  };
  all[idx] = updated;
  writeAllWorlds(all);
  broadcastWorldUpdate(updated);
  return updated;
}

export function deleteLocalWorld(worldId: string): void {
  const all = readAllWorlds().filter((w) => w.id !== worldId);
  writeAllWorlds(all);
}

export function exportWorldToJson(record: SavedWorldRecord): string {
  return JSON.stringify(
    {
      format: 'desa-harmoni-save-v1',
      exportedAt: new Date().toISOString(),
      world: record,
    },
    null,
    2
  );
}

export function importWorldFromJson(
  jsonText: string,
  currentUser: LocalUserProfile
): SavedWorldRecord {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error('File save tidak valid (bukan JSON).');
  }

  const candidate =
    parsed && typeof parsed === 'object' && 'world' in parsed
      ? (parsed as { world: SavedWorldRecord }).world
      : (parsed as SavedWorldRecord);

  if (!candidate || !candidate.name || !candidate.savedState) {
    throw new Error('Format data dunia tidak dikenali.');
  }

  const imported: SavedWorldRecord = {
    ...candidate,
    id: generateWorldId(),
    ownerId: currentUser.uid,
    guestId: '',
    memberIds: [currentUser.uid],
    inviteCode: candidate.inviteCode || generateInviteCode(),
    updatedAtMs: Date.now(),
  };

  const all = readAllWorlds();
  writeAllWorlds([imported, ...all]);
  return imported;
}

function getChannel(worldId: string): BroadcastChannel | null {
  if (typeof BroadcastChannel === 'undefined') return null;
  return new BroadcastChannel(`desa_harmoni_sync_${worldId}`);
}

function broadcastWorldUpdate(world: SavedWorldRecord): void {
  const ch = getChannel(world.id);
  if (!ch) return;
  ch.postMessage({ type: 'world', world });
  ch.close();
}

export function pushLivePlayerState(
  worldId: string,
  slotId: 'p1' | 'p2',
  state: LivePlayerSync
): void {
  const ch = getChannel(worldId);
  if (!ch) return;
  ch.postMessage({ type: 'player', slotId, state });
  ch.close();
}

export function subscribeWorldUpdates(
  worldId: string,
  onWorldChange: (world: SavedWorldRecord) => void,
  onPlayersChange: (players: { p1?: LivePlayerSync; p2?: LivePlayerSync }) => void
): () => void {
  const ch = getChannel(worldId);
  const livePlayers: { p1?: LivePlayerSync; p2?: LivePlayerSync } = {};

  if (ch) {
    ch.onmessage = (evt) => {
      const msg = evt.data;
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'world' && msg.world?.id === worldId) {
        onWorldChange(msg.world as SavedWorldRecord);
      } else if (msg.type === 'player' && msg.state) {
        if (msg.slotId === 'p1') livePlayers.p1 = msg.state as LivePlayerSync;
        if (msg.slotId === 'p2') livePlayers.p2 = msg.state as LivePlayerSync;
        onPlayersChange({ ...livePlayers });
      }
    };
  }

  const onStorage = (e: StorageEvent) => {
    if (e.key === WORLDS_KEY && e.newValue) {
      const match = readAllWorlds().find((w) => w.id === worldId);
      if (match) onWorldChange(match);
    }
  };
  window.addEventListener('storage', onStorage);

  return () => {
    if (ch) ch.close();
    window.removeEventListener('storage', onStorage);
  };
}

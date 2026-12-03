import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  LivePlayerSync,
  SavedWorldRecord,
  WeatherType,
  WorldMode,
  WorldSavedPayload,
} from '../game/types';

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

export async function upsertUserProfile(user: User): Promise<void> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    const displayName = (user.displayName || user.email?.split('@')[0] || 'Petualang').slice(0, 60);
    const email = (user.email || '').slice(0, 120);
    const photoURL = (user.photoURL || '').slice(0, 500);

    if (!snap.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        displayName,
        email,
        photoURL,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        displayName,
        photoURL,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function listMyWorlds(uid: string): Promise<SavedWorldRecord[]> {
  const path = 'worlds';
  try {
    const q = query(collection(db, 'worlds'), where('memberIds', 'array-contains', uid));
    const snap = await getDocs(q);
    const list: SavedWorldRecord[] = [];
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      const updated = d.updatedAt instanceof Timestamp ? d.updatedAt.toMillis() : Date.now();
      list.push({
        id: d.id,
        name: d.name,
        mode: d.mode,
        ownerId: d.ownerId,
        guestId: d.guestId || '',
        memberIds: d.memberIds || [],
        inviteCode: d.inviteCode,
        dayCount: d.dayCount || 1,
        timeOfDay: d.timeOfDay ?? 0.15,
        weather: d.weather || 'cerah',
        houseStage: d.houseStage || 0,
        savedState: d.savedState,
        updatedAtMs: updated,
      });
    });
    return list.sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createCloudWorld(
  user: User,
  name: string,
  mode: WorldMode,
  initialSavedState: WorldSavedPayload
): Promise<SavedWorldRecord> {
  const worldId = generateWorldId();
  const inviteCode = generateInviteCode();
  const cleanName = name.trim().slice(0, 60) || 'Desa Harmoni Baru';

  const worldPath = `worlds/${worldId}`;
  const invitePath = `invites/${inviteCode}`;

  const worldDoc = {
    id: worldId,
    name: cleanName,
    mode,
    ownerId: user.uid,
    guestId: '',
    memberIds: [user.uid],
    inviteCode,
    dayCount: 1,
    timeOfDay: 0.15,
    weather: 'cerah' as WeatherType,
    houseStage: initialSavedState.house?.stage ?? 1,
    savedState: initialSavedState,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'worlds', worldId), worldDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, worldPath);
  }

  try {
    await setDoc(doc(db, 'invites', inviteCode), {
      code: inviteCode,
      worldId,
      ownerId: user.uid,
      worldName: cleanName,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, invitePath);
  }

  return {
    id: worldId,
    name: cleanName,
    mode,
    ownerId: user.uid,
    guestId: '',
    memberIds: [user.uid],
    inviteCode,
    dayCount: 1,
    timeOfDay: 0.15,
    weather: 'cerah',
    houseStage: initialSavedState.house?.stage ?? 1,
    savedState: initialSavedState,
    updatedAtMs: Date.now(),
  };
}

export async function joinWorldByInviteCode(
  user: User,
  rawCode: string
): Promise<SavedWorldRecord> {
  const code = rawCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (code.length < 6 || code.length > 10) {
    throw new Error('Kode undangan harus 6–10 huruf/angka.');
  }

  const invitePath = `invites/${code}`;
  let inviteData: { worldId: string; ownerId: string; worldName: string } | null = null;
  try {
    const inviteSnap = await getDoc(doc(db, 'invites', code));
    if (!inviteSnap.exists()) {
      throw new Error('Kode undangan tidak ditemukan atau sudah tidak aktif.');
    }
    inviteData = inviteSnap.data() as { worldId: string; ownerId: string; worldName: string };
  } catch (error) {
    if (error instanceof Error && error.message.includes('Kode undangan')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.GET, invitePath);
  }

  const worldId = inviteData!.worldId;
  const worldRef = doc(db, 'worlds', worldId);
  const worldPath = `worlds/${worldId}`;

  // If user is already owner or already joined guest, read directly
  let alreadyMemberSnap = null;
  try {
    alreadyMemberSnap = await getDoc(worldRef);
  } catch {
    // Not a member yet — proceed to join update below
  }

  if (!alreadyMemberSnap || !alreadyMemberSnap.exists()) {
    try {
      await updateDoc(worldRef, {
        guestId: user.uid,
        memberIds: [inviteData!.ownerId, user.uid],
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, worldPath);
    }
  }

  try {
    const finalSnap = await getDoc(worldRef);
    if (!finalSnap.exists()) {
      throw new Error('Dunia tidak ditemukan.');
    }
    const d = finalSnap.data();
    return {
      id: d.id,
      name: d.name,
      mode: d.mode,
      ownerId: d.ownerId,
      guestId: d.guestId || '',
      memberIds: d.memberIds || [],
      inviteCode: d.inviteCode,
      dayCount: d.dayCount || 1,
      timeOfDay: d.timeOfDay ?? 0.15,
      weather: d.weather || 'cerah',
      houseStage: d.houseStage || 0,
      savedState: d.savedState,
      updatedAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, worldPath);
  }
}

export async function saveWorldToCloud(
  worldId: string,
  payload: {
    name: string;
    dayCount: number;
    timeOfDay: number;
    weather: WeatherType;
    houseStage: number;
    savedState: WorldSavedPayload;
  }
): Promise<void> {
  const path = `worlds/${worldId}`;
  try {
    await updateDoc(doc(db, 'worlds', worldId), {
      name: payload.name.slice(0, 60),
      dayCount: Math.max(1, Math.floor(payload.dayCount)),
      timeOfDay: Math.max(0, Math.min(1, payload.timeOfDay)),
      weather: payload.weather,
      houseStage: Math.max(0, Math.min(4, Math.floor(payload.houseStage))),
      savedState: payload.savedState,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCloudWorld(worldId: string, inviteCode: string): Promise<void> {
  const worldPath = `worlds/${worldId}`;
  try {
    await deleteDoc(doc(db, 'worlds', worldId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, worldPath);
  }
  try {
    await deleteDoc(doc(db, 'invites', inviteCode));
  } catch {
    // Invite cleanup best-effort
  }
}

export async function pushLivePlayerState(
  worldId: string,
  slotId: 'p1' | 'p2',
  state: LivePlayerSync
): Promise<void> {
  const path = `worlds/${worldId}/players/${slotId}`;
  try {
    await setDoc(doc(db, 'worlds', worldId, 'players', slotId), {
      uid: state.uid,
      slot: state.slot,
      name: state.name.slice(0, 40),
      x: Math.max(0, Math.min(10000, Math.round(state.x))),
      y: Math.max(0, Math.min(10000, Math.round(state.y))),
      dir: state.dir,
      walkFrame: state.walkFrame,
      tool: state.tool,
      coins: Math.max(0, Math.round(state.coins)),
      energy: Math.max(0, Math.min(100, Math.round(state.energy))),
      hunger: Math.max(0, Math.min(100, Math.round(state.hunger))),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeWorldUpdates(
  worldId: string,
  onWorldChange: (world: SavedWorldRecord) => void,
  onPlayersChange: (players: { p1?: LivePlayerSync; p2?: LivePlayerSync }) => void
): () => void {
  const worldPath = `worlds/${worldId}`;
  const unsubWorld = onSnapshot(
    doc(db, 'worlds', worldId),
    (snap) => {
      if (!snap.exists()) return;
      const d = snap.data();
      onWorldChange({
        id: d.id,
        name: d.name,
        mode: d.mode,
        ownerId: d.ownerId,
        guestId: d.guestId || '',
        memberIds: d.memberIds || [],
        inviteCode: d.inviteCode,
        dayCount: d.dayCount || 1,
        timeOfDay: d.timeOfDay ?? 0.15,
        weather: d.weather || 'cerah',
        houseStage: d.houseStage || 0,
        savedState: d.savedState,
        updatedAtMs: Date.now(),
      });
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, worldPath);
    }
  );

  const playersPath = `worlds/${worldId}/players`;
  const unsubPlayers = onSnapshot(
    collection(db, 'worlds', worldId, 'players'),
    (snap) => {
      const result: { p1?: LivePlayerSync; p2?: LivePlayerSync } = {};
      snap.forEach((docSnap) => {
        const d = docSnap.data() as LivePlayerSync;
        if (docSnap.id === 'p1') result.p1 = d;
        if (docSnap.id === 'p2') result.p2 = d;
      });
      onPlayersChange(result);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, playersPath);
    }
  );

  return () => {
    unsubWorld();
    unsubPlayers();
  };
}

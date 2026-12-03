import Peer, { DataConnection } from 'peerjs';
import { LivePlayerSync, WorldSyncSnapshot } from '../game/types';

export type RoomEventPayload =
  | { type: 'guest_hello'; p2Name: string }
  | { type: 'house_update'; house: WorldSyncSnapshot['house'] }
  | { type: 'repair_done'; siteId: string }
  | { type: 'build_done'; plotId: string }
  | { type: 'rest_day'; dayCount: number; timeOfDay: number; weather: 'cerah' | 'hujan' }
  | { type: 'gift_coins'; fromId: 1 | 2; amount: number }
  | {
      type: 'crop_update';
      crop: {
        id: string;
        tx: number;
        ty: number;
        tilled: boolean;
        watered: boolean;
        seedId: string | null;
        progress: number;
        stage: 0 | 1 | 2 | 3;
      };
    };

type WireMessage =
  | { kind: 'player'; data: LivePlayerSync }
  | { kind: 'snapshot'; data: WorldSyncSnapshot }
  | { kind: 'event'; data: RoomEventPayload };

export function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

const PEER_CONFIG = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

function makeHostPeerId(code: string): string {
  const clean = code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  return `desaharmoni-p2p-${clean}`;
}

export interface OnlineRoomSession {
  code: string;
  role: 'host' | 'guest';
  sendPlayer: (state: LivePlayerSync) => void;
  sendSnapshot: (snapshot: WorldSyncSnapshot) => void;
  sendEvent: (evt: RoomEventPayload) => void;
  close: () => void;
}

export function createHostSession(
  rawCode: string,
  callbacks: {
    onReady?: () => void;
    onPartnerJoined: () => void;
    onPartnerDisconnected: () => void;
    onPartnerPlayer: (p: LivePlayerSync) => void;
    onEvent: (evt: RoomEventPayload) => void;
    onError: (msg: string) => void;
  }
): OnlineRoomSession {
  const code = rawCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '') || generateRoomCode();
  const peer = new Peer(makeHostPeerId(code), { config: PEER_CONFIG });
  let activeConn: DataConnection | null = null;

  const wireConn = (conn: DataConnection) => {
    if (activeConn && activeConn !== conn) {
      try {
        activeConn.close();
      } catch {
        // ignore
      }
    }
    activeConn = conn;

    conn.on('open', () => {
      callbacks.onPartnerJoined();
    });
    conn.on('data', (raw) => {
      const msg = raw as WireMessage;
      if (!msg || typeof msg !== 'object') return;
      if (msg.kind === 'player') callbacks.onPartnerPlayer(msg.data);
      else if (msg.kind === 'event') callbacks.onEvent(msg.data);
    });
    conn.on('close', () => {
      if (activeConn === conn) {
        activeConn = null;
        callbacks.onPartnerDisconnected();
      }
    });
    conn.on('error', () => {
      if (activeConn === conn) {
        activeConn = null;
        callbacks.onPartnerDisconnected();
      }
    });
  };

  peer.on('open', () => {
    callbacks.onReady?.();
  });
  peer.on('connection', (conn) => {
    wireConn(conn);
  });
  peer.on('error', (err) => {
    callbacks.onError(err?.message || 'Koneksi room terganggu.');
  });

  const safeSend = (msg: WireMessage) => {
    if (activeConn && activeConn.open) {
      try {
        activeConn.send(msg);
      } catch {
        // ignore transient send errors
      }
    }
  };

  return {
    code,
    role: 'host',
    sendPlayer: (data) => safeSend({ kind: 'player', data }),
    sendSnapshot: (data) => safeSend({ kind: 'snapshot', data }),
    sendEvent: (data) => safeSend({ kind: 'event', data }),
    close: () => {
      try {
        activeConn?.close();
        peer.destroy();
      } catch {
        // ignore
      }
    },
  };
}

export function createGuestSession(
  rawCode: string,
  callbacks: {
    onConnected: () => void;
    onDisconnected: () => void;
    onSnapshot: (snap: WorldSyncSnapshot) => void;
    onPartnerPlayer: (p: LivePlayerSync) => void;
    onEvent: (evt: RoomEventPayload) => void;
    onError: (msg: string) => void;
  }
): OnlineRoomSession {
  const code = rawCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  const peer = new Peer({ config: PEER_CONFIG });
  let conn: DataConnection | null = null;
  let settled = false;

  const connectTimeout = window.setTimeout(() => {
    if (!settled) {
      callbacks.onError('Waktu habis mencari Room Host. Pastikan kode undangan aktif.');
    }
  }, 12000);

  peer.on('open', () => {
    conn = peer.connect(makeHostPeerId(code), { reliable: true });
    conn.on('open', () => {
      settled = true;
      clearTimeout(connectTimeout);
      callbacks.onConnected();
    });
    conn.on('data', (raw) => {
      const msg = raw as WireMessage;
      if (!msg || typeof msg !== 'object') return;
      if (msg.kind === 'snapshot') callbacks.onSnapshot(msg.data);
      else if (msg.kind === 'player') callbacks.onPartnerPlayer(msg.data);
      else if (msg.kind === 'event') callbacks.onEvent(msg.data);
    });
    conn.on('close', () => {
      callbacks.onDisconnected();
    });
    conn.on('error', (err) => {
      settled = true;
      clearTimeout(connectTimeout);
      callbacks.onError(err?.message || 'Gagal terhubung ke Room Host.');
    });
  });

  peer.on('error', (err) => {
    settled = true;
    clearTimeout(connectTimeout);
    callbacks.onError(
      err?.type === 'peer-unavailable'
        ? `Room "${code}" tidak ditemukan atau Host belum membuka permainan.`
        : err?.message || 'Gagal membuka koneksi online.'
    );
  });

  const safeSend = (msg: WireMessage) => {
    if (conn && conn.open) {
      try {
        conn.send(msg);
      } catch {
        // ignore
      }
    }
  };

  return {
    code,
    role: 'guest',
    sendPlayer: (data) => safeSend({ kind: 'player', data }),
    sendSnapshot: () => {},
    sendEvent: (data) => safeSend({ kind: 'event', data }),
    close: () => {
      clearTimeout(connectTimeout);
      try {
        conn?.close();
        peer.destroy();
      } catch {
        // ignore
      }
    },
  };
}

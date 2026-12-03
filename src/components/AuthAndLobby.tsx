import React, { useEffect, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import { LogOut, Plus, QrCode, Trash2, Users, Globe } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { getCharacterSprite } from '../game/sprites';
import { SavedWorldRecord, WorldMode } from '../game/types';

interface AuthAndLobbyProps {
  user: User | null;
  authLoading: boolean;
  worlds: SavedWorldRecord[];
  worldsLoading: boolean;
  initialJoinCode: string;
  p2AutoBot: boolean;
  onToggleBot: (val: boolean) => void;
  onGoogleLogin: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onCreateWorld: (name: string, mode: WorldMode) => Promise<void>;
  onJoinWorld: (code: string) => Promise<void>;
  onSelectWorld: (world: SavedWorldRecord) => void;
  onDeleteWorld: (world: SavedWorldRecord) => Promise<void>;
  errorMessage: string | null;
}

export const AuthAndLobby: React.FC<AuthAndLobbyProps> = ({
  user,
  authLoading,
  worlds,
  worldsLoading,
  initialJoinCode,
  p2AutoBot,
  onToggleBot,
  onGoogleLogin,
  onSignOut,
  onCreateWorld,
  onJoinWorld,
  onSelectWorld,
  onDeleteWorld,
  errorMessage,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const [worldName, setWorldName] = useState('Desa Harmoni Kita');
  const [worldMode, setWorldMode] = useState<WorldMode>('coop');
  const [joinCode, setJoinCode] = useState(initialJoinCode);
  const [busy, setBusy] = useState(false);
  const [qrWorld, setQrWorld] = useState<SavedWorldRecord | null>(null);
  const p1PreviewRef = useRef<HTMLCanvasElement | null>(null);
  const p2PreviewRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (initialJoinCode) setJoinCode(initialJoinCode);
  }, [initialJoinCode]);

  useEffect(() => {
    const drawPreview = (canvas: HTMLCanvasElement | null, kind: 'p1' | 'p2') => {
      if (!canvas) return;
      const ctx = canvas.getContext('2d')!;
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const sp = getCharacterSprite(kind, 'down', 0);
      ctx.drawImage(sp, 0, 0, canvas.width, canvas.height);
    };
    drawPreview(p1PreviewRef.current, 'p1');
    drawPreview(p2PreviewRef.current, 'p2');
  }, [user]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      await onCreateWorld(worldName, worldMode);
    } finally {
      setBusy(false);
    }
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || !joinCode.trim()) return;
    setBusy(true);
    try {
      await onJoinWorld(joinCode);
    } finally {
      setBusy(false);
    }
  };

  if (!user) {
    return (
      <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
        <div className="bg-slate-900 border border-slate-700 rounded-xl shadow-2xl max-w-2xl w-full overflow-hidden grid grid-cols-1 md:grid-cols-5">
          <div className="md:col-span-2 bg-slate-950/80 p-5 flex flex-col justify-between border-b md:border-b-0 md:border-r border-slate-800">
            <div className="relative aspect-[4/3] rounded-lg overflow-hidden border border-slate-700 bg-slate-800">
              {!imgFailed ? (
                <img
                  src="/assets/aistudio/image_4851a8bb.png"
                  alt="Petualang Desa Harmoni"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-400 text-xs">
                  Desa Harmoni
                </div>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2 pt-3">
              <div className="p-2 rounded bg-slate-900 border border-slate-800 flex items-center gap-2">
                <canvas ref={p1PreviewRef} width={32} height={40} className="pixel-canvas w-7 h-9" />
                <span className="text-[11px] font-semibold text-emerald-400">Pemain 1</span>
              </div>
              <div className="p-2 rounded bg-slate-900 border border-slate-800 flex items-center gap-2">
                <canvas ref={p2PreviewRef} width={32} height={40} className="pixel-canvas w-7 h-9" />
                <span className="text-[11px] font-semibold text-rose-400">Pemain 2</span>
              </div>
            </div>
          </div>

          <div className="md:col-span-3 p-6 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="text-xs text-amber-400 font-medium">
                Open World Top-Down · Simpan Cloud & 2 Pemain Online
              </div>
              <h1 className="text-2xl font-bold text-white tracking-tight">Desa Harmoni</h1>
              <p className="text-xs text-slate-300 leading-relaxed">
                Masuk atau daftar dengan akun Gmail untuk membuat dunia sendiri, menyimpan progres
                kehidupan sehari-hari, membangun rumah bersama, dan mengundang teman lewat barcode QR.
              </p>
              {errorMessage && (
                <div className="p-2.5 rounded bg-rose-500/15 border border-rose-500/40 text-xs text-rose-200">
                  {errorMessage}
                </div>
              )}
            </div>

            <button
              type="button"
              disabled={authLoading}
              onClick={onGoogleLogin}
              className="w-full py-3 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 font-semibold text-sm flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
            >
              <Globe className="w-4 h-4" />
              <span>{authLoading ? 'Menghubungkan...' : 'Masuk / Daftar dengan Gmail'}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/92 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-700 rounded-xl shadow-2xl max-w-4xl w-full max-h-[94vh] flex flex-col overflow-hidden">
        {/* Header Bar */}
        <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-slate-800 shrink-0">
          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-bold text-white truncate">
              Lobi Dunia · Desa Harmoni
            </h1>
            <div className="text-xs text-slate-400 truncate">
              Masuk sebagai <span className="text-slate-200 font-medium">{user.displayName}</span> ·{' '}
              <span>{user.email}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer whitespace-nowrap shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Keluar</span>
          </button>
        </div>

        {errorMessage && (
          <div className="mx-5 mt-3 p-2.5 rounded bg-rose-500/15 border border-rose-500/40 text-xs text-rose-200">
            {errorMessage}
          </div>
        )}

        <div className="p-4 sm:p-5 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Left Column: Create World & Join via Code */}
          <div className="space-y-4">
            <form
              onSubmit={handleCreate}
              className="p-4 rounded-lg bg-slate-800/60 border border-slate-700/80 space-y-3"
            >
              <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                <Plus className="w-4 h-4 text-amber-400" />
                <span>Buat Dunia Baru</span>
              </h2>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Nama Dunia</label>
                <input
                  type="text"
                  maxLength={50}
                  value={worldName}
                  onChange={(e) => setWorldName(e.target.value)}
                  className="w-full px-3 py-2 rounded-md bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-amber-400"
                  placeholder="Contoh: Lembah Raka & Nadia"
                />
              </div>

              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Mode Bermain</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setWorldMode('coop')}
                    className={`py-2 px-3 rounded-md text-xs font-medium border cursor-pointer ${
                      worldMode === 'coop'
                        ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                        : 'bg-slate-900 border-slate-700 text-slate-300'
                    }`}
                  >
                    2 Pemain (Online / QR)
                  </button>
                  <button
                    type="button"
                    onClick={() => setWorldMode('solo')}
                    className={`py-2 px-3 rounded-md text-xs font-medium border cursor-pointer ${
                      worldMode === 'solo'
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                        : 'bg-slate-900 border-slate-700 text-slate-300'
                    }`}
                  >
                    Sendiri / Lokal 2P
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 px-4 rounded-md bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-semibold text-xs cursor-pointer"
              >
                {busy ? 'Membuat Dunia...' : 'Buat & Masuk Dunia'}
              </button>
            </form>

            {/* Join via Invite Code / Link */}
            <form
              onSubmit={handleJoin}
              className="p-4 rounded-lg bg-slate-800/60 border border-slate-700/80 space-y-3"
            >
              <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                <Users className="w-4 h-4 text-emerald-400" />
                <span>Gabung Dunia Teman (Kode Undangan)</span>
              </h2>
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={10}
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  className="flex-1 px-3 py-2 rounded-md bg-slate-900 border border-slate-700 text-xs font-mono-num uppercase text-white focus:outline-none focus:border-emerald-400"
                  placeholder="Masukkan kode (misal: A7K9P2)"
                />
                <button
                  type="submit"
                  disabled={busy || !joinCode.trim()}
                  className="px-4 py-2 rounded-md bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-semibold text-xs cursor-pointer whitespace-nowrap"
                >
                  Gabung
                </button>
              </div>
              <div className="flex items-center justify-between pt-1 text-[11px] text-slate-400">
                <span>Untuk mode lokal 1 perangkat:</span>
                <button
                  type="button"
                  onClick={() => onToggleBot(!p2AutoBot)}
                  className="text-amber-300 hover:text-amber-200 underline cursor-pointer"
                >
                  Partner P2: {p2AutoBot ? 'Bot Otomatis' : 'Manual Keyboard'}
                </button>
              </div>
            </form>
          </div>

          {/* Right Column: Saved Worlds */}
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-white">
              Dunia Tersimpan ({worlds.length})
            </h2>

            {worldsLoading ? (
              <div className="p-6 text-center text-xs text-slate-400 bg-slate-800/40 rounded-lg border border-slate-800">
                Memuat daftar dunia tersimpan...
              </div>
            ) : worlds.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400 bg-slate-800/40 rounded-lg border border-slate-800">
                Belum ada dunia tersimpan. Buat dunia baru di sebelah kiri atau gabung lewat kode undangan.
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
                {worlds.map((w) => {
                  const isOwner = w.ownerId === user.uid;
                  return (
                    <div
                      key={w.id}
                      className="p-3.5 rounded-lg bg-slate-800/70 border border-slate-700/80 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="text-xs font-semibold text-white truncate">{w.name}</div>
                        <div className="text-[11px] text-slate-400">
                          Hari ke-{w.dayCount} · Rumah {w.houseStage}/4 ·{' '}
                          {w.mode === 'coop' ? `Online (${w.inviteCode})` : 'Lokal'}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {w.mode === 'coop' && (
                          <button
                            type="button"
                            onClick={() => setQrWorld(w)}
                            title="Lihat Barcode QR & Link Undangan"
                            className="p-2 rounded bg-slate-700 hover:bg-slate-600 text-slate-200 cursor-pointer"
                          >
                            <QrCode className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onSelectWorld(w)}
                          className="px-3 py-1.5 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs cursor-pointer whitespace-nowrap"
                        >
                          Mainkan
                        </button>
                        {isOwner && (
                          <button
                            type="button"
                            onClick={() => onDeleteWorld(w)}
                            title="Hapus Dunia"
                            className="p-2 rounded bg-slate-700/70 hover:bg-rose-600 text-slate-300 hover:text-white cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {qrWorld && (
              <div className="p-4 rounded-lg bg-slate-950 border border-amber-500/40 flex items-center gap-4">
                <div className="p-2 bg-white rounded-md shrink-0">
                  <QRCodeSVG
                    value={`${window.location.origin}/?join=${qrWorld.inviteCode}`}
                    size={84}
                  />
                </div>
                <div className="min-w-0 space-y-1">
                  <div className="text-xs font-semibold text-white truncate">
                    Undangan: {qrWorld.name}
                  </div>
                  <div className="text-xs font-mono-num text-amber-400 font-bold">
                    Kode: {qrWorld.inviteCode}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(
                        `${window.location.origin}/?join=${qrWorld.inviteCode}`
                      );
                    }}
                    className="text-[11px] text-emerald-400 hover:text-emerald-300 underline cursor-pointer"
                  >
                    Salin Link Undangan
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

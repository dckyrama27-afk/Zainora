import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Download,
  Edit3,
  LogOut,
  Plus,
  QrCode,
  Trash2,
  Upload,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { getCharacterSprite } from '../game/sprites';
import { LocalUserProfile, SavedWorldRecord, WorldMode } from '../game/types';

export const GAME_ICON_SRC =
  '/assets/aistudio/Gemini_Generated_Image_ykb7wlykb7wlykb7__1__fe734a2a.jpg';

interface AuthAndLobbyProps {
  user: LocalUserProfile | null;
  worlds: SavedWorldRecord[];
  initialJoinCode: string;
  p2AutoBot: boolean;
  onToggleBot: (val: boolean) => void;
  onLocalLogin: (displayName: string, email?: string) => void;
  onSignOut: () => void;
  onCreateWorld: (name: string, mode: WorldMode, p1Name: string, p2Name: string) => void;
  onJoinWorld: (code: string) => void;
  onSelectWorld: (world: SavedWorldRecord) => void;
  onRenameCharacters: (worldId: string, p1Name: string, p2Name: string) => void;
  onDeleteWorld: (world: SavedWorldRecord) => void;
  onExportWorld: (world: SavedWorldRecord) => void;
  onImportWorld: (file: File) => Promise<void>;
  errorMessage: string | null;
}

export const AuthAndLobby: React.FC<AuthAndLobbyProps> = ({
  user,
  worlds,
  initialJoinCode,
  p2AutoBot,
  onToggleBot,
  onLocalLogin,
  onSignOut,
  onCreateWorld,
  onJoinWorld,
  onSelectWorld,
  onRenameCharacters,
  onDeleteWorld,
  onExportWorld,
  onImportWorld,
  errorMessage,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const [profileName, setProfileName] = useState('Pemain');
  const [profileEmail, setProfileEmail] = useState('');

  const [worldName, setWorldName] = useState('Desa Harmoni Kita');
  const [p1CustomName, setP1CustomName] = useState('Raka');
  const [p2CustomName, setP2CustomName] = useState('Nadia');
  const [worldMode, setWorldMode] = useState<WorldMode>('solo');
  const [joinCode, setJoinCode] = useState(initialJoinCode);
  const [qrWorld, setQrWorld] = useState<SavedWorldRecord | null>(null);

  const [editingWorldId, setEditingWorldId] = useState<string | null>(null);
  const [editP1Name, setEditP1Name] = useState('');
  const [editP2Name, setEditP2Name] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const p1PreviewRef = useRef<HTMLCanvasElement | null>(null);
  const p2PreviewRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (initialJoinCode) setJoinCode(initialJoinCode);
  }, [initialJoinCode]);

  useEffect(() => {
    const drawPreview = (canvas: HTMLCanvasElement | null, kind: 'p1' | 'p2') => {
      if (!canvas) return;
      const ctx = canvas.getContext('2d')!;
      ctx.imageSmoothingEnabled = true;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const sp = getCharacterSprite(kind, 'down', 0);
      ctx.drawImage(sp, 0, 0, canvas.width, canvas.height);
    };
    drawPreview(p1PreviewRef.current, 'p1');
    drawPreview(p2PreviewRef.current, 'p2');
  }, [user]);

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onLocalLogin(profileName, profileEmail);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    onCreateWorld(
      worldName,
      worldMode,
      p1CustomName.trim() || 'Pemain 1',
      p2CustomName.trim() || 'Pemain 2'
    );
  };

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCode.trim()) return;
    onJoinWorld(joinCode);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await onImportWorld(file);
    e.target.value = '';
  };

  if (!user) {
    return (
      <div className="fixed inset-0 z-50 bg-slate-950/92 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
        <div className="bg-slate-900 border border-slate-700 rounded-xl shadow-2xl max-w-2xl w-full overflow-hidden grid grid-cols-1 md:grid-cols-5">
          <div className="md:col-span-2 bg-slate-950/80 p-5 flex flex-col justify-between border-b md:border-b-0 md:border-r border-slate-800">
            <div className="relative aspect-[4/3] rounded-lg overflow-hidden border border-slate-700 bg-slate-800">
              {!imgFailed ? (
                <img
                  src={GAME_ICON_SRC}
                  alt="Ikon Desa Harmoni"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-cover object-top"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-400 text-xs">
                  Desa Harmoni
                </div>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2 pt-3">
              <div className="p-2 rounded bg-slate-900 border border-slate-800 flex items-center gap-2">
                <canvas ref={p1PreviewRef} width={32} height={40} className="w-7 h-9" />
                <span className="text-[11px] font-semibold text-emerald-400 truncate">
                  {p1CustomName || 'Pemain 1'}
                </span>
              </div>
              <div className="p-2 rounded bg-slate-900 border border-slate-800 flex items-center gap-2">
                <canvas ref={p2PreviewRef} width={32} height={40} className="w-7 h-9" />
                <span className="text-[11px] font-semibold text-rose-400 truncate">
                  {p2CustomName || 'Pemain 2'}
                </span>
              </div>
            </div>
          </div>

          <form onSubmit={handleLoginSubmit} className="md:col-span-3 p-6 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="text-xs text-amber-400 font-medium">
                Open World Top-Down · Simpan Lokal & Ekspor File Save
              </div>
              <h1 className="text-2xl font-bold text-white tracking-tight">Desa Harmoni</h1>
              <p className="text-xs text-slate-300 leading-relaxed">
                Buat profil pemain untuk langsung memulai petualangan. Progres tersimpan otomatis di
                perangkat dan bisa diekspor ke file `.json` untuk cadangan atau pindah perangkat.
              </p>

              <div className="space-y-2.5 pt-1">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Nama Pemain / Profil</label>
                  <input
                    type="text"
                    maxLength={35}
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    placeholder="Masukkan nama Anda"
                    className="w-full px-3 py-2 rounded-md bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    Email (Opsional)
                  </label>
                  <input
                    type="email"
                    maxLength={80}
                    value={profileEmail}
                    onChange={(e) => setProfileEmail(e.target.value)}
                    placeholder="nama@gmail.com (opsional)"
                    className="w-full px-3 py-2 rounded-md bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              {errorMessage && (
                <div className="p-2.5 rounded bg-rose-500/15 border border-rose-500/40 text-xs text-rose-200">
                  {errorMessage}
                </div>
              )}
            </div>

            <button
              type="submit"
              className="w-full py-3 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <UserCheck className="w-4 h-4" />
              <span>Masuk ke Lobi Dunia</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/92 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-700 rounded-xl shadow-2xl max-w-4xl w-full max-h-[94vh] flex flex-col overflow-hidden">
        {/* Header Bar with Game Icon */}
        <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={GAME_ICON_SRC}
              alt="Ikon Desa Harmoni"
              className="w-10 h-10 rounded-lg object-cover object-top border border-amber-400/50 shrink-0"
            />
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-white truncate">
                Lobi Dunia · Desa Harmoni
              </h1>
              <div className="text-xs text-slate-400 truncate">
                Profil: <span className="text-slate-200 font-medium">{user.displayName}</span>
                {user.email ? ` · ${user.email}` : ' · Penyimpanan Lokal & File Save'}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer whitespace-nowrap shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Ganti Profil</span>
          </button>
        </div>

        {errorMessage && (
          <div className="mx-5 mt-3 p-2.5 rounded bg-rose-500/15 border border-rose-500/40 text-xs text-rose-200">
            {errorMessage}
          </div>
        )}

        <div className="p-4 sm:p-5 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Left Column: Create World (with Custom Character Names) & Join/Import */}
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
                  placeholder="Contoh: Lembah Harmoni Kita"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] text-emerald-400 mb-1">
                    Nama Karakter P1
                  </label>
                  <input
                    type="text"
                    maxLength={24}
                    value={p1CustomName}
                    onChange={(e) => setP1CustomName(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-md bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-400"
                    placeholder="Isi nama P1"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-rose-400 mb-1">
                    Nama Karakter P2
                  </label>
                  <input
                    type="text"
                    maxLength={24}
                    value={p2CustomName}
                    onChange={(e) => setP2CustomName(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-md bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-rose-400"
                    placeholder="Isi nama P2"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Mode Bermain</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setWorldMode('solo')}
                    className={`py-2 px-3 rounded-md text-xs font-medium border cursor-pointer ${
                      worldMode === 'solo'
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                        : 'bg-slate-900 border-slate-700 text-slate-300'
                    }`}
                  >
                    1 Perangkat (2P / Solo)
                  </button>
                  <button
                    type="button"
                    onClick={() => setWorldMode('coop')}
                    className={`py-2 px-3 rounded-md text-xs font-medium border cursor-pointer ${
                      worldMode === 'coop'
                        ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                        : 'bg-slate-900 border-slate-700 text-slate-300'
                    }`}
                  >
                    2 Tab Browser (QR)
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 px-4 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs cursor-pointer"
              >
                Buat & Masuk Dunia
              </button>
            </form>

            {/* Join via Code (same browser tab) or Import .json save file */}
            <div className="p-4 rounded-lg bg-slate-800/60 border border-slate-700/80 space-y-3">
              <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                <Users className="w-4 h-4 text-emerald-400" />
                <span>Gabung Tab / Muat File Save</span>
              </h2>
              <form onSubmit={handleJoin} className="flex gap-2">
                <input
                  type="text"
                  maxLength={10}
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  className="flex-1 px-3 py-2 rounded-md bg-slate-900 border border-slate-700 text-xs font-mono-num uppercase text-white focus:outline-none focus:border-emerald-400"
                  placeholder="Kode tab (misal: A7K9P2)"
                />
                <button
                  type="submit"
                  disabled={!joinCode.trim()}
                  className="px-4 py-2 rounded-md bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-semibold text-xs cursor-pointer whitespace-nowrap"
                >
                  Gabung
                </button>
              </form>

              <div className="flex items-center justify-between gap-2 pt-1">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-slate-900 hover:bg-slate-700 border border-slate-700 text-[11px] font-medium text-sky-300 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Impor File Save (.json)</span>
                </button>

                <button
                  type="button"
                  onClick={() => onToggleBot(!p2AutoBot)}
                  className="text-[11px] text-amber-300 hover:text-amber-200 underline cursor-pointer"
                >
                  P2: {p2AutoBot ? 'Bot Otomatis' : 'Manual Keyboard'}
                </button>
              </div>
            </div>
          </div>

          {/* Right Column: Saved Worlds */}
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-white">
              Dunia Tersimpan ({worlds.length})
            </h2>

            {worlds.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400 bg-slate-800/40 rounded-lg border border-slate-800">
                Belum ada dunia tersimpan. Buat dunia baru di sebelah kiri atau impor file save
                `.json`.
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[360px] overflow-y-auto pr-1">
                {worlds.map((w) => {
                  const p1Name = w.savedState?.p1Name || 'Pemain 1';
                  const p2Name = w.savedState?.p2Name || 'Pemain 2';
                  const isEditing = editingWorldId === w.id;

                  return (
                    <div
                      key={w.id}
                      className="p-3.5 rounded-lg bg-slate-800/70 border border-slate-700/80 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0 space-y-0.5">
                          <div className="text-xs font-semibold text-white truncate">{w.name}</div>
                          <div className="text-[11px] text-slate-300 truncate">
                            {p1Name} &amp; {p2Name}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            Hari ke-{w.dayCount} · Rumah {w.houseStage}/4 ·{' '}
                            {w.mode === 'coop' ? `2 Tab (${w.inviteCode})` : 'Lokal'}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingWorldId(isEditing ? null : w.id);
                              setEditP1Name(p1Name);
                              setEditP2Name(p2Name);
                            }}
                            title="Ubah Nama Karakter"
                            className="p-2 rounded bg-slate-700 hover:bg-slate-600 text-slate-200 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onExportWorld(w)}
                            title="Ekspor File Save (.json)"
                            className="p-2 rounded bg-slate-700 hover:bg-slate-600 text-sky-300 cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                          {w.mode === 'coop' && (
                            <button
                              type="button"
                              onClick={() => setQrWorld(w)}
                              title="Lihat Barcode QR & Link"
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
                          <button
                            type="button"
                            onClick={() => onDeleteWorld(w)}
                            title="Hapus Dunia"
                            className="p-2 rounded bg-slate-700/70 hover:bg-rose-600 text-slate-300 hover:text-white cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {isEditing && (
                        <div className="pt-2 border-t border-slate-700 flex items-center gap-2">
                          <input
                            type="text"
                            maxLength={24}
                            value={editP1Name}
                            onChange={(e) => setEditP1Name(e.target.value)}
                            placeholder="Nama P1"
                            className="flex-1 min-w-0 px-2 py-1 rounded bg-slate-900 border border-slate-600 text-xs text-white"
                          />
                          <input
                            type="text"
                            maxLength={24}
                            value={editP2Name}
                            onChange={(e) => setEditP2Name(e.target.value)}
                            placeholder="Nama P2"
                            className="flex-1 min-w-0 px-2 py-1 rounded bg-slate-900 border border-slate-600 text-xs text-white"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              onRenameCharacters(w.id, editP1Name, editP2Name);
                              setEditingWorldId(null);
                            }}
                            className="p-1.5 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingWorldId(null)}
                            className="p-1.5 rounded bg-slate-700 text-slate-300 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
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

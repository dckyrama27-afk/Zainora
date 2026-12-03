import React, { useEffect, useRef, useState } from 'react';
import { Globe, Play, Users } from 'lucide-react';
import { getCharacterSprite } from '../game/sprites';
import { WorldMode } from '../game/types';

export const GAME_ICON_SRC =
  '/assets/aistudio/Gemini_Generated_Image_ykb7wlykb7wlykb7__1__fe734a2a.jpg';

interface AuthAndLobbyProps {
  initialJoinCode: string;
  p2AutoBot: boolean;
  onToggleBot: (val: boolean) => void;
  onStartAdventure: (mode: WorldMode, p1Name: string, p2Name: string) => void;
  onJoinOnline: (code: string, p2Name: string) => void;
  connectingOnline: boolean;
  errorMessage: string | null;
}

export const AuthAndLobby: React.FC<AuthAndLobbyProps> = ({
  initialJoinCode,
  p2AutoBot,
  onToggleBot,
  onStartAdventure,
  onJoinOnline,
  connectingOnline,
  errorMessage,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const [p1Name, setP1Name] = useState('Helio');
  const [p2Name, setP2Name] = useState('Lune');
  const [joinCode, setJoinCode] = useState(initialJoinCode);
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
  }, []);

  const cleanP1 = p1Name.trim() || 'Helio';
  const cleanP2 = p2Name.trim() || 'Lune';

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCode.trim() || connectingOnline) return;
    onJoinOnline(joinCode, cleanP2);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/92 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-700 rounded-xl shadow-2xl max-w-4xl w-full overflow-hidden grid grid-cols-1 md:grid-cols-12">
        {/* Left Column: Full Photo Game Icon (uncropped!) + Character Previews */}
        <div className="md:col-span-5 bg-slate-950 p-4 flex flex-col justify-between gap-3 border-b md:border-b-0 md:border-r border-slate-800">
          <div className="rounded-lg overflow-hidden border border-slate-700 bg-slate-950 flex items-center justify-center">
            {!imgFailed ? (
              <img
                src={GAME_ICON_SRC}
                alt="Desa Harmoni — Helio & Lune"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-auto max-h-[380px] object-contain block"
              />
            ) : (
              <div className="w-full py-20 flex items-center justify-center text-slate-400 text-xs">
                Desa Harmoni
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="p-2 rounded bg-slate-900 border border-slate-800 flex items-center gap-2">
              <canvas ref={p1PreviewRef} width={32} height={40} className="w-7 h-9 shrink-0" />
              <div className="min-w-0">
                <div className="text-[10px] text-slate-400">Pemain 1</div>
                <div className="text-xs font-semibold text-emerald-400 truncate">{cleanP1}</div>
              </div>
            </div>
            <div className="p-2 rounded bg-slate-900 border border-slate-800 flex items-center gap-2">
              <canvas ref={p2PreviewRef} width={32} height={40} className="w-7 h-9 shrink-0" />
              <div className="min-w-0">
                <div className="text-[10px] text-slate-400">Pemain 2</div>
                <div className="text-xs font-semibold text-rose-400 truncate">{cleanP2}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Adventure Start & 2-Player Online Invite */}
        <div className="md:col-span-7 p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div>
              <div className="text-xs text-amber-400 font-medium">
                Petualangan Open World · Peta Paten &amp; Dunia Tak Terbatas
              </div>
              <h1 className="text-2xl font-bold text-white tracking-tight mt-0.5">Desa Harmoni</h1>
              <p className="text-xs text-slate-300 leading-relaxed mt-1">
                Jalani petualangan bebas bertani, memancing, berburu dengan tombak, beternak,
                memasak, memperbaiki desa, dan menjelajahi dunia tanpa batas bersama partner!
              </p>
            </div>

            {errorMessage && (
              <div className="p-2.5 rounded bg-rose-500/15 border border-rose-500/40 text-xs text-rose-200">
                {errorMessage}
              </div>
            )}

            {/* Character Names (Default Helio & Lune, customizable) */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-emerald-400 mb-1">
                  Nama Pemain 1
                </label>
                <input
                  type="text"
                  maxLength={24}
                  value={p1Name}
                  onChange={(e) => setP1Name(e.target.value)}
                  placeholder="Helio"
                  className="w-full px-3 py-2 rounded-md bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-400"
                />
              </div>
              <div>
                <label className="block text-[11px] text-rose-400 mb-1">
                  Nama Pemain 2
                </label>
                <input
                  type="text"
                  maxLength={24}
                  value={p2Name}
                  onChange={(e) => setP2Name(e.target.value)}
                  placeholder="Lune"
                  className="w-full px-3 py-2 rounded-md bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-rose-400"
                />
              </div>
            </div>

            {/* Play Actions */}
            <div className="space-y-2.5">
              <button
                type="button"
                disabled={connectingOnline}
                onClick={() => onStartAdventure('coop', cleanP1, cleanP2)}
                className="w-full py-3 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Globe className="w-4 h-4" />
                <span>Buat Room 2P Online (Kode &amp; Link Undangan)</span>
              </button>

              <button
                type="button"
                disabled={connectingOnline}
                onClick={() => onStartAdventure('solo', cleanP1, cleanP2)}
                className="w-full py-2.5 px-4 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-semibold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 text-emerald-400" />
                <span>Main Langsung 1 Perangkat (2P Lokal / Solo)</span>
              </button>
            </div>

            {/* Join Online via Invite Code */}
            <form
              onSubmit={handleJoinSubmit}
              className="p-3.5 rounded-lg bg-slate-800/60 border border-slate-700/80 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Gabung Undangan Teman (Online P2)</span>
                </span>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={10}
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="Masukkan kode undangan (misal: HL8K2P)"
                  className="flex-1 px-3 py-2 rounded-md bg-slate-950 border border-slate-700 text-xs font-mono-num uppercase text-white focus:outline-none focus:border-emerald-400"
                />
                <button
                  type="submit"
                  disabled={!joinCode.trim() || connectingOnline}
                  className="px-4 py-2 rounded-md bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-semibold text-xs cursor-pointer whitespace-nowrap"
                >
                  {connectingOnline ? 'Menghubungkan...' : 'Gabung'}
                </button>
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-400 pt-0.5">
                <span>Mode 1 perangkat:</span>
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
        </div>
      </div>
    </div>
  );
};

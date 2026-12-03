import React, { useEffect, useRef, useState } from 'react';
import { Hammer, Home, MapPin, Package, Wrench, X } from 'lucide-react';
import { ITEMS } from '../game/items';
import { BuildPlot, ItemId, NPC, RepairSite, SharedHouse, TileType } from '../game/types';
import { getProceduralTile, isInBaseMap } from '../game/worldData';

interface MissionDrawerProps {
  initialTab: 'map' | 'bag';
  p1Name: string;
  p2Name: string;
  p1Coins: number;
  p2Coins: number;
  p1Inventory: Partial<Record<ItemId, number>>;
  p2Inventory: Partial<Record<ItemId, number>>;
  tiles: TileType[][];
  npcs: NPC[];
  repairSites: RepairSite[];
  buildPlots: BuildPlot[];
  sharedHouse: SharedHouse;
  p1Pos: { tx: number; ty: number };
  p2Pos: { tx: number; ty: number };
  focusSlot: 1 | 2;
  onClose: () => void;
}

export const MissionDrawer: React.FC<MissionDrawerProps> = ({
  initialTab,
  p1Name,
  p2Name,
  p1Coins,
  p2Coins,
  p1Inventory,
  p2Inventory,
  tiles,
  npcs,
  repairSites,
  buildPlots,
  sharedHouse,
  p1Pos,
  p2Pos,
  focusSlot,
  onClose,
}) => {
  const [tab, setTab] = useState<'map' | 'bag'>(initialTab);
  const [bagSlot, setBagSlot] = useState<1 | 2>(1);
  const mapCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (tab !== 'map') return;
    const canvas = mapCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    const viewCols = 112;
    const viewRows = 84;
    const scale = 4;
    canvas.width = viewCols * scale;
    canvas.height = viewRows * scale;

    const focus = focusSlot === 1 ? p1Pos : p2Pos;
    const originX = focus.tx - Math.floor(viewCols / 2);
    const originY = focus.ty - Math.floor(viewRows / 2);

    for (let vy = 0; vy < viewRows; vy++) {
      const ty = originY + vy;
      for (let vx = 0; vx < viewCols; vx++) {
        const tx = originX + vx;
        const t = isInBaseMap(tx, ty) ? tiles[ty][tx] : getProceduralTile(tx, ty);
        let col = '#4d8c3c';
        if (t === 'forest_grass') col = '#265322';
        else if (t === 'savanna_grass') col = '#9aa342';
        else if (t === 'water' || t === 'deep_water') col = '#2563eb';
        else if (t === 'dirt_path') col = '#b5895a';
        else if (t === 'cobble' || t === 'stone_floor') col = '#94a3b8';
        else if (t === 'sand') col = '#fde68a';
        else if (t === 'farm_zone') col = '#65a30d';
        else if (t === 'wood_floor' || t === 'bridge_ok') col = '#92400e';
        else if (t === 'bridge_broken') col = '#dc2626';
        ctx.fillStyle = col;
        ctx.fillRect(vx * scale, vy * scale, scale, scale);
      }
    }

    const toVx = (tx: number) => (tx - originX) * scale;
    const toVy = (ty: number) => (ty - originY) * scale;

    for (const bp of buildPlots) {
      ctx.fillStyle = bp.built ? '#10b981' : '#38bdf8';
      ctx.fillRect(toVx(bp.tx), toVy(bp.ty), bp.widthTiles * scale, bp.heightTiles * scale);
    }

    ctx.fillStyle = '#fef08a';
    ctx.fillRect(
      toVx(sharedHouse.tx),
      toVy(sharedHouse.ty),
      sharedHouse.widthTiles * scale,
      sharedHouse.heightTiles * scale
    );

    for (const s of repairSites) {
      ctx.fillStyle = s.repaired ? '#10b981' : '#f59e0b';
      ctx.fillRect(toVx(s.tx) - 2, toVy(s.ty) - 2, 8, 8);
    }

    for (const npc of npcs) {
      ctx.fillStyle = '#fde047';
      ctx.fillRect(toVx(npc.tx) - 1, toVy(npc.ty) - 1, 6, 6);
    }

    // Zone text labels for Base Village when within view
    ctx.font = 'bold 12px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    const drawZoneTag = (label: string, tx: number, ty: number) => {
      const px = toVx(tx);
      const py = toVy(ty);
      if (px < 10 || py < 12 || px > canvas.width - 10 || py > canvas.height - 10) return;
      const tw = ctx.measureText(label).width + 8;
      ctx.fillStyle = 'rgba(15,23,42,0.78)';
      ctx.fillRect(px - tw / 2, py - 11, tw, 15);
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(label, px, py);
    };
    drawZoneTag('Hutan Pinus', 28, 9);
    drawZoneTag('Tambang', 17, 22);
    drawZoneTag('Pasar', 41, 24);
    drawZoneTag('Rumah', 40, 35);
    drawZoneTag('Kebun', 20, 42);
    drawZoneTag('Danau', 59, 60);
    drawZoneTag('Sabana', 88, 25);

    // Players
    ctx.fillStyle = '#34d399';
    ctx.fillRect(toVx(p1Pos.tx) - 4, toVy(p1Pos.ty) - 4, 10, 10);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(toVx(p1Pos.tx) - 4, toVy(p1Pos.ty) - 4, 10, 10);

    ctx.fillStyle = '#fb7185';
    ctx.fillRect(toVx(p2Pos.tx) - 4, toVy(p2Pos.ty) - 4, 10, 10);
    ctx.strokeRect(toVx(p2Pos.tx) - 4, toVy(p2Pos.ty) - 4, 10, 10);
  }, [tab, tiles, npcs, repairSites, buildPlots, sharedHouse, p1Pos, p2Pos, focusSlot]);

  const activeInv = bagSlot === 1 ? p1Inventory : p2Inventory;
  const ownedItems = (Object.keys(activeInv) as ItemId[]).filter(
    (id) => (activeInv[id] || 0) > 0
  );

  const distHomeP1 = Math.round(Math.hypot(p1Pos.tx - 40, p1Pos.ty - 36));
  const distHomeP2 = Math.round(Math.hypot(p2Pos.tx - 40, p2Pos.ty - 36));

  return (
    <div className="fixed inset-0 z-40 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-xl shadow-2xl w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-slate-800">
          <div className="flex items-center gap-3 flex-wrap">
            <h2 className="text-base sm:text-lg font-semibold text-white">Peta Petualangan & Tas</h2>
            <span className="text-xs text-slate-400">
              {p1Name}: <span className="font-mono-num text-emerald-400 font-semibold">{p1Coins} K</span> ·{' '}
              {p2Name}: <span className="font-mono-num text-rose-400 font-semibold">{p2Coins} K</span>
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel"
            className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 pt-3 pb-2 border-b border-slate-800 flex items-center gap-2 overflow-x-auto">
          <button
            type="button"
            onClick={() => setTab('map')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-md text-xs font-semibold whitespace-nowrap cursor-pointer ${
              tab === 'map'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-slate-800 text-slate-300 hover:text-white'
            }`}
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>Peta Dunia Tanpa Batas</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('bag')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-md text-xs font-semibold whitespace-nowrap cursor-pointer ${
              tab === 'bag'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-slate-800 text-slate-300 hover:text-white'
            }`}
          >
            <Package className="w-3.5 h-3.5" />
            <span>Tas Pribadi</span>
          </button>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto flex-1">
          {tab === 'map' && (
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4 items-start">
              <div className="md:col-span-3 space-y-2">
                <canvas
                  ref={mapCanvasRef}
                  className="pixel-canvas w-full rounded-lg border border-slate-700 bg-slate-950"
                />
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-300">
                  <span>Hijau: {p1Name} ({p1Pos.tx}, {p1Pos.ty} · {distHomeP1}m dari Rumah)</span>
                  <span>·</span>
                  <span>Merah Muda: {p2Name} ({p2Pos.tx}, {p2Pos.ty} · {distHomeP2}m)</span>
                </div>
              </div>

              <div className="md:col-span-2 space-y-2 max-h-[420px] overflow-y-auto pr-1">
                <div className="p-3 rounded-md bg-emerald-500/10 border border-emerald-500/30 text-xs space-y-1">
                  <div className="font-semibold text-emerald-300 flex items-center gap-1.5">
                    <Home className="w-3.5 h-3.5" />
                    <span>Desa Pusat ({sharedHouse.stage}/4)</span>
                  </div>
                  <p className="text-slate-300">
                    Desa paten berada di koordinat tengah (40, 36). Berjalanlah keluar ke Utara,
                    Selatan, Barat, atau Timur untuk menjelajahi dunia tak terbatas!
                  </p>
                </div>

                <h3 className="text-xs font-semibold text-white flex items-center gap-1.5 pt-1">
                  <Hammer className="w-3.5 h-3.5 text-sky-400" />
                  <span>Bangun Tempat (Pakai Palu)</span>
                </h3>
                {buildPlots.map((bp) => (
                  <div
                    key={bp.id}
                    className="p-2 rounded-md bg-slate-800/70 border border-slate-700/70 text-xs space-y-0.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-white">{bp.name}</span>
                      <span className={bp.built ? 'text-emerald-400' : 'text-sky-400'}>
                        {bp.built ? 'Berdiri' : 'Lahan'}
                      </span>
                    </div>
                    {!bp.built && (
                      <div className="text-[11px] text-slate-400 font-mono-num">
                        {Object.entries(bp.cost)
                          .map(([k, v]) => `${v} ${ITEMS[k as ItemId].name}`)
                          .join(', ')}
                      </div>
                    )}
                  </div>
                ))}

                <h3 className="text-xs font-semibold text-white flex items-center gap-1.5 pt-1">
                  <Wrench className="w-3.5 h-3.5 text-amber-400" />
                  <span>Perbaikan Desa</span>
                </h3>
                {repairSites.map((s) => (
                  <div
                    key={s.id}
                    className="p-2 rounded-md bg-slate-800/70 border border-slate-700/70 text-xs space-y-0.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-white">{s.name}</span>
                      <span className={s.repaired ? 'text-emerald-400' : 'text-amber-400'}>
                        {s.repaired ? 'Pulih' : 'Rusak'}
                      </span>
                    </div>
                    {!s.repaired && (
                      <div className="text-[11px] text-slate-400 font-mono-num">
                        {Object.entries(s.cost)
                          .map(([k, v]) => `${v} ${ITEMS[k as ItemId].name}`)
                          .join(', ')}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'bag' && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setBagSlot(1)}
                  className={`px-3 py-1.5 rounded text-xs font-semibold cursor-pointer ${
                    bagSlot === 1
                      ? 'bg-emerald-500 text-slate-950'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  Tas P1 · {p1Name} ({p1Coins} K)
                </button>
                <button
                  type="button"
                  onClick={() => setBagSlot(2)}
                  className={`px-3 py-1.5 rounded text-xs font-semibold cursor-pointer ${
                    bagSlot === 2
                      ? 'bg-rose-500 text-white'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  Tas P2 · {p2Name} ({p2Coins} K)
                </button>
              </div>

              {ownedItems.length === 0 ? (
                <p className="text-sm text-slate-400 text-center py-8">
                  Tas pemain ini masih kosong.
                </p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {ownedItems.map((id) => {
                    const def = ITEMS[id];
                    const qty = activeInv[id] || 0;
                    return (
                      <div
                        key={id}
                        className="p-3 rounded-lg bg-slate-800/70 border border-slate-700/80 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-white truncate">
                            {def.name}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            Jual {def.sellPrice} Koin
                          </div>
                        </div>
                        <span className="font-mono-num text-sm font-bold text-amber-300 shrink-0">
                          ×{qty}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

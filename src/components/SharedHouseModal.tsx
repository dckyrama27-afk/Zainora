import React from 'react';
import { BedDouble, Coins, Hammer, Send, Utensils, X } from 'lucide-react';
import { HOUSE_STAGE_REQUIREMENTS } from '../game/items';
import { ItemId, SharedHouse } from '../game/types';

interface SharedHouseModalProps {
  playerId: 1 | 2;
  playerName: string;
  partnerName: string;
  house: SharedHouse;
  playerCoins: number;
  playerInventory: Partial<Record<ItemId, number>>;
  onContribute: (playerId: 1 | 2, kind: 'wood' | 'stone' | 'iron' | 'coins') => void;
  onRestAtHome: () => void;
  onOpenCooking: () => void;
  onGiftCoins: (fromPlayerId: 1 | 2, amount: number) => void;
  onClose: () => void;
}

export const SharedHouseModal: React.FC<SharedHouseModalProps> = ({
  playerId,
  playerName,
  partnerName,
  house,
  playerCoins,
  playerInventory,
  onContribute,
  onRestAtHome,
  onOpenCooking,
  onGiftCoins,
  onClose,
}) => {
  const nextReq = HOUSE_STAGE_REQUIREMENTS.find((r) => r.stage === house.stage + 1) || null;

  return (
    <div className="fixed inset-0 z-40 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-xl shadow-2xl max-w-md w-full overflow-hidden">
        <div className="flex items-start justify-between gap-3 p-4 border-b border-slate-800">
          <div>
            <div className="text-xs text-emerald-400 font-medium">
              Pemain {playerId} · {playerName}
            </div>
            <h3 className="text-base font-semibold text-white mt-0.5">
              {house.stage === 1
                ? 'Rumah Awal (Kondisi Sederhana 1/4)'
                : `Rumah Bersama (Tahap ${house.stage}/4)`}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          {nextReq ? (
            <div className="p-3.5 rounded-lg bg-slate-800/70 border border-slate-700 space-y-3">
              <div>
                <div className="text-xs font-semibold text-amber-300">{nextReq.title}</div>
                <p className="text-xs text-slate-300 mt-0.5">{nextReq.description}</p>
              </div>

              <div className="space-y-2 text-xs">
                {[
                  {
                    key: 'wood' as const,
                    label: 'Kayu Gelondong',
                    cur: house.contribWood,
                    req: nextReq.wood,
                    have: playerInventory.wood || 0,
                  },
                  {
                    key: 'stone' as const,
                    label: 'Batu Granit',
                    cur: house.contribStone,
                    req: nextReq.stone,
                    have: playerInventory.stone || 0,
                  },
                  {
                    key: 'iron' as const,
                    label: 'Bijih Besi',
                    cur: house.contribIron,
                    req: nextReq.iron,
                    have: playerInventory.iron || 0,
                  },
                  {
                    key: 'coins' as const,
                    label: 'Biaya Tukang (Koin)',
                    cur: house.contribCoins,
                    req: nextReq.coins,
                    have: playerCoins,
                  },
                ]
                  .filter((row) => row.req > 0)
                  .map((row) => {
                    const done = row.cur >= row.req;
                    const canAdd = !done && (row.key === 'coins' ? row.have >= 20 : row.have >= 1);
                    return (
                      <div key={row.key} className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-slate-200">{row.label}</div>
                          <div className="text-[11px] font-mono-num text-slate-400">
                            Terkumpul: {Math.min(row.cur, row.req)} / {row.req} · Milikmu: {row.have}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={!canAdd}
                          onClick={() => onContribute(playerId, row.key)}
                          className={`px-3 py-1.5 rounded text-xs font-semibold whitespace-nowrap shrink-0 ${
                            done
                              ? 'bg-emerald-500/20 text-emerald-300 cursor-default'
                              : canAdd
                              ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                              : 'bg-slate-700 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          {done ? 'Cukup' : row.key === 'coins' ? '+20 Koin' : '+1 Setor'}
                        </button>
                      </div>
                    );
                  })}
              </div>
            </div>
          ) : (
            <div className="p-3.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-xs text-emerald-200 flex items-center gap-2">
              <Hammer className="w-4 h-4 shrink-0" />
              <span>Rumah Impian Bersama sudah berdiri megah!</span>
            </div>
          )}

          {/* Daily life: Rest & Stove Cooking */}
          <div className="space-y-2">
            <button
              type="button"
              onClick={onRestAtHome}
              className="w-full py-2.5 px-4 rounded-md bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              <BedDouble className="w-4 h-4" />
              <span>Istirahat & Tidur Sampai Pagi (Pulihkan 100% Energi)</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenCooking();
              }}
              className="w-full py-2 px-4 rounded-md bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Utensils className="w-3.5 h-3.5" />
              <span>Masak di Tungku Rumah & Makan Bekal</span>
            </button>

            <button
              type="button"
              disabled={playerCoins < 50}
              onClick={() => onGiftCoins(playerId, 50)}
              className="w-full py-2 px-4 rounded-md bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-200 text-xs font-medium flex items-center justify-center gap-2 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5 text-amber-400" />
              <span>Kirim 50 Koin ke {partnerName}</span>
              <Coins className="w-3.5 h-3.5 text-amber-400" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

import React from 'react';
import {
  Coins,
  Crosshair,
  Fish,
  Hammer,
  Package,
  Shovel,
  Utensils,
  X,
} from 'lucide-react';
import { getNpcOffers, ITEMS, SEED_ORDER, TOOL_LIST } from '../game/items';
import { ItemId, NPC, ShopOffer, ToolType, ToolUpgrades } from '../game/types';

interface PlayerBarProps {
  playerId: 1 | 2;
  playerName: string;
  coins: number;
  energy: number;
  hunger: number;
  activeTool: ToolType;
  selectedSeed: ItemId;
  waterLevel: number;
  hint: string;
  fishingHint: string | null;
  inventory: Partial<Record<ItemId, number>>;
  compact?: boolean;
  onSelectTool: (tool: ToolType) => void;
  onSelectSeed: (seed: ItemId) => void;
  onOpenCooking: () => void;
}

const TOOL_ICON: Record<ToolType, React.ReactNode> = {
  hoe: <Shovel className="w-3.5 h-3.5" />,
  hammer: <Hammer className="w-3.5 h-3.5" />,
  rod: <Fish className="w-3.5 h-3.5" />,
  spear: <Crosshair className="w-3.5 h-3.5" />,
};

export const PlayerBar: React.FC<PlayerBarProps> = ({
  playerId,
  playerName,
  coins,
  energy,
  hunger,
  activeTool,
  selectedSeed,
  waterLevel,
  hint,
  fishingHint,
  inventory,
  compact = false,
  onSelectTool,
  onSelectSeed,
  onOpenCooking,
}) => {
  const isP1 = playerId === 1;
  const accentText = isP1 ? 'text-emerald-400' : 'text-rose-400';
  const activeBg = isP1
    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
    : 'bg-rose-500/20 border-rose-400 text-rose-200';

  return (
    <div
      className={`bg-slate-900/92 border border-slate-700/80 rounded-lg px-3 py-2 shadow-lg backdrop-blur-sm pointer-events-auto ${
        compact ? 'max-w-[390px]' : 'max-w-[495px] w-full'
      }`}
    >
      {/* Top row: Name · Personal Coins · Energy/Hunger */}
      <div className="flex items-center justify-between gap-2 mb-1.5 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <span className={`font-semibold whitespace-nowrap ${accentText}`}>
            P{playerId} · {playerName}
          </span>
          <span className="font-mono-num text-amber-400 font-bold whitespace-nowrap">
            {coins} Koin
          </span>
        </div>

        <div className="flex items-center gap-2.5 text-[11px] font-mono-num text-slate-300 shrink-0">
          <span>
            Energi <span className={energy <= 20 ? 'text-rose-400 font-bold' : 'text-emerald-300'}>{energy}</span>
          </span>
          <span>
            Lapar <span className={hunger <= 20 ? 'text-rose-400 font-bold' : 'text-amber-300'}>{hunger}</span>
          </span>
        </div>
      </div>

      {/* Hint row */}
      <div className="text-[11px] text-slate-300 truncate mb-2">
        {fishingHint || hint}
      </div>

      {/* 4 Permanent Tools + Cooking/Eating Action */}
      <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
        {TOOL_LIST.map((t) => {
          const active = activeTool === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onSelectTool(t.id)}
              title={`${t.label}: ${t.hint}`}
              className={`flex items-center gap-1 px-2 py-1.5 rounded-md border text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? activeBg
                  : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              {TOOL_ICON[t.id]}
              <span>{t.short}</span>
              {t.id === 'hoe' && (
                <span className="font-mono-num text-[10px] text-sky-300">·{waterLevel}</span>
              )}
            </button>
          );
        })}

        <button
          type="button"
          onClick={onOpenCooking}
          title="Makan bekal & masak hidangan"
          className="flex items-center gap-1 px-2 py-1.5 rounded-md border border-amber-500/50 bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer ml-auto"
        >
          <Utensils className="w-3.5 h-3.5" />
          <span>Makan/Masak</span>
        </button>
      </div>

      {activeTool === 'hoe' && (
        <div className="flex items-center gap-1.5 mt-1.5 pt-1.5 border-t border-slate-800 overflow-x-auto">
          <span className="text-[10px] text-slate-400 whitespace-nowrap shrink-0">Bibit:</span>
          {SEED_ORDER.map((sid) => {
            const count = inventory[sid] || 0;
            const selected = selectedSeed === sid;
            return (
              <button
                key={sid}
                type="button"
                onClick={() => onSelectSeed(sid)}
                className={`px-2 py-0.5 rounded text-[10px] font-medium border whitespace-nowrap shrink-0 cursor-pointer ${
                  selected
                    ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                    : 'bg-slate-800/70 border-slate-700 text-slate-300'
                }`}
              >
                {ITEMS[sid].name.replace('Bibit ', '')} · <span className="font-mono-num">{count}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

interface NpcShopDrawerProps {
  playerId: 1 | 2;
  playerName: string;
  npc: NPC;
  coins: number;
  inventory: Partial<Record<ItemId, number>>;
  upgrades: ToolUpgrades;
  onTrade: (offer: ShopOffer) => void;
  onSellAllCropsAndFish: () => void;
  onOpenMissions: () => void;
  onClose: () => void;
}

export const NpcShopDrawer: React.FC<NpcShopDrawerProps> = ({
  playerId,
  playerName,
  npc,
  coins,
  inventory,
  upgrades,
  onTrade,
  onSellAllCropsAndFish,
  onOpenMissions,
  onClose,
}) => {
  const offers = getNpcOffers(npc.role, upgrades);
  const isP1 = playerId === 1;

  const canAffordOffer = (offer: ShopOffer): boolean => {
    if (offer.type === 'buy' || offer.type === 'upgrade') {
      return coins >= offer.price;
    }
    if (offer.type === 'sell' && offer.itemId) {
      return (inventory[offer.itemId] || 0) >= (offer.qty || 1);
    }
    if (offer.type === 'bundle' && offer.bundleItems) {
      return Object.entries(offer.bundleItems).every(
        ([k, req]) => (inventory[k as ItemId] || 0) >= (req || 0)
      );
    }
    return false;
  };

  return (
    <div
      className={`absolute top-14 ${
        isP1 ? 'left-3' : 'right-3'
      } z-30 w-[320px] max-h-[calc(100%-150px)] flex flex-col bg-slate-900/95 border border-slate-700 rounded-lg shadow-2xl pointer-events-auto`}
    >
      <div className="flex items-start justify-between gap-3 p-3.5 border-b border-slate-800">
        <div>
          <div className="text-[11px] text-slate-400">
            Dompet P{playerId} ({playerName}) · {npc.roleTitle}
          </div>
          <h3 className="text-sm font-semibold text-white mt-0.5">{npc.name}</h3>
          <p className="text-xs text-slate-300 mt-1 leading-relaxed">"{npc.greeting}"</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup dialog"
          className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {npc.role === 'mayor' ? (
        <div className="p-4 space-y-3">
          <p className="text-xs text-slate-300 leading-relaxed">
            Jalani kehidupan desa dengan bertani, memancing, berburu dengan tombak, memelihara
            hewan liar, dan membangun tempat baru dari hasil kayu. Misi bersifat sampingan!
          </p>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenMissions();
            }}
            className="w-full py-2 px-4 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs cursor-pointer"
          >
            Buka Misi Sampingan & Peta Desa
          </button>
        </div>
      ) : (
        <>
          {npc.role === 'buyer' && (
            <div className="px-3.5 pt-3">
              <button
                type="button"
                onClick={onSellAllCropsAndFish}
                className="w-full py-2 px-3 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <Coins className="w-3.5 h-3.5" />
                <span>Jual Semua Hasil P{playerId} (+20%)</span>
              </button>
            </div>
          )}

          <div className="p-3 space-y-2 overflow-y-auto">
            {offers.map((offer) => {
              const ready = canAffordOffer(offer);
              const owned = offer.itemId ? inventory[offer.itemId] || 0 : null;
              return (
                <div
                  key={offer.id}
                  className="flex items-center justify-between gap-2.5 p-2.5 rounded-md bg-slate-800/70 border border-slate-700/70"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-100 truncate">
                      {offer.title}
                    </div>
                    <div className="text-[11px] text-slate-400 truncate mt-0.5">
                      {offer.subtitle}
                      {owned !== null && (
                        <>
                          {' '}
                          · Stok: <span className="font-mono-num text-slate-200">{owned}</span>
                        </>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!ready}
                    onClick={() => onTrade(offer)}
                    className={`px-2.5 py-1.5 rounded text-xs font-semibold font-mono-num whitespace-nowrap shrink-0 ${
                      ready
                        ? offer.type === 'sell' || offer.type === 'bundle'
                          ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer'
                          : 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                        : 'bg-slate-700/60 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {offer.type === 'sell' || offer.type === 'bundle' ? '+' : '-'}
                    {offer.price} K
                  </button>
                </div>
              );
            })}
          </div>
        </>
      )}

      <div className="px-3.5 py-2 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
        <span className="flex items-center gap-1.5">
          <Package className="w-3.5 h-3.5" />
          <span>Dompet P{playerId}</span>
        </span>
        <span className="font-mono-num font-bold text-amber-400">{coins} Koin</span>
      </div>
    </div>
  );
};

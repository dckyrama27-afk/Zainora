import React, { useState } from 'react';
import { ChefHat, Flame, Utensils, X } from 'lucide-react';
import { COOKING_RECIPES, FOOD_ORDER, ITEMS } from '../game/items';
import { CookingRecipe, ItemId } from '../game/types';

interface CookingEatModalProps {
  playerId: 1 | 2;
  playerName: string;
  energy: number;
  hunger: number;
  kitchenBuilt: boolean;
  inventory: Partial<Record<ItemId, number>>;
  onEat: (playerId: 1 | 2, itemId: ItemId) => void;
  onCook: (playerId: 1 | 2, recipe: CookingRecipe) => void;
  onClose: () => void;
}

export const CookingEatModal: React.FC<CookingEatModalProps> = ({
  playerId,
  playerName,
  energy,
  hunger,
  kitchenBuilt,
  inventory,
  onEat,
  onCook,
  onClose,
}) => {
  const [tab, setTab] = useState<'eat' | 'cook'>('eat');

  const canCook = (recipe: CookingRecipe): boolean => {
    if (recipe.requiresKitchen && !kitchenBuilt) return false;
    return Object.entries(recipe.ingredients).every(
      ([id, qty]) => (inventory[id as ItemId] || 0) >= (qty || 0)
    );
  };

  return (
    <div className="fixed inset-0 z-40 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-xl shadow-2xl max-w-lg w-full max-h-[88vh] flex flex-col overflow-hidden">
        <div className="flex items-start justify-between gap-3 p-4 border-b border-slate-800">
          <div>
            <div className="text-xs text-amber-400 font-medium">
              P{playerId} · {playerName} · Energi{' '}
              <span className="font-mono-num text-emerald-300">{energy}</span> · Lapar{' '}
              <span className="font-mono-num text-amber-300">{hunger}</span>
            </div>
            <h3 className="text-base font-semibold text-white mt-0.5">
              Dapur, Memasak & Makan Bekal
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dapur"
            className="p-1.5 rounded text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-4 pt-3 pb-2 border-b border-slate-800 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTab('eat')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-md text-xs font-semibold cursor-pointer ${
              tab === 'eat'
                ? 'bg-emerald-500 text-slate-950'
                : 'bg-slate-800 text-slate-300 hover:text-white'
            }`}
          >
            <Utensils className="w-3.5 h-3.5" />
            <span>Makan Bekal</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('cook')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-md text-xs font-semibold cursor-pointer ${
              tab === 'cook'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-slate-800 text-slate-300 hover:text-white'
            }`}
          >
            <ChefHat className="w-3.5 h-3.5" />
            <span>Memasak Resep</span>
          </button>
        </div>

        <div className="p-4 overflow-y-auto space-y-2.5 flex-1">
          {tab === 'eat' && (
            <>
              <p className="text-xs text-slate-400 mb-2">
                Makan bekal atau hasil kebun segar untuk memulihkan rasa lapar dan tenaga bekerja.
              </p>
              {FOOD_ORDER.map((fid) => {
                const def = ITEMS[fid];
                const qty = inventory[fid] || 0;
                return (
                  <div
                    key={fid}
                    className="flex items-center justify-between gap-3 p-3 rounded-lg bg-slate-800/70 border border-slate-700/80"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white">
                        {def.name} ·{' '}
                        <span className="font-mono-num text-amber-300">Stok {qty}</span>
                      </div>
                      <div className="text-[11px] text-slate-300 mt-0.5">
                        +{def.restoreHunger || 0} Lapar · +{def.restoreEnergy || 0} Energi
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={qty <= 0}
                      onClick={() => onEat(playerId, fid)}
                      className={`px-3 py-1.5 rounded text-xs font-semibold whitespace-nowrap shrink-0 ${
                        qty > 0
                          ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer'
                          : 'bg-slate-700 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      Makan
                    </button>
                  </div>
                );
              })}
            </>
          )}

          {tab === 'cook' && (
            <>
              <div className="p-2.5 rounded-md bg-slate-800/80 border border-slate-700 text-xs text-slate-300 flex items-center gap-2 mb-2">
                <Flame className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  {kitchenBuilt
                    ? 'Dapur Terbuka sudah berdiri: seluruh 5 resep masakan aktif!'
                    : 'Tungku Rumah Awal aktif (3 resep dasar). Bangun Dapur Terbuka dengan Palu untuk Sup & Steak!'}
                </span>
              </div>
              {COOKING_RECIPES.map((recipe) => {
                const ready = canCook(recipe);
                const lockedByKitchen = recipe.requiresKitchen && !kitchenBuilt;
                const ingText = Object.entries(recipe.ingredients)
                  .map(([id, req]) => {
                    const have = inventory[id as ItemId] || 0;
                    return `${ITEMS[id as ItemId].name} (${have}/${req})`;
                  })
                  .join(' · ');

                return (
                  <div
                    key={recipe.id}
                    className="flex items-center justify-between gap-3 p-3 rounded-lg bg-slate-800/70 border border-slate-700/80"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white">
                        {recipe.name}
                        {lockedByKitchen && (
                          <span className="text-rose-400 font-normal ml-2">
                            (Butuh Dapur Terbuka)
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-300 mt-0.5">{recipe.description}</div>
                      <div className="text-[11px] font-mono-num text-amber-200/90 mt-1">
                        Bahan: {ingText}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!ready}
                      onClick={() => onCook(playerId, recipe)}
                      className={`px-3 py-1.5 rounded text-xs font-semibold whitespace-nowrap shrink-0 ${
                        ready
                          ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                          : 'bg-slate-700 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      Masak
                    </button>
                  </div>
                );
              })}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { ArrowLeft, Check, Package } from 'lucide-react';
import {
  COSMETIC_CATALOG,
  RARITY_COLOR,
  RARITY_LABEL,
} from '../game/characters/characterCatalog';
import { CosmeticCategory } from '../game/types';
import { useGamepadNavigation } from '../hooks/useGamepadNavigation';
import { useGameStore } from '../store/useGameStore';
import { CharacterPreviewCanvas } from './CharacterPreviewCanvas';

interface InventoryScreenProps {
  onBack: () => void;
}

export const InventoryScreen: React.FC<InventoryScreenProps> = ({ onBack }) => {
  const { saveData, toggleEquipItem } = useGameStore();
  const [cat, setCat] = useState<'all' | CosmeticCategory>('all');

  useGamepadNavigation(true, onBack);

  const ownedItems = COSMETIC_CATALOG.filter(
    (item) => saveData.ownedIds.includes(item.id) && (cat === 'all' || item.category === cat)
  );

  const isEquipped = (id: string) => {
    const l = saveData.loadout;
    return (
      l.characterId === id ||
      l.colorId === id ||
      l.suitId === id ||
      l.hatId === id ||
      l.glassesId === id ||
      l.backpackId === id ||
      l.celebrationId === id
    );
  };

  return (
    <div className="fixed inset-0 bg-slate-950 flex flex-col">
      <header className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-800 bg-slate-900/90">
        <div className="flex items-center gap-3">
          <button
            type="button"
            data-focusable="true"
            onClick={onBack}
            className="flex items-center gap-2 rounded-xl bg-slate-800 border border-slate-700 px-3.5 py-2 text-sm font-bold text-white hover:bg-slate-700 transition cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Volver
          </button>
          <div>
            <h1 className="text-xl font-display font-black text-white">Inventario</h1>
            <p className="text-xs text-slate-400">
              {saveData.ownedIds.length} de {COSMETIC_CATALOG.length} objetos desbloqueados
            </p>
          </div>
        </div>
      </header>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
        <div className="lg:col-span-4 bg-gradient-to-b from-slate-900 to-slate-950 border-b lg:border-b-0 lg:border-r border-slate-800 flex flex-col">
          <CharacterPreviewCanvas
            loadout={saveData.loadout}
            showAnimationBar={true}
            className="flex-1 min-h-[240px]"
          />
        </div>

        <div className="lg:col-span-8 flex flex-col overflow-hidden">
          <div className="flex items-center gap-2 px-5 py-3 border-b border-slate-800 overflow-x-auto">
            {(
              [
                ['all', 'Todo'],
                ['character', 'Personajes'],
                ['suit', 'Disfraces'],
                ['hat', 'Sombreros'],
                ['glasses', 'Gafas'],
                ['backpack', 'Mochilas'],
                ['color', 'Colores'],
                ['celebration', 'Celebraciones'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                data-focusable="true"
                onClick={() => setCat(id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition cursor-pointer ${
                  cat === id
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-slate-900 border border-slate-800 text-slate-300 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex-1 menu-scroll p-5">
            {ownedItems.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-48 text-slate-400 text-sm">
                <Package className="w-8 h-8 mb-2 opacity-60" />
                No tienes artículos en esta categoría todavía.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {ownedItems.map((item) => {
                  const equipped = isEquipped(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-focusable="true"
                      onClick={() => toggleEquipItem(item.id)}
                      className={`rounded-2xl p-3.5 text-left border transition flex flex-col justify-between cursor-pointer ${
                        equipped
                          ? 'bg-amber-400/15 border-amber-400'
                          : 'bg-slate-900 border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span
                            className="w-6 h-6 rounded-lg border border-white/20"
                            style={{ backgroundColor: item.primaryColor }}
                          />
                          <span
                            className="text-[11px] font-bold"
                            style={{ color: RARITY_COLOR[item.rarity] }}
                          >
                            {RARITY_LABEL[item.rarity]}
                          </span>
                        </div>
                        <div className="text-sm font-bold text-white">{item.name}</div>
                      </div>
                      <div className="mt-3 text-xs font-extrabold">
                        {equipped ? (
                          <span className="inline-flex items-center gap-1 text-amber-400">
                            <Check className="w-3.5 h-3.5" /> Equipado
                          </span>
                        ) : (
                          <span className="text-sky-400">Equipar</span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

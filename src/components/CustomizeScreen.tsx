import React, { useState } from 'react';
import { ArrowLeft, Bookmark, Check, RotateCcw, Sparkles, X } from 'lucide-react';
import {
  COSMETIC_CATALOG,
  RARITY_COLOR,
  RARITY_LABEL,
} from '../game/characters/characterCatalog';
import { CosmeticCategory } from '../game/types';
import { useGamepadNavigation } from '../hooks/useGamepadNavigation';
import { useGameStore } from '../store/useGameStore';
import { CharacterPreviewCanvas } from './CharacterPreviewCanvas';

interface CustomizeScreenProps {
  onBack: () => void;
  initialTab?: CosmeticCategory;
  onGoToShop: () => void;
}

const CATEGORIES: Array<{ id: CosmeticCategory; label: string }> = [
  { id: 'character', label: 'Personajes (20)' },
  { id: 'color', label: 'Colores' },
  { id: 'suit', label: 'Disfraces' },
  { id: 'hat', label: 'Sombreros' },
  { id: 'glasses', label: 'Gafas' },
  { id: 'backpack', label: 'Mochilas' },
  { id: 'celebration', label: 'Celebraciones' },
];

export const CustomizeScreen: React.FC<CustomizeScreenProps> = ({
  onBack,
  initialTab = 'character',
  onGoToShop,
}) => {
  const {
    saveData,
    toggleEquipItem,
    unequipCategory,
    saveFavoriteLoadout,
    restoreFavoriteLoadout,
  } = useGameStore();

  const [tab, setTab] = useState<CosmeticCategory>(initialTab);
  const [celebrating, setCelebrating] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useGamepadNavigation(true, onBack);

  const items = COSMETIC_CATALOG.filter((i) => i.category === tab);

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
          <h1 className="text-xl font-display font-black text-white">
            Personalizar Aspecto 3D
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            data-focusable="true"
            onClick={() => setCelebrating((c) => !c)}
            className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
              celebrating
                ? 'bg-purple-500 text-white'
                : 'bg-slate-800 border border-slate-700 text-slate-200 hover:bg-slate-700'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            {celebrating ? 'Detener Baile' : 'Probar Celebración'}
          </button>

          <button
            type="button"
            data-focusable="true"
            onClick={() => {
              saveFavoriteLoadout();
              setSavedNotice(true);
              setTimeout(() => setSavedNotice(false), 1800);
            }}
            className="flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-extrabold text-slate-950 hover:bg-emerald-400 transition cursor-pointer"
          >
            <Bookmark className="w-4 h-4" />
            {savedNotice ? '¡Guardado!' : 'Guardar Favorito'}
          </button>

          <button
            type="button"
            data-focusable="true"
            onClick={restoreFavoriteLoadout}
            className="flex items-center gap-1.5 rounded-xl bg-slate-800 border border-slate-700 px-3 py-2 text-xs font-bold text-slate-200 hover:bg-slate-700 transition cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Cargar Favorito
          </button>
        </div>
      </header>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
        {/* Vista 3D en vivo */}
        <div className="lg:col-span-4 relative bg-gradient-to-b from-slate-900 to-slate-950 border-b lg:border-b-0 lg:border-r border-slate-800 flex flex-col">
          <CharacterPreviewCanvas
            loadout={saveData.loadout}
            celebrating={celebrating}
            showAnimationBar={true}
            className="flex-1 min-h-[240px]"
          />
          <div className="px-4 py-2.5 text-center text-xs text-slate-400 border-t border-slate-800/80">
            Arrastra para girar 360° · Usa zoom y selector de animaciones
          </div>
        </div>

        {/* Selector de categorías y artículos */}
        <div className="lg:col-span-8 flex flex-col overflow-hidden">
          <div className="flex items-center gap-2 px-5 py-3 border-b border-slate-800 overflow-x-auto">
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                data-focusable="true"
                onClick={() => setTab(c.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition cursor-pointer ${
                  tab === c.id
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-slate-900 border border-slate-800 text-slate-300 hover:text-white'
                }`}
              >
                {c.label}
              </button>
            ))}

            {(tab === 'suit' || tab === 'hat' || tab === 'glasses' || tab === 'backpack') && (
              <button
                type="button"
                data-focusable="true"
                onClick={() => unequipCategory(tab)}
                className="ml-auto flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-800 text-xs font-bold text-rose-300 hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" /> Quitar
              </button>
            )}
          </div>

          <div className="flex-1 menu-scroll p-5">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {items.map((item) => {
                const owned = saveData.ownedIds.includes(item.id);
                const equipped = isEquipped(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-focusable="true"
                    onClick={() => {
                      if (owned) {
                        toggleEquipItem(item.id);
                      } else {
                        onGoToShop();
                      }
                    }}
                    className={`rounded-2xl p-3.5 text-left border transition flex flex-col justify-between cursor-pointer ${
                      equipped
                        ? 'bg-amber-400/15 border-amber-400'
                        : owned
                        ? 'bg-slate-900 border-slate-800 hover:border-slate-600'
                        : 'bg-slate-900/40 border-slate-800/60 opacity-75 hover:opacity-100'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span
                          className="w-6 h-6 rounded-lg border border-white/20 shrink-0"
                          style={{ backgroundColor: item.primaryColor }}
                        />
                        <span
                          className="text-[11px] font-bold"
                          style={{ color: RARITY_COLOR[item.rarity] }}
                        >
                          {RARITY_LABEL[item.rarity]}
                        </span>
                      </div>
                      <div className="text-sm font-bold text-white leading-snug">{item.name}</div>
                    </div>

                    <div className="mt-3 text-xs font-extrabold">
                      {equipped ? (
                        <span className="inline-flex items-center gap-1 text-amber-400">
                          <Check className="w-3.5 h-3.5" /> Equipado
                        </span>
                      ) : owned ? (
                        <span className="text-sky-400">Equipar</span>
                      ) : (
                        <span className="text-slate-400">En Tienda ({item.price})</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

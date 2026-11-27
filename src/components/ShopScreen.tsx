import React, { useMemo, useState } from 'react';
import { ArrowLeft, Check, Coins, ShoppingBag } from 'lucide-react';
import {
  COSMETIC_CATALOG,
  RARITY_COLOR,
  RARITY_LABEL,
} from '../game/characters/characterCatalog';
import { CharacterLoadout, CosmeticCategory, CosmeticItem } from '../game/types';
import { useGamepadNavigation } from '../hooks/useGamepadNavigation';
import { applyEquipItem, getFeaturedShopItems } from '../inventory/shopSystem';
import { useGameStore } from '../store/useGameStore';
import { CharacterPreviewCanvas } from './CharacterPreviewCanvas';

interface ShopScreenProps {
  onBack: () => void;
}

export const ShopScreen: React.FC<ShopScreenProps> = ({ onBack }) => {
  const { saveData, buyItem, toggleEquipItem } = useGameStore();
  const [catFilter, setCatFilter] = useState<'featured' | CosmeticCategory>('featured');
  const [previewItem, setPreviewItem] = useState<CosmeticItem | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  useGamepadNavigation(true, onBack);

  const featured = useMemo(() => getFeaturedShopItems(saveData.shopSeedDay), [saveData.shopSeedDay]);

  const displayedItems = useMemo(() => {
    if (catFilter === 'featured') return featured;
    return COSMETIC_CATALOG.filter((i) => i.category === catFilter && i.price > 0);
  }, [catFilter, featured]);

  const previewLoadout: CharacterLoadout = useMemo(() => {
    if (!previewItem) return saveData.loadout;
    return applyEquipItem(saveData.loadout, previewItem);
  }, [previewItem, saveData.loadout]);

  const handleBuy = (item: CosmeticItem) => {
    const res = buyItem(item.id);
    if (res.success) {
      setFeedback(`¡Has comprado ${item.name}!`);
      setTimeout(() => setFeedback(null), 2500);
    } else {
      setFeedback(res.reason ?? 'No se pudo completar la compra.');
      setTimeout(() => setFeedback(null), 2500);
    }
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
            <h1 className="text-xl font-display font-black text-white">Tienda Rush Coins</h1>
            <p className="text-xs text-slate-400">Catálogo 100% offline · Previsualización 3D instantánea</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {feedback && (
            <span className="text-xs font-bold text-emerald-400 bg-slate-800 px-3 py-1.5 rounded-lg">
              {feedback}
            </span>
          )}
          <div className="flex items-center gap-2 rounded-xl bg-amber-400/15 border border-amber-400/40 px-4 py-2">
            <Coins className="w-5 h-5 text-amber-400" />
            <span className="text-base font-display font-black tabular-nums text-amber-300">
              {saveData.coins}
            </span>
          </div>
        </div>
      </header>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
        {/* Panel izquierdo: Previsualización 3D del artículo seleccionado */}
        <div className="lg:col-span-4 bg-gradient-to-b from-slate-900 to-slate-950 border-b lg:border-b-0 lg:border-r border-slate-800 flex flex-col justify-between">
          <CharacterPreviewCanvas
            loadout={previewLoadout}
            celebrating={previewItem?.category === 'celebration'}
            showAnimationBar={true}
            className="flex-1 min-h-[240px]"
          />
          <div className="p-4 border-t border-slate-800 bg-slate-900/70">
            {previewItem ? (
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-base font-display font-black text-white">
                    {previewItem.name}
                  </span>
                  <span
                    className="text-xs font-bold"
                    style={{ color: RARITY_COLOR[previewItem.rarity] }}
                  >
                    {RARITY_LABEL[previewItem.rarity]}
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-1">{previewItem.description}</p>
                <div className="mt-3">
                  {saveData.ownedIds.includes(previewItem.id) ? (
                    <button
                      type="button"
                      data-focusable="true"
                      onClick={() => toggleEquipItem(previewItem.id)}
                      className="w-full rounded-xl bg-sky-500 py-2.5 text-xs font-extrabold text-slate-950 hover:bg-sky-400 transition cursor-pointer"
                    >
                      Equipar en mi Personaje
                    </button>
                  ) : (
                    <button
                      type="button"
                      data-focusable="true"
                      onClick={() => handleBuy(previewItem)}
                      disabled={saveData.coins < previewItem.price}
                      className="w-full flex items-center justify-center gap-2 rounded-xl bg-amber-400 disabled:bg-slate-700 disabled:text-slate-400 py-2.5 text-xs font-black text-slate-950 hover:bg-amber-300 transition cursor-pointer"
                    >
                      <ShoppingBag className="w-4 h-4" />
                      Comprar por {previewItem.price} Rush Coins
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="text-xs text-slate-400 text-center">
                Selecciona cualquier artículo para probarlo en 3D (rotación 360°, zoom y animaciones) antes de comprar.
              </div>
            )}
          </div>
        </div>

        {/* Panel derecho: Filtros y tarjetas de tienda */}
        <div className="lg:col-span-8 flex flex-col overflow-hidden">
          <div className="flex items-center gap-2 px-5 py-3 border-b border-slate-800 overflow-x-auto">
            {(
              [
                ['featured', 'Rotación del Día'],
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
                onClick={() => setCatFilter(id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition cursor-pointer ${
                  catFilter === id
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-slate-900 border border-slate-800 text-slate-300 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex-1 menu-scroll p-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
              {displayedItems.map((item) => {
                const owned = saveData.ownedIds.includes(item.id);
                const selected = previewItem?.id === item.id;
                const canAfford = saveData.coins >= item.price;

                return (
                  <div
                    key={item.id}
                    className={`rounded-2xl p-4 border transition flex flex-col justify-between ${
                      selected
                        ? 'bg-slate-800 border-amber-400'
                        : 'bg-slate-900 border-slate-800'
                    }`}
                  >
                    <button
                      type="button"
                      data-focusable="true"
                      onClick={() => setPreviewItem(item)}
                      className="text-left w-full cursor-pointer"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span
                          className="w-8 h-8 rounded-xl border border-white/20"
                          style={{ backgroundColor: item.primaryColor }}
                        />
                        <span
                          className="text-xs font-bold"
                          style={{ color: RARITY_COLOR[item.rarity] }}
                        >
                          {RARITY_LABEL[item.rarity]}
                        </span>
                      </div>
                      <h3 className="text-sm font-extrabold text-white">{item.name}</h3>
                      <p className="text-xs text-slate-400 mt-1 line-clamp-2">{item.description}</p>
                    </button>

                    <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
                      {owned ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-400">
                          <Check className="w-4 h-4" /> En inventario
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-sm font-display font-black tabular-nums text-amber-400">
                          <Coins className="w-4 h-4" /> {item.price}
                        </span>
                      )}

                      {owned ? (
                        <button
                          type="button"
                          data-focusable="true"
                          onClick={() => {
                            setPreviewItem(item);
                            toggleEquipItem(item.id);
                          }}
                          className="rounded-lg bg-sky-500/20 border border-sky-400/40 px-3 py-1.5 text-xs font-bold text-sky-300 hover:bg-sky-500/30 cursor-pointer"
                        >
                          Equipar
                        </button>
                      ) : (
                        <button
                          type="button"
                          data-focusable="true"
                          disabled={!canAfford}
                          onClick={() => {
                            setPreviewItem(item);
                            handleBuy(item);
                          }}
                          className="rounded-lg bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 px-3 py-1.5 text-xs font-extrabold text-slate-950 hover:bg-amber-300 cursor-pointer"
                        >
                          Comprar
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
